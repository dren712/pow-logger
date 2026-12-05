import type { BuilderProfile } from './githubProfile'
import { SITE, formatMonth, plural, profileSummary } from './profileFormat'

export const JSON_RESUME_SCHEMA =
  'https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json'

export type ResumeExportFormat = 'json' | 'md'

export interface JsonResumeProfile {
  network: string
  username: string
  url: string
}

export interface JsonResumeLocation {
  address: string
}

export interface JsonResumeBasics {
  name: string
  label: string
  image: string
  url: string
  summary: string
  location?: JsonResumeLocation
  profiles: JsonResumeProfile[]
}

export interface JsonResumeProject {
  name: string
  description: string
  highlights: string[]
  keywords?: string[]
  url: string
  roles: string[]
  entity: string
  type: 'open-source' | 'repository'
  endDate?: string
}

export interface JsonResumeSkill {
  name: string
  level: string
  keywords: string[]
}

export interface JsonResumeAward {
  title: string
  date: string
  awarder: string
  summary: string
}

export interface JsonResumeMeta {
  canonical: string
  version: string
  lastModified: string
  provn: {
    profileUrl: string
    resumeUrl: string
    verificationUrl: string
    fingerprint: string
    algorithm: 'SHA-256'
    score: number
    tier: string
    githubId: number
    generatedAt: string
    stats: BuilderProfile['stats']
  }
}

export interface JsonResume {
  $schema: string
  basics: JsonResumeBasics
  projects: JsonResumeProject[]
  skills: JsonResumeSkill[]
  awards: JsonResumeAward[]
  meta: JsonResumeMeta
}

export function cleanPlainText(input: string | null | undefined): string {
  if (!input) return ''
  return input
    .replace(/:[a-z0-9_+-]{2,40}:/gi, ' ')
    .replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\u{FE0F}\u{200D}\u{20E3}\u{1F3FB}-\u{1F3FF}]/gu, ' ')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/^[\s\-–—·|:]+/, '')
    .trim()
}

