import type { Metadata } from 'next'
import Link from 'next/link'
import SiteNav from '@/app/components/SiteNav'
import SponsorBanner from '@/app/components/SponsorBanner'
import EmbedBuilder from '@/app/components/EmbedBuilder'
import { SITE } from '@/app/lib/profileFormat'

const TITLE = 'Embeddable Portfolio Widget & Public Builder API — PROVN'
const DESCRIPTION =
  'Embed your live verified PROVN builder card on personal sites, portfolios, and Notion pages — zero login. Includes Dark/Light iframe snippets, React JSX, and a public CORS JSON API.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    'embeddable developer card',
    'GitHub portfolio widget',
    'verified builder widget',
    'developer profile JSON API',
    'PROVN embed',
    'Notion GitHub widget',
  ],
  alternates: {
    canonical: '/embed',
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: `${SITE}/embed`,
    siteName: 'PROVN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
}

const API_FIELDS = [
  { field: 'score & tier', detail: '0–100 PROVN builder score and tier (Starter through Legend).' },
  { field: 'stats & languages', detail: 'Merged external PRs, external projects, stars, own repos, and top languages.' },
  { field: 'fingerprint & links', detail: 'SHA-256 evidence fingerprint, profileUrl, resumeUrl, and generatedAt.' },
]

export default function EmbedPage() {
  return (
    <div className="pv flex flex-1 flex-col">
      <SiteNav />
      <SponsorBanner />
      <main className="pv-main mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-5 py-10 sm:py-14">
        <header>
          <p className="pv-eyebrow">Embed Widget & Public API · No login</p>
          <h1 className="mt-3 text-[34px] font-bold leading-tight tracking-[-0.03em] text-white sm:text-[40px]">
            Embed your live verified builder card anywhere
          </h1>
          <p className="pv-muted mt-3 max-w-2xl text-[15px] leading-relaxed">
            Drop a live PROVN card onto your personal site, portfolio, or Notion page with a single{' '}
            <code className="pv-code">&lt;iframe&gt;</code> — or fetch the raw numbers from our
            CORS-enabled public JSON API. Every card links back to your verified GitHub proof.
          </p>
        </header>

        <EmbedBuilder initialUsername="torvalds" />

        <section className="pv-card p-5 sm:p-6">
          <p className="pv-eyebrow">Public JSON API</p>
          <h2 className="mt-2 text-[19px] font-bold tracking-tight text-white">
            Read-only, zero-auth endpoint at <code className="pv-code">/api/v1/builder/:username</code>
          </h2>
          <p className="pv-muted mt-2 text-sm leading-relaxed">
            Build custom portfolio cards or recruiting tools directly from verified public GitHub
            metrics. Responses include <code className="pv-code">Access-Control-Allow-Origin: *</code>{' '}
            and edge caching.
          </p>
          <dl className="mt-4 grid gap-3 sm:grid-cols-3">
            {API_FIELDS.map((item) => (
              <div
                key={item.field}
                className="rounded-xl border border-[#1c222c] bg-[#080a0e] p-3.5"
              >
                <dt className="pv-mono text-xs font-semibold text-[#2ee59d]">{item.field}</dt>
                <dd className="pv-muted mt-1.5 text-xs leading-relaxed">{item.detail}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="pv-card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="pv-h2">More ways to share your proof</h2>
            <p className="pv-muted mt-1 text-sm">
              Add an SVG rank card to your GitHub README or generate your 2026 Year Card.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <Link href="/readme-card" className="pv-underline">
              README card →
            </Link>
            <Link href="/year-card" className="pv-underline">
              2026 Year Card →
            </Link>
            <Link href="/gh/torvalds" className="pv-underline">
              Example profile →
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}
