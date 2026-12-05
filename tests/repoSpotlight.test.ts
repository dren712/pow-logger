import assert from 'assert'
import {
  buildRepoBadgeMarkdown,
  formatContributors,
  isValidRepoName,
  isValidRepoOwner,
  parseRepoInput,
  safeAvatarUrl,
  type RawGithubContributor,
} from '../app/lib/repoSpotlight'

console.log('Testing Repo Spotlight helpers...')

// 1. Valid owner/repo shorthand & GitHub URLs
assert.deepStrictEqual(parseRepoInput('vercel/next.js'), { owner: 'vercel', name: 'next.js' })
assert.deepStrictEqual(parseRepoInput('  facebook/react  '), { owner: 'facebook', name: 'react' })
assert.deepStrictEqual(parseRepoInput('solana-labs/solana.git'), { owner: 'solana-labs', name: 'solana' })
assert.deepStrictEqual(parseRepoInput('https://github.com/vercel/next.js'), { owner: 'vercel', name: 'next.js' })
assert.deepStrictEqual(parseRepoInput('https://github.com/facebook/react/'), { owner: 'facebook', name: 'react' })
assert.deepStrictEqual(parseRepoInput('http://github.com/solana-labs/solana.git'), { owner: 'solana-labs', name: 'solana' })
assert.deepStrictEqual(parseRepoInput('https://www.github.com/torvalds/linux'), { owner: 'torvalds', name: 'linux' })
assert.deepStrictEqual(parseRepoInput('github.com/dren712/pow-logger'), { owner: 'dren712', name: 'pow-logger' })
console.log('  ✓ parses owner/repo shorthand and GitHub URLs')

// 2. Rejects malformed paths, path traversal, and SSRF inputs
const badInputs = [
  '',
  '   ',
  'vercel',
  'vercel/',
  '/next.js',
  'vercel/next.js/extra',
  '../etc/passwd',
  'vercel/..',
  'vercel/.',
  'vercel/foo..bar',
  'https://evil.com/vercel/next.js',
  'https://github.com.evil.com/vercel/next.js',
  'https://github.com@evil.com/vercel/next.js',
  'https://user:pass@github.com/vercel/next.js',
  'https://github.com:8443/vercel/next.js',
  'http://127.0.0.1/vercel/next.js',
  'http://localhost:3000/vercel/next.js',
  'http://169.254.169.254/latest/meta-data',
  'javascript:alert(1)',
  'file:///etc/passwd',
  '//evil.com/vercel/next.js',
  'https://github.com/vercel/next.js?token=abc',
  'https://github.com/vercel/next.js#readme',
  'https://github.com/vercel/next.js/tree/main',
  'vercel/next.js\\evil',
  '-badowner/repo',
  'bad--owner/repo',
  'owner-/repo',
  'owner/repo with spaces',
  'owner/repo\ninjection',
  `${'a'.repeat(40)}/repo`,
  `owner/${'b'.repeat(101)}`,
]

for (const input of badInputs) {
  assert.strictEqual(parseRepoInput(input), null, `Expected invalid input to be rejected: ${JSON.stringify(input)}`)
}
assert.strictEqual(isValidRepoOwner('dren712'), true)
assert.strictEqual(isValidRepoOwner('-invalid'), false)
assert.strictEqual(isValidRepoName('next.js'), true)
assert.strictEqual(isValidRepoName('..'), false)
assert.strictEqual(isValidRepoName('.'), false)
console.log('  ✓ rejects malformed paths and SSRF inputs')

// 3. Contributor formatting: bot filtering, deduplication, sorting, ranking, limits, safe URLs
const rawContributors: RawGithubContributor[] = [
  { login: 'dependabot[bot]', type: 'Bot', contributions: 500, avatar_url: 'https://avatars.githubusercontent.com/in/29110' },
  { login: 'renovate-bot', type: 'Bot', contributions: 300, avatar_url: 'https://avatars.githubusercontent.com/u/1' },
  { login: 'anon', type: 'Anonymous', contributions: 200 },
  { login: 'zero-user', type: 'User', contributions: 0 },
  { login: 'neg-user', type: 'User', contributions: -5 },
  { login: 'bad/login', type: 'User', contributions: 100 },
  { login: 'charlie', type: 'User', contributions: 50, avatar_url: 'https://avatars.githubusercontent.com/u/3' },
  { login: 'alice', type: 'User', contributions: 100, avatar_url: 'https://avatars.githubusercontent.com/u/1' },
  { login: 'Alice', type: 'User', contributions: 40, avatar_url: 'https://avatars.githubusercontent.com/u/1' },
  { login: 'bob', type: 'User', contributions: 50, avatar_url: 'http://evil.com/xss.png' },
]

const formatted = formatContributors(rawContributors, 12)
assert.strictEqual(formatted.length, 3, 'filters bots, anonymous, invalid, zero/negative, and deduplicates')
assert.deepStrictEqual(
  formatted.map((c) => [c.rank, c.login, c.contributions, c.sharePercent]),
  [
    [1, 'alice', 100, 50],
    [2, 'bob', 50, 25],
    [3, 'charlie', 50, 25],
  ]
)
assert.strictEqual(formatted[0].provnProfilePath, '/gh/alice')
assert.strictEqual(formatted[0].provnResumePath, '/gh/alice/resume')
assert.strictEqual(formatted[0].avatarUrl, 'https://avatars.githubusercontent.com/u/1')
assert.strictEqual(formatted[1].avatarUrl, null, 'strips unsafe non-GitHub/non-HTTPS avatar URLs')

// Limit enforcement (top 12 cap)
const twentyContributors: RawGithubContributor[] = Array.from({ length: 20 }, (_, i) => ({
  login: `dev-${i + 1}`,
  type: 'User',
  contributions: 20 - i,
  avatar_url: `https://avatars.githubusercontent.com/u/${i + 1}`,
}))
const top12 = formatContributors(twentyContributors)
assert.strictEqual(top12.length, 12)
assert.strictEqual(top12[0].login, 'dev-1')
assert.strictEqual(top12[11].login, 'dev-12')
assert.strictEqual(top12[11].rank, 12)
console.log('  ✓ formats, filters, deduplicates, ranks, and caps contributor lists')

// 4. Safe avatar URL helper & Markdown badge builder
assert.strictEqual(safeAvatarUrl('https://avatars.githubusercontent.com/u/42?v=4'), 'https://avatars.githubusercontent.com/u/42?v=4')
assert.strictEqual(safeAvatarUrl('javascript:alert(1)'), null)
assert.strictEqual(safeAvatarUrl('http://avatars.githubusercontent.com/u/42'), null)
assert.strictEqual(safeAvatarUrl('https://evil.example/a.png'), null)

const md = buildRepoBadgeMarkdown('vercel', 'next.js', 'https://provn-sol.vercel.app')
assert.ok(md.startsWith('[![PROVN Verified Contributors]('))
assert.ok(md.endsWith('](https://provn-sol.vercel.app/repo/vercel/next.js)'))
console.log('  ✓ validates avatar URLs and builds README Markdown badge')

console.log('Repo Spotlight tests passed.')
