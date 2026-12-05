import assert from 'assert'
import {
  MAX_LEADERBOARD_ROWS,
  LEADERBOARD_WRITE_TTL_MS,
  MAX_PERSISTED_CACHE_ENTRIES,
  clampLeaderboardLimit,
  shouldPersistLeaderboardRow,
  markLeaderboardRowPersisted,
  _resetLeaderboardThrottleForTests,
} from '../app/lib/leaderboardThrottle'

console.log('Testing leaderboard throttle...')

// 1. Limit clamping
assert.strictEqual(MAX_LEADERBOARD_ROWS, 100)
assert.strictEqual(clampLeaderboardLimit(), 100)
assert.strictEqual(clampLeaderboardLimit(undefined), 100)
assert.strictEqual(clampLeaderboardLimit(NaN), 100)
assert.strictEqual(clampLeaderboardLimit(Infinity), 100)
assert.strictEqual(clampLeaderboardLimit(-Infinity), 1)
assert.strictEqual(clampLeaderboardLimit(-50), 1)
assert.strictEqual(clampLeaderboardLimit(0), 1)
assert.strictEqual(clampLeaderboardLimit(0.5), 1)
assert.strictEqual(clampLeaderboardLimit(1), 1)
assert.strictEqual(clampLeaderboardLimit(25), 25)
assert.strictEqual(clampLeaderboardLimit(42.9), 42)
assert.strictEqual(clampLeaderboardLimit(100), 100)
assert.strictEqual(clampLeaderboardLimit(101), 100)
assert.strictEqual(clampLeaderboardLimit(5000), 100)
console.log('  ✓ clampLeaderboardLimit bounds, defaults, floats, NaN, and negatives')

// 2. Deduplication within 6h TTL (case-insensitive login)
_resetLeaderboardThrottleForTests()
const t0 = 1_700_000_000_000
assert.strictEqual(shouldPersistLeaderboardRow('Octocat', 82, 'fp-abc', t0), true)
markLeaderboardRowPersisted('Octocat', 82, 'fp-abc', t0)

assert.strictEqual(shouldPersistLeaderboardRow('Octocat', 82, 'fp-abc', t0 + 1000), false)
assert.strictEqual(shouldPersistLeaderboardRow('octocat', 82, 'fp-abc', t0 + LEADERBOARD_WRITE_TTL_MS - 1), false)
assert.strictEqual(shouldPersistLeaderboardRow('  OCTOCAT  ', 82, 'fp-abc', t0 + 60_000), false)
assert.strictEqual(shouldPersistLeaderboardRow('', 82, 'fp-abc', t0), false)
assert.strictEqual(shouldPersistLeaderboardRow('   ', 82, 'fp-abc', t0), false)
console.log('  ✓ deduplication within 6h TTL and login normalization')

// 3. Re-persisting when score or fingerprint changes
assert.strictEqual(shouldPersistLeaderboardRow('octocat', 83, 'fp-abc', t0 + 1000), true)
assert.strictEqual(shouldPersistLeaderboardRow('octocat', 82, 'fp-def', t0 + 1000), true)
markLeaderboardRowPersisted('octocat', 83, 'fp-def', t0 + 2000)
assert.strictEqual(shouldPersistLeaderboardRow('octocat', 83, 'fp-def', t0 + 3000), false)
assert.strictEqual(shouldPersistLeaderboardRow('octocat', 82, 'fp-abc', t0 + 3000), true)
console.log('  ✓ re-persists when score or fingerprint changes')

// 4. Re-persisting after 6h TTL expires
_resetLeaderboardThrottleForTests()
markLeaderboardRowPersisted('alice', 55, 'fp-1', t0)
assert.strictEqual(shouldPersistLeaderboardRow('alice', 55, 'fp-1', t0 + LEADERBOARD_WRITE_TTL_MS - 1), false)
assert.strictEqual(shouldPersistLeaderboardRow('alice', 55, 'fp-1', t0 + LEADERBOARD_WRITE_TTL_MS), true)
assert.strictEqual(shouldPersistLeaderboardRow('alice', 55, 'fp-1', t0 + LEADERBOARD_WRITE_TTL_MS + 60_000), true)
console.log('  ✓ re-persists after 6h TTL expiry')

// 5. Bounded map eviction at 2,000 entries
_resetLeaderboardThrottleForTests()
assert.strictEqual(MAX_PERSISTED_CACHE_ENTRIES, 2000)
for (let i = 0; i < MAX_PERSISTED_CACHE_ENTRIES; i++) {
  markLeaderboardRowPersisted(`user-${i}`, i, `fp-${i}`, t0 + i)
}
// All 2,000 entries are present and deduplicated
assert.strictEqual(shouldPersistLeaderboardRow('user-0', 0, 'fp-0', t0 + 3000), false)
assert.strictEqual(shouldPersistLeaderboardRow('user-1999', 1999, 'fp-1999', t0 + 3000), false)

// Refresh user-0 so user-1 becomes the oldest entry
markLeaderboardRowPersisted('user-0', 0, 'fp-0', t0 + 3001)
// Insert 2,001st distinct entry -> evicts oldest (user-1)
markLeaderboardRowPersisted('user-overflow', 99, 'fp-overflow', t0 + 3002)

assert.strictEqual(shouldPersistLeaderboardRow('user-1', 1, 'fp-1', t0 + 3003), true)
assert.strictEqual(shouldPersistLeaderboardRow('user-0', 0, 'fp-0', t0 + 3003), false)
assert.strictEqual(shouldPersistLeaderboardRow('user-overflow', 99, 'fp-overflow', t0 + 3003), false)

// Reset clears everything
_resetLeaderboardThrottleForTests()
assert.strictEqual(shouldPersistLeaderboardRow('user-0', 0, 'fp-0', t0 + 3004), true)
assert.strictEqual(shouldPersistLeaderboardRow('user-overflow', 99, 'fp-overflow', t0 + 3004), true)
console.log('  ✓ bounded map eviction at 2,000 entries and reset helper')

console.log('Leaderboard throttle tests passed.')
