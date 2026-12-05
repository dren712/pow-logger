import type { Metadata } from 'next'
import Link from 'next/link'
import SiteNav from '@/app/components/SiteNav'
import SponsorBanner from '@/app/components/SponsorBanner'
import RepoLookupForm from '@/app/components/RepoLookupForm'
import { SITE } from '@/app/lib/profileFormat'

const TITLE = 'Open-Source Repo Spotlight — PROVN'
const DESCRIPTION =
  'Inspect any public GitHub repository to see its top verified contributors, jump straight to their PROVN builder profiles and résumés, and copy a README badge.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: `${SITE}/repo`,
    siteName: 'PROVN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
}

const FEATURES = [
  {
    title: 'Ranked top 12 contributors',
    body: 'Pulls live public contributor data from GitHub, filters out bot accounts, and ranks the people shipping the code.',
  },
  {
    title: 'Direct profile & résumé links',
    body: 'Every contributor card links straight to their PROVN builder profile and printable verified résumé — no login required.',
  },
  {
    title: 'One-click README badge',
    body: 'Copy a clean Markdown badge for your repository README so visitors can explore your verified contributor roster.',
  },
]

function PreviewSpotlightCard() {
  return (
    <article
      className="pv-card relative w-full max-w-md p-6 shadow-[0_40px_120px_rgba(46,229,157,0.08)] sm:p-7"
      aria-label="Example repository spotlight"
    >
      <span className="pv-chip absolute right-4 top-4 !text-[11px]">Preview</span>
      <p className="pv-eyebrow">PROVN · Repo Spotlight</p>
      <h2 className="pv-mono mt-3 text-[22px] font-bold leading-tight tracking-tight text-white">
        vercel/next.js
      </h2>
      <p className="pv-muted mt-2 text-[13.5px] leading-relaxed">
        The React Framework for the Web — top human contributors linked to verified PROVN profiles.
      </p>

      <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-3.5 border-t border-[#1c222c] pt-4">
        {[
          { label: 'Stars', value: '130k+' },
          { label: 'Language', value: 'JavaScript' },
          { label: 'License', value: 'MIT' },
          { label: 'Top builders', value: '12 linked' },
        ].map((fact) => (
          <div key={fact.label}>
            <dd className="text-[17px] font-semibold leading-snug text-white tabular-nums">
              {fact.value}
            </dd>
            <dt className="pv-muted mt-0.5 text-[12px]">{fact.label}</dt>
          </div>
        ))}
      </dl>

      <div className="mt-5 flex items-center justify-between border-t border-[#1c222c] pt-4 text-[12px]">
        <span className="pv-faint">Public GitHub API · 1h cache</span>
        <span className="pv-mono pv-accent">README badge</span>
      </div>
    </article>
  )
}

export default function RepoSpotlightLandingPage() {
  return (
    <div className="pv flex flex-1 flex-col">
      <SiteNav />
      <SponsorBanner />
      <main className="pv-main flex-1">
        <section className="hero-glow">
          <div className="mx-auto grid w-full max-w-5xl items-center gap-10 px-5 py-12 sm:gap-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_400px] lg:py-20">
            <div className="flex flex-col items-start gap-6">
              <span className="pv-chip">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2ee59d]" aria-hidden="true" />
                Open-Source Repo Spotlight · No login
              </span>
              <h1 className="text-[36px] font-bold leading-[1.06] tracking-[-0.035em] text-white sm:text-[50px]">
                Meet the verified builders behind any{' '}
                <span className="pv-accent">open-source repo</span>
              </h1>
              <p className="pv-muted max-w-xl text-[17px] leading-relaxed">
                Enter any public GitHub repository to view its top 12 human contributors with direct
                links to their PROVN profiles and verified résumés, plus a copyable README badge.
              </p>

              <RepoLookupForm cta="Spotlight repo" showExamples />
            </div>

            <div className="flex justify-center lg:justify-end">
              <PreviewSpotlightCard />
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-5xl px-5 py-12">
          <p className="pv-eyebrow">Built for maintainers &amp; recruiters</p>
          <h2 className="mt-3 max-w-2xl text-balance text-[24px] font-bold leading-tight tracking-tight text-white sm:text-[28px]">
            Public commit history turned into a navigable contributor directory.
          </h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-3">
            {FEATURES.map((item, i) => (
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

        <section className="mx-auto w-full max-w-5xl px-5 pb-12 pt-6">
          <div className="pv-card flex flex-col items-start justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="max-w-xl">
              <p className="pv-eyebrow">Explore more on PROVN</p>
              <h2 className="mt-2 text-[22px] font-bold tracking-tight text-white">
                Looking for an individual builder instead?
              </h2>
              <p className="pv-muted mt-2 text-[14px] leading-relaxed">
                Generate a verified developer profile, 2026 merged-PR share card, or printable résumé
                for any public GitHub username.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/year-card" className="pv-btn">
                Get 2026 card
              </Link>
              <Link href="/leaderboard" className="pv-btn-ghost">
                View leaderboard
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
