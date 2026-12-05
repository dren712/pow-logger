import assert from 'assert'
import { computePublicStats, TIER_ORDER, type PublicStatsRow } from '../app/lib/publicStats'

console.log('Testing public stats...')

const row = (overrides: Partial<PublicStatsRow> = {}): PublicStatsRow => ({
  score: 50,
  tier: 'Shipper',
  merged_external_prs: 10,
  external_repos: 3,
  stars: 120,
  top_language: 'TypeScript',
  updated_at: '2026-05-01T12:00:00Z',
  ...overrides,
})

// 1. Empty list
const empty = computePublicStats([])
assert.strictEqual(empty.totalBuilders, 0)
assert.strictEqual(empty.totalMergedPrs, 0)
assert.strictEqual(empty.totalExternalRepos, 0)
assert.strictEqual(empty.totalStars, 0)
assert.strictEqual(empty.averageScore, 0)
assert.strictEqual(empty.latestUpdatedAt, null)
assert.deepStrictEqual(empty.topLanguages, [])
assert.deepStrictEqual(
  empty.tiers,
  TIER_ORDER.map((tier) => ({ tier, count: 0, percentage: 0 }))
)
console.log('  ✓ empty list returns zeroes and all tiers initialized')

// 2. Single builder
const single = computePublicStats([
  row({
    score: 88,
    tier: 'Legend',
    merged_external_prs: 64,
    external_repos: 12,
    stars: 4200,
    top_language: 'Rust',
    updated_at: '2026-06-15T08:30:00Z',
  }),
])
assert.strictEqual(single.totalBuilders, 1)
assert.strictEqual(single.totalMergedPrs, 64)
assert.strictEqual(single.totalExternalRepos, 12)
assert.strictEqual(single.totalStars, 4200)
assert.strictEqual(single.averageScore, 88)
assert.strictEqual(single.latestUpdatedAt, '2026-06-15T08:30:00.000Z')
assert.deepStrictEqual(single.topLanguages, [{ language: 'Rust', count: 1, percentage: 100 }])
assert.deepStrictEqual(single.tiers, [
  { tier: 'Legend', count: 1, percentage: 100 },
  { tier: 'Veteran', count: 0, percentage: 0 },
  { tier: 'Shipper', count: 0, percentage: 0 },
  { tier: 'Builder', count: 0, percentage: 0 },
  { tier: 'Starter', count: 0, percentage: 0 },
])
console.log('  ✓ single builder aggregation and 100% shares')

// 3. Multi-builder aggregation, language sorting, and tier counts
const multi = computePublicStats([
  row({ score: 90, tier: 'Legend', merged_external_prs: 100, external_repos: 20, stars: 5000, top_language: 'TypeScript', updated_at: '2026-03-01T00:00:00Z' }),
  row({ score: 70, tier: 'Veteran', merged_external_prs: 40, external_repos: 10, stars: 1000, top_language: 'Rust', updated_at: '2026-08-20T15:00:00Z' }),
  row({ score: 50, tier: 'Shipper', merged_external_prs: 15, external_repos: 5, stars: 300, top_language: 'TypeScript', updated_at: '2026-07-10T00:00:00Z' }),
  row({ score: 30, tier: 'Builder', merged_external_prs: 5, external_repos: 2, stars: 50, top_language: 'Go', updated_at: 'bad-date' }),
  row({ score: 10, tier: 'Starter', merged_external_prs: 0, external_repos: 0, stars: 10, top_language: null, updated_at: null }),
])
assert.strictEqual(multi.totalBuilders, 5)
assert.strictEqual(multi.totalMergedPrs, 160)
assert.strictEqual(multi.totalExternalRepos, 37)
assert.strictEqual(multi.totalStars, 6360)
assert.strictEqual(multi.averageScore, 50)
assert.strictEqual(multi.latestUpdatedAt, '2026-08-20T15:00:00.000Z')
assert.deepStrictEqual(multi.tiers, [
  { tier: 'Legend', count: 1, percentage: 20 },
  { tier: 'Veteran', count: 1, percentage: 20 },
  { tier: 'Shipper', count: 1, percentage: 20 },
  { tier: 'Builder', count: 1, percentage: 20 },
  { tier: 'Starter', count: 1, percentage: 20 },
])
// TypeScript (2), then Go (1) before Rust (1) alphabetically
assert.deepStrictEqual(multi.topLanguages, [
  { language: 'TypeScript', count: 2, percentage: 40 },
  { language: 'Go', count: 1, percentage: 20 },
  { language: 'Rust', count: 1, percentage: 20 },
])
console.log('  ✓ multi-builder aggregation, tier distribution, and deterministic language sorting')

// 4. Sanitization, tier fallback, whitespace trimming, and maxLanguages cap
const edge = computePublicStats(
  [
    row({ score: -5, tier: 'Unknown', merged_external_prs: -10, external_repos: NaN, stars: null, top_language: '  Python  ' }),
    row({ score: 85, tier: null, merged_external_prs: 3.9, external_repos: 2, stars: 7, top_language: '   ' }),
    row({ score: 62, tier: 'Veteran', merged_external_prs: 1, external_repos: 1, stars: 1, top_language: 'Zig' }),
    row({ score: 25, tier: 'Builder', merged_external_prs: 2, external_repos: 1, stars: 2, top_language: 'C' }),
  ],
  2
)
assert.strictEqual(edge.totalBuilders, 4)
assert.strictEqual(edge.totalMergedPrs, 6)
assert.strictEqual(edge.totalExternalRepos, 4)
assert.strictEqual(edge.totalStars, 10)
assert.strictEqual(edge.tiers.find((t) => t.tier === 'Legend')?.count, 1)
assert.strictEqual(edge.tiers.find((t) => t.tier === 'Starter')?.count, 1)
assert.deepStrictEqual(edge.topLanguages, [
  { language: 'C', count: 1, percentage: 25 },
  { language: 'Python', count: 1, percentage: 25 },
])
console.log('  ✓ sanitization, tier fallback, whitespace trimming, and language cap')

console.log('Public stats tests passed.')
