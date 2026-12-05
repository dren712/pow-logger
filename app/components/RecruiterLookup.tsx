'use client'

import { useId, useState, useTransition, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import ProGateCard from '@/app/components/ProGateCard'
import { trackEvent } from '@/app/lib/analytics'

const GITHUB_LOGIN_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/

export function extractGithubLogin(input: string): string {
  const trimmed = input.trim().replace(/^@/, '')
  const stripped = trimmed
    .replace(/^https?:\/\/(?:www\.)?github\.com\//i, '')
    .replace(/^(?:www\.)?github\.com\//i, '')
  return stripped.split(/[/?#\s]/)[0] || ''
}

export default function RecruiterLookup() {
  const router = useRouter()
  const inputId = useId()
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [target, setTarget] = useState<'profile' | 'resume' | null>(null)
  const [loading, startNavigation] = useTransition()

  const parsedLogin = extractGithubLogin(value)
  const isUrlInput = /github\.com\//i.test(value) && GITHUB_LOGIN_RE.test(parsedLogin)

  function navigateTo(dest: 'profile' | 'resume') {
    const login = extractGithubLogin(value)
    if (!GITHUB_LOGIN_RE.test(login)) {
      setError('Enter a GitHub username or profile URL, like torvalds or https://github.com/torvalds')
      return
    }
    setError('')
    setTarget(dest)
    const path = dest === 'resume' ? `/gh/${login}/resume` : `/gh/${login}`
    startNavigation(() => router.push(path))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    navigateTo('profile')
  }

  return (
    <div className="w-full max-w-2xl">
      <form onSubmit={handleSubmit} className="w-full" noValidate>
        <label htmlFor={inputId} className="sr-only">
          Candidate GitHub username or URL
        </label>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <input
              id={inputId}
              type="text"
              value={value}
              onChange={(event) => {
                setValue(event.target.value)
                if (error) setError('')
              }}
              name="candidate"
              placeholder="Paste GitHub username or https://github.com/username"
              enterKeyHint="go"
              autoCorrect="off"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${inputId}-error` : undefined}
              className="pv-input !pl-3.5"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={loading}
              aria-busy={(loading && target === 'profile') || undefined}
              className="pv-btn flex-1 sm:flex-none"
            >
              {loading && target === 'profile' && <span className="pv-spinner" aria-hidden="true" />}
              {loading && target === 'profile' ? 'Loading…' : 'View profile'}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('resume')}
              disabled={loading}
              aria-busy={(loading && target === 'resume') || undefined}
              className="pv-btn-ghost flex-1 sm:flex-none"
            >
              {loading && target === 'resume' && <span className="pv-spinner pv-spinner-light" aria-hidden="true" />}
              {loading && target === 'resume' ? 'Opening…' : 'Verified résumé'}
            </button>
          </div>
        </div>

        {isUrlInput && !error && (
          <p className="pv-mono pv-faint mt-2 text-left text-[12px]">
            Detected handle: <span className="text-[#c3cad6]">@{parsedLogin}</span>
          </p>
        )}
        {error && (
          <p id={`${inputId}-error`} role="alert" className="mt-2 text-left text-[13px] text-[#f5c451]">
            {error}
          </p>
        )}
      </form>

      <ProGateCard
        feature="recruiter_bulk"
        title="Bulk CSV candidate verification & ATS export"
        compact
        className="mt-6 text-left"
      />
    </div>
  )
}

export function RecruiterWaitlist({
  currency = 'USD',
  interval = 'monthly',
}: { currency?: 'USD' | 'INR'; interval?: 'monthly' | 'annual' } = {}) {
  const emailId = useId()
  const seatPrice =
    currency === 'INR'
      ? interval === 'annual'
        ? '₹1,199/seat/mo (billed annually)'
        : '₹1,499/seat/mo'
      : interval === 'annual'
        ? '$39/seat/mo (billed annually)'
        : '$49/seat/mo'
  const [email, setEmail] = useState('')
  const [pending, setPending] = useState(false)
  const [joined, setJoined] = useState(false)
  const [message, setMessage] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || joined) return
    setPending(true)
    setMessage('')
    try {
      const response = await fetch('/api/pro-waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, source: 'recruiter' }),
      })
      const body = await response.json()
      if (response.status === 503) {
        setMessage('Waitlist opens soon, try again later')
      } else if (!response.ok) {
        setMessage(body.error || 'Could not join right now. Please try again later.')
      } else {
        setJoined(true)
        setMessage(body.message || 'You’re on the list. We’ll reach out when Team access opens.')
        if (response.status === 201) trackEvent('waitlist_join', { source: 'recruiter' })
      }
    } catch {
      setMessage('Could not connect. Please try again later.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="pv-card p-6 sm:p-8" aria-labelledby="recruiter-waitlist-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="pv-eyebrow">Team / Recruiter Early Access</p>
        <span className="pv-chip pv-mono !text-[11px]">{seatPrice} · planned</span>
      </div>
      <h2 id="recruiter-waitlist-heading" className="mt-3 text-[22px] font-bold tracking-tight text-white sm:text-[24px]">
        Screen engineering pipelines faster.
      </h2>
      <p className="pv-muted mt-2 max-w-2xl text-[14px] leading-relaxed">
        Single candidate lookups are free today. Team seats add batch screening and workflow tools for hiring managers and technical recruiters.
      </p>
      <ul className="pv-muted my-5 grid gap-2 text-[14px] sm:grid-cols-2">
        {[
          'Batch lookup from a list of GitHub URLs',
          'Side-by-side merged PR and language comparisons',
          'Exportable verification dossiers with SHA-256 hashes',
          'Shared candidate shortlists for hiring panels',
        ].map((item) => (
          <li key={item} className="flex items-start gap-2">
            <span className="pv-accent mt-0.5 shrink-0" aria-hidden="true">✓</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
      <p className="text-[14px] font-medium text-white">Planned pricing: {seatPrice}</p>
      <p className="pv-muted mt-1 text-[13px]">Join for early access. No payment, no commitment.</p>
      <form onSubmit={handleSubmit} className="mt-5">
        <label htmlFor={emailId} className="pv-muted text-[13px]">
          Work email
        </label>
        <div className="mt-2 flex flex-col gap-2.5 sm:flex-row">
          <input
            id={emailId}
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={pending || joined}
            placeholder="you@company.com"
            className="pv-input min-w-0 flex-1 !pl-3.5"
          />
          <button type="submit" disabled={pending || joined} className="pv-btn disabled:opacity-50">
            {joined ? 'You’re on the list' : pending ? 'Joining…' : 'Request early access'}
          </button>
        </div>
        {message && (
          <p role="status" className="pv-muted mt-3 text-[13px]">
            {message}
          </p>
        )}
      </form>
      <p className="pv-faint mt-3 text-[12px]">
        We store your email for the Team / Recruiter waitlist only.{' '}
        <Link href="/privacy" className="pv-underline">Privacy</Link>
      </p>
    </section>
  )
}
