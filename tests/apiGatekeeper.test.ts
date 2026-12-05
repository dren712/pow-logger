import assert from 'assert'
import {
  GATEKEEPER_POLICIES,
  MAX_GATEKEEPER_ENTRIES,
  extractClientIp,
  isSocialPreviewBot,
  isBlockedBulkScraper,
  gatekeepApiRequest,
  _resetGatekeeperForTests,
  _getGatekeeperStoreSizeForTests,
} from '../app/lib/apiGatekeeper'

console.log('Testing API rate-limit & scraper gatekeeper...')

// 1. IP extraction
{
  const h1 = new Headers({
    'x-real-ip': '203.0.113.10',
    'x-forwarded-for': '198.51.100.1, 10.0.0.1',
  })
  assert.strictEqual(extractClientIp(h1), '203.0.113.10')

  const h2 = new Headers({
    'x-forwarded-for': ' 198.51.100.42 , 10.0.0.2, 10.0.0.3 ',
  })
  assert.strictEqual(extractClientIp(h2), '198.51.100.42')

  const hIpv6 = new Headers({ 'x-real-ip': '2001:0db8:85a3::8a2e:0370:7334' })
  assert.strictEqual(extractClientIp(hIpv6), '2001:0db8:85a3::8a2e:0370:7334')

  const hLong = new Headers({ 'x-real-ip': 'a'.repeat(200) })
  assert.strictEqual(extractClientIp(hLong).length, 64)

  const hEmpty = new Headers()
  assert.strictEqual(extractClientIp(hEmpty), 'unknown')

  const hBlank = new Headers({ 'x-real-ip': '   ', 'x-forwarded-for': '  , 10.0.0.1' })
  assert.strictEqual(extractClientIp(hBlank), 'unknown')

  console.log('  ✓ IP extraction (x-real-ip, x-forwarded-for first hop, IPv6, length cap, fallback)')
}

// 2. Social preview bot allowlist
{
  const socialBots = [
    'Twitterbot/1.0',
    'LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)',
    'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)',
    'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)',
    'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
    'WhatsApp/2.23.20.0 A',
    'TelegramBot (like TwitterBot)',
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
  ]

  for (const ua of socialBots) {
    assert.strictEqual(isSocialPreviewBot(ua), true, `Expected social bot allowed: ${ua}`)
    assert.strictEqual(isBlockedBulkScraper(ua), false, `Expected social bot never blocked: ${ua}`)
  }

  const normalUAs = [
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:128.0) Gecko/20100101 Firefox/128.0',
    'curl/8.7.1',
    '',
  ]

  for (const ua of normalUAs) {
    assert.strictEqual(isSocialPreviewBot(ua), false, `Expected non-bot for: ${ua}`)
  }

  console.log('  ✓ social preview bot allowlist')
}

// 3. Bulk scraper blocking
{
  const blockedScrapers = [
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.0; +https://openai.com/gptbot',
    'CCBot/2.0 (https://commoncrawl.org/faq/)',
    'Mozilla/5.0 (Linux; Android 5.0) AppleWebKit/537.36 (KHTML, like Gecko) Mobile Safari/537.36 (compatible; Bytespider; spider-feedback@bytedance.com)',
    'Mozilla/5.0 (compatible; PetalBot;+https://webmaster.petalsearch.com/site/petalbot)',
    'Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)',
    'Mozilla/5.0 (compatible; SemrushBot/7~bl; +http://www.semrush.com/bot.html)',
    'Mozilla/5.0 (compatible; MJ12bot/v1.4.8; http://mj12bot.com/)',
    'Mozilla/5.0 (compatible; DataForSeoBot/1.0; +https://dataforseo.com/dataforseo-bot)',
  ]

  for (const ua of blockedScrapers) {
    assert.strictEqual(isBlockedBulkScraper(ua), true, `Expected scraper blocked: ${ua}`)
  }

  // Normal browsers must never be blocked
  assert.strictEqual(
    isBlockedBulkScraper('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/125.0.0.0 Safari/537.36'),
    false
  )
  assert.strictEqual(isBlockedBulkScraper(''), false)

  // Social preview bot takes precedence even if combined with scraper token
  assert.strictEqual(isBlockedBulkScraper('Twitterbot/1.0 GPTBot/1.0'), false)

  _resetGatekeeperForTests()
  const blocked = gatekeepApiRequest(
    new Headers({ 'x-real-ip': '198.51.100.99', 'user-agent': 'GPTBot/1.0' }),
    'image_gen',
    1_000_000
  )
  assert.strictEqual(blocked.allowed, false)
  if (!blocked.allowed) {
    assert.strictEqual(blocked.status, 403)
    assert.strictEqual(blocked.retryAfterSeconds, 0)
    assert.ok(blocked.reason.length > 0)
  }

  console.log('  ✓ bulk scraper blocking (403) without blocking browsers or social bots')
}

