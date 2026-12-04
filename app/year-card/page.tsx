import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import SiteNav from '@/app/components/SiteNav'
import { SITE } from '@/app/lib/profileFormat'

const TITLE = '2026 in merged PRs — PROVN'
const DESCRIPTION =
  'Turn your 2026 merged PRs into a share card in 5 seconds — no login. Public GitHub data only: merged PRs, repositories, best month, top languages and year tier.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: `${SITE}/year-card`,
    siteName: 'PROVN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
}

const EXAMPLES = [
  { username: 'torvalds', label: 'torvalds' },
  { username: 'gaearon', label: 'gaearon' },
  { username: 'sindresorhus', label: 'sindresorhus' },
]

const COUNTED = [
  {
    title: 'Merged PRs',
    body: 'Every public pull request merged in 2026, counted directly from GitHub search.',
  },
  {
    title: 'Repositories & top languages',
    body: 'Distinct public repos you shipped to and the primary languages across those repos.',
  },
  {
    title: 'Best month & year tier',
    body: 'Your highest-volume month in 2026 and a year tier from Starter up to Legend (200+ merges).',
  },
]

function extractLogin(rawInput: string): string {
  const trimmed = rawInput.trim().replace(/^@/, '')
  const match = trimmed.match(/github\.com\/([^/?#\s]+)/i)
  return (match ? match[1] : trimmed).trim()
}

const GITHUB_LOGIN_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/

async function goToYearCard(formData: FormData) {
  'use server'
  const login = extractLogin(String(formData.get('username') ?? ''))
  if (!GITHUB_LOGIN_RE.test(login)) {
    redirect('/year-card?error=invalid')
  }
  redirect(`/gh/${encodeURIComponent(login)}/2026`)
}

async function goToResume(formData: FormData) {
  'use server'
  const login = extractLogin(String(formData.get('username') ?? ''))
  if (!GITHUB_LOGIN_RE.test(login)) {
    redirect('/year-card?error=invalid')
  }
  redirect(`/gh/${encodeURIComponent(login)}/resume`)
}

function PreviewCard() {
  return (
    <article
      className="pv-card relative w-full max-w-md p-6 shadow-[0_40px_120px_rgba(46,229,157,0.08)] sm:p-7"
      aria-label="Example 2026 year card"
    >
      <span className="pv-chip absolute right-4 top-4 !text-[11px]">Preview</span>
      <p className="pv-eyebrow">PROVN · Year in review</p>
      <h2 className="mt-3 text-[26px] font-bold leading-tight tracking-tight text-white">
        2026 in merged PRs
      </h2>
      <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
        <span className="pv-mono pv-muted text-[14px]">@ashak</span>
        <span className="pv-tier pv-tier-Veteran">Veteran</span>
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-x-5 gap-y-4 border-t border-[#1c222c] pt-5">
        {[
          { label: 'Merged PRs', value: '142' },
          { label: 'Repositories', value: '19' },
          { label: 'Best month', value: 'October · 28 PRs' },
          { label: 'Top languages', value: 'TypeScript, Rust, Go' },
        ].map((fact) => (
          <div key={fact.label}>
            <dd className="text-[19px] font-semibold leading-snug text-white tabular-nums">
              {fact.value}
            </dd>
            <dt className="pv-muted mt-1 text-[12px]">{fact.label}</dt>
          </div>
        ))}
      </dl>
      <div className="mt-5 flex items-center justify-between border-t border-[#1c222c] pt-4 text-[12px]">
        <span className="pv-faint">Public merged PRs · updated daily</span>
        <span className="pv-mono pv-accent">1200×630 OG</span>
      </div>
    </article>
  )
}

interface YearCardPageProps {
  searchParams: Promise<{ error?: string }>
}

export default async function YearCardLandingPage({ searchParams }: YearCardPageProps) {
  const { error } = await searchParams
  const hasError = error === 'invalid'

  return (
    <div className="pv flex flex-1 flex-col">
      <SiteNav />
      <main className="pv-main flex-1">
        <section className="hero-glow">
          <div className="mx-auto grid w-full max-w-5xl items-center gap-10 px-5 py-12 sm:gap-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_400px] lg:py-20">
            <div className="flex flex-col items-start gap-6">
              <span className="pv-chip">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2ee59d]" aria-hidden="true" />
                2026 Year in Review · No login
              </span>
              <h1 className="text-[36px] font-bold leading-[1.06] tracking-[-0.035em] text-white sm:text-[50px]">
                Turn your 2026 merged PRs into a share card in{' '}
                <span className="pv-accent sm:whitespace-nowrap">5 seconds</span>
              </h1>
              <p className="pv-muted max-w-xl text-[17px] leading-relaxed">
                Turn your 2026 merged PRs into a share card in 5 seconds — no login. Enter any
                public GitHub username to generate a verifiable summary card with a ready-to-share
                social preview.
              </p>

              <form action={goToYearCard} className="w-full max-w-xl" noValidate>
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <label className="sr-only" htmlFor="year-card-username">
                    GitHub username
                  </label>
                  <div className="relative flex-1">
                    <span
                      className="pv-mono pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#5c6473]"
                      aria-hidden="true"
                    >
                      @
                    </span>
                    <input
                      id="year-card-username"
                      name="username"
                      placeholder="your-github-username"
                      enterKeyHint="go"
                      autoCorrect="off"
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      aria-invalid={hasError ? true : undefined}
                      aria-describedby={hasError ? 'year-card-error' : undefined}
                      className="pv-input"
                    />
                  </div>
                  <button type="submit" className="pv-btn">
                    Get my 2026 card
                  </button>
                </div>
                {hasError && (
                  <p
                    id="year-card-error"
                    role="alert"
                    className="mt-2 text-left text-[13px] text-[#f5c451]"
                  >
                    Enter a GitHub username, like torvalds
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px]">
                  <button
                    type="submit"
                    formAction={goToResume}
                    className="pv-underline cursor-pointer bg-transparent p-0 text-[13px]"
                  >
                    Or jump straight to /gh/&lt;username&gt;/resume →
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px]">
                <span className="pv-faint">See live cards:</span>
                {EXAMPLES.map((ex) => (
                  <Link
                    key={ex.username}
                    href={`/gh/${ex.username}/2026`}
                    className="pv-chip hover:border-[#2ee59d]/50 hover:text-white"
                  >
                    @{ex.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="flex justify-center lg:justify-end">
              <PreviewCard />
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-5xl px-5 py-12">
          <p className="pv-eyebrow">What gets counted</p>
          <h2 className="mt-3 max-w-2xl text-balance text-[24px] font-bold leading-tight tracking-tight text-white sm:text-[28px]">
            Only public merged pull requests — nothing self-reported.
          </h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-3">
            {COUNTED.map((item, i) => (
              <li key={item.title} className="pv-card p-6">
                <span className="pv-mono flex h-8 w-8 items-center justify-center rounded-lg border border-[#1c222c] bg-[#11151c] text-[13px] font-semibold text-[#2ee59d]">
                  {i + 1}
                </span>
                <h3 className="pv-h2 mt-4">{item.title}</h3>
                <p className="pv-muted mt-2 text-[14px] leading-relaxed">{item.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto w-full max-w-5xl px-5 pb-8 pt-6">
          <div className="pv-card flex flex-col items-start justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="max-w-xl">
              <p className="pv-eyebrow">Go deeper</p>
              <h2 className="mt-2 text-[22px] font-bold tracking-tight text-white">
                Need the full verified résumé?
              </h2>
              <p className="pv-muted mt-2 text-[14px] leading-relaxed">
                Every GitHub profile on PROVN also generates a clean, printable résumé at{' '}
                <code className="pv-code">/gh/&lt;username&gt;/resume</code> with linked PR proof
                for every project.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/gh/torvalds/resume" className="pv-btn">
                See example résumé
              </Link>
              <Link href="/compare" className="pv-btn-ghost">
                Compare with a friend
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
