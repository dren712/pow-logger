export const MAX_LEADERBOARD_ROWS = 100
export const LEADERBOARD_WRITE_TTL_MS = 6 * 60 * 60 * 1000
export const MAX_PERSISTED_CACHE_ENTRIES = 2000

interface PersistedLeaderboardEntry {
  score: number
  fingerprint: string
  persistedAt: number
}

const persistedRows = new Map<string, PersistedLeaderboardEntry>()

function normalizeLogin(login: string): string {
  return typeof login === 'string' ? login.trim().toLowerCase() : ''
}

function resolveNow(nowMs?: number): number {
  return typeof nowMs === 'number' && Number.isFinite(nowMs) ? nowMs : Date.now()
}

export function clampLeaderboardLimit(limit?: number): number {
  if (typeof limit !== 'number' || Number.isNaN(limit)) {
    return MAX_LEADERBOARD_ROWS
  }
  if (limit <= 1) return 1
  if (limit >= MAX_LEADERBOARD_ROWS) return MAX_LEADERBOARD_ROWS
  return Math.floor(limit)
}

export function shouldPersistLeaderboardRow(
  login: string,
  score: number,
  fingerprint: string,
  nowMs?: number
): boolean {
  const key = normalizeLogin(login)
  if (!key) return false

  const existing = persistedRows.get(key)
  if (!existing) return true

  const now = resolveNow(nowMs)
  if (now - existing.persistedAt >= LEADERBOARD_WRITE_TTL_MS) {
    persistedRows.delete(key)
    return true
  }

  return existing.score !== score || existing.fingerprint !== fingerprint
}

export function markLeaderboardRowPersisted(
  login: string,
  score: number,
  fingerprint: string,
  nowMs?: number
): void {
  const key = normalizeLogin(login)
  if (!key) return

  const now = resolveNow(nowMs)
  if (persistedRows.has(key)) {
    persistedRows.delete(key)
  }
  persistedRows.set(key, { score, fingerprint, persistedAt: now })

  while (persistedRows.size > MAX_PERSISTED_CACHE_ENTRIES) {
    const oldestKey = persistedRows.keys().next().value
    if (oldestKey === undefined) break
    persistedRows.delete(oldestKey)
  }
}

export function _resetLeaderboardThrottleForTests(): void {
  persistedRows.clear()
}