// 4. Policy definitions & sliding-window 429 enforcement + Retry-After calculation
{
  assert.strictEqual(GATEKEEPER_POLICIES.image_gen.limit, 20)
  assert.strictEqual(GATEKEEPER_POLICIES.image_gen.windowMs, 60_000)
  assert.strictEqual(GATEKEEPER_POLICIES.public_api.limit, 30)
  assert.strictEqual(GATEKEEPER_POLICIES.public_api.windowMs, 60_000)
  assert.strictEqual(GATEKEEPER_POLICIES.resume_export.limit, 15)
  assert.strictEqual(GATEKEEPER_POLICIES.resume_export.windowMs, 60_000)
  assert.strictEqual(GATEKEEPER_POLICIES.svg_card.limit, 40)
  assert.strictEqual(GATEKEEPER_POLICIES.svg_card.windowMs, 60_000)

  _resetGatekeeperForTests()
  const baseTime = 1_700_000_000_000
  const headers = new Headers({
    'x-real-ip': '203.0.113.55',
    'user-agent': 'Mozilla/5.0 Chrome/126.0',
  })

  // Send 15 requests (resume_export limit) spaced 1 second apart: t+0s .. t+14s
  for (let i = 0; i < 15; i++) {
    const decision = gatekeepApiRequest(headers, 'resume_export', baseTime + i * 1_000)
    assert.strictEqual(decision.allowed, true)
    if (decision.allowed) {
      assert.strictEqual(decision.limit, 15)
      assert.strictEqual(decision.remaining, 15 - (i + 1))
    }
  }

  // 16th request at t+15s should be 429; oldest timestamp is baseTime -> expires at baseTime + 60s -> 45s left
  const limited = gatekeepApiRequest(headers, 'resume_export', baseTime + 15_000)
  assert.strictEqual(limited.allowed, false)
  if (!limited.allowed) {
    assert.strictEqual(limited.status, 429)
    assert.strictEqual(limited.retryAfterSeconds, 45)
    assert.ok(limited.reason.includes('resume_export'))
  }

  // Check fractional rounding of Retry-After: at t+59.2s -> 0.8s left -> ceil = 1s
  const almostExpired = gatekeepApiRequest(headers, 'resume_export', baseTime + 59_200)
  assert.strictEqual(almostExpired.allowed, false)
  if (!almostExpired.allowed) {
    assert.strictEqual(almostExpired.status, 429)
    assert.strictEqual(almostExpired.retryAfterSeconds, 1)
  }

  // At t+60s, the request at t+0s falls out of the sliding window -> 1 slot opens
  const reopened = gatekeepApiRequest(headers, 'resume_export', baseTime + 60_000)
  assert.strictEqual(reopened.allowed, true)
  if (reopened.allowed) {
    assert.strictEqual(reopened.remaining, 0)
  }

  // Immediately after (t+60.5s), the oldest active timestamp is t+1s -> expires at t+61s -> 1s left
  const blockedAgain = gatekeepApiRequest(headers, 'resume_export', baseTime + 60_500)
  assert.strictEqual(blockedAgain.allowed, false)
  if (!blockedAgain.allowed) {
    assert.strictEqual(blockedAgain.status, 429)
    assert.strictEqual(blockedAgain.retryAfterSeconds, 1)
  }

  // Different policy on same IP is independent
  const otherPolicy = gatekeepApiRequest(headers, 'svg_card', baseTime + 60_500)
  assert.strictEqual(otherPolicy.allowed, true)
  if (otherPolicy.allowed) {
    assert.strictEqual(otherPolicy.limit, 40)
    assert.strictEqual(otherPolicy.remaining, 39)
  }

  // Different IP on same policy is independent
  const otherIp = gatekeepApiRequest(
    new Headers({ 'x-real-ip': '203.0.113.56', 'user-agent': 'Mozilla/5.0' }),
    'resume_export',
    baseTime + 60_500
  )
  assert.strictEqual(otherIp.allowed, true)

  console.log('  ✓ sliding-window 429 enforcement, Retry-After calculation, and bucket isolation')
}

