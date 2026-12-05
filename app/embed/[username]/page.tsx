import type { Metadata } from 'next'
import { connection } from 'next/server'
import { isValidGithubLogin } from '@/app/lib/githubProfile'
import { loadBuilderProfile } from '@/app/lib/builderProfileCache'
import { SITE, PROFILE_ERRORS, compact, languageColor } from '@/app/lib/profileFormat'
import { cleanText } from '@/app/components/builder-qa/RichText'

export const revalidate = 3600

export async function generateStaticParams() {
  return []
}

export const metadata: Metadata = {
  title: 'PROVN Verified Builder Embed',
  robots: { index: false, follow: true },
}

interface EmbedPageProps {
  params: Promise<{ username: string }>
  searchParams: Promise<{ theme?: string }>
}

function resolveTheme(raw: string | undefined): 'dark' | 'light' {
  return raw?.trim().toLowerCase() === 'light' ? 'light' : 'dark'
}

const TIER_STYLES_LIGHT: Record<string, { color: string; bg: string; border: string }> = {
  Legend: { color: '#9a6700', bg: 'rgba(154, 103, 0, 0.08)', border: 'rgba(154, 103, 0, 0.35)' },
  Veteran: { color: '#6b3fa0', bg: 'rgba(107, 63, 160, 0.08)', border: 'rgba(107, 63, 160, 0.35)' },
  Shipper: { color: '#087b50', bg: 'rgba(8, 123, 80, 0.08)', border: 'rgba(8, 123, 80, 0.35)' },
  Builder: { color: '#0b5cad', bg: 'rgba(11, 92, 173, 0.08)', border: 'rgba(11, 92, 173, 0.35)' },
  Starter: { color: '#4b5563', bg: 'rgba(75, 85, 99, 0.08)', border: 'rgba(75, 85, 99, 0.35)' },
}

