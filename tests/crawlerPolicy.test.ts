import assert from 'assert'
import {
  ALLOWED_CRAWL_PATHS,
  BLOCKED_AI_SCRAPERS,
  DISALLOWED_CRAWL_PATHS,
  buildRobotsConfig,
  isBlockedAiScraper,
  isExpensiveCrawlPath,
} from '../app/lib/crawlerPolicy'
import { SITE } from '../app/lib/profileFormat'

console.log('Testing crawler & AI-scraper budget policy...')

// Minimal RFC 9309 longest-match evaluator for verifying robots rules against sample URLs.
function matchesRobotsPattern(target: string, pattern: string): boolean {
  if (!pattern) return false
  const escaped = pattern
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*')
  return new RegExp(`^${escaped}`).test(target)
}

function isUrlAllowedByRule(
  target: string,
  allowList: string | string[] | undefined,
  disallowList: string | string[] | undefined,
): boolean {
  const allows = Array.isArray(allowList) ? allowList : allowList ? [allowList] : []
  const disallows = Array.isArray(disallowList) ? disallowList : disallowList ? [disallowList] : []

  let bestAllow = -1
  for (const pattern of allows) {
    if (matchesRobotsPattern(target, pattern)) {
      bestAllow = Math.max(bestAllow, pattern.length)
    }
  }

  let bestDisallow = -1
  for (const pattern of disallows) {
    if (matchesRobotsPattern(target, pattern)) {
      bestDisallow = Math.max(bestDisallow, pattern.length)
    }
  }

  if (bestAllow === -1 && bestDisallow === -1) return true
  return bestAllow >= bestDisallow
}

// 1. Required AI/SEO scrapers list
const expectedScrapers = [
  'GPTBot',
  'ChatGPT-User',
  'CCBot',
  'Bytespider',
  'ClaudeBot',
  'anthropic-ai',
  'Amazonbot',
  'PerplexityBot',
  'AhrefsBot',
  'SemrushBot',
  'MJ12bot',
]
assert.deepStrictEqual(
  [...BLOCKED_AI_SCRAPERS],
  expectedScrapers,
  'BLOCKED_AI_SCRAPERS must include all required AI/SEO scrapers',
)

// 2. Required disallowed crawl paths
assert.deepStrictEqual(
  [...DISALLOWED_CRAWL_PATHS],
  ['/api/', '/admin/', '/embed/', '/compare?*'],
  'DISALLOWED_CRAWL_PATHS must block /api/, /admin/, /embed/, and /compare?*',
)
console.log('  ✓ scraper blocklist and disallowed crawl path constants match spec')

// 3. buildRobotsConfig structure, sitemap, host, and URL normalization
const config = buildRobotsConfig('https://provn-sol.vercel.app/')
assert.strictEqual(config.sitemap, 'https://provn-sol.vercel.app/sitemap.xml')
assert.strictEqual(config.host, 'https://provn-sol.vercel.app')
assert.ok(Array.isArray(config.rules), 'rules must be an array')

const rules = config.rules as Array<{
  userAgent?: string | string[]
  allow?: string | string[]
  disallow?: string | string[]
}>

// Verify every AI scraper has an explicit disallow: '/' rule
for (const scraper of BLOCKED_AI_SCRAPERS) {
  const rule = rules.find((r) => r.userAgent === scraper)
  assert.ok(rule, `missing robots rule for ${scraper}`)
  assert.strictEqual(rule.disallow, '/', `expected disallow: '/' for ${scraper}`)
  assert.strictEqual(isUrlAllowedByRule('/', rule.allow, rule.disallow), false)
  assert.strictEqual(isUrlAllowedByRule('/gh/torvalds', rule.allow, rule.disallow), false)
  assert.strictEqual(isUrlAllowedByRule('/year-card', rule.allow, rule.disallow), false)
}
console.log('  ✓ all AI/SEO scrapers receive explicit disallow: "/" rules')

// Verify wildcard (*) rule
const wildcardRule = rules.find((r) => r.userAgent === '*')
assert.ok(wildcardRule, 'missing wildcard (*) robots rule')
assert.deepStrictEqual(wildcardRule.allow, [...ALLOWED_CRAWL_PATHS])
assert.deepStrictEqual(wildcardRule.disallow, [...DISALLOWED_CRAWL_PATHS])

