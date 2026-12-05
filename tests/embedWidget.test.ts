import assert from 'assert'
import {
  sanitizeEmbedUsername,
  sanitizeEmbedTheme,
  buildEmbedUrl,
  buildApiUrl,
  buildIframeSnippet,
  buildReactSnippet,
  EMBED_EXAMPLES,
} from '../app/components/EmbedBuilder'
import { SITE } from '../app/lib/profileFormat'

console.log('Testing embed widget helpers...')

// 1. Username sanitization
assert.strictEqual(sanitizeEmbedUsername('torvalds'), 'torvalds')
assert.strictEqual(sanitizeEmbedUsername('  @gaearon  '), 'gaearon')
assert.strictEqual(sanitizeEmbedUsername('https://github.com/sindresorhus'), 'sindresorhus')
assert.strictEqual(sanitizeEmbedUsername('github.com/sindresorhus/got?tab=readme'), 'sindresorhus')
assert.strictEqual(sanitizeEmbedUsername('a'), 'a')
assert.strictEqual(sanitizeEmbedUsername('foo-bar-123'), 'foo-bar-123')
assert.strictEqual(sanitizeEmbedUsername('a'.repeat(39)), 'a'.repeat(39))

for (const bad of [
  '',
  '   ',
  '-leading',
  'trailing-',
  'double--hyphen',
  'a'.repeat(40),
  '<script>alert(1)</script>',
  'user" onclick="alert(1)',
  '../etc/passwd',
  'torvalds?theme=light',
  'torvalds#hash',
  'user name',
]) {
  assert.strictEqual(sanitizeEmbedUsername(bad), null, `expected invalid username to be rejected: ${bad}`)
}
console.log('  ✓ username sanitization and injection rejection')

// 2. Theme sanitization
assert.strictEqual(sanitizeEmbedTheme('dark'), 'dark')
assert.strictEqual(sanitizeEmbedTheme('light'), 'light')
assert.strictEqual(sanitizeEmbedTheme('  LIGHT  '), 'light')
assert.strictEqual(sanitizeEmbedTheme(''), 'dark')
assert.strictEqual(sanitizeEmbedTheme(null), 'dark')
assert.strictEqual(sanitizeEmbedTheme(undefined), 'dark')
assert.strictEqual(sanitizeEmbedTheme('"><script>alert(1)</script>'), 'dark')
assert.strictEqual(sanitizeEmbedTheme('solarized'), 'dark')
console.log('  ✓ theme sanitization')

// 3. URL builders
assert.strictEqual(
  buildEmbedUrl('torvalds', 'dark'),
  `${SITE}/embed/torvalds?theme=dark`
)
assert.strictEqual(
  buildEmbedUrl('@gaearon', 'light', 'https://example.com/'),
  'https://example.com/embed/gaearon?theme=light'
)
assert.strictEqual(
  buildApiUrl('sindresorhus'),
  `${SITE}/api/v1/builder/sindresorhus`
)
assert.strictEqual(
  buildApiUrl('https://github.com/torvalds', 'https://example.com/'),
  'https://example.com/api/v1/builder/torvalds'
)
assert.throws(() => buildEmbedUrl('<script>', 'dark'))
assert.throws(() => buildApiUrl('bad--handle'))
console.log('  ✓ embed and public API URL builders')

// 4. HTML iframe snippet generation
const htmlDark = buildIframeSnippet('torvalds', 'dark')
assert.ok(htmlDark.startsWith('<iframe '))
assert.ok(htmlDark.endsWith('</iframe>'))
assert.ok(htmlDark.includes(`src="${SITE}/embed/torvalds?theme=dark"`))
assert.ok(htmlDark.includes('title="torvalds — Verified on PROVN"'))
assert.ok(htmlDark.includes('width="420"'))
assert.ok(htmlDark.includes('height="270"'))
assert.ok(htmlDark.includes('loading="lazy"'))

const htmlLight = buildIframeSnippet('@gaearon', 'light')
assert.ok(htmlLight.includes(`src="${SITE}/embed/gaearon?theme=light"`))
assert.throws(() => buildIframeSnippet('user" onload="alert(1)', 'dark'))
console.log('  ✓ HTML iframe snippet generation')

// 5. React / JSX snippet generation
const jsxSnippet = buildReactSnippet('sindresorhus', 'light')
assert.ok(jsxSnippet.includes(`src="${SITE}/embed/sindresorhus?theme=light"`))
assert.ok(jsxSnippet.includes('width={420}'))
assert.ok(jsxSnippet.includes('height={270}'))
assert.ok(jsxSnippet.includes("style={{ border: 0, borderRadius: 16, overflow: 'hidden' }}"))
assert.ok(jsxSnippet.includes('loading="lazy"'))
assert.ok(jsxSnippet.endsWith('/>'))
assert.throws(() => buildReactSnippet('not valid!', 'light'))
console.log('  ✓ React JSX snippet generation')

// 6. Example handles are all valid
assert.deepStrictEqual([...EMBED_EXAMPLES], ['torvalds', 'gaearon', 'sindresorhus'])
for (const example of EMBED_EXAMPLES) {
  assert.strictEqual(sanitizeEmbedUsername(example), example)
}
console.log('  ✓ example handles verified')

console.log('Embed widget tests passed.')
