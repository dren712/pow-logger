import { isValidGithubLogin, type BuilderProfile } from './githubProfile'
import { compact } from './profileFormat'

export type MatchupWinner = 'a' | 'b' | 'tie'

export type CompareParamsResult =
  | { ok: true; a: string; b: string }
  | { ok: false; reason: 'missing' | 'invalid' | 'same'; a: string; b: string }

export interface CompareMetric {
  key: 'mergedExternalPrs' | 'stars' | 'externalRepos' | 'ownRepos'
  label: string
  aValue: number
  bValue: number
  aDisplay: string
  bDisplay: string
  aCapped: boolean
  bCapped: boolean
  winner: MatchupWinner
}

export interface CompareBuilderSummary {
  login: string
  handle: string
  displayName: string
  tier: string
  score: number
  avatarUrl: string
  mergedPrsDisplay: string
  starsDisplay: string
  externalReposDisplay: string
  ownReposDisplay: string
  contributionsCapped: boolean
}

export interface CompareMatchup {
  a: CompareBuilderSummary
  b: CompareBuilderSummary
  overallWinner: MatchupWinner
  scoreDiff: number
  verdictLabel: string
  metrics: CompareMetric[]
  aCategoryWins: number
  bCategoryWins: number
}

const CONTROL_CHARS_RE = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g
const SAFE_AVATAR_HOSTS = new Set([
  'avatars.githubusercontent.com',
  'github.com',
])

export function sanitizeCompareLogin(raw: string | null | undefined): string {
  return (raw ?? '').trim().replace(/^@+/, '')
}

export function parseCompareParams(
  aRaw: string | null | undefined,
  bRaw: string | null | undefined
): CompareParamsResult {
  const a = sanitizeCompareLogin(aRaw)
  const b = sanitizeCompareLogin(bRaw)

  if (!a && !b) {
    return { ok: false, reason: 'missing', a, b }
  }
  if ((a && !isValidGithubLogin(a)) || (b && !isValidGithubLogin(b))) {
    return { ok: false, reason: 'invalid', a, b }
  }
  if (!a || !b) {
    return { ok: false, reason: 'missing', a, b }
  }
  if (a.toLowerCase() === b.toLowerCase()) {
    return { ok: false, reason: 'same', a, b }
  }
  return { ok: true, a, b }
}

// Respects lower-bound capped counts: if a side is capped (true value >= shown),
// it can only win when strictly greater than an uncapped opponent, and never loses.
export function pickMetricWinner(
  a: number,
  b: number,
  aCapped = false,
  bCapped = false
): MatchupWinner {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 'tie'
  if (aCapped && bCapped) return 'tie'
  if (aCapped) return a > b ? 'a' : 'tie'
  if (bCapped) return b > a ? 'b' : 'tie'
  if (a > b) return 'a'
  if (b > a) return 'b'
  return 'tie'
}

export function truncateDisplayText(
  value: string | null | undefined,
  maxLength: number
): string {
  if (!value || maxLength <= 0) return ''
  const cleaned = value.replace(CONTROL_CHARS_RE, '').replace(/\s+/g, ' ').trim()
  if (!cleaned) return ''
  const chars = Array.from(cleaned)
  if (chars.length <= maxLength) return cleaned
  if (maxLength === 1) return '…'
  return `${chars.slice(0, maxLength - 1).join('').trimEnd()}…`
}

export function formatCompareCount(value: number, capped = false): string {
  if (!Number.isFinite(value)) return '0'
  const safe = Math.max(0, Math.round(value))
  return `${compact(safe)}${capped ? '+' : ''}`
}

export function formatBuilderDisplayName(
  profile: Pick<BuilderProfile, 'name' | 'login'>,
  maxLength = 22
): string {
  const name = truncateDisplayText(profile.name, maxLength)
  if (name) return name
  return truncateDisplayText(profile.login, maxLength)
}

