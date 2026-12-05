import { SITE } from './profileFormat'
import { monthName } from './yearStats'

export type YearCardThemeId = 'emerald' | 'gold' | 'light'

export const YEAR_CARD_THEME_IDS: readonly YearCardThemeId[] = ['emerald', 'gold', 'light'] as const
export const DEFAULT_YEAR_CARD_THEME: YearCardThemeId = 'emerald'

export interface YearCardTheme {
  id: YearCardThemeId
  label: string
  shortLabel: string
  description: string
  swatch: string
  swatchBg: string
  bg: string
  bgGradient: string
  surface: string
  surfaceAlt: string
  border: string
  accent: string
  accentSoft: string
  accentBorder: string
  text: string
  muted: string
  faint: string
  tierBg: string
  tierText: string
  tierBorder: string
}

export const YEAR_CARD_THEMES: Record<YearCardThemeId, YearCardTheme> = {
  emerald: {
    id: 'emerald',
    label: 'Emerald Dark',
    shortLabel: 'Emerald',
    description: 'PROVN signature dark editorial canvas with emerald accents.',
    swatch: '#2ee59d',
    swatchBg: '#060709',
    bg: '#060709',
    bgGradient: 'linear-gradient(135deg, #060709 0%, #0b1118 55%, #07130f 100%)',
    surface: '#0c0f14',
    surfaceAlt: '#11151c',
    border: '#1c222c',
    accent: '#2ee59d',
    accentSoft: 'rgba(46, 229, 157, 0.12)',
    accentBorder: 'rgba(46, 229, 157, 0.35)',
    text: '#f0f3f8',
    muted: '#8a93a3',
    faint: '#5c6473',
    tierBg: 'rgba(46, 229, 157, 0.12)',
    tierText: '#2ee59d',
    tierBorder: 'rgba(46, 229, 157, 0.45)',
  },
  gold: {
    id: 'gold',
    label: 'Obsidian Gold',
    shortLabel: 'Gold',
    description: 'Deep obsidian matte surface with warm forged-gold highlights.',
    swatch: '#f5c451',
    swatchBg: '#0a0907',
    bg: '#0a0907',
    bgGradient: 'linear-gradient(135deg, #0a0907 0%, #15120b 55%, #1c160a 100%)',
    surface: '#12100b',
    surfaceAlt: '#19150e',
    border: '#2c2416',
    accent: '#f5c451',
    accentSoft: 'rgba(245, 196, 81, 0.12)',
    accentBorder: 'rgba(245, 196, 81, 0.38)',
    text: '#faf6ee',
    muted: '#a89d86',
    faint: '#746b58',
    tierBg: 'rgba(245, 196, 81, 0.14)',
    tierText: '#f5c451',
    tierBorder: 'rgba(245, 196, 81, 0.45)',
  },
  light: {
    id: 'light',
    label: 'Paper Light',
    shortLabel: 'Light',
    description: 'High-contrast editorial paper finish built for bright feeds.',
    swatch: '#0b7a4f',
    swatchBg: '#f8f9fb',
    bg: '#f8f9fb',
    bgGradient: 'linear-gradient(135deg, #ffffff 0%, #f5f7fa 60%, #edf5f1 100%)',
    surface: '#ffffff',
    surfaceAlt: '#f2f4f7',
    border: '#d9dfe8',
    accent: '#0b7a4f',
    accentSoft: 'rgba(11, 122, 79, 0.1)',
    accentBorder: 'rgba(11, 122, 79, 0.3)',
    text: '#0b0d11',
    muted: '#4b5563',
    faint: '#6b7280',
    tierBg: 'rgba(11, 122, 79, 0.1)',
    tierText: '#0b7a4f',
    tierBorder: 'rgba(11, 122, 79, 0.35)',
  },
}

const VALID_THEME_SET = new Set<string>(YEAR_CARD_THEME_IDS)

export function parseYearCardTheme(raw?: string | string[] | null): YearCardThemeId {
  const value = Array.isArray(raw) ? raw[0] : raw
  if (typeof value !== 'string') return DEFAULT_YEAR_CARD_THEME
  const normalized = value.trim().toLowerCase()
  if (VALID_THEME_SET.has(normalized)) {
    return normalized as YearCardThemeId
  }
  return DEFAULT_YEAR_CARD_THEME
}

export function getYearCardTheme(raw?: string | string[] | null): YearCardTheme {
  return YEAR_CARD_THEMES[parseYearCardTheme(raw)]
}

export interface YearCardShareStats {
  username: string
  year?: number
  total: number
  repos: number
  capped?: boolean
  tier?: string
  bestMonth?: { month: number; mergedPrs: number } | null
  languages?: { name: string; repos?: number }[]
  topRepo?: string | null
  url?: string
}

function sanitizeHandle(raw: string): string {
  return raw.trim().replace(/^@+/, '').replace(/[\r\n\t]/g, '').slice(0, 39)
}

function sanitizeInline(raw: string, maxLen = 60): string {
  return raw.trim().replace(/[\r\n\t]+/g, ' ').slice(0, maxLen)
}

