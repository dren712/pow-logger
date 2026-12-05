import assert from 'assert'
import {
  buildProfile,
  type BuilderProfile,
  type GithubMergedPr,
  type GithubRepo,
  type GithubUser,
} from '../app/lib/githubProfile'
import { SITE } from '../app/lib/profileFormat'
import {
  JSON_RESUME_SCHEMA,
  cleanPlainText,
  escapeMarkdown,
  parseResumeFormat,
  resumeFilename,
  safeHttpUrl,
  toJsonResume,
  toMarkdownResume,
} from '../app/lib/resumeExport'

console.log('Testing JSON Resume & Markdown export...')

const fixedNow = new Date('2026-11-22T12:00:00Z')

const fullUser: GithubUser = {
  login: 'octocat',
  id: 583231,
  name: 'The Octocat :rocket:',
  avatar_url: 'https://avatars.githubusercontent.com/u/583231',
  html_url: 'https://github.com/octocat',
  bio: 'Building open-source tools & distributed systems',
  company: '@github',
  location: 'San Francisco, CA',
  blog: 'https://octocat.dev/',
  followers: 1500,
  public_repos: 12,
  created_at: '2018-03-10T00:00:00Z',
}

const fullRepos: GithubRepo[] = [
  {
    name: 'pow-cli',
    full_name: 'octocat/pow-cli',
    html_url: 'https://github.com/octocat/pow-cli',
    description: 'Verifiable `proof-of-work` CLI for [Solana] builders',
    fork: false,
    stargazers_count: 240,
    forks_count: 18,
    language: 'TypeScript',
    pushed_at: '2026-10-15T08:30:00Z',
  },
  {
    name: 'anchor-kit',
    full_name: 'octocat/anchor-kit',
    html_url: 'https://github.com/octocat/anchor-kit',
    description: null,
    fork: false,
    stargazers_count: 42,
    forks_count: 5,
    language: 'Rust',
    pushed_at: null,
  },
]

const fullPrs: GithubMergedPr[] = [
  {
    title: 'Fix [edge case] in <parser> & handle *wildcards*',
    html_url: 'https://github.com/solana-labs/solana/pull/101',
    repository_url: 'https://api.github.com/repos/solana-labs/solana',
    closed_at: '2026-09-04T15:00:00Z',
  },
  {
    title: 'Add devnet verification tests',
    html_url: 'https://github.com/solana-labs/solana/pull/102',
    repository_url: 'https://api.github.com/repos/solana-labs/solana',
    closed_at: '2026-08-19T10:00:00Z',
  },
  {
    title: 'Improve CLI error messages',
    html_url: 'https://github.com/vercel/next.js/pull/55',
    repository_url: 'https://api.github.com/repos/vercel/next.js',
    closed_at: null,
  },
]

const fullProfile = buildProfile(fullUser, fullRepos, fullPrs, 3, fixedNow)

// 1. JSON Resume v1 schema structure & content
const jsonResume = toJsonResume(fullProfile)
assert.strictEqual(jsonResume.$schema, JSON_RESUME_SCHEMA)
assert.strictEqual(jsonResume.basics.name, 'The Octocat')
assert.strictEqual(jsonResume.basics.label, 'Building open-source tools & distributed systems')
assert.strictEqual(jsonResume.basics.image, fullUser.avatar_url)
assert.strictEqual(jsonResume.basics.url, 'https://octocat.dev/')
assert.deepStrictEqual(jsonResume.basics.location, { address: 'San Francisco, CA' })
assert.ok(jsonResume.basics.summary.includes('3 pull requests'))
assert.strictEqual(jsonResume.basics.profiles.length, 2)
assert.deepStrictEqual(jsonResume.basics.profiles[0], {
  network: 'GitHub',
  username: 'octocat',
  url: 'https://github.com/octocat',
})
assert.deepStrictEqual(jsonResume.basics.profiles[1], {
  network: 'PROVN',
  username: 'octocat',
  url: `${SITE}/gh/octocat`,
})

// Projects: 2 external contribution repos + 2 own repos = 4
assert.strictEqual(jsonResume.projects.length, 4)
const solanaProj = jsonResume.projects.find((p) => p.name === 'solana-labs/solana')
assert.ok(solanaProj)
assert.strictEqual(solanaProj.type, 'open-source')
assert.strictEqual(solanaProj.entity, 'solana-labs')
assert.strictEqual(solanaProj.url, 'https://github.com/solana-labs/solana')
assert.strictEqual(solanaProj.endDate, undefined)
assert.strictEqual(solanaProj.highlights.length, 2)
assert.ok(solanaProj.highlights[0].includes('https://github.com/solana-labs/solana/pull/101'))