export default async function EmbedBuilderCardPage({ params, searchParams }: EmbedPageProps) {
  const [{ username }, { theme: rawTheme }] = await Promise.all([params, searchParams])
  const theme = resolveTheme(rawTheme)
  const isLight = theme === 'light'

  const login = username.trim()
  const result = isValidGithubLogin(login)
    ? await loadBuilderProfile(login)
    : ({ ok: false, reason: 'invalid' } as const)

  if (!result.ok && (result.reason === 'rate_limited' || result.reason === 'unavailable')) {
    await connection()
  }

  const pageBg = isLight ? '#f8fafc' : '#060709'
  const cardBg = isLight ? '#ffffff' : '#0c0f14'
  const cardBorder = isLight ? '#d8e0e9' : '#1c222c'
  const dividerColor = isLight ? '#e6ecf2' : '#1c222c'
  const textPrimary = isLight ? '#0b0d11' : '#e8ecf2'
  const textMuted = isLight ? '#525c6b' : '#8a93a3'
  const textFaint = isLight ? '#6b7585' : '#5c6473'
  const accent = isLight ? '#087b50' : '#2ee59d'
  const chipBg = isLight ? '#f1f5f9' : '#11151c'

  const embedChromeCss = `
    html, body {
      background: ${pageBg} !important;
      background-color: ${pageBg} !important;
      background-image: none !important;
      min-height: 0 !important;
      margin: 0 !important;
      padding: 0 !important;
    }
    footer {
      display: none !important;
    }
  `

  if (!result.ok) {
    const err = PROFILE_ERRORS[result.reason] ?? PROFILE_ERRORS.unavailable
    return (
      <div
        className="pv flex w-full items-center justify-center p-2"
        style={{ backgroundColor: pageBg, color: textPrimary }}
      >
        <style>{embedChromeCss}</style>
        <article
          className="w-full max-w-[420px] rounded-2xl p-5"
          style={{ backgroundColor: cardBg, border: `1px solid ${cardBorder}` }}
        >
          <p className="pv-mono text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: accent }}>
            PROVN · Builder Card
          </p>
          <h1 className="mt-2 text-[16px] font-bold leading-snug" style={{ color: textPrimary }}>
            {err.title}
          </h1>
          <p className="mt-1.5 text-[13px] leading-relaxed" style={{ color: textMuted }}>
            {err.body}
          </p>
          <div
            className="mt-4 flex items-center justify-between pt-3 text-[11px]"
            style={{ borderTop: `1px solid ${dividerColor}` }}
          >
            <span style={{ color: textFaint }}>Public GitHub proof</span>
            <a
              href={`${SITE}/embed`}
              target="_blank"
              rel="noopener noreferrer"
              className="pv-mono font-semibold hover:underline"
              style={{ color: accent }}
            >
              Verified on PROVN ↗
            </a>
          </div>
        </article>
      </div>
    )
  }

  const p = result.profile
  const displayName = cleanText(p.name) || p.login
  const profileUrl = `${SITE}/gh/${encodeURIComponent(p.login)}`
  const topLanguages = p.languages.slice(0, 4)
  const lightTier = TIER_STYLES_LIGHT[p.tier] ?? TIER_STYLES_LIGHT.Starter

  const stats = [
    { label: 'Merged PRs', value: compact(p.stats.mergedExternalPrs) },
    { label: 'Projects', value: `${compact(p.stats.externalRepos)}${p.contributionsCapped ? '+' : ''}` },
    { label: 'Stars', value: compact(p.stats.stars) },
  ]

  return (
    <div
      className="pv flex w-full items-center justify-center p-2"
      style={{ backgroundColor: pageBg, color: textPrimary }}
    >
      <style>{embedChromeCss}</style>
      <article
        className="w-full max-w-[420px] rounded-2xl p-5"
        style={{ backgroundColor: cardBg, border: `1px solid ${cardBorder}` }}
        aria-label={`PROVN verified builder card for @${p.login}`}
      >
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="pv-mono text-[10px] font-semibold uppercase tracking-[0.14em]"
                style={{ color: accent }}
              >
                PROVN
              </span>
              {isLight ? (
                <span
                  className="inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                  style={{
                    color: lightTier.color,
                    backgroundColor: lightTier.bg,
                    border: `1px solid ${lightTier.border}`,
                  }}
                >
                  {p.tier}
                </span>
              ) : (
                <span className={`pv-tier pv-tier-${p.tier}`}>{p.tier}</span>
              )}
            </div>
            <h1
              className="mt-2 truncate text-[18px] font-bold leading-tight tracking-tight"
              style={{ color: textPrimary }}
              title={displayName}
            >
              {displayName}
            </h1>
            <p className="pv-mono mt-0.5 truncate text-[12.5px]" style={{ color: textMuted }}>
              @{p.login}
            </p>
          </div>

          <div
            className="flex shrink-0 flex-col items-end rounded-xl px-3 py-2 text-right"
            style={{ backgroundColor: chipBg, border: `1px solid ${cardBorder}` }}
          >
            <span
              className="pv-mono text-[22px] font-bold leading-none tabular-nums"
              style={{ color: accent }}
            >
              {p.score}
            </span>
            <span
              className="pv-mono mt-1 text-[10px] uppercase tracking-[0.1em]"
              style={{ color: textFaint }}
            >
              / 100 score
            </span>
          </div>
        </header>

        <dl
          className="mt-4 grid grid-cols-3 gap-2.5 pt-3.5"
          style={{ borderTop: `1px solid ${dividerColor}` }}
        >
          {stats.map((stat) => (
            <div key={stat.label}>
              <dd
                className="text-[17px] font-bold leading-none tabular-nums"
                style={{ color: textPrimary }}
              >
                {stat.value}
              </dd>
              <dt className="mt-1 text-[11px]" style={{ color: textMuted }}>
                {stat.label}
              </dt>
            </div>
          ))}
        </dl>

        {topLanguages.length > 0 && (
          <ul className="mt-3.5 flex flex-wrap gap-1.5" aria-label="Top languages">
            {topLanguages.map((lang, i) => (
              <li
                key={lang.name}
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px]"
                style={{
                  backgroundColor: chipBg,
                  border: `1px solid ${cardBorder}`,
                  color: textMuted,
                }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: languageColor(i) }}
                  aria-hidden="true"
                />
                <span>{lang.name}</span>
              </li>
            ))}
          </ul>
        )}

        <div
          className="mt-4 flex items-center justify-between gap-2 pt-3 text-[11.5px]"
          style={{ borderTop: `1px solid ${dividerColor}` }}
        >
          <span className="pv-mono truncate" style={{ color: textFaint }}>
            sha256:{p.fingerprint.slice(0, 10)}
          </span>
          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="pv-mono shrink-0 font-semibold hover:underline"
            style={{ color: accent }}
          >
            Verified on PROVN ↗
          </a>
        </div>
      </article>
    </div>
  )
}