function buildCardUrl(username: string, year: number, explicitUrl?: string): string {
  if (explicitUrl && explicitUrl.trim()) {
    return explicitUrl.trim()
  }
  const clean = sanitizeHandle(username).toLowerCase()
  return `${SITE}/gh/${encodeURIComponent(clean)}/${year}`
}

function formatCount(n: number): string {
  const safe = Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0
  return safe.toLocaleString('en-US')
}

export function buildYearCardXPost(stats: YearCardShareStats): string {
  const year = Number.isInteger(stats.year) ? (stats.year as number) : 2026
  const handle = sanitizeHandle(stats.username)
  const url = buildCardUrl(handle, year, stats.url)
  const total = Number.isFinite(stats.total) && stats.total > 0 ? Math.floor(stats.total) : 0
  const repos = Number.isFinite(stats.repos) && stats.repos > 0 ? Math.floor(stats.repos) : 0
  const repoLabel = `${formatCount(repos)}${stats.capped ? '+' : ''} ${repos === 1 ? 'repo' : 'repos'}`

  if (total === 0) {
    return `My ${year} in merged PRs on PROVN (@${handle}) — tracking public GitHub merges, no login.\n\nGet yours in 5s: ${url}`
  }

  const prLabel = `${formatCount(total)} merged ${total === 1 ? 'PR' : 'PRs'}`
  const headline = `My ${year} in merged PRs: ${prLabel} across ${repoLabel}`
  const details: string[] = []

  if (stats.topRepo && stats.topRepo.trim()) {
    details.push(`top repo ${sanitizeInline(stats.topRepo, 45)}`)
  } else if (stats.bestMonth && stats.bestMonth.month >= 1 && stats.bestMonth.month <= 12) {
    details.push(`best month: ${monthName(stats.bestMonth.month)} (${formatCount(stats.bestMonth.mergedPrs)})`)
  }

  const langs = (stats.languages ?? [])
    .map((l) => sanitizeInline(l.name, 24))
    .filter(Boolean)
    .slice(0, 3)
  if (langs.length > 0) {
    details.push(langs.join(', '))
  }

  if (stats.tier && stats.tier.trim()) {
    details.push(`${sanitizeInline(stats.tier, 20)} tier`)
  }

  const footer = `\n\nVerified from public GitHub data on PROVN — get yours: ${url}`
  const withAllDetails = details.length > 0 ? `${headline} (${details.join(' · ')}).${footer}` : `${headline}.${footer}`
  if (withAllDetails.length <= 280) {
    return withAllDetails
  }

  const compactDetails = details.slice(0, 1)
  const withOneDetail =
    compactDetails.length > 0 ? `${headline} (${compactDetails[0]}).${footer}` : `${headline}.${footer}`
  if (withOneDetail.length <= 280) {
    return withOneDetail
  }

  return `${headline}.${footer}`
}

export function buildYearCardLinkedInPost(stats: YearCardShareStats): string {
  const year = Number.isInteger(stats.year) ? (stats.year as number) : 2026
  const handle = sanitizeHandle(stats.username)
  const url = buildCardUrl(handle, year, stats.url)
  const total = Number.isFinite(stats.total) && stats.total > 0 ? Math.floor(stats.total) : 0
  const repos = Number.isFinite(stats.repos) && stats.repos > 0 ? Math.floor(stats.repos) : 0
  const repoLabel = `${formatCount(repos)}${stats.capped ? '+' : ''} public ${repos === 1 ? 'repository' : 'repositories'}`

  if (total === 0) {
    return [
      `Sharing my ${year} GitHub proof-of-work card (@${handle}) generated on PROVN.`,
      '',
      `Verified directly from public merged pull requests — no login required: ${url}`,
    ].join('\n')
  }

  const bullets: string[] = [
    `• ${formatCount(total)} public merged ${total === 1 ? 'PR' : 'PRs'} in ${year}`,
    `• ${repoLabel} shipped to`,
  ]

  if (stats.topRepo && stats.topRepo.trim()) {
    bullets.push(`• Top repository: ${sanitizeInline(stats.topRepo, 60)}`)
  }

  if (stats.bestMonth && stats.bestMonth.month >= 1 && stats.bestMonth.month <= 12) {
    bullets.push(
      `• Peak month: ${monthName(stats.bestMonth.month)} (${formatCount(stats.bestMonth.mergedPrs)} merged ${stats.bestMonth.mergedPrs === 1 ? 'PR' : 'PRs'})`
    )
  }

  const langs = (stats.languages ?? [])
    .map((l) => sanitizeInline(l.name, 24))
    .filter(Boolean)
    .slice(0, 3)
  if (langs.length > 0) {
    bullets.push(`• Primary languages: ${langs.join(', ')}`)
  }

  if (stats.tier && stats.tier.trim()) {
    bullets.push(`• Year tier: ${sanitizeInline(stats.tier, 24)}`)
  }

  return [
    `My ${year} in merged PRs (@${handle}) — verified directly from public GitHub data:`,
    '',
    ...bullets,
    '',
    `Generate your own 2026 card in 5 seconds on PROVN (no login): ${url}`,
  ].join('\n')
}

export function buildYearCardSharePosts(stats: YearCardShareStats): { x: string; linkedin: string } {
  return {
    x: buildYearCardXPost(stats),
    linkedin: buildYearCardLinkedInPost(stats),
  }
}