const ownProj = jsonResume.projects.find((p) => p.name === 'pow-cli')
assert.ok(ownProj)
assert.strictEqual(ownProj.type, 'repository')
assert.strictEqual(ownProj.url, 'https://github.com/octocat/pow-cli')
assert.deepStrictEqual(ownProj.keywords, ['TypeScript'])
assert.strictEqual(ownProj.endDate, undefined)
assert.ok(ownProj.highlights.some((h) => h.includes('240 GitHub stars')))

const noDescRepo = jsonResume.projects.find((p) => p.name === 'anchor-kit')
assert.ok(noDescRepo)
assert.strictEqual(noDescRepo.endDate, undefined)
assert.ok(noDescRepo.description.includes('@octocat'))

// Skills
assert.strictEqual(jsonResume.skills.length, 2)
assert.ok(jsonResume.skills.some((s) => s.name === 'TypeScript' && s.level === 'Familiar'))

// Awards
assert.strictEqual(jsonResume.awards.length, 1)
assert.strictEqual(jsonResume.awards[0].awarder, 'PROVN')
assert.strictEqual(jsonResume.awards[0].date, '2026-11-22')
assert.ok(jsonResume.awards[0].title.includes(fullProfile.tier))
assert.ok(jsonResume.awards[0].title.includes(`${fullProfile.score}/100`))

// Meta & PROVN verification
assert.strictEqual(jsonResume.meta.version, 'v1.0.0')
assert.strictEqual(jsonResume.meta.lastModified, fixedNow.toISOString())
assert.strictEqual(jsonResume.meta.canonical, `${SITE}/api/gh-resume/octocat?format=json`)
assert.strictEqual(jsonResume.meta.provn.verificationUrl, `${SITE}/gh/octocat`)
assert.strictEqual(jsonResume.meta.provn.resumeUrl, `${SITE}/gh/octocat/resume`)
assert.strictEqual(jsonResume.meta.provn.fingerprint, fullProfile.fingerprint)
assert.strictEqual(jsonResume.meta.provn.algorithm, 'SHA-256')
assert.strictEqual(jsonResume.meta.provn.score, fullProfile.score)
assert.strictEqual(jsonResume.meta.provn.githubId, 583231)

// Ensure valid JSON round-trip without undefined values
const roundTripped = JSON.parse(JSON.stringify(jsonResume))
assert.strictEqual(roundTripped.basics.name, 'The Octocat')
console.log('  ✓ toJsonResume conforms to JSON Resume v1 with PROVN verification metadata')

// 2. Markdown resume content, links, and escaping
const md = toMarkdownResume(fullProfile)
assert.ok(md.startsWith('# The Octocat\n'))
assert.ok(md.includes('San Francisco, CA'))
assert.ok(md.includes('[github.com/octocat](https://github.com/octocat)'))
assert.ok(md.includes('[octocat.dev](https://octocat.dev/)'))
assert.ok(md.includes(`**PROVN Score:** ${fullProfile.score}/100`))
assert.ok(md.includes('## Summary'))
assert.ok(md.includes('## Open-Source Contributions'))
assert.ok(md.includes('### [solana-labs/solana](https://github.com/solana-labs/solana) — 2 merged pull requests'))
assert.ok(
  md.includes(
    '- [Fix \\[edge case\\] in &lt;parser&gt; & handle \\*wildcards\\*](https://github.com/solana-labs/solana/pull/101) (Sep 2026)'
  ),
  'PR title brackets, angle brackets, and asterisks must be escaped inside link label'
)
assert.ok(
  md.includes('- [Improve CLI error messages](https://github.com/vercel/next.js/pull/55)\n'),
  'PR without mergedAt omits date suffix cleanly'
)
assert.ok(md.includes('## Projects'))
assert.ok(md.includes('- **[pow-cli](https://github.com/octocat/pow-cli)**'))
assert.ok(md.includes('## Skills & Languages'))
assert.ok(md.includes('TypeScript (1 repo)'))
assert.ok(md.includes('## Verification'))
assert.ok(md.includes(`SHA-256: \`${fullProfile.fingerprint}\``))
assert.ok(md.includes(`Verify live at [provn-sol.vercel.app/gh/octocat](${SITE}/gh/octocat).`))
console.log('  ✓ toMarkdownResume renders ATS-clean Markdown with clickable links and escaping')

// 3. Missing optional fields & empty collections
const minimalUser: GithubUser = {
  login: 'minimal-dev',
  id: 99,
  name: null,
  avatar_url: 'https://avatars.githubusercontent.com/u/99',
  html_url: 'https://github.com/minimal-dev',
  bio: null,
  company: null,
  location: null,
  blog: null,
  followers: 0,
  public_repos: 0,
  created_at: '2025-01-01T00:00:00Z',
}
const minimalProfile = buildProfile(minimalUser, [], [], 0, fixedNow)

