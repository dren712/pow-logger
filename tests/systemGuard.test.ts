import assert from 'assert'
import {
  getSystemFlags,
  canCallUpstream,
  recordUpstreamRateLimit,
  recordUpstreamSuccess,
  getCircuitStates,
  _resetCircuitsForTests,
  MAX_MAINTENANCE_NOTICE_LENGTH,
  DEFAULT_CIRCUIT_OPEN_MS,
  MAX_CIRCUIT_OPEN_MS,
} from '../app/lib/systemGuard'

console.log('Testing system guard (kill switches & circuit breaker)...')

// 1. Kill-switch env flags — defaults when unset
const defaultFlags = getSystemFlags({})
assert.strictEqual(defaultFlags.disableImageGen, false)
assert.strictEqual(defaultFlags.disablePublicApi, false)
assert.strictEqual(defaultFlags.disableRepoSpotlight, false)
assert.strictEqual(defaultFlags.maintenanceNotice, null)
console.log('  ✓ kill-switch defaults are all disabled with null notice')

// 2. Kill-switch env flags — strict 'true' matching
const nonTrueFlags = getSystemFlags({
  PROVN_DISABLE_IMAGE_GEN: '1',
  PROVN_DISABLE_PUBLIC_API: 'TRUE',
  PROVN_DISABLE_REPO_SPOTLIGHT: 'yes',
  PROVN_MAINTENANCE_NOTICE: '   ',
})
assert.strictEqual(nonTrueFlags.disableImageGen, false)
assert.strictEqual(nonTrueFlags.disablePublicApi, false)
assert.strictEqual(nonTrueFlags.disableRepoSpotlight, false)
assert.strictEqual(nonTrueFlags.maintenanceNotice, null)
console.log('  ✓ kill-switch flags require exact "true" and blank notice resolves to null')

// 3. Kill-switch env flags — enabled + trimmed + max 160 chars notice
const longNotice = `  ${'A'.repeat(200)}  `
const activeFlags = getSystemFlags({
  PROVN_DISABLE_IMAGE_GEN: 'true',
  PROVN_DISABLE_PUBLIC_API: 'true',
  PROVN_DISABLE_REPO_SPOTLIGHT: 'true',
  PROVN_MAINTENANCE_NOTICE: longNotice,
})
assert.strictEqual(activeFlags.disableImageGen, true)
assert.strictEqual(activeFlags.disablePublicApi, true)
assert.strictEqual(activeFlags.disableRepoSpotlight, true)
assert.strictEqual(activeFlags.maintenanceNotice, 'A'.repeat(MAX_MAINTENANCE_NOTICE_LENGTH))
assert.strictEqual(activeFlags.maintenanceNotice?.length, 160)

const shortNoticeFlags = getSystemFlags({
  PROVN_MAINTENANCE_NOTICE: '  Scheduled maintenance at 02:00 UTC  ',
})
assert.strictEqual(shortNoticeFlags.maintenanceNotice, 'Scheduled maintenance at 02:00 UTC')
console.log('  ✓ kill-switch flags enable cleanly and trim/cap maintenanceNotice at 160 chars')

// 4. Circuit breaker — initial closed state
_resetCircuitsForTests()
const t0 = 1_700_000_000_000

assert.deepStrictEqual(canCallUpstream('github-search', t0), {
  allowed: true,
  retryAfterSeconds: 0,
})
assert.deepStrictEqual(canCallUpstream('github-rest', t0), {
  allowed: true,
  retryAfterSeconds: 0,
})
const initialSnapshot = getCircuitStates(t0)
assert.deepStrictEqual(initialSnapshot['github-search'], {
  state: 'closed',
  consecutiveRateLimits: 0,
  openUntil: null,
  retryAfterSeconds: 0,
})
assert.deepStrictEqual(initialSnapshot['github-rest'], {
  state: 'closed',
  consecutiveRateLimits: 0,
  openUntil: null,
  retryAfterSeconds: 0,
})
console.log('  ✓ circuits start closed with zero retryAfterSeconds')

// 5. Circuit breaker — trips open after 2 consecutive rate limits (default 60s window)
recordUpstreamRateLimit('github-search', undefined, t0)
assert.deepStrictEqual(canCallUpstream('github-search', t0), {
  allowed: true,
  retryAfterSeconds: 0,
})
assert.strictEqual(getCircuitStates(t0)['github-search'].state, 'closed')
assert.strictEqual(getCircuitStates(t0)['github-search'].consecutiveRateLimits, 1)

recordUpstreamRateLimit('github-search', undefined, t0 + 5_000)
const openCheck = canCallUpstream('github-search', t0 + 5_000)
assert.strictEqual(openCheck.allowed, false)
assert.strictEqual(openCheck.retryAfterSeconds, DEFAULT_CIRCUIT_OPEN_MS / 1000)

// Other service remains isolated and closed
assert.deepStrictEqual(canCallUpstream('github-rest', t0 + 5_000), {
  allowed: true,
  retryAfterSeconds: 0,
})

