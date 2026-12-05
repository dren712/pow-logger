'use client'

import { useMemo, useState } from 'react'
import { trackEvent } from '@/app/lib/analytics'
import {
  DEFAULT_YEAR_CARD_THEME,
  YEAR_CARD_THEME_IDS,
  YEAR_CARD_THEMES,
  buildYearCardSharePosts,
  type YearCardThemeId,
} from '@/app/lib/yearCardThemes'

export interface YearCardStudioProps {
  username: string
  year?: number
  total: number
  repos: number
  capped?: boolean
  tier?: string
  bestMonth?: { month: number; mergedPrs: number } | null
  languages?: { name: string; repos?: number }[]
  topRepo?: string | null
  cardUrl?: string
}

export default function YearCardStudio({
  username,
  year = 2026,
  total,
  repos,
  capped = false,
  tier,
  bestMonth = null,
  languages = [],
  topRepo = null,
  cardUrl,
}: YearCardStudioProps) {
  const [theme, setTheme] = useState<YearCardThemeId>(DEFAULT_YEAR_CARD_THEME)
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null)
  const [erroredSrc, setErroredSrc] = useState<string | null>(null)
  const [retryNonce, setRetryNonce] = useState(0)
  const [copiedTarget, setCopiedTarget] = useState<'x' | 'linkedin' | null>(null)
  const [statusMessage, setStatusMessage] = useState('')

  const cleanUsername = username.trim().replace(/^@+/, '')
  const encodedUser = encodeURIComponent(cleanUsername.toLowerCase())
  const previewSrc = `/api/gh-year-card/${encodedUser}?theme=${theme}${retryNonce > 0 ? `&r=${retryNonce}` : ''}`
  const downloadSrc = `/api/gh-year-card/${encodedUser}?theme=${theme}&download=1`
  const downloadFilename = `provn-${year}-${cleanUsername.toLowerCase()}-${theme}.png`

  const isLoaded = loadedSrc === previewSrc
  const hasError = erroredSrc === previewSrc

  const posts = useMemo(
    () =>
      buildYearCardSharePosts({
        username: cleanUsername,
        year,
        total,
        repos,
        capped,
        tier,
        bestMonth,
        languages,
        topRepo,
        url: cardUrl,
      }),
    [cleanUsername, year, total, repos, capped, tier, bestMonth, languages, topRepo, cardUrl]
  )

  const xIntentHref = `https://twitter.com/intent/tweet?${new URLSearchParams({ text: posts.x }).toString()}`

  async function copyPost(target: 'x' | 'linkedin') {
    const text = target === 'x' ? posts.x : posts.linkedin
    try {
      await navigator.clipboard.writeText(text)
      setCopiedTarget(target)
      setStatusMessage(target === 'x' ? 'X post copied to clipboard' : 'LinkedIn post copied to clipboard')
      trackEvent('share_click', {
        network: target,
        source: 'year',
        theme: theme === 'light' ? 'light' : 'dark',
      })
      setTimeout(() => {
        setCopiedTarget((current) => (current === target ? null : current))
      }, 2200)
    } catch {
      setStatusMessage('Clipboard unavailable — copy the post text below.')
    }
  }

  return (
    <section
      className="no-print pv-card mt-6 p-6 sm:p-8"
      aria-label={`${year} Year Card Theme Studio`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="pv-eyebrow">Share Card Studio</p>
          <h2 className="mt-2 text-[22px] font-bold tracking-tight text-white">
            Download your {year} card
          </h2>
          <p className="pv-muted mt-1 text-[13.5px]">
            Switch themes, preview the 1200×630 PNG, and copy a ready-to-share post.
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Card theme"
          className="flex flex-wrap items-center gap-2"
        >
          {YEAR_CARD_THEME_IDS.map((id) => {
            const option = YEAR_CARD_THEMES[id]
            const active = theme === id
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setTheme(id)}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                  active
                    ? 'border-[#2ee59d] bg-[#2ee59d]/12 text-white'
                    : 'border-[#272e3a] bg-[#0c0f14] text-[#8a93a3] hover:border-[#3c4657] hover:text-white'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-white/20"
                  style={{ backgroundColor: option.swatchBg }}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: option.swatch }}
                  />
                </span>
                {option.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* 1200x630 live preview stage */}
      <div className="relative mt-5 aspect-[1200/630] w-full overflow-hidden rounded-xl border border-[#1c222c] bg-[#080a0e]">
        {!isLoaded && !hasError && (
          <div className="pv-skeleton absolute inset-0" aria-hidden="true" />
        )}

        {hasError ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center">
            <p className="text-[14px] font-medium text-white">
              Could not load the {YEAR_CARD_THEMES[theme].label} card preview.
            </p>
            <button
              type="button"
              className="pv-btn-ghost pv-btn-sm"
              onClick={() => {
                setErroredSrc(null)
                setRetryNonce((n) => n + 1)
              }}
            >
              Retry preview
            </button>
          </div>
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            key={previewSrc}
            src={previewSrc}
            width={1200}
            height={630}
            alt={`@${cleanUsername}'s ${year} PROVN year card in ${YEAR_CARD_THEMES[theme].label} theme`}
            onLoad={() => setLoadedSrc(previewSrc)}
            onError={() => setErroredSrc(previewSrc)}
            className={`h-full w-full object-cover transition-opacity duration-200 ${
              isLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}
      </div>

      {/* Primary actions */}
      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <a
          href={downloadSrc}
          download={downloadFilename}
          className="pv-btn"
          onClick={() =>
            trackEvent('resume_download', {
              source: 'year',
              theme: theme === 'light' ? 'light' : 'dark',
            })
          }
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Download PNG
        </a>

        <button type="button" className="pv-btn-ghost" onClick={() => copyPost('x')}>
          {copiedTarget === 'x' ? 'Copied X Post' : 'Copy X Post'}
        </button>

        <button type="button" className="pv-btn-ghost" onClick={() => copyPost('linkedin')}>
          {copiedTarget === 'linkedin' ? 'Copied LinkedIn Post' : 'Copy LinkedIn Post'}
        </button>

        <a
          href={xIntentHref}
          target="_blank"
          rel="noopener noreferrer"
          className="pv-underline ml-1 text-[13px]"
          onClick={() =>
            trackEvent('share_click', {
              network: 'x',
              source: 'year',
              theme: theme === 'light' ? 'light' : 'dark',
            })
          }
        >
          Open in X composer →
        </a>
      </div>

      {/* Ready-to-post copy preview */}
      <div className="mt-5 rounded-xl border border-[#1c222c] bg-[#080a0e] p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="pv-mono pv-faint text-[11px] uppercase tracking-[0.12em]">
            Pre-written X post
          </span>
          <span className="pv-mono pv-faint text-[11px]">{posts.x.length}/280</span>
        </div>
        <p className="pv-muted mt-2 whitespace-pre-line text-[13px] leading-relaxed">{posts.x}</p>
      </div>

      <span className="sr-only" role="status">
        {statusMessage}
      </span>
    </section>
  )
}
