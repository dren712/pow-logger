import assert from 'assert'
import { getTier, scoreProfile } from '../app/lib/githubProfile'
import {
  computeScoreBreakdown,
  getSimulatedTier,
  SCORE_FACTORS,
  simulateScore,
  TIER_THRESHOLDS,
  type SimulatorInput,
} from '../app/components/ScoreSimulator'

console.log('Testing score methodology & simulator parity...')

function toGithubStats(input: SimulatorInput) {
  return {
    ownRepos: input.ownRepos,
    stars: input.stars,
    forks: 0,
    mergedExternalPrs: input.mergedExternalPrs,
    externalRepos: input.externalRepos,
    accountYears: input.accountYears,
  }
}

const ZERO: SimulatorInput = {
  mergedExternalPrs: 0,
  externalRepos: 0,
  stars: 0,
  ownRepos: 0,
  followers: 0,
  accountYears: 0,
}

// 1. Weights sum to 100 and cover all 6 factors
const maxSum = SCORE_FACTORS.reduce((sum, f) => sum + f.maxPoints, 0)
assert.strictEqual(maxSum, 100, 'all factor maxPoints must sum to 100')
assert.strictEqual(SCORE_FACTORS.length, 6, 'all 6 scoring factors must be represented')
console.log('  ✓ factor weights sum to 100')

// 2. Tier parity across every integer score 0..100
for (let s = 0; s <= 100; s++) {
  assert.strictEqual(getSimulatedTier(s), getTier(s), `tier mismatch at score ${s}`)
}
assert.deepStrictEqual(
  TIER_THRESHOLDS.map((t) => [t.name, t.min, t.max]),
  [
    ['Legend', 80, 100],
    ['Veteran', 60, 79],
    ['Shipper', 40, 59],
    ['Builder', 20, 39],
    ['Starter', 0, 19],
  ]
)
console.log('  ✓ tier thresholds match getTier() for 0..100')

// 3. Exact single-factor cap verification against scoreProfile()
const singleFactorCases: Array<{ label: string; input: SimulatorInput; expected: number }> = [
  { label: 'zero profile', input: ZERO, expected: 0 },
  { label: 'mergedExternalPrs at cap (200)', input: { ...ZERO, mergedExternalPrs: 200 }, expected: 35 },
  { label: 'mergedExternalPrs way above cap', input: { ...ZERO, mergedExternalPrs: 100_000 }, expected: 35 },
  { label: 'externalRepos at cap (40)', input: { ...ZERO, externalRepos: 40 }, expected: 15 },
  { label: 'externalRepos way above cap', input: { ...ZERO, externalRepos: 5_000 }, expected: 15 },
  { label: 'stars at cap (5000)', input: { ...ZERO, stars: 5000 }, expected: 25 },
  { label: 'stars way above cap', input: { ...ZERO, stars: 10_000_000 }, expected: 25 },
  { label: 'ownRepos at cap (50)', input: { ...ZERO, ownRepos: 50 }, expected: 10 },
  { label: 'ownRepos way above cap', input: { ...ZERO, ownRepos: 10_000 }, expected: 10 },
  { label: 'followers at cap (2000)', input: { ...ZERO, followers: 2000 }, expected: 10 },
  { label: 'followers way above cap', input: { ...ZERO, followers: 1_000_000 }, expected: 10 },
  { label: 'accountYears at cap (8)', input: { ...ZERO, accountYears: 8 }, expected: 5 },
  { label: 'accountYears above cap (25)', input: { ...ZERO, accountYears: 25 }, expected: 5 },
  {
    label: 'all factors at cap',
    input: {
      mergedExternalPrs: 200,
      externalRepos: 40,
      stars: 5000,
      ownRepos: 50,
      followers: 2000,
      accountYears: 8,
    },
    expected: 100,
  },
]

for (const tc of singleFactorCases) {
  const realScore = scoreProfile(toGithubStats(tc.input), tc.input.followers)
  const simScore = simulateScore(tc.input)
  assert.strictEqual(simScore, tc.expected, `${tc.label}: expected ${tc.expected}, got ${simScore}`)
  assert.strictEqual(simScore, realScore, `${tc.label}: simulator (${simScore}) !== scoreProfile (${realScore})`)
}
console.log('  ✓ single-factor caps and max bounds match scoreProfile()')