export function escapeMarkdown(input: string | null | undefined): string {
  const cleaned = cleanPlainText(input)
  if (!cleaned) return ''
  return cleaned
    .replace(/\\/g, '\\\\')
    .replace(/([`*_{}[\]|])/g, '\\$1')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/^([#+-])(\s)/, '\\$1$2')
}

export function safeHttpUrl(url: string | null | undefined): string | null {
  if (!url) return null
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    return parsed
      .toString()
      .replace(/\(/g, '%28')
      .replace(/\)/g, '%29')
      .replace(/\s/g, '%20')
  } catch {
    return null
  }
}

function mdLink(label: string, url: string | null | undefined): string {
  const escapedLabel = escapeMarkdown(label)
  const safe = safeHttpUrl(url)
  if (!safe) return escapedLabel
  return `[${escapedLabel}](${safe})`
}

function toIsoDate(iso: string | null | undefined): string | undefined {
  if (!iso) return undefined
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return undefined
  return date.toISOString().slice(0, 10)
}

function skillLevel(repos: number): string {
  if (repos >= 10) return 'Primary'
  if (repos >= 3) return 'Proficient'
  return 'Familiar'
}

export function parseResumeFormat(raw: string | null | undefined): ResumeExportFormat | null {
  if (raw == null || raw === '') return 'json'
  const normalized = raw.trim().toLowerCase()
  if (normalized === 'json') return 'json'
  if (normalized === 'md' || normalized === 'markdown') return 'md'
  return null
}

export function resumeFilename(login: string, format: ResumeExportFormat): string {
  const safeLogin = login.toLowerCase().replace(/[^a-z0-9-]/g, '') || 'builder'
  return `${safeLogin}-provn-resume.${format}`
}

export function toJsonResume(profile: BuilderProfile): JsonResume {
  const profileUrl = `${SITE}/gh/${profile.login}`
  const resumeUrl = `${profileUrl}/resume`
  const displayName = cleanPlainText(profile.name) || profile.login
  const bio = cleanPlainText(profile.bio)
  const location = cleanPlainText(profile.location)
  const company = cleanPlainText(profile.company)
  const generatedDate = toIsoDate(profile.generatedAt) ?? new Date(0).toISOString().slice(0, 10)

  const label =
    bio ||
    (company
      ? `Open-Source Builder (${company}) · PROVN ${profile.tier}`
      : `Open-Source Builder · PROVN ${profile.tier} (${profile.score}/100)`)

  const basics: JsonResumeBasics = {
    name: displayName,
    label,
    image: profile.avatarUrl,
    url: safeHttpUrl(profile.website) ?? profileUrl,
    summary: profileSummary(profile),
    profiles: [
      {
        network: 'GitHub',
        username: profile.login,
        url: profile.githubUrl,
      },
      {
        network: 'PROVN',
        username: profile.login,
        url: profileUrl,
      },
    ],
  }

  if (location) {
    basics.location = { address: location }
  }

  const contributionProjects: JsonResumeProject[] = profile.contributions.map((c) => {
    const entity = c.repo.split('/')[0] || c.repo
    const endDate = toIsoDate(c.latest[0]?.mergedAt)
    const highlights = c.latest.map((pr) => {
      const title = cleanPlainText(pr.title) || 'Merged pull request'
      const month = formatMonth(pr.mergedAt)
      return month ? `${title} (${month}) — ${pr.url}` : `${title} — ${pr.url}`
    })

    const project: JsonResumeProject = {
      name: c.repo,
      description: `Open-source contributions (${plural(c.mergedPrs, 'merged pull request')})`,
      highlights,
      url: c.repoUrl,
      roles: ['Open-Source Contributor'],
      entity,
      type: 'open-source',
    }
    if (endDate) project.endDate = endDate
    return project
  })

  const ownProjects: JsonResumeProject[] = profile.topRepos.map((r) => {
    const description = cleanPlainText(r.description) || `Public repository maintained by @${profile.login}`
    const highlights: string[] = []
    if (r.stars > 0) highlights.push(plural(r.stars, 'GitHub star'))
    if (r.forks > 0) highlights.push(plural(r.forks, 'fork'))
    if (r.language) highlights.push(`Primary language: ${r.language}`)
    const endDate = toIsoDate(r.pushedAt)

    const project: JsonResumeProject = {
      name: r.name,
      description,
      highlights,
      url: r.url,
      roles: ['Author', 'Maintainer'],
      entity: profile.login,
      type: 'repository',
    }
    if (r.language) project.keywords = [r.language]
    if (endDate) project.endDate = endDate
    return project
  })

  const skills: JsonResumeSkill[] = profile.languages.map((lang) => ({
    name: lang.name,
    level: skillLevel(lang.repos),
    keywords: [plural(lang.repos, 'repository', 'repositories')],
  }))

  const awards: JsonResumeAward[] = [
    {
      title: `PROVN ${profile.tier} (${profile.score}/100)`,
      date: generatedDate,
      awarder: 'PROVN',
      summary: `Verified GitHub builder score of ${profile.score}/100 (${profile.tier} tier) backed by ${plural(profile.stats.mergedExternalPrs, 'merged external PR')} and ${plural(profile.stats.stars, 'star')}.`,
    },
  ]

  return {
    $schema: JSON_RESUME_SCHEMA,
    basics,
    projects: [...contributionProjects, ...ownProjects],
    skills,
    awards,
    meta: {
      canonical: `${SITE}/api/gh-resume/${encodeURIComponent(profile.login)}?format=json`,
      version: 'v1.0.0',
      lastModified: profile.generatedAt,
      provn: {
        profileUrl,
        resumeUrl,
        verificationUrl: profileUrl,
        fingerprint: profile.fingerprint,
        algorithm: 'SHA-256',
        score: profile.score,
        tier: profile.tier,
        githubId: profile.githubId,
        generatedAt: profile.generatedAt,
        stats: { ...profile.stats },
      },
    },
  }
}

export function toMarkdownResume(profile: BuilderProfile): string {
  const profileUrl = `${SITE}/gh/${profile.login}`
  const displayName = cleanPlainText(profile.name) || profile.login
  const bio = cleanPlainText(profile.bio)
  const location = cleanPlainText(profile.location)
  const company = cleanPlainText(profile.company)
  const safeWebsite = safeHttpUrl(profile.website)
  const generatedDate = toIsoDate(profile.generatedAt) ?? new Date(0).toISOString().slice(0, 10)

  const lines: string[] = []

  lines.push(`# ${escapeMarkdown(displayName)}`)
  if (bio) {
    lines.push('')
    lines.push(escapeMarkdown(bio))
  }

  const contactParts: string[] = []
  if (location) contactParts.push(escapeMarkdown(location))
  if (company) contactParts.push(escapeMarkdown(company))
  contactParts.push(mdLink(`github.com/${profile.login}`, profile.githubUrl))
  if (safeWebsite) {
    const label = safeWebsite.replace(/^https?:\/\//, '').replace(/\/$/, '')
    contactParts.push(mdLink(label, safeWebsite))
  }
  contactParts.push(mdLink(profileUrl.replace(/^https?:\/\//, ''), profileUrl))

  lines.push('')
  lines.push(contactParts.join(' · '))
  lines.push('')
  lines.push(
    `**PROVN Score:** ${profile.score}/100 (${escapeMarkdown(profile.tier)}) · Verified at ${mdLink(profileUrl.replace(/^https?:\/\//, ''), profileUrl)}`
  )

  lines.push('')
  lines.push('## Summary')
  lines.push('')
  lines.push(escapeMarkdown(profileSummary(profile)))
  lines.push('')
  lines.push(`- **Merged external PRs:** ${profile.stats.mergedExternalPrs.toLocaleString('en-US')}`)
  lines.push(
    `- **External projects:** ${profile.stats.externalRepos.toLocaleString('en-US')}${profile.contributionsCapped ? '+' : ''}`
  )
  lines.push(`- **Stars on own repositories:** ${profile.stats.stars.toLocaleString('en-US')}`)
  lines.push(`- **Public repositories:** ${profile.stats.ownRepos.toLocaleString('en-US')}`)

  if (profile.contributions.length > 0) {
    lines.push('')
    lines.push('## Open-Source Contributions')
    for (const c of profile.contributions) {
      lines.push('')
      lines.push(`### ${mdLink(c.repo, c.repoUrl)} — ${plural(c.mergedPrs, 'merged pull request')}`)
      if (c.latest.length > 0) {
        lines.push('')
        for (const pr of c.latest) {
          const title = cleanPlainText(pr.title) || 'Merged pull request'
          const month = formatMonth(pr.mergedAt)
          const suffix = month ? ` (${month})` : ''
          lines.push(`- ${mdLink(title, pr.url)}${suffix}`)
        }
      }
    }
    if (profile.contributionsCapped) {
      lines.push('')
      lines.push(
        `_Additional merged pull requests are listed at ${mdLink(profileUrl.replace(/^https?:\/\//, ''), profileUrl)}._`
      )
    }
  }

  if (profile.topRepos.length > 0) {
    lines.push('')
    lines.push('## Projects')
    lines.push('')
    for (const r of profile.topRepos) {
      const meta: string[] = []
      if (r.language) meta.push(escapeMarkdown(r.language))
      if (r.stars > 0) meta.push(plural(r.stars, 'star'))
      if (r.forks > 0) meta.push(plural(r.forks, 'fork'))
      const metaText = meta.length > 0 ? ` (${meta.join(' · ')})` : ''
      const desc = cleanPlainText(r.description)
      const descText = desc ? ` — ${escapeMarkdown(desc)}` : ''
      lines.push(`- **${mdLink(r.name, r.url)}**${metaText}${descText}`)
    }
  }

  if (profile.languages.length > 0) {
    lines.push('')
    lines.push('## Skills & Languages')
    lines.push('')
    lines.push(
      profile.languages
        .map((l) => `${escapeMarkdown(l.name)} (${plural(l.repos, 'repo')})`)
        .join(', ')
    )
  }

  lines.push('')
  lines.push('## Verification')
  lines.push('')
  lines.push(
    `Generated from public GitHub records on ${generatedDate}. Verify live at ${mdLink(profileUrl.replace(/^https?:\/\//, ''), profileUrl)}.`
  )
  lines.push('')
  lines.push(`SHA-256: \`${profile.fingerprint}\``)
  lines.push('')

  return lines.join('\n')
}
