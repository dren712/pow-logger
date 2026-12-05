import type { MetadataRoute } from 'next'
import { SITE } from './profileFormat'

export const BLOCKED_AI_SCRAPERS = [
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
] as const

export type BlockedAiScraper = (typeof BLOCKED_AI_SCRAPERS)[number]

export const DISALLOWED_CRAWL_PATHS = [
  '/api/',
  '/admin/',
  '/embed/',
  '/compare?*',
] as const

export const ALLOWED_CRAWL_PATHS = ['/', '/api/gh-badge/'] as const

const ALWAYS_EXPENSIVE_PREFIXES = ['/api/', '/admin/', '/embed/'] as const
const ALWAYS_EXPENSIVE_EXACT = new Set(['/api', '/admin'])

const QUERY_EXPENSIVE_EXACT = new Set([
  '/compare',
  '/year-card',
  '/readme-card',
  '/embed',
  '/verify',
])

const QUERY_EXPENSIVE_PREFIXES = [
  '/compare/',
  '/year-card/',
  '/readme-card/',
  '/verify/',
  '/gh/',
  '/repo/',
  '/u/',
] as const

const CACHE_BUST_PARAMS = new Set(['refresh', 'nocache', 'force', 'cb', 't', 'ts'])
const MAX_SAFE_QUERY_PARAMS = 2

function normalizeSiteUrl(siteUrl: string): string {
  const trimmed = typeof siteUrl === 'string' ? siteUrl.trim() : ''
  if (!trimmed) return SITE
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return SITE
    }
    return parsed.origin
  } catch {
    return SITE
  }
}

export function buildRobotsConfig(siteUrl: string = SITE): MetadataRoute.Robots {
  const origin = normalizeSiteUrl(siteUrl)

  return {
    rules: [
      {
        userAgent: '*',
        allow: [...ALLOWED_CRAWL_PATHS],
        disallow: [...DISALLOWED_CRAWL_PATHS],
      },
      ...BLOCKED_AI_SCRAPERS.map((userAgent) => ({
        userAgent,
        disallow: '/',
      })),
    ],
    sitemap: `${origin}/sitemap.xml`,
    host: origin,
  }
}

export function isBlockedAiScraper(userAgent: string | null | undefined): boolean {
  if (typeof userAgent !== 'string') return false
  const normalized = userAgent.trim().toLowerCase()
  if (!normalized) return false
  return BLOCKED_AI_SCRAPERS.some((bot) => normalized.includes(bot.toLowerCase()))
}

export function isExpensiveCrawlPath(pathname: string, search: string = ''): boolean {
  if (typeof pathname !== 'string') return false

  let rawPath = pathname.trim()
  let rawSearch = typeof search === 'string' ? search.trim() : ''

  const hashIdx = rawPath.indexOf('#')
  if (hashIdx !== -1) {
    rawPath = rawPath.slice(0, hashIdx)
  }

  const queryIdx = rawPath.indexOf('?')
  if (queryIdx !== -1) {
    if (!rawSearch) {
      rawSearch = rawPath.slice(queryIdx)
    }
    rawPath = rawPath.slice(0, queryIdx)
  }

  const normalizedPath = rawPath.toLowerCase()
  if (!normalizedPath) return false

  if (
    ALWAYS_EXPENSIVE_EXACT.has(normalizedPath) ||
    ALWAYS_EXPENSIVE_PREFIXES.some((prefix) => normalizedPath.startsWith(prefix))
  ) {
    return true
  }

  const cleanedSearch = rawSearch.startsWith('?') ? rawSearch.slice(1) : rawSearch
  if (!cleanedSearch) return false

  const params = new URLSearchParams(cleanedSearch)
  const keys = Array.from(params.keys()).map((k) => k.toLowerCase())
  if (keys.length === 0) return false

  if (
    QUERY_EXPENSIVE_EXACT.has(normalizedPath) ||
    QUERY_EXPENSIVE_PREFIXES.some((prefix) => normalizedPath.startsWith(prefix))
  ) {
    return true
  }

  if (keys.length > MAX_SAFE_QUERY_PARAMS) {
    return true
  }

  if (keys.some((key) => CACHE_BUST_PARAMS.has(key))) {
    return true
  }

  return false
}