// 4. Viral repo with zero external PRs cannot reach Veteran/Legend
const viralNoPrs: SimulatorInput = {
  mergedExternalPrs: 0,
  externalRepos: 0,
  stars: 50_000,
  ownRepos: 4,
  followers: 2_500,
  accountYears: 3,
}
const viralBreakdown = computeScoreBreakdown(viralNoPrs)
assert.strictEqual(
  viralBreakdown.score,
  scoreProfile(toGithubStats(viralNoPrs), viralNoPrs.followers)
)
assert.ok(viralBreakdown.score < 60, `viral repo with 0 PRs should stay below Veteran, got ${viralBreakdown.score}`)
assert.strictEqual(viralBreakdown.factors.find((f) => f.key === 'stars')?.capped, true)
assert.strictEqual(viralBreakdown.factors.find((f) => f.key === 'followers')?.capped, true)
console.log('  ✓ viral repo without external PRs is properly capped')

// 5. Exhaustive grid parity check between simulateScore() and scoreProfile()
const prVals = [0, 1, 5, 25, 100, 200, 500]
const repoVals = [0, 1, 8, 40, 100]
const starVals = [0, 10, 250, 5000, 50_000]
const ownVals = [0, 5, 50]
const followerVals = [0, 100, 2000]
const yearVals = [0, 0.5, 4, 8, 12]

let checked = 0
for (const mergedExternalPrs of prVals) {
  for (const externalRepos of repoVals) {
    for (const stars of starVals) {
      for (const ownRepos of ownVals) {
        for (const followers of followerVals) {
          for (const accountYears of yearVals) {
            const input: SimulatorInput = {
              mergedExternalPrs,
              externalRepos,
              stars,
              ownRepos,
              followers,
              accountYears,
            }
            const real = scoreProfile(toGithubStats(input), followers)
            const sim = simulateScore(input)
            assert.strictEqual(
              sim,
              real,
              `mismatch for ${JSON.stringify(input)}: sim=${sim}, real=${real}`
            )
            checked++
          }
        }
      }
    }
  }
}
console.log(`  ✓ ${checked.toLocaleString('en-US')} grid combinations match scoreProfile() exactly`)

// 6. Breakdown consistency & nextTier calculations
const mid = computeScoreBreakdown({
  mergedExternalPrs: 24,
  externalRepos: 7,
  stars: 140,
  ownRepos: 16,
  followers: 80,
  accountYears: 4,
})
const sumEarned = mid.factors.reduce((acc, f) => acc + f.earned, 0)
assert.ok(Math.abs(sumEarned - mid.total) < 1e-10, 'breakdown factor sum must equal total')
assert.strictEqual(mid.score, Math.round(Math.min(100, mid.total)))
assert.ok(mid.nextTier !== null)
assert.strictEqual(mid.pointsToNextTier, mid.nextTier.min - mid.score)

const legend = computeScoreBreakdown({
  mergedExternalPrs: 200,
  externalRepos: 40,
  stars: 5000,
  ownRepos: 50,
  followers: 2000,
  accountYears: 8,
})
assert.strictEqual(legend.tier, 'Legend')
assert.strictEqual(legend.nextTier, null)
assert.strictEqual(legend.pointsToNextTier, 0)
console.log('  ✓ breakdown totals and next-tier deltas are accurate')

// 7. Defensive handling of negative, NaN, and Infinity values
const hostile: SimulatorInput = {
  mergedExternalPrs: -10,
  externalRepos: Number.NaN,
  stars: Number.POSITIVE_INFINITY,
  ownRepos: Number.NEGATIVE_INFINITY,
  followers: -5,
  accountYears: -2,
}
const hostileBreakdown = computeScoreBreakdown(hostile)
assert.strictEqual(hostileBreakdown.score, 0)
assert.strictEqual(hostileBreakdown.tier, 'Starter')
assert.ok(Number.isFinite(hostileBreakdown.total))
console.log('  ✓ invalid / negative inputs safely clamp to 0')

console.log('Score methodology tests passed.')
