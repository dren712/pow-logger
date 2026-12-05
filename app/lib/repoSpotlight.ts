import { unstable_cache } from 'next/cache'
import { githubFetchJson } from './githubClient'
import { isValidGithubLogin, normalizeWebsite } from './githubProfile'
import { SITE } from './profileFormat'
import {
  canCallUpstream,
  getSystemFlags,
  recordUpstreamRateLimit,
  recordUpstreamSuccess,
} from './systemGuard'

export const REPO_SPOTLIGHT_REVALIDATE_SECONDS = 3600
export const DEFAULT_CONTRIBUTOR_LIMIT = 12

const GITHUB_REPO_RE = /^[a-zA-Z0-9._-]{1,100}$/
const SAFE_AVATAR_HOSTS = new Set(['avatars.githubusercontent.com', 'github.com'])

export interface RawGithubRepo {
  full_name?: string
  name?: string
  owner?: { login?: string | null; avatar_url?: string | null } | null
  html_url?: string
  description?: string | null
  stargazers_count?: number
  forks_count?: number
  open_issues_count?: number
  language?: string | null
  license?: { spdx_id?: string | null; name?: string | null } | null
  topics?: string[]
  homepage?: string | null
  archived?: boolean
  pushed_at?: string | null
  private?: boolean
}

export interface RawGithubContributor {
  login?: string | null
  id?: number
  avatar_url?: string | null
  html_url?: string | null
  contributions?: number
  type?: string | null
}

export interface RepoContributor {
  rank: number
  login: string
  avatarUrl: string | null
  githubUrl: string
  contributions: number
  sharePercent: number
  provnProfilePath: string
  provnResumePath: string
}

export interface RepoSpotlightData {
  owner: string
  name: string
  fullName: string
  githubUrl: string
  description: string | null
  stars: number
  forks: number
  openIssues: number
  language: string | null
  license: string | null
  topics: string[]
  homepage: string | null
  archived: boolean
  pushedAt: string | null
  contributors: RepoContributor[]
  totalTopContributions: number
  fetchedAt: string
}

export type RepoSpotlightErrorReason = 'invalid' | 'not_found' | 'rate_limited' | 'unavailable'

export type RepoSpotlightResult =
  | { ok: true; repo: RepoSpotlightData }
  | { ok: false; reason: RepoSpotlightErrorReason }

export const REPO_SPOTLIGHT_ERRORS: Record<RepoSpotlightErrorReason, { title: string; body: string }> = {
  invalid: {
    title: 'That is not a valid GitHub repository',
    body: 'Use owner/repo format or a github.com URL, like vercel/next.js.',
  },
  not_found: {
    title: 'Repository not found',
    body: 'Check the owner and repository name. Only public GitHub repositories can be spotlighted.',
  },
  rate_limited: {
    title: 'GitHub is busy right now',
    body: 'GitHub is limiting API requests. Try again in a few minutes.',
  },
  unavailable: {
    title: 'GitHub could not be reached',
    body: 'Nothing was cached. Try again shortly.',
  },
}

export function isValidRepoOwner(owner: string): boolean {
  return isValidGithubLogin(owner)
}

export function isValidRepoName(name: string): boolean {
  if (!GITHUB_REPO_RE.test(name)) return false
  if (name === '.' || name === '..' || name.includes('..')) return false
  return true
}

function stripGitSuffix(name: string): string {
  if (name.length > 4 && name.toLowerCase().endsWith('.git')) {
    return name.slice(0, -4)
  }
  return name
}

