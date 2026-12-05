/**
 * PROVN Feature Gatekeeper & Entitlements Layer
 *
 * Keeps viral free loops permanently open while gating high-cost AI and
 * commercial Pro/Team capabilities cleanly behind /pricing and the waitlist.
 * Zero external dependencies — pure in-memory evaluation from env vars.
 */

export type FeatureTier = 'free' | 'pro' | 'team'

export type FeatureKey =
  | 'public_profile'
  | 'year_card'
  | 'readme_card'
  | 'compare'
  | 'resume_export'
  | 'embed_branded'
  | 'ai_tailor'
  | 'embed_unbranded'
  | 'recruiter_bulk'
  | 'api_high_volume'

export interface FeatureMetadata {
  tier: FeatureTier
  title: string
  reason: string
  priceHint: string
}

export interface FeatureAccessResult {
  allowed: boolean
  tier: FeatureTier
  gateReason?: string
  upgradePath: string
}

export type EntitlementEnv = Record<string, string | undefined>

export const FEATURE_CATALOG: Record<FeatureKey, FeatureMetadata> = {
  public_profile: {
    tier: 'free',
    title: 'Public Builder Profile',
    reason: 'Public GitHub profiles and builder scores are permanently free.',
    priceHint: 'Free forever',
  },
  year_card: {
    tier: 'free',
    title: '2026 Year Card',
    reason: 'Shareable 1200×630 developer Year Cards are permanently free.',
    priceHint: 'Free forever',
  },
  readme_card: {
    tier: 'free',
    title: 'GitHub README Card',
    reason: 'Embeddable SVG README cards are permanently free.',
    priceHint: 'Free forever',
  },
  compare: {
    tier: 'free',
    title: 'Side-by-Side Compare',
    reason: 'Comparing public GitHub builders is permanently free.',
    priceHint: 'Free forever',
  },
  resume_export: {
    tier: 'free',
    title: 'Verified Résumé Export',
    reason: 'JSON, Markdown, and printable PDF résumé exports are permanently free.',
    priceHint: 'Free forever',
  },
  embed_branded: {
    tier: 'free',
    title: 'Branded Embed Widget',
    reason: 'Embeddable PROVN-branded builder widgets are permanently free.',
    priceHint: 'Free forever',
  },
  ai_tailor: {
    tier: 'pro',
    title: 'AI Résumé Tailoring',
    reason: 'Tailoring your verified GitHub résumé to a specific job post requires PROVN Pro.',
    priceHint: '$9/mo or $59/yr (₹249/mo · ₹1,499/yr)',
  },
  embed_unbranded: {
    tier: 'pro',
    title: 'White-Label Embeds',
    reason: 'Removing PROVN branding from embeds and résumés is included in PROVN Pro.',
    priceHint: '$9/mo or $59/yr (₹249/mo · ₹1,499/yr)',
  },
  recruiter_bulk: {
    tier: 'team',
    title: 'Bulk Candidate Verification',
    reason: 'Batch GitHub verification and shared hiring shortlists require PROVN Teams.',
    priceHint: '$49/seat/mo (₹1,499/seat/mo)',
  },
  api_high_volume: {
    tier: 'team',
    title: 'High-Volume Verification API',
    reason: 'High-throughput programmatic verification and ATS exports require PROVN Teams.',
    priceHint: '$49/seat/mo (₹1,499/seat/mo)',
  },
}

export const FEATURE_KEYS: readonly FeatureKey[] = Object.keys(FEATURE_CATALOG) as FeatureKey[]

export function isFeatureKey(value: unknown): value is FeatureKey {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(FEATURE_CATALOG, value)
}

export function getUpgradePath(tier: FeatureTier): string {
  if (tier === 'pro') return '/pricing#pro-waitlist'
  if (tier === 'team') return '/pricing#team-waitlist'
  return '/pricing'
}

export function getFeatureMetadata(feature: FeatureKey): FeatureMetadata {
  return FEATURE_CATALOG[feature]
}

export function listFeaturesByTier(tier: FeatureTier): FeatureKey[] {
  return FEATURE_KEYS.filter((key) => FEATURE_CATALOG[key].tier === tier)
}

function isTrueFlag(value: string | undefined): boolean {
  return value?.trim().toLowerCase() === 'true'
}

function hasNonEmptyValue(value: string | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0
}

export function checkFeatureAccess(
  feature: FeatureKey,
  env: EntitlementEnv = process.env,
): FeatureAccessResult {
  if (!isFeatureKey(feature)) {
    return {
      allowed: false,
      tier: 'pro',
      gateReason: 'This feature is not available.',
      upgradePath: '/pricing',
    }
  }

  const meta = FEATURE_CATALOG[feature]
  const upgradePath = getUpgradePath(meta.tier)
  const safeEnv: EntitlementEnv = env && typeof env === 'object' ? env : {}

  if (meta.tier === 'free') {
    return {
      allowed: true,
      tier: 'free',
      upgradePath,
    }
  }

  if (feature === 'ai_tailor') {
    const allowed =
      hasNonEmptyValue(safeEnv.PROVN_SERVER_SECRET) &&
      (isTrueFlag(safeEnv.RESUME_TAILOR_ENABLED) || hasNonEmptyValue(safeEnv.AI_GATEWAY_API_KEY))

    return allowed
      ? { allowed: true, tier: meta.tier, upgradePath }
      : { allowed: false, tier: meta.tier, gateReason: meta.reason, upgradePath }
  }

  const allowed = isTrueFlag(safeEnv.PROVN_UNLOCK_PRO_FEATURES)
  return allowed
    ? { allowed: true, tier: meta.tier, upgradePath }
    : { allowed: false, tier: meta.tier, gateReason: meta.reason, upgradePath }
}
