import assert from 'assert'
import {
  CACHE_HEADERS,
  buildConditionalHeaders,
  computeWeakEtag,
  matchesIfNoneMatch,
} from '../app/lib/cachePolicy'

console.log('Testing CDN cache policy and ETag helpers...')

// 1. Cache header constants
assert.strictEqual(
  CACHE_HEADERS.ogPng,
  'public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400'
)
assert.strictEqual(
  CACHE_HEADERS.svgCard,
  'public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400'
)
assert.strictEqual(
  CACHE_HEADERS.publicApi,
  'public, max-age=300, s-maxage=7200, stale-while-revalidate=86400'
)
assert.strictEqual(
  CACHE_HEADERS.resumeExport,
  'public, max-age=600, s-maxage=7200, stale-while-revalidate=86400'
)
assert.strictEqual(CACHE_HEADERS.noStore, 'no-store, max-age=0')
console.log('  ✓ CACHE_HEADERS constants match expected CDN cache directives')

// 2. Deterministic weak ETags for strings and Uint8Arrays
const emptyStrEtag = computeWeakEtag('')
const emptyBytesEtag = computeWeakEtag(new Uint8Array(0))
assert.strictEqual(emptyStrEtag, 'W/"e3b0c44298fc1c14"')
assert.strictEqual(emptyBytesEtag, emptyStrEtag)

const sampleText = '{"username":"dren712","score":92}'
const strEtag1 = computeWeakEtag(sampleText)
const strEtag2 = computeWeakEtag(sampleText)
const bytesEtag = computeWeakEtag(new TextEncoder().encode(sampleText))
assert.strictEqual(strEtag1, strEtag2)
assert.strictEqual(strEtag1, bytesEtag)
assert.match(strEtag1, /^W\/"[0-9a-f]{16}"$/)

const differentEtag = computeWeakEtag('{"username":"dren712","score":93}')
assert.notStrictEqual(strEtag1, differentEtag)

const binaryPayload = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const binaryEtag = computeWeakEtag(binaryPayload)
assert.match(binaryEtag, /^W\/"[0-9a-f]{16}"$/)
assert.strictEqual(binaryEtag, computeWeakEtag(Buffer.from(binaryPayload)))
console.log('  ✓ computeWeakEtag produces deterministic W/"<16-hex>" ETags for string and binary payloads')

// 3. RFC 9110 If-None-Match matching: weak/strong comparison
const weakTag = 'W/"0123456789abcdef"'
const strongTag = '"0123456789abcdef"'
assert.strictEqual(matchesIfNoneMatch(weakTag, weakTag), true)
assert.strictEqual(matchesIfNoneMatch(strongTag, weakTag), true)
assert.strictEqual(matchesIfNoneMatch(weakTag, strongTag), true)
assert.strictEqual(matchesIfNoneMatch(strongTag, strongTag), true)
console.log('  ✓ matchesIfNoneMatch applies RFC 9110 weak comparison across weak and strong ETags')

// 4. Wildcard `*` and multiple comma-separated ETags
assert.strictEqual(matchesIfNoneMatch('*', weakTag), true)
assert.strictEqual(matchesIfNoneMatch('  *  ', strongTag), true)
assert.strictEqual(
  matchesIfNoneMatch('W/"aaaa1111bbbb2222", "0123456789abcdef", W/"cccc3333dddd4444"', weakTag),
  true
)
assert.strictEqual(
  matchesIfNoneMatch('"aaaa1111bbbb2222",W/"0123456789abcdef"', strongTag),
  true
)
assert.strictEqual(
  matchesIfNoneMatch(',  W/"aaaa1111bbbb2222" , , W/"0123456789abcdef" ,', weakTag),
  true
)
// Opaque tag containing a comma must not be split inside quotes
assert.strictEqual(matchesIfNoneMatch('W/"a,b", "c,d"', 'W/"a,b"'), true)
assert.strictEqual(matchesIfNoneMatch('W/"a,b", "c,d"', '"a"'), false)
console.log('  ✓ matchesIfNoneMatch handles wildcard *, comma-separated lists, and quoted commas')

// 5. Mismatches, case sensitivity, and malformed inputs
assert.strictEqual(matchesIfNoneMatch(null, weakTag), false)
assert.strictEqual(matchesIfNoneMatch('', weakTag), false)
assert.strictEqual(matchesIfNoneMatch('   ', weakTag), false)
assert.strictEqual(matchesIfNoneMatch('W/"fedcba9876543210"', weakTag), false)
assert.strictEqual(
  matchesIfNoneMatch('"1111111111111111", W/"2222222222222222"', weakTag),
  false
)
// Lowercase w/ is invalid per RFC 9110 Section 8.8.3 (%s"W/")
assert.strictEqual(matchesIfNoneMatch('w/"0123456789abcdef"', weakTag), false)
// Opaque tag is case-sensitive
assert.strictEqual(matchesIfNoneMatch('W/"0123456789ABCDEF"', weakTag), false)
// Unquoted or malformed ETags never match
assert.strictEqual(matchesIfNoneMatch('0123456789abcdef', weakTag), false)
assert.strictEqual(matchesIfNoneMatch('"0123456789abcdef', weakTag), false)
assert.strictEqual(matchesIfNoneMatch('*', ''), false)
assert.strictEqual(matchesIfNoneMatch('*', 'unquoted'), false)
// Oversized header rejected safely
assert.strictEqual(matchesIfNoneMatch(`"a", `.repeat(5000) + weakTag, weakTag), false)
console.log('  ✓ matchesIfNoneMatch rejects mismatches, invalid syntax, case mismatches, and oversized headers')

// 6. buildConditionalHeaders
const baseHeaders = buildConditionalHeaders(weakTag, CACHE_HEADERS.publicApi)
assert.deepStrictEqual(baseHeaders, {
  'Cache-Control': CACHE_HEADERS.publicApi,
  ETag: weakTag,
})

const mergedHeaders = buildConditionalHeaders(weakTag, CACHE_HEADERS.svgCard, {
  'Content-Type': 'image/svg+xml; charset=utf-8',
  Vary: 'Accept-Encoding',
})
assert.deepStrictEqual(mergedHeaders, {
  'Content-Type': 'image/svg+xml; charset=utf-8',
  Vary: 'Accept-Encoding',
  'Cache-Control': CACHE_HEADERS.svgCard,
  ETag: weakTag,
})

// Explicit etag/cacheControl override case-insensitive duplicates in extra
const dedupedHeaders = buildConditionalHeaders(weakTag, CACHE_HEADERS.ogPng, {
  'cache-control': 'no-store',
  etag: '"stale"',
  'Content-Type': 'image/png',
})
assert.deepStrictEqual(dedupedHeaders, {
  'Content-Type': 'image/png',
  'Cache-Control': CACHE_HEADERS.ogPng,
  ETag: weakTag,
})

// Empty ETag omits the ETag header cleanly
const noEtagHeaders = buildConditionalHeaders('', CACHE_HEADERS.noStore, {
  'Content-Type': 'application/json',
})
assert.deepStrictEqual(noEtagHeaders, {
  'Content-Type': 'application/json',
  'Cache-Control': CACHE_HEADERS.noStore,
})
console.log('  ✓ buildConditionalHeaders merges extra headers and enforces canonical Cache-Control / ETag')

console.log('CDN cache policy and ETag tests passed.')
