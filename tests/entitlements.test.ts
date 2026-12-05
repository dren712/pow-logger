import assert from 'assert'
import {
  FEATURE_CATALOG,
  FEATURE_KEYS,
  checkFeatureAccess,
  getFeatureMetadata,
  getUpgradePath,
  isFeatureKey,
  listFeaturesByTier,
  type FeatureKey,
} from '../app/lib/entitlements'

console.log('Testing PROVN entitlements & feature gatekeeper...')

const FREE_VIRAL_FEATURES: FeatureKey[] = [
  'public_profile',
  'year_card',
  'readme_card',
  'compare',
  'resume_export',
  'embed_branded',
]

const COMMERCIAL_GATED_FEATURES: FeatureKey[] = [
  'embed_unbranded',
  'recruiter_bulk',
  'api_high_volume',
]

const ALL_EXPECTED_FEATURES: FeatureKey[] = [
  ...FREE_VIRAL_FEATURES,
  'ai_tailor',
  ...COMMERCIAL_GATED_FEATURES,
]

// 1. Catalog completeness and metadata sanity
assert.deepStrictEqual(
  [...FEATURE_KEYS].sort(),
  [...ALL_EXPECTED_FEATURES].sort(),
  'FEATURE_CATALOG must include every required FeatureKey',
)

for (const key of ALL_EXPECTED_FEATURES) {
  assert.strictEqual(isFeatureKey(key), true, `isFeatureKey(${key}) should be true`)
  const meta = getFeatureMetadata(key)
  assert.ok(['free', 'pro', 'team'].includes(meta.tier), `${key} tier must be free | pro | team`)
  assert.ok(meta.title.trim().length > 0, `${key} title must be non-empty`)
  assert.ok(meta.reason.trim().length > 0, `${key} reason must be non-empty`)
  assert.ok(meta.priceHint.trim().length > 0, `${key} priceHint must be non-empty`)
}
console.log('  ✓ catalog includes all 10 features with valid metadata')

// 2. Free viral features are ALWAYS allowed regardless of env vars
for (const feature of FREE_VIRAL_FEATURES) {
  assert.strictEqual(FEATURE_CATALOG[feature].tier, 'free')

  const emptyEnvResult = checkFeatureAccess(feature, {})
  assert.strictEqual(emptyEnvResult.allowed, true, `free feature ${feature} must be allowed with empty env`)
  assert.strictEqual(emptyEnvResult.tier, 'free')
  assert.strictEqual(emptyEnvResult.gateReason, undefined)
  assert.strictEqual(emptyEnvResult.upgradePath, '/pricing')

  const explicitlyFalseResult = checkFeatureAccess(feature, {
    PROVN_UNLOCK_PRO_FEATURES: 'false',
    RESUME_TAILOR_ENABLED: 'false',
    PROVN_SERVER_SECRET: '',
    AI_GATEWAY_API_KEY: '',
  })
  assert.strictEqual(explicitlyFalseResult.allowed, true, `free feature ${feature} must never be blocked`)
}
console.log('  ✓ all 6 free viral features are always allowed')

// 3. ai_tailor requires PROVN_SERVER_SECRET + (RESUME_TAILOR_ENABLED=true OR AI_GATEWAY_API_KEY)
{
  // Missing everything -> gated
  const empty = checkFeatureAccess('ai_tailor', {})
  assert.strictEqual(empty.allowed, false)
  assert.strictEqual(empty.tier, 'pro')
  assert.ok(empty.gateReason && empty.gateReason.length > 0)
  assert.strictEqual(empty.upgradePath, '/pricing#pro-waitlist')

  // Only PROVN_SERVER_SECRET -> gated
  const secretOnly = checkFeatureAccess('ai_tailor', { PROVN_SERVER_SECRET: 'test-secret' })
  assert.strictEqual(secretOnly.allowed, false)

  // Only RESUME_TAILOR_ENABLED=true without secret -> gated
  const flagOnly = checkFeatureAccess('ai_tailor', { RESUME_TAILOR_ENABLED: 'true' })
  assert.strictEqual(flagOnly.allowed, false)

  // Only AI_GATEWAY_API_KEY without secret -> gated
  const keyOnly = checkFeatureAccess('ai_tailor', { AI_GATEWAY_API_KEY: 'gw-key' })
  assert.strictEqual(keyOnly.allowed, false)

  // Whitespace-only secret or key -> gated
  const whitespaceSecret = checkFeatureAccess('ai_tailor', {
    PROVN_SERVER_SECRET: '   ',
    RESUME_TAILOR_ENABLED: 'true',
  })
  assert.strictEqual(whitespaceSecret.allowed, false)

  const whitespaceKey = checkFeatureAccess('ai_tailor', {
    PROVN_SERVER_SECRET: 'test-secret',
    AI_GATEWAY_API_KEY: '   ',
  })
  assert.strictEqual(whitespaceKey.allowed, false)

  // PROVN_UNLOCK_PRO_FEATURES=true alone does NOT bypass missing server secret for ai_tailor
  const unlockWithoutSecret = checkFeatureAccess('ai_tailor', {
    PROVN_UNLOCK_PRO_FEATURES: 'true',
  })
  assert.strictEqual(unlockWithoutSecret.allowed, false)

  // PROVN_SERVER_SECRET + RESUME_TAILOR_ENABLED=true -> allowed
  const withFlag = checkFeatureAccess('ai_tailor', {
    PROVN_SERVER_SECRET: 'test-secret',
    RESUME_TAILOR_ENABLED: 'true',
  })
  assert.strictEqual(withFlag.allowed, true)
  assert.strictEqual(withFlag.tier, 'pro')
  assert.strictEqual(withFlag.gateReason, undefined)

  // PROVN_SERVER_SECRET + AI_GATEWAY_API_KEY -> allowed
  const withGatewayKey = checkFeatureAccess('ai_tailor', {
    PROVN_SERVER_SECRET: 'test-secret',
    AI_GATEWAY_API_KEY: 'gw-key',
  })
  assert.strictEqual(withGatewayKey.allowed, true)
  assert.strictEqual(withGatewayKey.tier, 'pro')
  assert.strictEqual(withGatewayKey.gateReason, undefined)
}
console.log('  ✓ ai_tailor enforces PROVN_SERVER_SECRET + (RESUME_TAILOR_ENABLED=true | AI_GATEWAY_API_KEY)')

