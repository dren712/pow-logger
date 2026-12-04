'use client'

import { useId, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { trackEvent } from '@/app/lib/analytics'

const LOGIN_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/

const PRESETS = [
  { a: 'torvalds', b: 'gaearon' },
  { a: 'sindresorhus', b: 'antfu' },
  { a: 'tj', b: 'mitchellh' },
] as const

function extractLogin(input: string): string {
  const trimmed = input.trim().replace(/^@/, '')
  const match = trimmed.match(/github\.com\/([^/?#\s]+)/i)
  return match ? match[1] : trimmed
}

export default function CompareForm({
  initialA = '',
  initialB = '',
}: {
  initialA?: string
  initialB?: string
}) {
  const router = useRouter()
  const idA = useId()
  const idB = useId()
  const errorId = useId()
  const [userA, setUserA] = useState(initialA)
  const [userB, setUserB] = useState(initialB)
  const [error, setError] = useState('')
  const [loading, startNavigation] = useTransition()

  const navigateTo = (a: string, b: string) => {
    setError('')
    const params = new URLSearchParams({ a, b })
    startNavigation(() => router.push(`/compare?${params.toString()}`))
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const a = extractLogin(userA)
    const b = extractLogin(userB)
    if (!a || !b) {
      setError('Enter both GitHub usernames to compare.')
      return
    }
    if (!LOGIN_RE.test(a)) {
      setError(`"${a}" is not a valid GitHub username.`)
      return
    }
    if (!LOGIN_RE.test(b)) {
      setError(`"${b}" is not a valid GitHub username.`)
      return
    }
    if (a.toLowerCase() === b.toLowerCase()) {
      setError('Enter two different GitHub usernames.')
      return
    }
    navigateTo(a, b)
  }

  const selectPreset = (a: string, b: string) => {
    setUserA(a)
    setUserB(b)
    navigateTo(a, b)
  }

  return (
    <form onSubmit={submit} className="w-full" noValidate>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor={idA} className="pv-faint mb-1.5 block text-[12px] font-medium">
            Developer A
          </label>
          <div className="relative">
            <span
              className="pv-mono pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#5c6473]"
              aria-hidden="true"
            >
              @
            </span>
            <input
              id={idA}
              value={userA}
              onChange={(e) => {
                setUserA(e.target.value)
                if (error) setError('')
              }}
              name="a"
              placeholder="torvalds"
              enterKeyHint="next"
              autoCorrect="off"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              className="pv-input"
            />
          </div>
        </div>

        <span
          className="pv-mono pv-faint hidden pb-3 text-center text-[12px] font-semibold uppercase tracking-widest sm:block"
          aria-hidden="true"
        >
          vs
        </span>

        <div className="flex-1">
          <label htmlFor={idB} className="pv-faint mb-1.5 block text-[12px] font-medium">
            Developer B
          </label>
          <div className="relative">
            <span
              className="pv-mono pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#5c6473]"
              aria-hidden="true"
            >
              @
            </span>
            <input
              id={idB}
              value={userB}
              onChange={(e) => {
                setUserB(e.target.value)
                if (error) setError('')
              }}
              name="b"
              placeholder="gaearon"
              enterKeyHint="go"
              autoCorrect="off"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              className="pv-input"
            />
          </div>
        </div>

        <button
          type="submit"
          className="pv-btn h-[46px] shrink-0"
          disabled={loading}
          aria-busy={loading || undefined}
        >
          {loading && <span className="pv-spinner" aria-hidden="true" />}
          {loading ? 'Comparing…' : 'Compare'}
        </button>
      </div>

      {error && (
        <p id={errorId} role="alert" className="mt-2.5 text-[13px] text-[#f5c451]">
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="pv-faint text-[12px]">Quick matchups:</span>
        {PRESETS.map((preset) => (
          <button
            key={`${preset.a}-${preset.b}`}
            type="button"
            disabled={loading}
            onClick={() => selectPreset(preset.a, preset.b)}
            className="pv-chip pv-mono cursor-pointer transition-colors hover:border-[#2ee59d]/50 hover:text-white disabled:opacity-50"
          >
            <span>{preset.a}</span>
            <span className="pv-faint">vs</span>
            <span>{preset.b}</span>
          </button>
        ))}
      </div>
    </form>
  )
}

export function CompareShareActions({ url, shareText }: { url: string; shareText: string }) {
  const [copied, setCopied] = useState(false)

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const xHref = `https://twitter.com/intent/tweet?${new URLSearchParams({
    text: shareText,
    url,
  }).toString()}`

  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <button type="button" className="pv-btn-ghost pv-btn-sm" onClick={copyLink}>
        {copied ? 'Copied link' : 'Copy matchup link'}
      </button>
      <a
        href={xHref}
        target="_blank"
        rel="noopener noreferrer"
        className="pv-btn pv-btn-sm"
        onClick={() => trackEvent('share_click', { network: 'x' })}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
        <span>Share on X</span>
      </a>
      <span className="sr-only" role="status">
        {copied ? 'Matchup link copied to clipboard' : ''}
      </span>
    </div>
  )
}
