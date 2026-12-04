import type { BuilderProfile } from './githubProfile'
import { SITE, profileSummary } from './profileFormat'

export interface SoftwareApplicationJsonLd {
  '@context': 'https://schema.org'
  '@type': 'SoftwareApplication'
  name: string
  alternateName: string
  url: string
  applicationCategory: string
  operatingSystem: string
  description: string
  isAccessibleForFree: boolean
  offers: {
    '@type': 'Offer'
    price: string
    priceCurrency: string
  }
  featureList: string[]
  creator: {
    '@type': 'Organization'
    name: string
    url: string
  }
}

export interface PersonProfileJsonLd {
  '@context': 'https://schema.org'
  '@type': 'ProfilePage'
  url: string
  name: string
  dateModified: string
  mainEntity: {
    '@type': 'Person'
    name: string
    alternateName: string
    identifier: string
    url: string
    image: string
    description: string
    sameAs: string[]
    worksFor?: {
      '@type': 'Organization'
      name: string
    }
    homeLocation?: {
      '@type': 'Place'
      name: string
    }
    knowsAbout?: string[]
  }
}

export function softwareApplicationJsonLd(): SoftwareApplicationJsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'PROVN',
    alternateName: 'PROVN Developer Résumé & Verified GitHub Profile',
    url: SITE,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Web',
    description:
      'Free developer résumé generator, 2026 GitHub year card, and verified GitHub profile built from merged pull requests and public repositories. Every claim links to proof.',
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    featureList: [
      'Verified GitHub developer profiles with SHA-256 evidence fingerprints',
      'Printable developer résumé built from merged pull requests',
      '2026 GitHub year-in-review cards and SVG README badges',
      'Public builder leaderboard and cryptographic proof verification',
    ],
    creator: {
      '@type': 'Organization',
      name: 'PROVN',
      url: SITE,
    },
  }
}

function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null
  const trimmed = value.trim()
  if (!/^https?:\/\//i.test(trimmed)) return null
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : null
  } catch {
    return null
  }
}

export function personProfileJsonLd(profile: BuilderProfile): PersonProfileJsonLd {
  const displayName = profile.name?.trim() || profile.login
  const profileUrl = `${SITE}/gh/${encodeURIComponent(profile.login)}`
  const sameAs: string[] = []
  const githubUrl = safeHttpUrl(profile.githubUrl)
  if (githubUrl) sameAs.push(githubUrl)
  const websiteUrl = safeHttpUrl(profile.website)
  if (websiteUrl && !sameAs.includes(websiteUrl)) sameAs.push(websiteUrl)

  const description = profile.bio?.trim() || profileSummary(profile)
  const company = profile.company?.trim()
  const location = profile.location?.trim()
  const languages = profile.languages.map((l) => l.name).filter(Boolean)

  const mainEntity: PersonProfileJsonLd['mainEntity'] = {
    '@type': 'Person',
    name: displayName,
    alternateName: `@${profile.login}`,
    identifier: profile.login,
    url: profileUrl,
    image: profile.avatarUrl,
    description,
    sameAs,
  }

  if (company) {
    mainEntity.worksFor = { '@type': 'Organization', name: company }
  }
  if (location) {
    mainEntity.homeLocation = { '@type': 'Place', name: location }
  }
  if (languages.length > 0) {
    mainEntity.knowsAbout = languages
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: profileUrl,
    name: `${displayName} — PROVN Verified Developer Profile`,
    dateModified: profile.generatedAt,
    mainEntity,
  }
}

// Escape characters that could break out of a <script type="application/ld+json"> block.
export function serializeJsonLd(data: SoftwareApplicationJsonLd | PersonProfileJsonLd): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}
