'use client'

import { useId, useState } from 'react'
import Link from 'next/link'
import { SITE } from '@/app/lib/profileFormat'
import { trackEvent } from '@/app/lib/analytics'

const USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/
const EXAMPLES = ['torvalds', 'sindresorhus', 'gaearon', 'tj']

function extractLogin(input: string): string {
  const trimmed = input.trim().replace(/^@/, '')
  const match = trimmed.match(/github\.com\/([^/?#\s]+)/i)
  return match ? match[1] : trimmed
}

export default function ReadmeStudio({ initialUsername = 'torvalds' }: { initialUsername?: string }) {
  const inputId = useId()
  const [input, setInput] = useState(initialUsername)
  const [username, setUsername] = useState(initialUsername)
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [error, setError] = useState('')
  const [copiedTarget, setCopiedTarget] = useState<'card' | 'badge' | null>(null)
  const [copyStatus, setCopyStatus] = useState('')
  const [cardLoadedSrc, setCardLoadedSrc] = useState('')
  const [cardFailedSrc, setCardFailedSrc] = useState('')
  const [badgeLoadedSrc, setBadgeLoadedSrc] = useState('')
  const [badgeFailedSrc, setBadgeFailedSrc] = useState('')

  const cardPreviewSrc = `/api/gh-card/${username}.svg?theme=${theme}`
  const badgePreviewSrc = `/api/gh-badge/${username}.svg`

  const profileUrl = `${SITE}/gh/${username}`
  const cardImageUrl = `${SITE}/api/gh-card/${username}.svg?theme=${theme}`
  const badgeImageUrl = `${SITE}/api/gh-badge/${username}.svg`

  const cardMarkdown = `[![${username} on PROVN](${cardImageUrl})](${profileUrl})`
  const badgeMarkdown = `[![Verified builder on PROVN](${badgeImageUrl})](${profileUrl})`

  const cardLoading = cardLoadedSrc !== cardPreviewSrc && cardFailedSrc !== cardPreviewSrc
  const badgeLoading = badgeLoadedSrc !== badgePreviewSrc && badgeFailedSrc !== badgePreviewSrc

  function applyUsername(raw: string) {
    const login = extractLogin(raw)
    if (!USERNAME_RE.test(login)) {
      setError('Enter a valid GitHub username, like torvalds')
      return
    }
    setError('')
    setInput(login)
    setUsername(login)
    setCopiedTarget(null)
    setCopyStatus('')
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    applyUsername(input)
  }

  async function copyMarkdown(target: 'card' | 'badge', text: string) {
    try {
      await navigator.clipboard.writeText(text)
      trackEvent('readme_card_copy', { theme })
      setCopiedTarget(target)
      setCopyStatus(target === 'card' ? 'Rank card Markdown copied' : 'Badge Markdown copied')
    } catch {
      setCopiedTarget(null)
      setCopyStatus('Could not copy automatically. Copy the Markdown snippet below.')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="pv-card p-5 sm:p-6">
        <form onSubmit={handleSubmit} noValidate>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="sr-only" htmlFor={inputId}>GitHub username</label>
            <div className="relative flex-1">
              <span
                className="pv-mono pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#5c6473]"
                aria-hidden="true"
              >
                @
              </span>
              <input
                id={inputId}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value)
                  if (error) setError('')
                }}
                name="username"
                placeholder="torvalds"
                enterKeyHint="go"
                autoCorrect="off"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${inputId}-error` : undefined}
                className="pv-input"
              />
            </div>
            <button type="submit" className="pv-btn">
              Preview card
            </button>
          </div>
          {error && (
            <p id={`${inputId}-error`} role="alert" className="mt-2 text-[13px] text-[#f5c451]">
              {error}
            </p>
          )}
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#1c222c] pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="pv-faint text-xs">Examples:</span>
            {EXAMPLES.map((example) => {
              const active = username.toLowerCase() === example
              return (
                <button
                  key={example}
                  type="button"
                  onClick={() => applyUsername(example)}
                  className={`pv-chip pv-mono cursor-pointer transition-colors ${
                    active ? '!border-[#2ee59d] !text-[#2ee59d]' : 'hover:border-[#3a4250] hover:text-white'
                  }`}
                >
                  @{example}
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2" role="group" aria-label="Card theme">
            <span className="pv-faint text-xs">Theme</span>
            <div className="inline-flex rounded-lg border border-[#272e3a] bg-[#080a0e] p-0.5">
              <button
                type="button"
                aria-pressed={theme === 'dark'}
                onClick={() => {
                  setTheme('dark')
                  setCopiedTarget(null)
                }}
                className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  theme === 'dark' ? 'bg-[#2ee59d] text-[#04130c]' : 'text-[#8a93a3] hover:text-white'
                }`}
              >
                Dark
              </button>
              <button
                type="button"
                aria-pressed={theme === 'light'}
                onClick={() => {
                  setTheme('light')
                  setCopiedTarget(null)
                }}
                className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  theme === 'light' ? 'bg-[#2ee59d] text-[#04130c]' : 'text-[#8a93a3] hover:text-white'
                }`}
              >
                Light
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="pv-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="pv-h2">Rank card</h2>
            <p className="pv-muted mt-1 text-sm">
              Score, builder tier, and top-100 leaderboard rank in a 480x240 SVG.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href={`/gh/${username}`} className="pv-btn-ghost pv-btn-sm">
              View profile
            </Link>
            <button
              type="button"
              onClick={() => copyMarkdown('card', cardMarkdown)}
              className="pv-btn pv-btn-sm"
            >
              {copiedTarget === 'card' ? 'Copied' : 'Copy Markdown'}
            </button>
          </div>
        </div>

        <div
          className={`mt-4 flex min-h-[240px] items-center justify-center rounded-xl border border-[#1c222c] p-5 transition-colors ${
            theme === 'light' ? 'bg-[#eef2f6]' : 'bg-[#060709]'
          }`}
        >
          <div className="relative w-full max-w-[480px]">
            {cardLoading && (
              <div
                className="pv-skeleton aspect-[2/1] w-full rounded-2xl"
                aria-label="Loading rank card preview"
              />
            )}
            {cardFailedSrc === cardPreviewSrc ? (
              <p className="pv-muted py-12 text-center text-sm">
                Could not load rank card preview for @{username}.
              </p>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={cardPreviewSrc}
                src={cardPreviewSrc}
                width={480}
                height={240}
                alt={`@${username} PROVN rank card (${theme} theme)`}
                onLoad={() => setCardLoadedSrc(cardPreviewSrc)}
                onError={() => setCardFailedSrc(cardPreviewSrc)}
                className={`h-auto w-full ${cardLoading ? 'sr-only' : 'block'}`}
              />
            )}
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-[#1c222c] bg-[#080a0e] p-3.5">
          <p className="pv-faint text-[11px] uppercase tracking-[0.12em]">Markdown</p>
          <code className="pv-mono mt-1.5 block break-all text-xs leading-relaxed text-[#c3cad6]">
            {cardMarkdown}
          </code>
        </div>
      </section>

      <section className="pv-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="pv-h2">Verified Builder badge</h2>
            <p className="pv-muted mt-1 text-sm">
              Compact 20px Shields-style badge that sits cleanly in a README badge row.
            </p>
          </div>
          <button
            type="button"
            onClick={() => copyMarkdown('badge', badgeMarkdown)}
            className="pv-btn-ghost pv-btn-sm"
          >
            {copiedTarget === 'badge' ? 'Copied' : 'Copy Markdown'}
          </button>
        </div>

        <div className="mt-4 flex min-h-[68px] items-center justify-center rounded-xl border border-[#1c222c] bg-[#060709] px-5 py-4">
          {badgeLoading && (
            <div
              className="pv-skeleton h-5 w-44 rounded"
              aria-label="Loading verified builder badge preview"
            />
          )}
          {badgeFailedSrc === badgePreviewSrc ? (
            <p className="pv-muted text-sm">
              Could not load badge preview for @{username}.
            </p>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={badgePreviewSrc}
              src={badgePreviewSrc}
              height={20}
              alt={`@${username} PROVN verified builder badge`}
              onLoad={() => setBadgeLoadedSrc(badgePreviewSrc)}
              onError={() => setBadgeFailedSrc(badgePreviewSrc)}
              className={`h-5 w-auto ${badgeLoading ? 'sr-only' : 'block'}`}
            />
          )}
        </div>

        <div className="mt-4 rounded-xl border border-[#1c222c] bg-[#080a0e] p-3.5">
          <p className="pv-faint text-[11px] uppercase tracking-[0.12em]">Markdown</p>
          <code className="pv-mono mt-1.5 block break-all text-xs leading-relaxed text-[#c3cad6]">
            {badgeMarkdown}
          </code>
        </div>
      </section>

      <p role="status" aria-live="polite" className="pv-muted min-h-[1.25rem] text-sm">
        {copyStatus}
      </p>
    </div>
  )
}
