import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { isConfiguredSupabaseUrl } from './canonicalMessage'

export type SnapshotKind = 'profile' | 'year' | 'repo'

export type SnapshotFreshness = 'fresh' | 'stale' | 'expired'

export interface ReadProfileSnapshotOptions {
  allowStale?: boolean
  maxStaleSeconds?: number
  nowMs?: number
}

export interface ProfileSnapshotHit<T> {
  status: 'fresh' | 'stale'
  payload: T
  fetchedAt: string
}

export const DEFAULT_MAX_STALE_SECONDS = 7 * 24 * 60 * 60

const SNAPSHOT_TABLE = 'profile_snapshots'
const VALID_KINDS = new Set<SnapshotKind>(['profile', 'year', 'repo'])
const SAFE_ID_PATTERN = /^[a-z0-9._:/-]+$/
const MAX_ID_LENGTH = 200
const MAX_KEY_LENGTH = 256

interface SnapshotRow {
  payload: unknown
  fetched_at: string
  expires_at: string
}

export function isMissingSnapshotTableError(
  error: { code?: string | null } | null | undefined
): boolean {
  return error?.code === '42P01' || error?.code === 'PGRST205'
}

export function snapshotCacheKey(kind: SnapshotKind, id: string): string {
  if (!VALID_KINDS.has(kind)) {
    throw new RangeError('Invalid snapshot kind')
  }
  if (typeof id !== 'string') {
    throw new RangeError('Snapshot id must be a string')
  }
  const normalized = id.trim().toLowerCase().replace(/^\/+|\/+$/g, '')
  if (!normalized || normalized.length > MAX_ID_LENGTH || !SAFE_ID_PATTERN.test(normalized)) {
    throw new RangeError('Invalid snapshot id')
  }
  return `${kind}:${normalized}`
}

export function evaluateSnapshotFreshness(
  fetchedAtIso: string,
  expiresAtIso: string,
  nowMs: number,
  maxStaleSeconds: number = DEFAULT_MAX_STALE_SECONDS
): SnapshotFreshness {
  const fetchedAtMs = Date.parse(fetchedAtIso)
  const expiresAtMs = Date.parse(expiresAtIso)
  if (!Number.isFinite(fetchedAtMs) || !Number.isFinite(expiresAtMs) || !Number.isFinite(nowMs)) {
    return 'expired'
  }
  if (expiresAtMs < fetchedAtMs) {
    return 'expired'
  }
  if (nowMs < expiresAtMs) {
    return 'fresh'
  }
  const boundedStaleSeconds =
    Number.isFinite(maxStaleSeconds) && maxStaleSeconds > 0 ? maxStaleSeconds : 0
  if (boundedStaleSeconds <= 0) {
    return 'expired'
  }
  const staleDeadlineMs = expiresAtMs + boundedStaleSeconds * 1000
  return nowMs < staleDeadlineMs ? 'stale' : 'expired'
}

const PRUNE_INTERVAL_MS = 10 * 60 * 1000
let lastPruneAtMs = 0

function getServiceClient(): SupabaseClient | null {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  if (!serviceKey || !isConfiguredSupabaseUrl(supabaseUrl)) {
    return null
  }
  try {
    return createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false },
    })
  } catch {
    return null
  }
}

function normalizeCacheKey(key: string): string | null {
  if (typeof key !== 'string') return null
  const normalized = key.trim().toLowerCase()
  if (!normalized || normalized.length > MAX_KEY_LENGTH) return null
  return normalized
}

export async function readProfileSnapshot<T>(
  key: string,
  options?: ReadProfileSnapshotOptions
): Promise<ProfileSnapshotHit<T> | null> {
  const normalizedKey = normalizeCacheKey(key)
  if (!normalizedKey) return null

  const supabase = getServiceClient()
  if (!supabase) return null

  try {
    const { data, error } = await supabase
      .from(SNAPSHOT_TABLE)
      .select('payload, fetched_at, expires_at')
      .eq('cache_key', normalizedKey)
      .maybeSingle()

    if (error) {
      if (isMissingSnapshotTableError(error)) return null
      return null
    }

    const row = data as SnapshotRow | null
    if (!row || row.payload === undefined || row.payload === null) {
      return null
    }

    const nowMs = options?.nowMs ?? Date.now()
    const maxStaleSeconds = options?.maxStaleSeconds ?? DEFAULT_MAX_STALE_SECONDS
    const freshness = evaluateSnapshotFreshness(
      row.fetched_at,
      row.expires_at,
      nowMs,
      maxStaleSeconds
    )

    if (freshness === 'fresh') {
      return {
        status: 'fresh',
        payload: row.payload as T,
        fetchedAt: row.fetched_at,
      }
    }

    if (freshness === 'stale' && options?.allowStale) {
      return {
        status: 'stale',
        payload: row.payload as T,
        fetchedAt: row.fetched_at,
      }
    }

    return null
  } catch {
    return null
  }
}

export async function writeProfileSnapshot<T>(
  key: string,
  kind: SnapshotKind,
  payload: T,
  ttlSeconds: number
): Promise<boolean> {
  const normalizedKey = normalizeCacheKey(key)
  if (
    !normalizedKey ||
    !VALID_KINDS.has(kind) ||
    payload === undefined ||
    payload === null ||
    !Number.isFinite(ttlSeconds) ||
    ttlSeconds <= 0
  ) {
    return false
  }

  const supabase = getServiceClient()
  if (!supabase) return false
  try {
    const nowMs = Date.now()
    const fetchedAt = new Date(nowMs).toISOString()
    const expiresAt = new Date(nowMs + Math.floor(ttlSeconds * 1000)).toISOString()

    const { error } = await supabase
      .from(SNAPSHOT_TABLE)
      .upsert(
        {
          cache_key: normalizedKey,
          kind,
          payload,
          fetched_at: fetchedAt,
          expires_at: expiresAt,
        },
        { onConflict: 'cache_key' }
      )

    if (error) {
      if (isMissingSnapshotTableError(error)) return false
      return false
    }

    // Opportunistically prune rows past the 7-day stale window at most once per 10 minutes
    // so expired snapshots release Supabase Free storage automatically.
    if (nowMs - lastPruneAtMs >= PRUNE_INTERVAL_MS) {
      lastPruneAtMs = nowMs
      const pruneBeforeIso = new Date(nowMs - DEFAULT_MAX_STALE_SECONDS * 1000).toISOString()
      void supabase
        .from(SNAPSHOT_TABLE)
        .delete()
        .lt('expires_at', pruneBeforeIso)
        .then(
          () => undefined,
          () => undefined
        )
    }

    return true
  } catch {
    return false
  }
}