const minJson = toJsonResume(minimalProfile)
assert.strictEqual(minJson.basics.name, 'minimal-dev')
assert.strictEqual(minJson.basics.url, `${SITE}/gh/minimal-dev`)
assert.strictEqual('location' in minJson.basics, false, 'location omitted when null')
assert.deepStrictEqual(minJson.projects, [])
assert.deepStrictEqual(minJson.skills, [])
assert.strictEqual(minJson.awards.length, 1)

const minMd = toMarkdownResume(minimalProfile)
assert.ok(minMd.startsWith('# minimal-dev\n'))
assert.strictEqual(minMd.includes('## Open-Source Contributions'), false, 'empty contributions section omitted')
assert.strictEqual(minMd.includes('## Projects'), false, 'empty projects section omitted')
assert.strictEqual(minMd.includes('## Skills & Languages'), false, 'empty skills section omitted')
assert.strictEqual(minMd.includes('null'), false, 'no literal null text leaked')
assert.strictEqual(minMd.includes('undefined'), false, 'no literal undefined text leaked')
console.log('  ✓ missing optional fields and empty sections handled cleanly')

// 4. Escaping & security edge cases (XSS, parentheses in URLs, javascript: URLs, newlines)
assert.strictEqual(safeHttpUrl('javascript:alert(1)'), null)
assert.strictEqual(safeHttpUrl('data:text/html,<h1>hi</h1>'), null)
assert.strictEqual(
  safeHttpUrl('https://en.wikipedia.org/wiki/Rust_(programming_language)'),
  'https://en.wikipedia.org/wiki/Rust_%28programming_language%29'
)
assert.strictEqual(
  escapeMarkdown('<script>alert("x")</script>\nline2 [click](https://evil.example)'),
  '&lt;script&gt;alert("x")&lt;/script&gt; line2 \\[click\\](https://evil.example)'
)
assert.strictEqual(cleanPlainText('  :fire: Hello\n\tworld  '), 'Hello world')

const hostileProfile: BuilderProfile = {
  ...minimalProfile,
  name: 'Alice <img src=x onerror=alert(1)>',
  bio: 'Line1\nLine2 [injected](https://evil.example)',
  website: 'javascript:alert(1)',
  contributionsCapped: true,
  contributions: [
    {
      repo: 'org/repo',
      repoUrl: 'https://github.com/org/repo',
      mergedPrs: 1,
      latest: [
        {
          title: 'Fix ](https://evil.example) injection',
          url: 'https://github.com/org/repo/pull/1',
          mergedAt: '2026-06-01T00:00:00Z',
        },
      ],
    },
  ],
}
const hostileMd = toMarkdownResume(hostileProfile)
assert.strictEqual(hostileMd.includes('javascript:'), false, 'javascript: URLs must never appear in Markdown')
assert.strictEqual(hostileMd.includes('<img'), false, 'raw HTML tags must be escaped')
assert.ok(hostileMd.includes('\\](https://evil.example)'), 'link-breakout attempt must be escaped')
assert.ok(hostileMd.includes('Additional merged pull requests are listed at'), 'capped contributions note shown')

const hostileJson = toJsonResume(hostileProfile)
assert.strictEqual(hostileJson.basics.url, `${SITE}/gh/minimal-dev`, 'unsafe website falls back to profile URL')
assert.strictEqual(hostileJson.meta.provn.contributionsCapped, true)
assert.strictEqual(jsonResume.meta.provn.contributionsCapped, false)
console.log('  ✓ escaping and URL sanitization block Markdown/HTML injection')

// 5. Format parsing & filename sanitization
assert.strictEqual(parseResumeFormat(null), 'json')
assert.strictEqual(parseResumeFormat(''), 'json')
assert.strictEqual(parseResumeFormat('json'), 'json')
assert.strictEqual(parseResumeFormat('JSON'), 'json')
assert.strictEqual(parseResumeFormat('md'), 'md')
assert.strictEqual(parseResumeFormat('markdown'), 'md')
assert.strictEqual(parseResumeFormat('pdf'), null)
assert.strictEqual(parseResumeFormat('xml'), null)

assert.strictEqual(resumeFilename('OctoCat', 'json'), 'octocat-provn-resume.json')
assert.strictEqual(resumeFilename('octo-dev', 'md'), 'octo-dev-provn-resume.md')
assert.strictEqual(resumeFilename('../evil"\r\n', 'json'), 'evil-provn-resume.json')
console.log('  ✓ format parsing and Content-Disposition filename sanitization')

console.log('JSON Resume & Markdown export tests passed.')
