'use client'

import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { trackEvent } from '@/app/lib/analytics'
import { RecruiterWaitlist } from '@/app/components/RecruiterLookup'
import {
  BILLING_INTERVALS,
  PRICING_CURRENCIES,
  PRICING_PLANS,
  resolvePlanPrice,
  type BillingInterval,
  type PricingCurrency,
  type PricingPlan,
} from '@/app/lib/pricingPlans'

const GITHUB_LOGIN_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/

function normalizeGithubHandle(raw: string): string {
  const trimmed = raw.trim().replace(/^@/, '')
  const match = trimmed.match(/github\.com\/([^/?#\s]+)/i)
  return (match ? match[1] : trimmed).trim()
}

export default function PricingToggle() {
  const [currency, setCurrency] = useState<PricingCurrency>('USD')
  const [interval, setInterval] = useState<BillingInterval>('monthly')
  const [selectedPlanName, setSelectedPlanName] = useState<string>('Pro')

  useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
      const lang = typeof navigator !== 'undefined' ? navigator.language.toLowerCase() : ''
      if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta' || lang.endsWith('-in')) {
        setCurrency('INR')
      }
    } catch {
      // Keep default USD when browser Intl is unavailable.
    }
  }, [])

  const emailId = useId()
  const handleId = useId()
  const proFormRef = useRef<HTMLElement | null>(null)
  const recruiterSectionRef = useRef<HTMLDivElement | null>(null)
  const proEmailInputRef = useRef<HTMLInputElement | null>(null)

  const [email, setEmail] = useState('')
  const [githubHandle, setGithubHandle] = useState('')
  const [pending, setPending] = useState(false)
  const [joined, setJoined] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function handlePlanAction(plan: PricingPlan) {
    if (plan.ctaKind === 'pro-waitlist') {
      setSelectedPlanName(plan.name)
      proFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      proEmailInputRef.current?.focus({ preventScroll: true })
    } else if (plan.ctaKind === 'recruiter-waitlist') {
      recruiterSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }

  async function submitProWaitlist(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || joined) return

    const normalizedHandle = normalizeGithubHandle(githubHandle)
    if (normalizedHandle && !GITHUB_LOGIN_RE.test(normalizedHandle)) {
      setError('Enter a valid GitHub username (or leave it blank).')
      return
    }

    setPending(true)
    setError('')
    setMessage('')

    try {
      const response = await fetch('/api/pro-waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          github_username: normalizedHandle || null,
          source: 'profile',
        }),
      })
      const body = await response.json()
      if (response.status === 503) {
        setMessage('Waitlist opens soon, try again later.')
      } else if (!response.ok) {
        setError(body.error || 'Could not join right now. Please try again later.')
      } else {
        setJoined(true)
        setMessage(body.message || 'You’re on the list. We’ll let you know when Pro launches.')
        if (response.status === 201) trackEvent('waitlist_join', { source: 'profile' })
      }
    } catch {
      setError('Could not connect. Please try again later.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-12">
      {/* Currency & billing interval toggles */}
      <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <div>
          <p className="pv-eyebrow">Plans &amp; regional pricing</p>
          <p className="pv-muted mt-1.5 text-[14px]">
            Switch between Global (USD) and India (INR) pricing, and monthly or annual billing. Paid tiers are waitlist-only during Early Access.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Billing interval"
            className="inline-flex rounded-xl border border-[#1c222c] bg-[#0c0f14] p-1"
          >
            {BILLING_INTERVALS.map((option) => {
              const active = interval === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setInterval(option.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                    active
                      ? 'bg-[#2ee59d] text-[#04130c]'
                      : 'text-[#8a93a3] hover:text-white'
                  }`}
                >
                  <span>{option.label}</span>
                  {option.badge && (
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                        active ? 'bg-[#04130c]/15 text-[#04130c]' : 'bg-[#2ee59d]/12 text-[#2ee59d]'
                      }`}
                    >
                      {option.badge}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          <div
            role="group"
            aria-label="Billing currency"
            className="inline-flex rounded-xl border border-[#1c222c] bg-[#0c0f14] p-1"
          >
            {PRICING_CURRENCIES.map((option) => {
              const active = currency === option.code
              return (
                <button
                  key={option.code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCurrency(option.code)}
                  className={`cursor-pointer rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                    active
                      ? 'bg-[#2ee59d] text-[#04130c]'
                      : 'text-[#8a93a3] hover:text-white'
                  }`}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Plan cards */}
      <div className="grid gap-5 md:grid-cols-2">
        {PRICING_PLANS.map((plan) => {
          const price = resolvePlanPrice(plan, currency, interval)
          return (
            <article
              key={plan.id}
              className={`pv-card flex flex-col justify-between p-6 sm:p-7 ${
                plan.highlighted
                  ? 'border-[#2ee59d]/45 shadow-[0_24px_80px_rgba(46,229,157,0.08)]'
                  : ''
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[20px] font-bold tracking-tight text-white">{plan.name}</h2>
                  {plan.badge && (
                    <span
                      className={`pv-chip !text-[11px] ${
                        plan.highlighted ? '!border-[#2ee59d]/40 !text-[#2ee59d]' : ''
                      }`}
                    >
                      {plan.badge}
                    </span>
                  )}
                </div>

                {plan.earlyAccessBadge && (
                  <p className="pv-mono mt-3 inline-flex items-center gap-1.5 rounded-md border border-[#f5c451]/30 bg-[#f5c451]/8 px-2.5 py-1 text-[11px] font-medium text-[#f5c451]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#f5c451]" aria-hidden="true" />
                    {plan.earlyAccessBadge}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-baseline gap-2">
                  <span className="text-[36px] font-bold leading-none tracking-tight text-white tabular-nums">
                    {price.display}
                  </span>
                  <span className="pv-muted text-[14px] font-medium">{price.cadence}</span>
                  {price.savingsPercent !== null && price.savingsPercent > 0 && (
                    <span className="pv-mono rounded-md border border-[#2ee59d]/35 bg-[#2ee59d]/10 px-2 py-0.5 text-[11px] font-semibold text-[#2ee59d]">
                      Save {price.savingsPercent}%
                    </span>
                  )}
                </div>
                <p className="pv-faint mt-1.5 text-[13px]">{price.sublabel}</p>

                <p className="pv-muted mt-4 text-[14px] leading-relaxed">{plan.tagline}</p>

                <ul className="mt-5 flex flex-col gap-2.5 border-t border-[#1c222c] pt-5 text-[13.5px] text-[#d0d6e0]">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5">
                      <span className="pv-accent mt-0.5 shrink-0" aria-hidden="true">
                        ✓
                      </span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 pt-2">
                {plan.ctaKind === 'link' && plan.ctaHref ? (
                  <Link href={plan.ctaHref} className="pv-btn-ghost w-full">
                    {plan.ctaLabel}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => handlePlanAction(plan)}
                    className={plan.highlighted ? 'pv-btn w-full' : 'pv-btn-ghost w-full'}
                  >
                    {plan.ctaLabel}
                  </button>
                )}
              </div>
            </article>
          )
        })}
      </div>

      {/* Inline Waitlist & Recruiter Capture */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section
          ref={proFormRef}
          id="pro-waitlist"
          className="pv-card p-6 sm:p-8"
          aria-labelledby="pricing-pro-waitlist-heading"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="pv-eyebrow">Pro &amp; Job-Hunt Pass Waitlist</p>
            <span className="pv-chip pv-mono !text-[11px]">
              {currency === 'INR'
                ? '₹249/mo · ₹1,499/yr · ₹399 60-day pass'
                : '$9/mo · $59/yr · $15 60-day pass'}
            </span>
          </div>
          <h2
            id="pricing-pro-waitlist-heading"
            className="mt-3 text-[22px] font-bold tracking-tight text-white sm:text-[24px]"
          >
            Reserve {selectedPlanName} early access.
          </h2>
          <p className="pv-muted mt-2 text-[14px] leading-relaxed">
            Get notified the day Pro and the 60-Day Job-Hunt Pass open. No payment or card required today.
          </p>

          <form onSubmit={submitProWaitlist} className="mt-5 flex flex-col gap-3.5" noValidate>
            <div>
              <label htmlFor={emailId} className="pv-muted text-[13px]">
                Email address
              </label>
              <input
                ref={proEmailInputRef}
                id={emailId}
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  if (error) setError('')
                }}
                disabled={pending || joined}
                placeholder="you@example.com"
                className="pv-input mt-1.5 !pl-3.5"
              />
            </div>

            <div>
              <label htmlFor={handleId} className="pv-muted text-[13px]">
                GitHub username <span className="pv-faint">(optional)</span>
              </label>
              <div className="relative mt-1.5">
                <span
                  className="pv-mono pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#5c6473]"
                  aria-hidden="true"
                >
                  @
                </span>
                <input
                  id={handleId}
                  type="text"
                  maxLength={80}
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={githubHandle}
                  onChange={(event) => {
                    setGithubHandle(event.target.value)
                    if (error) setError('')
                  }}
                  disabled={pending || joined}
                  placeholder="your-github-username"
                  className="pv-input"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={pending || joined}
              className="pv-btn mt-1 w-full disabled:opacity-50"
            >
              {joined ? 'You’re on the list' : pending ? 'Joining…' : `Join ${selectedPlanName} waitlist`}
            </button>

            {error && (
              <p role="alert" className="text-[13px] text-[#f5c451]">
                {error}
              </p>
            )}
            {message && (
              <p role="status" className="pv-accent text-[13px]">
                {message}
              </p>
            )}
          </form>

          <p className="pv-faint mt-4 text-[12px]">
            We store your email (and optional GitHub username) only for launch updates.{' '}
            <Link href="/privacy" className="pv-underline">
              Privacy
            </Link>
          </p>
        </section>

        <div ref={recruiterSectionRef} id="team-waitlist" className="flex flex-col gap-3">
          <RecruiterWaitlist currency={currency} interval={interval} />
          <p className="pv-faint px-1 text-[13px]">
            Hiring today?{' '}
            <Link href="/for-recruiters" className="pv-underline">
              Run free single-candidate lookups on /for-recruiters →
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