// 5. Social preview bots bypass scraper blocklist without receiving an unverified quota bypass
{
  _resetGatekeeperForTests()
  const baseTime = 1_700_000_000_000
  const twitterHeaders = new Headers({
    'x-real-ip': '199.16.156.10',
    'user-agent': 'Twitterbot/1.0',
  })

  for (let i = 0; i < GATEKEEPER_POLICIES.image_gen.limit; i++) {
    const res = gatekeepApiRequest(twitterHeaders, 'image_gen', baseTime + i)
    assert.strictEqual(res.allowed, true)
    if (res.allowed) {
      assert.strictEqual(res.limit, GATEKEEPER_POLICIES.image_gen.limit)
    }
  }

  const overLimit = gatekeepApiRequest(twitterHeaders, 'image_gen', baseTime + 500)
  assert.strictEqual(overLimit.allowed, false)
  if (!overLimit.allowed) {
    assert.strictEqual(overLimit.status, 429)
  }

  console.log('  ✓ social preview bots bypass scraper blocklist while sharing standard per-IP quota')
}

// 6. Memory-cap pruning (> 5,000 entries)
{
  _resetGatekeeperForTests()
  const baseTime = 1_700_000_000_000

  // Fill 5,000 entries at baseTime
  for (let i = 0; i < MAX_GATEKEEPER_ENTRIES; i++) {
    const res = gatekeepApiRequest(
      new Headers({ 'x-real-ip': `10.${Math.floor(i / 256)}.${i % 256}.1` }),
      'public_api',
      baseTime
    )
    assert.strictEqual(res.allowed, true)
  }
  assert.strictEqual(_getGatekeeperStoreSizeForTests(), MAX_GATEKEEPER_ENTRIES)

  // Inserting 5,001st active entry triggers LRU pruning so map stays bounded
  gatekeepApiRequest(
    new Headers({ 'x-real-ip': '192.0.2.1' }),
    'public_api',
    baseTime + 1_000
  )
  assert.ok(
    _getGatekeeperStoreSizeForTests() <= MAX_GATEKEEPER_ENTRIES,
    `Expected store size <= ${MAX_GATEKEEPER_ENTRIES}, got ${_getGatekeeperStoreSizeForTests()}`
  )

  // Now verify expired entries are swept when time advances past the window
  _resetGatekeeperForTests()
  for (let i = 0; i < MAX_GATEKEEPER_ENTRIES; i++) {
    gatekeepApiRequest(
      new Headers({ 'x-real-ip': `172.16.${Math.floor(i / 256)}.${i % 256}` }),
      'public_api',
      baseTime
    )
  }
  assert.strictEqual(_getGatekeeperStoreSizeForTests(), MAX_GATEKEEPER_ENTRIES)

  // Advance past 60s window and insert 1 new entry -> all 5,000 expired entries pruned
  gatekeepApiRequest(
    new Headers({ 'x-real-ip': '192.0.2.99' }),
    'public_api',
    baseTime + 65_000
  )
  assert.strictEqual(_getGatekeeperStoreSizeForTests(), 1)

  _resetGatekeeperForTests()
  assert.strictEqual(_getGatekeeperStoreSizeForTests(), 0)

  console.log('  ✓ memory-cap auto-pruning (active LRU eviction + expired sweep) and test reset')
}

console.log('API gatekeeper tests passed.')