export function isSafeAvatarUrl(url: string | null | undefined): boolean {
  if (!url) return false
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:') return false
    const host = parsed.hostname.toLowerCase()
    return SAFE_AVATAR_HOSTS.has(host) || host.endsWith('.githubusercontent.com')
  } catch {
    return false
  }
}

function summarizeBuilder(profile: BuilderProfile): CompareBuilderSummary {
  const safeScore = Number.isFinite(profile.score)
    ? Math.max(0, Math.min(100, Math.round(profile.score)))
    : 0
  return {
    login: profile.login,
    handle: `@${truncateDisplayText(profile.login, 24)}`,
    displayName: formatBuilderDisplayName(profile, 22),
    tier: truncateDisplayText(profile.tier, 16) || 'Starter',
    score: safeScore,
    avatarUrl: profile.avatarUrl,
    mergedPrsDisplay: formatCompareCount(profile.stats.mergedExternalPrs),
    starsDisplay: formatCompareCount(profile.stats.stars),
    externalReposDisplay: formatCompareCount(
      profile.stats.externalRepos,
      profile.contributionsCapped
    ),
    ownReposDisplay: formatCompareCount(profile.stats.ownRepos),
    contributionsCapped: profile.contributionsCapped,
  }
}

export function buildCompareMatchup(
  a: BuilderProfile,
  b: BuilderProfile
): CompareMatchup {
  const summaryA = summarizeBuilder(a)
  const summaryB = summarizeBuilder(b)

  const overallWinner = pickMetricWinner(summaryA.score, summaryB.score)
  const scoreDiff = Math.abs(summaryA.score - summaryB.score)

  const metrics: CompareMetric[] = [
    {
      key: 'mergedExternalPrs',
      label: 'Merged PRs',
      aValue: a.stats.mergedExternalPrs,
      bValue: b.stats.mergedExternalPrs,
      aDisplay: summaryA.mergedPrsDisplay,
      bDisplay: summaryB.mergedPrsDisplay,
      aCapped: false,
      bCapped: false,
      winner: pickMetricWinner(a.stats.mergedExternalPrs, b.stats.mergedExternalPrs),
    },
    {
      key: 'stars',
      label: 'Stars',
      aValue: a.stats.stars,
      bValue: b.stats.stars,
      aDisplay: summaryA.starsDisplay,
      bDisplay: summaryB.starsDisplay,
      aCapped: false,
      bCapped: false,
      winner: pickMetricWinner(a.stats.stars, b.stats.stars),
    },
    {
      key: 'externalRepos',
      label: 'Projects',
      aValue: a.stats.externalRepos,
      bValue: b.stats.externalRepos,
      aDisplay: summaryA.externalReposDisplay,
      bDisplay: summaryB.externalReposDisplay,
      aCapped: a.contributionsCapped,
      bCapped: b.contributionsCapped,
      winner: pickMetricWinner(
        a.stats.externalRepos,
        b.stats.externalRepos,
        a.contributionsCapped,
        b.contributionsCapped
      ),
    },
    {
      key: 'ownRepos',
      label: 'Public repos',
      aValue: a.stats.ownRepos,
      bValue: b.stats.ownRepos,
      aDisplay: summaryA.ownReposDisplay,
      bDisplay: summaryB.ownReposDisplay,
      aCapped: false,
      bCapped: false,
      winner: pickMetricWinner(a.stats.ownRepos, b.stats.ownRepos),
    },
  ]

  const aCategoryWins = metrics.filter((m) => m.winner === 'a').length
  const bCategoryWins = metrics.filter((m) => m.winner === 'b').length

  const verdictLabel =
    overallWinner === 'tie'
      ? `TIED · ${summaryA.score} — ${summaryB.score}`
      : overallWinner === 'a'
        ? `@${truncateDisplayText(a.login, 18)} LEADS +${scoreDiff}`
        : `@${truncateDisplayText(b.login, 18)} LEADS +${scoreDiff}`

  return {
    a: summaryA,
    b: summaryB,
    overallWinner,
    scoreDiff,
    verdictLabel,
    metrics,
    aCategoryWins,
    bCategoryWins,
  }
}
