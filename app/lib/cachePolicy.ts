import { createHash } from 'crypto'

/**
 * Centralized CDN cache policy and RFC 9110 conditional-request (ETag / 304) helpers
 * to minimize edge bandwidth egress without external cache dependencies.
 */

export const CACHE_HEADERS = {
  ogPng: 'public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400',
  svgCard: 'public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400',
  publicApi: 'public, max-age=300, s-maxage=7200, stale-while-revalidate=86400',
  resumeExport: 'public, max-age=600, s-maxage=7200, stale-while-revalidate=86400',
  noStore: 'no-store, max-age=0',
} as const

export type CachePolicyKey = keyof typeof CACHE_HEADERS

const MAX_IF_NONE_MATCH_LENGTH = 16384
const ENTITY_TAG_RE = /^(?:W\/)?"([^"\r\n]*)"$/

/**
 * Computes a deterministic SHA-256 weak ETag in the form `W/"<16-hex>"`.
 */
export function computeWeakEtag(payload: string | Uint8Array): string {
  const hash = createHash('sha256')
  if (typeof payload === 'string') {
    hash.update(payload, 'utf8')
  } else {
    hash.update(payload)
  }
  return `W/"${hash.digest('hex').slice(0, 16)}"`
}

function extractOpaqueTag(raw: string): string | null {
  const match = ENTITY_TAG_RE.exec(raw.trim())
  return match ? match[1] : null
}

function splitEntityTags(header: string): string[] {
  const tags: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < header.length; i++) {
    const ch = header[i]
    if (ch === '"') {
      inQuotes = !inQuotes
      current += ch
    } else if (ch === ',' && !inQuotes) {
      const trimmed = current.trim()
      if (trimmed.length > 0) tags.push(trimmed)
      current = ''
    } else {
      current += ch
    }
  }

  const trimmed = current.trim()
  if (trimmed.length > 0) tags.push(trimmed)
  return tags
}

/**
 * Evaluates an `If-None-Match` header against a representation ETag using
 * RFC 9110 Section 13.1.2 / 8.8.3.2 weak comparison rules.
 */
export function matchesIfNoneMatch(ifNoneMatchHeader: string | null, etag: string): boolean {
  if (typeof ifNoneMatchHeader !== 'string' || typeof etag !== 'string') {
    return false
  }
  if (ifNoneMatchHeader.length > MAX_IF_NONE_MATCH_LENGTH) {
    return false
  }

  const targetOpaque = extractOpaqueTag(etag)
  if (targetOpaque === null) {
    return false
  }

  const trimmedHeader = ifNoneMatchHeader.trim()
  if (trimmedHeader.length === 0) {
    return false
  }
  if (trimmedHeader === '*') {
    return true
  }

  const candidates = splitEntityTags(trimmedHeader)
  for (const candidate of candidates) {
    const candidateOpaque = extractOpaqueTag(candidate)
    if (candidateOpaque !== null && candidateOpaque === targetOpaque) {
      return true
    }
  }

  return false
}

/**
 * Builds response headers with `Cache-Control`, `ETag`, and optional extra headers.
 * Explicit `etag` and `cacheControl` arguments take precedence over case-insensitive
 * duplicates in `extra`.
 */
export function buildConditionalHeaders(
  etag: string,
  cacheControl: string,
  extra?: Record<string, string>
): Record<string, string> {
  const headers: Record<string, string> = {}

  if (extra) {
    for (const [key, value] of Object.entries(extra)) {
      const lower = key.toLowerCase()
      if (lower === 'cache-control' || lower === 'etag') continue
      headers[key] = value
    }
  }

  headers['Cache-Control'] = cacheControl
  const trimmedEtag = typeof etag === 'string' ? etag.trim() : ''
  if (trimmedEtag.length > 0) {
    headers['ETag'] = trimmedEtag
  }

  return headers
}
