/**
 * PROVN System Guard — Upstream Circuit Breaker & Zero-Deploy Kill Switches
 *
 * Pure in-memory guard with zero paid external dependencies.
 * Allows instant degradation via Vercel environment variables and protects
 * upstream GitHub API quotas during traffic spikes.
 */

export const MAX_MAINTENANCE_NOTICE_LENGTH = 160
export const DEFAULT_CIRCUIT_OPEN_MS = 60_000
export const MAX_CIRCUIT_OPEN_MS = 10 * 60_000
export const RATE_LIMIT_TRIP_THRESHOLD = 2

export type UpstreamService = 'github-search' | 'github-rest'
export const UPSTREAM_SERVICES: readonly UpstreamService[] = [
  'github-search',
  'github-rest',
] as const

export type CircuitStateName = 'closed' | 'open' | 'half-open'

export interface SystemFlags {
  disableImageGen: boolean
  disablePublicApi: boolean
  disableRepoSpotlight: boolean
  maintenanceNotice: string | null
}

export interface UpstreamAllowance {
  allowed: boolean
  retryAfterSeconds: number
}

export interface CircuitStateSnapshot {
  state: CircuitStateName
  consecutiveRateLimits: number
  openUntil: string | null
  retryAfterSeconds: number
}

export type CircuitStatesSnapshot = Record<UpstreamService, CircuitStateSnapshot>

interface InternalCircuitState {
  state: CircuitStateName
  consecutiveRateLimits: number
  openUntilMs: number | null
}

function createInitialCircuit(): InternalCircuitState {
  return {
    state: 'closed',
    consecutiveRateLimits: 0,
    openUntilMs: null,
  }
}

const circuits: Record<UpstreamService, InternalCircuitState> = {
  'github-search': createInitialCircuit(),
  'github-rest': createInitialCircuit(),
}

function isUpstreamService(value: unknown): value is UpstreamService {
  return value === 'github-search' || value === 'github-rest'
}

function normalizeNowMs(nowMs?: number): number {
  if (typeof nowMs === 'number' && Number.isFinite(nowMs)) {
    return nowMs
  }
  return Date.now()
}

function computeOpenUntilMs(nowMs: number, resetAtEpochMs?: number): number {
  if (
    typeof resetAtEpochMs === 'number' &&
    Number.isFinite(resetAtEpochMs) &&
    resetAtEpochMs > nowMs
  ) {
    const durationMs = Math.min(resetAtEpochMs - nowMs, MAX_CIRCUIT_OPEN_MS)
    return nowMs + durationMs
  }
  return nowMs + DEFAULT_CIRCUIT_OPEN_MS
}

function computeRetryAfterSeconds(openUntilMs: number, nowMs: number): number {
  return Math.max(1, Math.ceil((openUntilMs - nowMs) / 1000))
}

function sanitizeMaintenanceNotice(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (trimmed.length === 0) return null
  return trimmed.slice(0, MAX_MAINTENANCE_NOTICE_LENGTH)
}

export function getSystemFlags(
  env: Record<string, string | undefined> = process.env
): SystemFlags {
  const source = env ?? {}
  return {
    disableImageGen: source.PROVN_DISABLE_IMAGE_GEN === 'true',
    disablePublicApi: source.PROVN_DISABLE_PUBLIC_API === 'true',
    disableRepoSpotlight: source.PROVN_DISABLE_REPO_SPOTLIGHT === 'true',
    maintenanceNotice: sanitizeMaintenanceNotice(source.PROVN_MAINTENANCE_NOTICE),
  }
}

export function canCallUpstream(
  service: UpstreamService,
  nowMs?: number
): UpstreamAllowance {
  if (!isUpstreamService(service)) {
    return { allowed: false, retryAfterSeconds: 0 }
  }

  const now = normalizeNowMs(nowMs)
  const circuit = circuits[service]

  if (circuit.state === 'open' && circuit.openUntilMs !== null) {
    if (now < circuit.openUntilMs) {
      return {
        allowed: false,
        retryAfterSeconds: computeRetryAfterSeconds(circuit.openUntilMs, now),
      }
    }
    circuit.state = 'half-open'
    circuit.openUntilMs = null
  }

  return { allowed: true, retryAfterSeconds: 0 }
}

export function recordUpstreamRateLimit(
  service: UpstreamService,
  resetAtEpochMs?: number,
  nowMs?: number
): void {
  if (!isUpstreamService(service)) {
    return
  }

  const now = normalizeNowMs(nowMs)
  const circuit = circuits[service]

  if (circuit.state === 'open' && circuit.openUntilMs !== null && now >= circuit.openUntilMs) {
    circuit.state = 'half-open'
    circuit.openUntilMs = null
  }

  circuit.consecutiveRateLimits += 1

  const hasExplicitReset =
    typeof resetAtEpochMs === 'number' && Number.isFinite(resetAtEpochMs)

  const shouldTrip =
    hasExplicitReset ||
    circuit.state === 'half-open' ||
    circuit.state === 'open' ||
    circuit.consecutiveRateLimits >= RATE_LIMIT_TRIP_THRESHOLD

  if (shouldTrip) {
    const candidateOpenUntilMs = computeOpenUntilMs(now, resetAtEpochMs)
    const maxAllowedOpenUntilMs = now + MAX_CIRCUIT_OPEN_MS
    const nextOpenUntilMs =
      circuit.state === 'open' && circuit.openUntilMs !== null
        ? Math.min(Math.max(circuit.openUntilMs, candidateOpenUntilMs), maxAllowedOpenUntilMs)
        : candidateOpenUntilMs

    circuit.state = 'open'
    circuit.openUntilMs = nextOpenUntilMs
  }
}

export function recordUpstreamSuccess(service: UpstreamService): void {
  if (!isUpstreamService(service)) {
    return
  }

  const circuit = circuits[service]
  circuit.state = 'closed'
  circuit.consecutiveRateLimits = 0
  circuit.openUntilMs = null
}

function buildSnapshot(circuit: InternalCircuitState, nowMs: number): CircuitStateSnapshot {
  if (circuit.state === 'open' && circuit.openUntilMs !== null) {
    if (nowMs < circuit.openUntilMs) {
      return {
        state: 'open',
        consecutiveRateLimits: circuit.consecutiveRateLimits,
        openUntil: new Date(circuit.openUntilMs).toISOString(),
        retryAfterSeconds: computeRetryAfterSeconds(circuit.openUntilMs, nowMs),
      }
    }
    return {
      state: 'half-open',
      consecutiveRateLimits: circuit.consecutiveRateLimits,
      openUntil: null,
      retryAfterSeconds: 0,
    }
  }

  return {
    state: circuit.state,
    consecutiveRateLimits: circuit.consecutiveRateLimits,
    openUntil: null,
    retryAfterSeconds: 0,
  }
}

export function getCircuitStates(nowMs?: number): CircuitStatesSnapshot {
  const now = normalizeNowMs(nowMs)
  return {
    'github-search': buildSnapshot(circuits['github-search'], now),
    'github-rest': buildSnapshot(circuits['github-rest'], now),
  }
}

export function _resetCircuitsForTests(): void {
  for (const service of UPSTREAM_SERVICES) {
    circuits[service] = createInitialCircuit()
  }
}
