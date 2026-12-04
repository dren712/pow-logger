import type { Metadata } from 'next'
import Link from 'next/link'
import SiteNav from '@/app/components/SiteNav'
import ReadmeStudio from '@/app/components/ReadmeStudio'
import { SITE } from '@/app/lib/profileFormat'

const TITLE = 'GitHub README Rank Card & Verified Builder Badge — PROVN'
const DESCRIPTION =
  'Generate a verified GitHub README stats card and compact builder badge from merged pull requests. Dark and light themes with one-click Markdown.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    'GitHub README stats',
    'GitHub README card',
    'GitHub rank card',
    'GitHub profile README badge',
    'verified builder badge',
    'merged pull requests',
    'PROVN',
  ],
  alternates: {
    canonical: '/readme-card',
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: `${SITE}/readme-card`,
    siteName: 'PROVN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
}

export default function ReadmeCardPage() {
  return (
    <div className="pv flex flex-1 flex-col">
      <SiteNav />
      <main className="pv-main mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-5 py-10 sm:py-14">
        <header>
          <p className="pv-eyebrow">README Studio</p>
          <h1 className="mt-3 text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
            Verified GitHub README card — built from merged PRs
          </h1>
          <p className="pv-muted mt-3 max-w-xl text-[15px] leading-relaxed">
            Embed your PROVN builder score, tier, and leaderboard rank directly in your GitHub profile README. Every embed updates automatically and links back to your verified work.
          </p>
        </header>

        <ReadmeStudio />

        <section className="pv-card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="pv-h2">Explore more from PROVN</h2>
            <p className="pv-muted mt-1 text-sm">
              Generate your annual summary card or check where you stand in the top 100.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <Link href="/year-card" className="pv-underline">
              Year card →
            </Link>
            <Link href="/leaderboard" className="pv-underline">
              Leaderboard →
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}
