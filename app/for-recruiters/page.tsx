import type { Metadata } from 'next'
import Link from 'next/link'
import SiteNav from '@/app/components/SiteNav'
import RecruiterLookup, { RecruiterWaitlist } from '@/app/components/RecruiterLookup'
import { SITE } from '@/app/lib/profileFormat'

const TITLE = 'For Recruiters & Hiring Managers — PROVN'
const DESCRIPTION =
  'Verify engineering candidates in seconds from merged GitHub pull requests, public repositories, and SHA-256 evidence fingerprints.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: `${SITE}/for-recruiters`,
    siteName: 'PROVN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
}

const STEPS = [
  {
    title: 'Paste a GitHub handle or URL',
    body: 'Drop any candidate username or github.com link into the lookup bar. No sign-up, OAuth prompt, or seat required for single checks.',
  },
  {
    title: 'Inspect merged work, not self-reported claims',
    body: 'PROVN reads public GitHub records and separates pull requests accepted by external maintainers from forked repos or unverified bullet points.',
  },
  {
    title: 'Click through to the exact pull request',
    body: 'Every project, language, and contribution links straight to GitHub so hiring managers can review real diffs, review threads, and code quality in seconds.',
  },
]

const FINGERPRINT_GUARANTEES = [
  {
    label: 'Canonical evidence hash',
    detail:
      'Computed with SHA-256 over the candidate’s numeric GitHub ID, handle, core contribution counts, top repositories, and sorted merged PR URLs.',
  },
  {
    label: 'PDF tamper detection',
    detail:
      'Every printable PROVN résumé stamps the SHA-256 fingerprint and capture date at the footer. Editing numbers or links on an exported PDF breaks the match.',
  },
  {
    label: 'Stable account binding',
    detail:
      'Binds evidence to GitHub’s permanent numeric user ID rather than a mutable display name or bio, keeping the audit trail tied to one account.',
  },
  {
    label: 'Clear scope, zero hype',
    detail:
      'Covers public GitHub records only (refreshed periodically). Private company repositories are outside scope, so use PROVN alongside technical interviews.',
  },
]

export default function ForRecruitersPage() {
  return (
    <div className="pv flex flex-1 flex-col">
      <SiteNav />
      <main className="pv-main flex-1">
        <section className="hero-glow">
          <div className="mx-auto flex w-full max-w-5xl flex-col items-start gap-6 px-5 py-12 sm:py-16 lg:py-20">
            <span className="pv-chip">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2ee59d]" aria-hidden="true" />
              For engineering managers &amp; technical recruiters
            </span>
            <h1 className="max-w-3xl text-[34px] font-bold leading-[1.06] tracking-[-0.035em] text-white sm:text-[50px]">
              Verify candidate code <span className="pv-accent sm:whitespace-nowrap">in ten seconds</span>
            </h1>
            <p className="pv-muted max-w-2xl text-[16px] leading-relaxed sm:text-[17px]">
              Resumes list keywords. PROVN pulls public GitHub history and surfaces pull requests actually merged by
              other maintainers, with a direct link to every receipt.
            </p>
            <RecruiterLookup />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
              <span className="pv-faint">See a live verified résumé:</span>
              <Link href="/gh/torvalds/resume" className="pv-underline">
                /gh/torvalds/resume →
              </Link>
              <Link href="/gh/torvalds" className="pv-underline">
                /gh/torvalds
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-5xl px-5 py-10 sm:py-12">
          <p className="pv-eyebrow">How it works</p>
          <h2 className="mt-3 max-w-2xl text-[24px] font-bold leading-tight tracking-tight text-white sm:text-[28px]">
            Separate shipped pull requests from resume claims in 3 steps
          </h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="pv-card p-6">
                <span className="pv-mono flex h-8 w-8 items-center justify-center rounded-lg border border-[#1c222c] bg-[#11151c] text-[13px] font-semibold text-[#2ee59d]">
                  {index + 1}
                </span>
                <h3 className="mt-4 text-[16px] font-semibold text-white">{step.title}</h3>
                <p className="pv-muted mt-2 text-[14px] leading-relaxed">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto w-full max-w-5xl px-5 py-10 sm:py-12">
          <div className="pv-card p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="pv-eyebrow">SHA-256 evidence fingerprint</p>
              <span className="pv-tier pv-tier-Shipper">Tamper-evident</span>
            </div>
            <h2 className="mt-3 max-w-2xl text-[22px] font-bold leading-tight tracking-tight text-white sm:text-[26px]">
              What the fingerprint on every profile and PDF guarantees
            </h2>
            <p className="pv-muted mt-2 max-w-2xl text-[14px] leading-relaxed">
              Every profile page and printable résumé includes a deterministic SHA-256 digest of the underlying public
              GitHub evidence, so a saved PDF can be checked against the live record at any time.
            </p>

            <div className="mt-6 rounded-xl border border-[#1c222c] bg-[#080a0e] p-4">
              <p className="pv-mono pv-faint text-[11px] uppercase tracking-[0.12em]">
                Fingerprint payload structure
              </p>
              <p className="pv-mono mt-2 break-all text-[12px] leading-relaxed text-[#c3cad6]">
                SHA-256(canonicalize({'{'} githubId, login, stats, repos, sortedMergedPrUrls {'}'}))
              </p>
            </div>

            <dl className="mt-6 grid gap-5 sm:grid-cols-2">
              {FINGERPRINT_GUARANTEES.map((item) => (
                <div key={item.label} className="rounded-xl border border-[#1c222c] bg-[#11151c]/60 p-4">
                  <dt className="pv-h2">{item.label}</dt>
                  <dd className="pv-muted mt-1.5 text-[13.5px] leading-relaxed">{item.detail}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#1c222c] pt-5">
              <p className="pv-muted text-[13px]">
                Inspect the footer of any PROVN résumé to see the live capture date and SHA-256 digest.
              </p>
              <Link href="/gh/torvalds/resume" className="pv-btn-ghost pv-btn-sm">
                Inspect example résumé →
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-5xl px-5 pb-12 pt-6 sm:pb-16">
          <RecruiterWaitlist />
        </section>
      </main>
    </div>
  )
}