const midOpenSnapshot = getCircuitStates(t0 + 25_000)
assert.strictEqual(midOpenSnapshot['github-search'].state, 'open')
assert.strictEqual(midOpenSnapshot['github-search'].consecutiveRateLimits, 2)
assert.strictEqual(midOpenSnapshot['github-search'].retryAfterSeconds, 40)
assert.strictEqual(
  midOpenSnapshot['github-search'].openUntil,
  new Date(t0 + 5_000 + DEFAULT_CIRCUIT_OPEN_MS).toISOString()
)
assert.strictEqual(midOpenSnapshot['github-rest'].state, 'closed')
console.log('  ✓ trips open for 60s after 2 consecutive rate-limit hits without affecting other service')

// 6. Circuit breaker — half-open after cooldown, then closes on success
const afterCooldown = t0 + 5_000 + DEFAULT_CIRCUIT_OPEN_MS
const halfOpenSnapshot = getCircuitStates(afterCooldown)
assert.strictEqual(halfOpenSnapshot['github-search'].state, 'half-open')
assert.strictEqual(halfOpenSnapshot['github-search'].retryAfterSeconds, 0)
assert.strictEqual(halfOpenSnapshot['github-search'].openUntil, null)

const probeCheck = canCallUpstream('github-search', afterCooldown)
assert.deepStrictEqual(probeCheck, { allowed: true, retryAfterSeconds: 0 })

recordUpstreamSuccess('github-search')
const closedAgain = getCircuitStates(afterCooldown + 1_000)
assert.deepStrictEqual(closedAgain['github-search'], {
  state: 'closed',
  consecutiveRateLimits: 0,
  openUntil: null,
  retryAfterSeconds: 0,
})
console.log('  ✓ transitions open -> half-open after cooldown -> closed on success')

// 7. Circuit breaker — half-open re-opens immediately on rate-limit hit
_resetCircuitsForTests()
recordUpstreamRateLimit('github-rest', t0 + 15_000, t0)
assert.strictEqual(canCallUpstream('github-rest', t0 + 10_000).allowed, false)
assert.strictEqual(canCallUpstream('github-rest', t0 + 10_000).retryAfterSeconds, 5)

// Cooldown expires -> half-open -> probe allowed
assert.deepStrictEqual(canCallUpstream('github-rest', t0 + 15_000), {
  allowed: true,
  retryAfterSeconds: 0,
})
assert.strictEqual(getCircuitStates(t0 + 15_000)['github-rest'].state, 'half-open')

// Single rate-limit hit while half-open re-opens immediately
recordUpstreamRateLimit('github-rest', undefined, t0 + 16_000)
assert.strictEqual(canCallUpstream('github-rest', t0 + 16_000).allowed, false)
assert.strictEqual(canCallUpstream('github-rest', t0 + 16_000).retryAfterSeconds, 60)
assert.strictEqual(getCircuitStates(t0 + 16_000)['github-rest'].state, 'open')
console.log('  ✓ explicit reset trips immediately and half-open re-opens on single hit')

// 8. Reset capping — explicit resetAtEpochMs > 10 min is capped at 10 min
_resetCircuitsForTests()
const oneHourLater = t0 + 60 * 60 * 1000
recordUpstreamRateLimit('github-search', oneHourLater, t0)
const cappedCheck = canCallUpstream('github-search', t0)
assert.strictEqual(cappedCheck.allowed, false)
assert.strictEqual(cappedCheck.retryAfterSeconds, MAX_CIRCUIT_OPEN_MS / 1000)
assert.strictEqual(
  getCircuitStates(t0)['github-search'].openUntil,
  new Date(t0 + MAX_CIRCUIT_OPEN_MS).toISOString()
)

// Past resetAtEpochMs falls back to default 60s window
_resetCircuitsForTests()
recordUpstreamRateLimit('github-rest', t0 - 10_000, t0)
const pastResetCheck = canCallUpstream('github-rest', t0)
assert.strictEqual(pastResetCheck.allowed, false)
assert.strictEqual(pastResetCheck.retryAfterSeconds, DEFAULT_CIRCUIT_OPEN_MS / 1000)
console.log('  ✓ caps reset window at 10 minutes and falls back to 60s for past timestamps')

// 9. Success resets consecutive rate-limit counter before trip threshold
_resetCircuitsForTests()
recordUpstreamRateLimit('github-search', undefined, t0)
assert.strictEqual(getCircuitStates(t0)['github-search'].consecutiveRateLimits, 1)
recordUpstreamSuccess('github-search')
assert.strictEqual(getCircuitStates(t0)['github-search'].consecutiveRateLimits, 0)
recordUpstreamRateLimit('github-search', undefined, t0 + 1_000)
assert.strictEqual(getCircuitStates(t0 + 1_000)['github-search'].state, 'closed')
assert.strictEqual(getCircuitStates(t0 + 1_000)['github-search'].consecutiveRateLimits, 1)
console.log('  ✓ recordUpstreamSuccess resets consecutive count before threshold')

// 10. Status snapshot is safe and contains no secrets
_resetCircuitsForTests()
const safeSnapshot = getCircuitStates(t0)
const serialized = JSON.stringify(safeSnapshot)
assert.strictEqual(serialized.includes('GITHUB_TOKEN'), false)
assert.strictEqual(serialized.includes('SUPABASE'), false)
assert.strictEqual(serialized.includes('SECRET'), false)
assert.deepStrictEqual(Object.keys(safeSnapshot).sort(), ['github-rest', 'github-search'])
console.log('  ✓ status snapshot contains only safe service fields')

console.log('System guard tests passed.')
