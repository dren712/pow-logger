/**
 * Edge & Serverless Rate-Limit and Bulk-Scraper Gatekeeper
 *
 * Pure in-memory sliding-window gatekeeper with zero external dependencies,
 * safe for both Vercel Edge and Node.js serverless runtimes.
 */

export interface GatekeeperPolicy {
  limit: number
  windowMs: number
  socialBotLimit: number
}

export const GATEKEEPER_POLICIES = {
  image_gen: {
    limit: 20,
    windowMs: 60_000,
    socialBotLimit: 120,
  },
  public_api: {
    limit: 30,
    windowMs: 60_000,
    socialBotLimit: 150,
  },
  resume_export: {
    limit: 15,
    windowMs: 60_000,
    socialBotLimit: 75,
  },
  svg_card: {
    limit: 40,
    windowMs: 60_000,
    socialBotLimit: 200,
  },
} as const satisfies Record<string, GatekeeperPolicy>

export type GatekeeperPolicyName = keyof typeof GATEKEEPER_POLICIES

export type GatekeeperDecision =
  | {
      allowed: true
      remaining: number
      limit: number
    }
  | {
      allowed: false
      status: 403 | 429
      retryAfterSeconds: number
      reason: string
    }

export const MAX_GATEKEEPER_ENTRIES = 5_000
const PRUNE_TARGET_ENTRIES = 4_000
const MAX_IP_LENGTH = 64
const MAX_UA_LENGTH = 512

const SOCIAL_PREVIEW_BOT_PATTERN =
  /\b(twitterbot|linkedinbot|discordbot|slackbot|facebookexternalhit|whatsapp|telegrambot|googlebot|bingbot)\b/i

const BLOCKED_BULK_SCRAPER_PATTERN =
  /\b(gptbot|ccbot|bytespider|petalbot|ahrefsbot|semrushbot|mj12bot|dataforseobot)\b/i

interface WindowEntry {
  timestamps: number[]
  windowMs: number
}

const windowStore = new Map<string, WindowEntry>()

function sanitizeIpCandidate(raw: string): string {
  const cleaned = raw.trim().replace(/[\r\n\t\x00-\x1f\x7f]/g, '')
  if (!cleaned) return ''
  return cleaned.length > MAX_IP_LENGTH ? cleaned.slice(0, MAX_IP_LENGTH) : cleaned
}

export function extractClientIp(headers: Headers): string {
  const realIp = headers.get('x-real-ip')
  if (realIp) {
    const candidate = sanitizeIpCandidate(realIp)
    if (candidate) return candidate
  }

  const forwardedFor = headers.get('x-forwarded-for')
  if (forwardedFor) {
    const firstHop = forwardedFor.split(',')[0] ?? ''
    const candidate = sanitizeIpCandidate(firstHop)
    if (candidate) return candidate
  }

  return 'unknown'
}

export function isSocialPreviewBot(userAgent: string): boolean {
  if (!userAgent || typeof userAgent !== 'string') return false
  const bounded = userAgent.length > MAX_UA_LENGTH ? userAgent.slice(0, MAX_UA_LENGTH) : userAgent
  return SOCIAL_PREVIEW_BOT_PATTERN.test(bounded)
}

export function isBlockedBulkScraper(userAgent: string): boolean {
  if (!userAgent || typeof userAgent !== 'string') return false
  const bounded = userAgent.length > MAX_UA_LENGTH ? userAgent.slice(0, MAX_UA_LENGTH) : userAgent
  if (SOCIAL_PREVIEW_BOT_PATTERN.test(bounded)) return false
  return BLOCKED_BULK_SCRAPER_PATTERN.test(bounded)
}

function pruneWindowStore(now: number): void {
  for (const [key, entry] of windowStore.entries()) {
    const latest = entry.timestamps[entry.timestamps.length - 1]
    if (latest === undefined || now - latest >= entry.windowMs) {
      windowStore.delete(key)
    }
  }

  if (windowStore.size <= MAX_GATEKEEPER_ENTRIES) return

  for (const key of windowStore.keys()) {
    if (windowStore.size <= PRUNE_TARGET_ENTRIES) break
    windowStore.delete(key)
  }
}

export function gatekeepApiRequest(
  headers: Headers,
  policyName: GatekeeperPolicyName,
  now: number = Date.now()
): GatekeeperDecision {
  const policy: GatekeeperPolicy =
    GATEKEEPER_POLICIES[policyName] ?? GATEKEEPER_POLICIES.public_api
  const effectivePolicyName = policyName in GATEKEEPER_POLICIES ? policyName : 'public_api'

  const userAgent = headers.get('user-agent') ?? ''
  const isSocialBot = isSocialPreviewBot(userAgent)

  if (!isSocialBot && isBlockedBulkScraper(userAgent)) {
    return {
      allowed: false,
      status: 403,
      retryAfterSeconds: 0,
      reason: 'Automated bulk scraper blocked.',
    }
  }

  const ip = extractClientIp(headers)
  const effectiveLimit = isSocialBot ? policy.socialBotLimit : policy.limit
  const bucketKey = `${effectivePolicyName}:${isSocialBot ? 'social' : 'client'}:${ip}`

  const existing = windowStore.get(bucketKey)
  const windowStart = now - policy.windowMs
  const activeTimestamps = existing
    ? existing.timestamps.filter((ts) => ts > windowStart)
    : []

  if (activeTimestamps.length >= effectiveLimit) {
    const oldestTs = activeTimestamps[0]
    const retryAfterMs = oldestTs + policy.windowMs - now
    const retryAfterSeconds = Math.max(1, Math.ceil(retryAfterMs / 1000))

    windowStore.set(bucketKey, {
      timestamps: activeTimestamps,
      windowMs: policy.windowMs,
    })

    return {
      allowed: false,
      status: 429,
      retryAfterSeconds,
      reason: `Rate limit exceeded for ${effectivePolicyName}. Retry in ${retryAfterSeconds}s.`,
    }
  }

  activeTimestamps.push(now)

  // Refresh key position for LRU eviction order
  if (existing) {
    windowStore.delete(bucketKey)
  }
  windowStore.set(bucketKey, {
    timestamps: activeTimestamps,
    windowMs: policy.windowMs,
  })

  if (windowStore.size > MAX_GATEKEEPER_ENTRIES) {
    pruneWindowStore(now)
  }

  return {
    allowed: true,
    remaining: effectiveLimit - activeTimestamps.length,
    limit: effectiveLimit,
  }
}

export function _resetGatekeeperForTests(): void {
  windowStore.clear()
}

export function _getGatekeeperStoreSizeForTests(): number {
  return windowStore.size
}