export function parseRepoInput(raw: string): { owner: string; name: string } | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed || trimmed.length > 300) return null
  // Reject control characters, whitespace inside input, backslashes, userinfo '@', or path traversal.
  if (/[\u0000-\u001f\u007f\s\\@]/.test(trimmed) || trimmed.includes('..')) return null

  let owner = ''
  let name = ''

  if (/^https?:\/\//i.test(trimmed) || /^(?:www\.)?github\.com\//i.test(trimmed)) {
    let parsed: URL
    try {
      parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`)
    } catch {
      return null
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    const host = parsed.hostname.toLowerCase()
    if (host !== 'github.com' && host !== 'www.github.com') return null
    if (parsed.username || parsed.password || parsed.port) return null
    if (parsed.search || parsed.hash) return null

    const segments = parsed.pathname.split('/').filter(Boolean)
    if (segments.length !== 2) return null
    try {
      owner = decodeURIComponent(segments[0])
      name = decodeURIComponent(segments[1])
    } catch {
      return null
    }
  } else {
    if (trimmed.includes('://') || trimmed.includes(':') || trimmed.includes('?') || trimmed.includes('#')) {
      return null
    }
    if (trimmed.startsWith('/') || trimmed.endsWith('/')) return null
    const parts = trimmed.split('/')
    if (parts.length !== 2) return null
    owner = parts[0]
    name = parts[1]
  }

  name = stripGitSuffix(name)
  if (!isValidRepoOwner(owner) || !isValidRepoName(name)) return null
  return { owner, name }
}

export function safeAvatarUrl(raw: string | null | undefined): string | null {
  if (!raw) return null
  try {
    const parsed = new URL(raw)
    if (parsed.protocol !== 'https:') return null
    if (!SAFE_AVATAR_HOSTS.has(parsed.hostname.toLowerCase())) return null
    return parsed.toString()
  } catch {
    return null
  }
}

export function formatContributors(
  raw: RawGithubContributor[],
  limit = DEFAULT_CONTRIBUTOR_LIMIT
): RepoContributor[] {
  const maxItems = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : DEFAULT_CONTRIBUTOR_LIMIT
  if (maxItems === 0) return []

  const deduped = new Map<string, { login: string; avatarUrl: string | null; contributions: number }>()
  for (const item of raw) {
    if (!item || typeof item.login !== 'string') continue
    if (item.type === 'Bot' || item.type === 'Anonymous') continue
    const login = item.login.trim()
    if (!login || login.toLowerCase().endsWith('[bot]') || !isValidRepoOwner(login)) continue
    const contributions = typeof item.contributions === 'number' && Number.isFinite(item.contributions)
      ? Math.floor(item.contributions)
      : 0
    if (contributions <= 0) continue

    const key = login.toLowerCase()
    const existing = deduped.get(key)
    const avatarUrl = safeAvatarUrl(item.avatar_url)
    if (!existing || contributions > existing.contributions) {
      deduped.set(key, {
        login,
        avatarUrl: avatarUrl ?? existing?.avatarUrl ?? null,
        contributions,
      })
    }
  }

  const ranked = [...deduped.values()]
    .sort((a, b) => b.contributions - a.contributions || a.login.toLowerCase().localeCompare(b.login.toLowerCase()))
    .slice(0, maxItems)

  const total = ranked.reduce((sum, item) => sum + item.contributions, 0)

  return ranked.map((item, idx) => {
    const encoded = encodeURIComponent(item.login)
    return {
      rank: idx + 1,
      login: item.login,
      avatarUrl: item.avatarUrl,
      githubUrl: `https://github.com/${encoded}`,
      contributions: item.contributions,
      sharePercent: total > 0 ? Math.round((item.contributions / total) * 1000) / 10 : 0,
      provnProfilePath: `/gh/${encoded}`,
      provnResumePath: `/gh/${encoded}/resume`,
    }
  })
}

export function buildRepoBadgeMarkdown(owner: string, name: string, site = SITE): string {
  const safeOwner = encodeURIComponent(owner)
  const safeName = encodeURIComponent(name)
  const repoUrl = `${site}/repo/${safeOwner}/${safeName}`
  const badgeUrl = 'https://img.shields.io/badge/PROVN-Verified%20Contributors-2ee59d?style=flat&labelColor=0c0f14'
  return `[![PROVN Verified Contributors](${badgeUrl})](${repoUrl})`
}