// Disallowed paths for *
for (const blockedTarget of [
  '/api/',
  '/api/gh/torvalds',
  '/api/compare-card?a=torvalds&b=gaearon',
  '/admin/',
  '/admin/waitlist',
  '/embed/',
  '/embed/torvalds',
  '/embed/torvalds?theme=dark',
  '/compare?a=torvalds&b=gaearon',
  '/compare?x=1',
]) {
  assert.strictEqual(
    isUrlAllowedByRule(blockedTarget, wildcardRule.allow, wildcardRule.disallow),
    false,
    `expected ${blockedTarget} to be disallowed for *`,
  )
}

// Allowed public paths for *
for (const allowedTarget of [
  '/',
  '/year-card',
  '/gh/torvalds',
  '/gh/gaearon/resume',
  '/compare',
  '/embed',
  '/leaderboard',
  '/pricing',
  '/methodology',
  '/api/gh-badge/torvalds',
]) {
  assert.strictEqual(
    isUrlAllowedByRule(allowedTarget, wildcardRule.allow, wildcardRule.disallow),
    true,
    `expected ${allowedTarget} to remain allowed for *`,
  )
}
console.log('  ✓ wildcard (*) rule blocks /api/, /admin/, /embed/, /compare?* and preserves /, /year-card, /gh/*')

// 4. Safe fallback on invalid or empty siteUrl
const fallbackEmpty = buildRobotsConfig('')
assert.strictEqual(fallbackEmpty.sitemap, `${SITE}/sitemap.xml`)
assert.strictEqual(fallbackEmpty.host, SITE)

const fallbackInvalid = buildRobotsConfig('javascript:alert(1)')
assert.strictEqual(fallbackInvalid.sitemap, `${SITE}/sitemap.xml`)
assert.strictEqual(fallbackInvalid.host, SITE)

const customOrigin = buildRobotsConfig('https://provn.dev/some/path')
assert.strictEqual(customOrigin.sitemap, 'https://provn.dev/sitemap.xml')
assert.strictEqual(customOrigin.host, 'https://provn.dev')
console.log('  ✓ buildRobotsConfig normalizes site URLs and falls back safely')

// 5. isBlockedAiScraper helper
assert.strictEqual(isBlockedAiScraper('Mozilla/5.0 (compatible; GPTBot/1.0; +https://openai.com/gptbot)'), true)
assert.strictEqual(isBlockedAiScraper('Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)'), true)
assert.strictEqual(isBlockedAiScraper('bytespider'), true)
assert.strictEqual(isBlockedAiScraper('PerplexityBot/1.0'), true)
assert.strictEqual(isBlockedAiScraper('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'), false)
assert.strictEqual(isBlockedAiScraper('Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)'), false)
assert.strictEqual(isBlockedAiScraper(''), false)
assert.strictEqual(isBlockedAiScraper(null), false)
assert.strictEqual(isBlockedAiScraper(undefined), false)
console.log('  ✓ isBlockedAiScraper detects scrapers while allowing Googlebot/Bingbot')

// 6. isExpensiveCrawlPath helper
for (const [pathname, search] of [
  ['/api/gh/torvalds', ''],
  ['/api/compare-card', '?a=torvalds&b=gaearon'],
  ['/admin', ''],
  ['/admin/waitlist', ''],
  ['/embed/torvalds', ''],
  ['/embed/torvalds', '?theme=light'],
  ['/compare', '?a=torvalds&b=gaearon'],
  ['/compare?a=torvalds&b=gaearon', ''],
  ['/year-card', '?user=torvalds&year=2025'],
  ['/readme-card', '?u=torvalds&theme=dark'],
  ['/gh/torvalds', '?refresh=1'],
  ['/repo/vercel/next.js', '?force=1'],
  ['/verify', '?id=abc123'],
  ['/', '?refresh=1'],
  ['/leaderboard', '?a=1&b=2&c=3'],
] as const) {
  assert.strictEqual(
    isExpensiveCrawlPath(pathname, search),
    true,
    `expected (${pathname}, ${search}) to be flagged as expensive crawl path`,
  )
}

for (const [pathname, search] of [
  ['/', ''],
  ['/', '?'],
  ['/year-card', ''],
  ['/gh/torvalds', ''],
  ['/gh/torvalds/resume', ''],
  ['/compare', ''],
  ['/embed', ''],
  ['/leaderboard', ''],
  ['/pricing', ''],
  ['/repo/vercel/next.js', ''],
  ['/', '?ref=hn'],
] as const) {
  assert.strictEqual(
    isExpensiveCrawlPath(pathname, search),
    false,
    `expected (${pathname}, ${search}) to be allowed as non-expensive crawl path`,
  )
}
console.log('  ✓ isExpensiveCrawlPath flags dynamic/combinatorial paths and allows canonical public pages')

console.log('Crawler policy tests passed.')
