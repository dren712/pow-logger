import { unstable_cache } from 'next/cache'
import { githubGet, isValidGithubLogin } from './githubProfile'
import {
  DEFAULT_MAX_STALE_SECONDS,
  readProfileSnapshot,
  snapshotCacheKey,
  writeProfileSnapshot,
} from './profileSnapshotStore'
import { computeYearStats, type YearPr } from './yearStats'

const YEAR_STATS_REVALIDATE_SECONDS = 86400

interface SearchPr {
  id: number
  repository_url: string
  pull_request: { merged_at: string | null }
}

type YearStatsPayload = ReturnType<typeof computeYearStats> & {
  capped: boolean
  total: number
}

const cachedYear = unstable_cache(async (username: string, year: number): Promise<YearStatsPayload | null> => {
  const cacheKey = snapshotCacheKey('year', `${username}:${year}`)
  const freshSnapshot = await readProfileSnapshot<YearStatsPayload>(cacheKey, {
    allowStale: false,
  })
  if (freshSnapshot) {
    return freshSnapshot.payload
  }

  const user = await githubGet(`/users/${username}`)
  if (user.status === 404) return null
  if (!user.ok) throw new Error('GitHub unavailable')
  if ((await user.json()).type !== 'User') return null
  const query = encodeURIComponent(`author:${username} is:pr is:merged is:public merged:${year}-01-01..${year}-12-31`)
  const items = new Map<number, SearchPr>()
  let total = 0
  for (let page = 1; page <= 10; page++) {
    const response = await githubGet(`/search/issues?q=${query}&per_page=100&page=${page}&sort=created&order=asc`)
    if (!response.ok) throw new Error('GitHub search unavailable')
    const body = await response.json() as { total_count: number; incomplete_results: boolean; items: SearchPr[] }
    if (body.incomplete_results) throw new Error('Incomplete GitHub search')
    total = body.total_count
    for (const pr of body.items) items.set(pr.id, pr)
    if (page * 100 >= total) break
  }
  const languages = new Map<string, string | null>()
  for (const pr of items.values()) {
    if (languages.has(pr.repository_url)) continue
    const path = new URL(pr.repository_url)
    if (path.origin !== 'https://api.github.com' || !/^\/repos\/[^/]+\/[^/]+$/.test(path.pathname)) throw new Error('Invalid repository')
    const response = await githubGet(path.pathname)
    if (!response.ok) throw new Error('GitHub repository unavailable')
    languages.set(pr.repository_url, (await response.json()).language || null)
  }
  const prs: YearPr[] = [...items.values()].map(pr => ({
    id: pr.id, mergedAt: pr.pull_request.merged_at,
    repo: pr.repository_url, language: languages.get(pr.repository_url) || null,
  }))
  const payload: YearStatsPayload = {
    ...computeYearStats(username, year, prs),
    capped: total > items.size,
    total,
  }
  await writeProfileSnapshot(cacheKey, 'year', payload, YEAR_STATS_REVALIDATE_SECONDS)
  return payload
}, ['builder-year-v1'], { revalidate: YEAR_STATS_REVALIDATE_SECONDS })

export async function loadYearStats(username: string, year: number) {
  if (!isValidGithubLogin(username)) return { ok: false, reason: 'invalid' } as const
  if (!Number.isInteger(year) || year < 2008 || year > 9999) return { ok: false, reason: 'invalid' } as const
  const normalized = username.toLowerCase()
  try {
    const stats = await cachedYear(normalized, year)
    return stats ? { ok: true, stats } as const : { ok: false, reason: 'not_found' } as const
  } catch {
    const staleSnapshot = await readProfileSnapshot<YearStatsPayload>(
      snapshotCacheKey('year', `${normalized}:${year}`),
      { allowStale: true, maxStaleSeconds: DEFAULT_MAX_STALE_SECONDS }
    )
    if (staleSnapshot) {
      return { ok: true, stats: staleSnapshot.payload } as const
    }
    return { ok: false, reason: 'unavailable' } as const
  }
}
