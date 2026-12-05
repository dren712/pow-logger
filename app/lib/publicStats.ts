import { createClient } from '@supabase/supabase-js'
import { isConfiguredSupabaseUrl } from './canonicalMessage'
import { getTier } from './githubProfile'

export const TIER_ORDER = ['Legend', 'Veteran', 'Shipper', 'Builder', 'Starter'] as const
export type BuilderTier = (typeof TIER_ORDER)[number]

const TIER_SET = new Set<string>(TIER_ORDER)

export interface PublicStatsRow {
  score: number | null
  tier: string | null
  merged_external_prs: number | null
  external_repos: number | null
  stars: number | null
  top_language: string | null
  updated_at?: string | null
}

export interface TierBreakdownItem {
  tier: BuilderTier
  count: number
  percentage: number
}

export interface LanguageBreakdownItem {
  language: string
  count: number
  percentage: number
}

export interface PublicStats {
  totalBuilders: number
  totalMergedPrs: number
  totalExternalRepos: number
  totalStars: number
  averageScore: number
  tiers: TierBreakdownItem[]
  topLanguages: LanguageBreakdownItem[]
  latestUpdatedAt: string | null
}

export interface PublicStatsResult {
  stats: PublicStats
  available: boolean
}

function nonNegativeInt(value: number | null | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return 0
  return Math.floor(value)
}

function resolveTier(tier: string | null | undefined, score: number): BuilderTier {
  if (tier && TIER_SET.has(tier)) return tier as BuilderTier
  const derived = getTier(score)
  return TIER_SET.has(derived) ? (derived as BuilderTier) : 'Starter'
}

export function computePublicStats(
  rows: ReadonlyArray<PublicStatsRow>,
  maxLanguages = 8
): PublicStats {
  const totalBuilders = rows.length
  const tierCounts = new Map<BuilderTier, number>(TIER_ORDER.map((tier) => [tier, 0]))
  const languageCounts = new Map<string, number>()

  let totalMergedPrs = 0
  let totalExternalRepos = 0
  let totalStars = 0
  let totalScore = 0
  let latestTimestampMs = -Infinity
  let latestUpdatedAt: string | null = null

  for (const row of rows) {
    const score = nonNegativeInt(row.score)
    totalScore += score
    totalMergedPrs += nonNegativeInt(row.merged_external_prs)
    totalExternalRepos += nonNegativeInt(row.external_repos)
    totalStars += nonNegativeInt(row.stars)

    const tier = resolveTier(row.tier, score)
    tierCounts.set(tier, (tierCounts.get(tier) ?? 0) + 1)

    const lang = row.top_language?.trim()
    if (lang) {
      languageCounts.set(lang, (languageCounts.get(lang) ?? 0) + 1)
    }

    if (row.updated_at) {
      const parsedMs = Date.parse(row.updated_at)
      if (Number.isFinite(parsedMs) && parsedMs > latestTimestampMs) {
        latestTimestampMs = parsedMs
        latestUpdatedAt = new Date(parsedMs).toISOString()
      }
    }
  }

  const averageScore = totalBuilders > 0 ? Math.round(totalScore / totalBuilders) : 0

  const tiers: TierBreakdownItem[] = TIER_ORDER.map((tier) => {
    const count = tierCounts.get(tier) ?? 0
    return {
      tier,
      count,
      percentage: totalBuilders > 0 ? Math.round((count / totalBuilders) * 100) : 0,
    }
  })

  const limit = Math.max(0, Math.floor(maxLanguages))
  const topLanguages: LanguageBreakdownItem[] = Array.from(languageCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([language, count]) => ({
      language,
      count,
      percentage: totalBuilders > 0 ? Math.round((count / totalBuilders) * 100) : 0,
    }))

  return {
    totalBuilders,
    totalMergedPrs,
    totalExternalRepos,
    totalStars,
    averageScore,
    tiers,
    topLanguages,
    latestUpdatedAt,
  }
}

const PAGE_SIZE = 1000
const MAX_PAGES = 10

export async function fetchPublicStats(): Promise<PublicStatsResult> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!key || !isConfiguredSupabaseUrl(supabaseUrl)) {
    return { stats: computePublicStats([]), available: false }
  }

  try {
    const supabase = createClient(supabaseUrl, key, { auth: { persistSession: false } })
    const rows: PublicStatsRow[] = []

    for (let page = 0; page < MAX_PAGES; page += 1) {
      const from = page * PAGE_SIZE
      const to = from + PAGE_SIZE - 1
      const { data, error } = await supabase
        .from('builder_profiles')
        .select('score,tier,merged_external_prs,external_repos,stars,top_language,updated_at')
        .range(from, to)

      if (error) {
        if (page === 0) {
          return { stats: computePublicStats([]), available: false }
        }
        break
      }

      const batch = (data || []) as PublicStatsRow[]
      rows.push(...batch)
      if (batch.length < PAGE_SIZE) break
    }

    return { stats: computePublicStats(rows), available: true }
  } catch {
    return { stats: computePublicStats([]), available: false }
  }
}
