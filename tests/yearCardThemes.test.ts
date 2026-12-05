import assert from 'assert'
import {
  DEFAULT_YEAR_CARD_THEME,
  YEAR_CARD_THEMES,
  YEAR_CARD_THEME_IDS,
  buildYearCardLinkedInPost,
  buildYearCardSharePosts,
  buildYearCardXPost,
  getYearCardTheme,
  parseYearCardTheme,
} from '../app/lib/yearCardThemes'

console.log('Testing 2026 Year Card themes and share post builder...')

// 1. Theme parsing & validation
assert.deepStrictEqual([...YEAR_CARD_THEME_IDS], ['emerald', 'gold', 'light'])
assert.strictEqual(DEFAULT_YEAR_CARD_THEME, 'emerald')
assert.strictEqual(parseYearCardTheme('emerald'), 'emerald')
assert.strictEqual(parseYearCardTheme('gold'), 'gold')
assert.strictEqual(parseYearCardTheme('light'), 'light')
assert.strictEqual(parseYearCardTheme('  GOLD  '), 'gold')
assert.strictEqual(parseYearCardTheme('LiGhT'), 'light')
assert.strictEqual(parseYearCardTheme(['gold', 'light']), 'gold')
assert.strictEqual(parseYearCardTheme(null), 'emerald')
assert.strictEqual(parseYearCardTheme(undefined), 'emerald')
assert.strictEqual(parseYearCardTheme(''), 'emerald')
assert.strictEqual(parseYearCardTheme('dark'), 'emerald')
assert.strictEqual(parseYearCardTheme('<script>alert(1)</script>'), 'emerald')
assert.strictEqual(parseYearCardTheme('../etc/passwd'), 'emerald')
console.log('  ✓ parseYearCardTheme validates allowlist and falls back safely to emerald')

// 2. Theme palette integrity
for (const id of YEAR_CARD_THEME_IDS) {
  const theme = YEAR_CARD_THEMES[id]
  assert.strictEqual(theme.id, id)
  assert.ok(theme.label.length > 0)
  assert.ok(theme.bg.startsWith('#'))
  assert.ok(theme.accent.startsWith('#'))
  assert.ok(theme.text.startsWith('#'))
  assert.strictEqual(getYearCardTheme(id), theme)
}
assert.strictEqual(getYearCardTheme('unknown'), YEAR_CARD_THEMES.emerald)
assert.notStrictEqual(YEAR_CARD_THEMES.emerald.bg, YEAR_CARD_THEMES.light.bg)
assert.notStrictEqual(YEAR_CARD_THEMES.emerald.accent, YEAR_CARD_THEMES.gold.accent)
console.log('  ✓ all 3 theme palettes (emerald, gold, light) are distinct and complete')

// 3. Share post builder with real 2026 stats
const sample = {
  username: '@torvalds',
  year: 2026,
  total: 142,
  repos: 19,
  capped: false,
  tier: 'Veteran',
  bestMonth: { month: 10, mergedPrs: 28 },
  languages: [
    { name: 'C', repos: 10 },
    { name: 'TypeScript', repos: 5 },
    { name: 'Rust', repos: 4 },
  ],
}

const posts = buildYearCardSharePosts(sample)
assert.strictEqual(posts.x, buildYearCardXPost(sample))
assert.strictEqual(posts.linkedin, buildYearCardLinkedInPost(sample))

assert.ok(posts.x.includes('142 merged PRs'), 'X post should include merged PR count')
assert.ok(posts.x.includes('19 repos'), 'X post should include repo count')
assert.ok(posts.x.includes('October'), 'X post should include best month name')
assert.ok(posts.x.includes('C, TypeScript, Rust'), 'X post should include top languages')
assert.ok(posts.x.includes('Veteran tier'), 'X post should include tier')
assert.ok(
  posts.x.includes('https://provn-sol.vercel.app/gh/torvalds/2026'),
  'X post should include sanitized card URL'
)
assert.ok(posts.x.length <= 280, `X post should stay <= 280 chars, got ${posts.x.length}`)

assert.ok(posts.linkedin.includes('@torvalds'), 'LinkedIn post should include handle without double @@')
assert.ok(!posts.linkedin.includes('@@torvalds'), 'LinkedIn post must not double-prefix @')
assert.ok(posts.linkedin.includes('142 public merged PRs in 2026'))
assert.ok(posts.linkedin.includes('19 public repositories shipped to'))
assert.ok(posts.linkedin.includes('Peak month: October (28 merged PRs)'))
assert.ok(posts.linkedin.includes('Primary languages: C, TypeScript, Rust'))
assert.ok(posts.linkedin.includes('Year tier: Veteran'))
console.log('  ✓ X and LinkedIn share posts include real 2026 stats and stay formatted cleanly')

// 4. Edge cases: zero merges, capped stats, topRepo, and long inputs
const emptyX = buildYearCardXPost({ username: 'newdev', total: 0, repos: 0 })
assert.ok(emptyX.includes('@newdev'))
assert.ok(emptyX.includes('https://provn-sol.vercel.app/gh/newdev/2026'))
assert.ok(emptyX.length <= 280)

const emptyLinkedIn = buildYearCardLinkedInPost({ username: 'newdev', total: 0, repos: 0 })
assert.ok(emptyLinkedIn.includes('@newdev'))
assert.ok(emptyLinkedIn.includes('https://provn-sol.vercel.app/gh/newdev/2026'))

const cappedWithTopRepo = buildYearCardXPost({
  username: 'very-long-builder-username-example-2026',
  year: 2026,
  total: 1250,
  repos: 84,
  capped: true,
  topRepo: 'organization-name/very-long-repository-name-for-testing',
  tier: 'Legend',
  languages: [
    { name: 'TypeScript' },
    { name: 'Rust' },
    { name: 'Solidity' },
  ],
})
assert.ok(cappedWithTopRepo.includes('1,250 merged PRs'))
assert.ok(cappedWithTopRepo.includes('84+ repos'))
assert.ok(cappedWithTopRepo.length <= 280, `Long X post should clamp <= 280 chars, got ${cappedWithTopRepo.length}`)
console.log('  ✓ edge cases (0 PRs, capped 1000+ PRs, long repo/handle) handled cleanly')

console.log('Year card theme tests passed.')
