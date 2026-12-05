import assert from 'assert'
import type { BuilderProfile } from '../app/lib/githubProfile'
import {
  buildCompareMatchup,
  formatBuilderDisplayName,
  formatCompareCount,
  isSafeAvatarUrl,
  parseCompareParams,
  pickMetricWinner,
  sanitizeCompareLogin,
  truncateDisplayText,
} from '../app/lib/compareCard'

function makeProfile(overrides: Partial<BuilderProfile> = {}): BuilderProfile {
  return {
    login: 'alice',
    githubId: 1,
    name: 'Alice Builder',
    avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4',
    githubUrl: 'https://github.com/alice',
    bio: null,
    company: null,
    location: null,
    website: null,
    followers: 120,
    memberSince: '2020-01-01T00:00:00Z',
    stats: {
      ownRepos: 20,
      stars: 1450,
      forks: 120,
      mergedExternalPrs: 84,
      externalRepos: 18,
      accountYears: 6.5,
    },
    languages: [{ name: 'TypeScript', repos: 12 }],
    topRepos: [],
    contributions: [],
    contributionsCapped: false,
    score: 74,
    tier: 'Veteran',
    fingerprint: 'abc123',
    generatedAt: '2026-12-05T00:00:00Z',
    ...overrides,
  }
}

console.log('Testing compare OG card helpers...')

// 1. Sanitization and parameter parsing
assert.strictEqual(sanitizeCompareLogin('  @@torvalds  '), 'torvalds')
assert.strictEqual(sanitizeCompareLogin(null), '')
assert.strictEqual(sanitizeCompareLogin(undefined), '')

const valid = parseCompareParams('@torvalds', '  gaearon ')
assert.deepStrictEqual(valid, { ok: true, a: 'torvalds', b: 'gaearon' })

assert.deepStrictEqual(parseCompareParams(null, null), {
  ok: false,
  reason: 'missing',
  a: '',
  b: '',
})
assert.deepStrictEqual(parseCompareParams('torvalds', ''), {
  ok: false,
  reason: 'missing',
  a: 'torvalds',
  b: '',
})
assert.deepStrictEqual(parseCompareParams('Torvalds', '@torvalds'), {
  ok: false,
  reason: 'same',
  a: 'Torvalds',
  b: 'torvalds',
})

for (const bad of [
  '<script>alert(1)</script>',
  '../etc/passwd',
  'bad--handle',
  '-leading',
  'trailing-',
  'a'.repeat(40),
  'has space',
  'user\x00null',
]) {
  const resA = parseCompareParams(bad, 'torvalds')
  assert.strictEqual(resA.ok, false)
  if (!resA.ok) assert.strictEqual(resA.reason, 'invalid', `Expected invalid for ${bad}`)

  const resSolo = parseCompareParams(bad, '')
  assert.strictEqual(resSolo.ok, false)
  if (!resSolo.ok) assert.strictEqual(resSolo.reason, 'invalid', `Expected invalid solo for ${bad}`)
}
console.log('  ✓ username sanitization and query param validation')

// 2. Metric winner logic and capped lower-bound rules
assert.strictEqual(pickMetricWinner(50, 30), 'a')
assert.strictEqual(pickMetricWinner(30, 50), 'b')
assert.strictEqual(pickMetricWinner(40, 40), 'tie')

// A is capped (true A >= aValue), B is exact
assert.strictEqual(pickMetricWinner(45, 30, true, false), 'a')
assert.strictEqual(pickMetricWinner(30, 30, true, false), 'tie')
assert.strictEqual(pickMetricWinner(20, 50, true, false), 'tie')

// B is capped (true B >= bValue), A is exact
assert.strictEqual(pickMetricWinner(30, 45, false, true), 'b')
assert.strictEqual(pickMetricWinner(30, 30, false, true), 'tie')
assert.strictEqual(pickMetricWinner(50, 20, false, true), 'tie')

// Both capped: never award a win
assert.strictEqual(pickMetricWinner(90, 10, true, true), 'tie')
assert.strictEqual(pickMetricWinner(10, 90, true, true), 'tie')

// Non-finite numbers
assert.strictEqual(pickMetricWinner(NaN, 10), 'tie')
assert.strictEqual(pickMetricWinner(10, Infinity), 'tie')
console.log('  ✓ metric winner calculation and capped lower-bound tie logic')