async function githubRepoGet(path: string): Promise<Response> {
  const allowance = canCallUpstream('github-rest')
  if (!allowance.allowed) {
    return new Response(null, {
      status: 429,
      headers: { 'Retry-After': String(allowance.retryAfterSeconds) },
    })
  }

  const res = await githubFetchJson(path, {
    headers: { 'User-Agent': 'PROVN-Repo-Spotlight' },
  })

  if (res.rateLimited || res.status === 403 || res.status === 429) {
    recordUpstreamRateLimit('github-rest', res.resetAt ?? undefined)
  } else if (res.ok) {
    recordUpstreamSuccess('github-rest')
  }

  if (res.status === 0) {
    return new Response(null, { status: 503 })
  }
  if (res.status === 204) {
    return new Response(null, { status: 204 })
  }
  return new Response(res.data !== null ? JSON.stringify(res.data) : null, {
    status: res.status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function classifyHttpError(status: number): 'not_found' | 'rate_limited' | 'unavailable' {
  if (status === 404) return 'not_found'
  if (status === 403 || status === 429) return 'rate_limited'
  return 'unavailable'
}

export async function fetchRepoSpotlight(owner: string, name: string): Promise<RepoSpotlightResult> {
  if (!isValidRepoOwner(owner) || !isValidRepoName(name)) {
    return { ok: false, reason: 'invalid' }
  }
  if (getSystemFlags().disableRepoSpotlight) {
    return { ok: false, reason: 'unavailable' }
  }

  const encodedOwner = encodeURIComponent(owner)
  const encodedName = encodeURIComponent(name)

  try {
    const [repoRes, contribRes] = await Promise.all([
      githubRepoGet(`/repos/${encodedOwner}/${encodedName}`),
      githubRepoGet(`/repos/${encodedOwner}/${encodedName}/contributors?per_page=30&anon=false`),
    ])

    if (!repoRes.ok) {
      return { ok: false, reason: classifyHttpError(repoRes.status) }
    }

    const repoJson = (await repoRes.json()) as RawGithubRepo
    if (repoJson.private) {
      return { ok: false, reason: 'not_found' }
    }

    let rawContributors: RawGithubContributor[] = []
    if (contribRes.status === 204) {
      rawContributors = []
    } else if (!contribRes.ok) {
      return { ok: false, reason: classifyHttpError(contribRes.status) }
    } else {
      const parsed = await contribRes.json()
      rawContributors = Array.isArray(parsed) ? (parsed as RawGithubContributor[]) : []
    }

    const canonicalOwner = repoJson.owner?.login && isValidRepoOwner(repoJson.owner.login)
      ? repoJson.owner.login
      : owner
    const canonicalName = repoJson.name && isValidRepoName(repoJson.name)
      ? repoJson.name
      : name
    const contributors = formatContributors(rawContributors, DEFAULT_CONTRIBUTOR_LIMIT)
    const totalTopContributions = contributors.reduce((sum, c) => sum + c.contributions, 0)

    const spdx = repoJson.license?.spdx_id?.trim()
    const licenseName = repoJson.license?.name?.trim()
    const license = spdx && spdx !== 'NOASSERTION' ? spdx : licenseName || null

    const topics = Array.isArray(repoJson.topics)
      ? repoJson.topics.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).slice(0, 6)
      : []

    return {
      ok: true,
      repo: {
        owner: canonicalOwner,
        name: canonicalName,
        fullName: `${canonicalOwner}/${canonicalName}`,
        githubUrl: `https://github.com/${encodeURIComponent(canonicalOwner)}/${encodeURIComponent(canonicalName)}`,
        description: typeof repoJson.description === 'string' ? repoJson.description : null,
        stars: typeof repoJson.stargazers_count === 'number' ? repoJson.stargazers_count : 0,
        forks: typeof repoJson.forks_count === 'number' ? repoJson.forks_count : 0,
        openIssues: typeof repoJson.open_issues_count === 'number' ? repoJson.open_issues_count : 0,
        language: typeof repoJson.language === 'string' ? repoJson.language : null,
        license,
        topics,
        homepage: normalizeWebsite(repoJson.homepage ?? null),
        archived: Boolean(repoJson.archived),
        pushedAt: typeof repoJson.pushed_at === 'string' ? repoJson.pushed_at : null,
        contributors,
        totalTopContributions,
        fetchedAt: new Date().toISOString(),
      },
    }
  } catch {
    return { ok: false, reason: 'unavailable' }
  }
}

class RepoSpotlightFetchError extends Error {
  constructor(public reason: RepoSpotlightErrorReason) {
    super(reason)
  }
}

type CachedRepoSpotlightResult =
  | { ok: true; repo: RepoSpotlightData }
  | { ok: false; reason: 'not_found' }

// Return definitive not_found so deleted repos replace stale cached entries on revalidation,
// while throwing on transient rate_limited/unavailable errors so outages are never cached.
const cachedRepoSpotlight = unstable_cache(
  async (owner: string, name: string): Promise<CachedRepoSpotlightResult> => {
    const result = await fetchRepoSpotlight(owner, name)
    if (!result.ok) {
      if (result.reason === 'not_found') {
        return { ok: false, reason: 'not_found' }
      }
      throw new RepoSpotlightFetchError(result.reason)
    }
    return { ok: true, repo: result.repo }
  },
  ['repo-spotlight-v2'],
  { revalidate: REPO_SPOTLIGHT_REVALIDATE_SECONDS }
)

export async function loadRepoSpotlight(owner: string, name: string): Promise<RepoSpotlightResult> {
  if (!isValidRepoOwner(owner) || !isValidRepoName(name)) {
    return { ok: false, reason: 'invalid' }
  }
  try {
    return await cachedRepoSpotlight(owner.toLowerCase(), name.toLowerCase())
  } catch (error) {
    return {
      ok: false,
      reason: error instanceof RepoSpotlightFetchError ? error.reason : 'unavailable',
    }
  }
}