// 4. Commercial/heavy Pro & Team features are gated by default, unlocked via PROVN_UNLOCK_PRO_FEATURES=true
for (const feature of COMMERCIAL_GATED_FEATURES) {
  const expectedTier = feature === 'embed_unbranded' ? 'pro' : 'team'
  const expectedUpgradePath = expectedTier === 'pro' ? '/pricing#pro-waitlist' : '/pricing#team-waitlist'

  const defaultResult = checkFeatureAccess(feature, {})
  assert.strictEqual(defaultResult.allowed, false, `${feature} must be gated by default`)
  assert.strictEqual(defaultResult.tier, expectedTier)
  assert.ok(defaultResult.gateReason && defaultResult.gateReason.length > 0)
  assert.strictEqual(defaultResult.upgradePath, expectedUpgradePath)

  // Non-'true' values keep it gated
  for (const val of ['false', '1', 'yes', '', '   ']) {
    const res = checkFeatureAccess(feature, { PROVN_UNLOCK_PRO_FEATURES: val })
    assert.strictEqual(res.allowed, false, `${feature} must remain gated for PROVN_UNLOCK_PRO_FEATURES=${JSON.stringify(val)}`)
  }

  // Explicit 'true' unlocks it
  const unlocked = checkFeatureAccess(feature, { PROVN_UNLOCK_PRO_FEATURES: 'true' })
  assert.strictEqual(unlocked.allowed, true, `${feature} must unlock when PROVN_UNLOCK_PRO_FEATURES=true`)
  assert.strictEqual(unlocked.tier, expectedTier)
  assert.strictEqual(unlocked.gateReason, undefined)
  assert.strictEqual(unlocked.upgradePath, expectedUpgradePath)
}
console.log('  ✓ commercial Pro/Team features are gated by default and unlock via PROVN_UNLOCK_PRO_FEATURES=true')

// 5. Tier helpers & defensive runtime input validation
assert.deepStrictEqual(listFeaturesByTier('free').sort(), [...FREE_VIRAL_FEATURES].sort())
assert.deepStrictEqual(listFeaturesByTier('pro').sort(), ['ai_tailor', 'embed_unbranded'].sort())
assert.deepStrictEqual(listFeaturesByTier('team').sort(), ['api_high_volume', 'recruiter_bulk'].sort())
assert.strictEqual(getUpgradePath('free'), '/pricing')
assert.strictEqual(getUpgradePath('pro'), '/pricing#pro-waitlist')
assert.strictEqual(getUpgradePath('team'), '/pricing#team-waitlist')

assert.strictEqual(isFeatureKey('unknown_feature'), false)
assert.strictEqual(isFeatureKey('__proto__'), false)
assert.strictEqual(isFeatureKey(null), false)
assert.strictEqual(isFeatureKey(123), false)

const invalidAccess = checkFeatureAccess('not_a_real_feature' as FeatureKey, {
  PROVN_UNLOCK_PRO_FEATURES: 'true',
})
assert.strictEqual(invalidAccess.allowed, false)
assert.strictEqual(invalidAccess.upgradePath, '/pricing')
assert.ok(invalidAccess.gateReason)

// Never leaks secret values in gateReason
const secretValue = 'super-secret-token-value-12345'
const leakCheck = checkFeatureAccess('ai_tailor', { PROVN_SERVER_SECRET: secretValue })
assert.strictEqual(leakCheck.allowed, false)
assert.ok(!leakCheck.gateReason?.includes(secretValue), 'gateReason must never expose secrets')

console.log('  ✓ tier helpers, runtime validation, and secret non-exposure verified')
console.log('Entitlements & feature gatekeeper tests passed.')