// 3. Truncation and display formatting
assert.strictEqual(truncateDisplayText('Linus Torvalds', 22), 'Linus Torvalds')
assert.strictEqual(
  truncateDisplayText('A Very Long Developer Display Name', 15),
  'A Very Long De…'
)
assert.strictEqual(truncateDisplayText('Hello\x00\n   World\t!', 20), 'Hello World !')
assert.strictEqual(truncateDisplayText('🚀🔥✨🎉', 3), '🚀🔥…')
assert.strictEqual(truncateDisplayText('abc', 1), '…')
assert.strictEqual(truncateDisplayText('abc', 0), '')
assert.strictEqual(truncateDisplayText(null, 10), '')

assert.strictEqual(
  formatBuilderDisplayName({ name: '   ', login: 'octocat' }),
  'octocat'
)
assert.strictEqual(
  formatBuilderDisplayName({ name: 'The Octocat', login: 'octocat' }, 8),
  'The Oct…'
)

assert.strictEqual(formatCompareCount(950), '950')
assert.strictEqual(formatCompareCount(1460), '1.5k')
assert.strictEqual(formatCompareCount(15200), '15k')
assert.strictEqual(formatCompareCount(1_250_000), '1.3M')
assert.strictEqual(formatCompareCount(42, true), '42+')
assert.strictEqual(formatCompareCount(-5), '0')
assert.strictEqual(formatCompareCount(NaN), '0')
console.log('  ✓ safe truncation and compact count formatting')

// 4. Avatar URL SSRF guard
assert.strictEqual(isSafeAvatarUrl('https://avatars.githubusercontent.com/u/1024025?v=4'), true)
assert.strictEqual(isSafeAvatarUrl('https://github.com/torvalds.png'), true)
assert.strictEqual(isSafeAvatarUrl('http://avatars.githubusercontent.com/u/1024025'), false)
assert.strictEqual(isSafeAvatarUrl('https://evil.example.com/avatar.png'), false)
assert.strictEqual(isSafeAvatarUrl('http://169.254.169.254/latest/meta-data'), false)
assert.strictEqual(isSafeAvatarUrl('not-a-url'), false)
assert.strictEqual(isSafeAvatarUrl(null), false)
console.log('  ✓ avatar URL SSRF protection')

// 5. Full matchup builder
const profileA = makeProfile({
  login: 'alice',
  name: 'Alice',
  score: 82,
  tier: 'Legend',
  contributionsCapped: true,
  stats: {
    ownRepos: 25,
    stars: 3200,
    forks: 300,
    mergedExternalPrs: 1250,
    externalRepos: 22,
    accountYears: 7,
  },
})
const profileB = makeProfile({
  login: 'bob',
  name: 'Bob',
  score: 68,
  tier: 'Veteran',
  contributionsCapped: false,
  stats: {
    ownRepos: 40,
    stars: 500,
    forks: 50,
    mergedExternalPrs: 140,
    externalRepos: 35,
    accountYears: 5,
  },
})

const matchup = buildCompareMatchup(profileA, profileB)
assert.strictEqual(matchup.overallWinner, 'a')
assert.strictEqual(matchup.scoreDiff, 14)
assert.strictEqual(matchup.verdictLabel, '@alice LEADS +14')
assert.strictEqual(matchup.a.externalReposDisplay, '22+')
assert.strictEqual(matchup.b.externalReposDisplay, '35')

const projectsMetric = matchup.metrics.find((m) => m.key === 'externalRepos')
assert.ok(projectsMetric)
// Alice is capped at 22+, Bob has 35 exact -> must be tie (never false win for Bob)
assert.strictEqual(projectsMetric.winner, 'tie')
assert.strictEqual(matchup.aCategoryWins, 2) // mergedExternalPrs + stars
assert.strictEqual(matchup.bCategoryWins, 1) // ownRepos

const tied = buildCompareMatchup(
  makeProfile({ login: 'dev1', score: 70 }),
  makeProfile({ login: 'dev2', score: 70 })
)
assert.strictEqual(tied.overallWinner, 'tie')
assert.strictEqual(tied.scoreDiff, 0)
assert.strictEqual(tied.verdictLabel, 'TIED · 70 — 70')
console.log('  ✓ full matchup aggregation and tie verdicts')

console.log('Compare OG card tests passed.')
