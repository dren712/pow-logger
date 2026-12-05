import type { Metadata } from 'next'
import Link from 'next/link'
import SiteNav from '@/app/components/SiteNav'
import SponsorBanner from '@/app/components/SponsorBanner'
import UsernameForm from '@/app/components/UsernameForm'
import { compact, languageColor, plural, SITE } from '@/app/lib/profileFormat'
import { fetchPublicStats, type BuilderTier } from '@/app/lib/publicStats'

export const revalidate = 300

const TITLE = 'Live public stats — PROVN'
const DESCRIPTION =
  'Real-time transparency dashboard for PROVN: total verified builders, merged external pull requests indexed, stars represented, tier distribution, and top languages.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: `${SITE}/stats`,
    siteName: 'PROVN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
}

const TIER_BAR_COLORS: Record<BuilderTier, string> = {
  Legend: '#f5c451',
  Veteran: '#c4a5ff',
  Shipper: '#2ee59d',
  Builder: '#6cc4ff',
  Starter: '#9aa3b2',
}

function formatUpdatedDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export default async function PublicStatsPage() {
  const { stats, available } = await fetchPublicStats()
  const hasBuilders = stats.totalBuilders > 0

  const kpis = [
    {
      label: 'Verified builders',
      value: stats.totalBuilders.toLocaleString('en-US'),
      sub: hasBuilders ? 'Public GitHub profiles indexed' : 'Waiting for builder #1',
    },
    {
      label: 'Merged external PRs',
      value: compact(stats.totalMergedPrs),
      sub:
        stats.totalExternalRepos > 0
          ? `${stats.totalExternalRepos.toLocaleString('en-US')} cumulative builder-repo links`
          : 'Merged into other maintainers’ repos',
    },
    {
      label: 'Stars represented',
      value: compact(stats.totalStars),
      sub: 'Across indexed public repositories',
    },
    {
      label: 'Average builder score',
      value: hasBuilders ? `${stats.averageScore} / 100` : '—',
      sub: '0–100 verified contribution scale',
    },
  ]

  return (
    <div className="pv flex flex-1 flex-col">
      <SiteNav />
      <main className="pv-main flex-1">
        <section className="hero-glow">
          <div className="mx-auto flex w-full max-w-5xl flex-col items-start gap-5 px-5 py-12 sm:py-16">
            <span className="pv-chip">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2ee59d]" aria-hidden="true" />
              Live transparency · Updated every 5 min
            </span>
            <h1 className="max-w-2xl text-balance text-[34px] font-bold leading-[1.08] tracking-[-0.035em] text-white sm:text-[48px]">
              PROVN in <span className="pv-accent">real numbers</span>
            </h1>
            <p className="pv-muted max-w-2xl text-[16px] leading-relaxed">
              Every figure below is aggregated live from verified GitHub builder profiles indexed on PROVN — no
              estimates, no self-reported metrics, and zero third-party ad trackers.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/leaderboard" className="pv-btn">
                View leaderboard
              </Link>
              <Link href="/sponsor" className="pv-btn-ghost">
                Sponsor PROVN →
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-5xl px-5 pb-8" aria-label="Key metrics">
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kpis.map((item) => (
              <div key={item.label} className="pv-card p-6">
                <dt className="pv-eyebrow">{item.label}</dt>
                <dd className="mt-3 text-[32px] font-bold leading-none tracking-tight text-white tabular-nums">
                  {item.value}
                </dd>
                <p className="pv-muted mt-2.5 text-[13px] leading-snug">{item.sub}</p>
              </div>
            ))}
          </dl>
        </section>

        {!hasBuilders ? (
          <section className="mx-auto w-full max-w-5xl px-5 py-4">
            <div className="pv-card flex flex-col items-start gap-5 p-6 sm:p-8">
              <div>
                <p className="pv-eyebrow">{available ? 'Just getting started' : 'Stats offline'}</p>
                <h2 className="mt-2 text-[22px] font-bold tracking-tight text-white sm:text-[26px]">
                  {available
                    ? '0 verified builders indexed yet — claim spot #1'
                    : 'Live stats are temporarily unavailable'}
                </h2>
                <p className="pv-muted mt-2 max-w-2xl text-[14.5px] leading-relaxed">
                  {available
                    ? 'We publish real database totals only, never synthetic placeholders. Enter your GitHub username below to generate your verified profile and become the first indexed builder on PROVN.'
                    : 'We could not reach the builder index right now. Individual GitHub profiles still work — generate yours below or check back shortly.'}
                </p>
              </div>
              <UsernameForm cta="Be builder #1" />
              <div className="pv-faint flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
                <Link href="/leaderboard" className="pv-underline">
                  Check the leaderboard
                </Link>
                <span aria-hidden="true">·</span>
                <Link href="/year-card" className="pv-underline">
                  Generate a 2026 PR card
                </Link>
              </div>
            </div>
          </section>
        ) : (
          <section className="mx-auto grid w-full max-w-5xl gap-6 px-5 py-4 lg:grid-cols-2">
            <div className="pv-card p-6 sm:p-7">
              <p className="pv-eyebrow">Tier distribution</p>
              <h2 className="mt-2 text-[20px] font-bold tracking-tight text-white">
                Builders by verification tier
              </h2>
              <p className="pv-muted mt-1.5 text-[13.5px]">
                Tiers reflect merged external pull requests, stars earned, and public track record.
              </p>
              <ul className="mt-6 flex flex-col gap-4">
                {stats.tiers.map((item) => {
                  const width = item.count > 0 ? Math.max(4, item.percentage) : 0
                  return (
                    <li key={item.tier}>
                      <div className="flex items-center justify-between gap-3 text-[13.5px]">
                        <span className={`pv-tier pv-tier-${item.tier}`}>{item.tier}</span>
                        <span className="pv-mono text-[13px] text-[#d9dee6] tabular-nums">
                          {item.count.toLocaleString('en-US')}{' '}
                          <span className="pv-faint">({item.percentage}%)</span>
                        </span>
                      </div>
                      <div
                        className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#11151c]"
                        role="progressbar"
                        aria-label={`${item.tier} tier share`}
                        aria-valuenow={item.percentage}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${width}%`,
                            backgroundColor: TIER_BAR_COLORS[item.tier],
                          }}
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>

            <div className="pv-card p-6 sm:p-7">
              <p className="pv-eyebrow">Top languages</p>
              <h2 className="mt-2 text-[20px] font-bold tracking-tight text-white">
                Primary languages across builders
              </h2>
              <p className="pv-muted mt-1.5 text-[13.5px]">
                Counted from each verified builder&apos;s primary language across public repositories.
              </p>
              {stats.topLanguages.length === 0 ? (
                <p className="pv-faint mt-6 text-[14px]">No primary languages recorded yet.</p>
              ) : (
                <ul className="mt-6 flex flex-col gap-4">
                  {stats.topLanguages.map((item, idx) => {
                    const color = languageColor(idx)
                    const width = item.count > 0 ? Math.max(4, item.percentage) : 0
                    return (
                      <li key={item.language}>
                        <div className="flex items-center justify-between gap-3 text-[13.5px]">
                          <span className="flex items-center gap-2 font-medium text-white">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: color }}
                              aria-hidden="true"
                            />
                            {item.language}
                          </span>
                          <span className="pv-mono text-[13px] text-[#d9dee6] tabular-nums">
                            {plural(item.count, 'builder')}{' '}
                            <span className="pv-faint">({item.percentage}%)</span>
                          </span>
                        </div>
                        <div
                          className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#11151c]"
                          role="progressbar"
                          aria-label={`${item.language} builder share`}
                          aria-valuenow={item.percentage}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${width}%`,
                              backgroundColor: color,
                            }}
                          />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </section>
        )}

        <section className="mx-auto w-full max-w-5xl px-5 pb-12 pt-8">
          <div className="pv-card flex flex-col items-start justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="max-w-xl">
              <p className="pv-eyebrow">For prospective sponsors</p>
              <h2 className="mt-2 text-[22px] font-bold tracking-tight text-white">
                Put your dev tool in front of verified shippers
              </h2>
              <p className="pv-muted mt-2 text-[14px] leading-relaxed">
                One clean placement across PROVN&apos;s homepage and leaderboard, transparent traffic numbers, and zero
                ad trackers.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/sponsor" className="pv-btn">
                Sponsor PROVN
              </Link>
              <Link href="/#start" className="pv-btn-ghost">
                Get your profile
              </Link>
            </div>
          </div>

          <p className="pv-faint mt-5 text-center text-[12.5px]">
            Read-only aggregate of indexed <code className="pv-code">builder_profiles</code> · revalidated every 5
            minutes
            {stats.latestUpdatedAt ? ` · latest profile updated ${formatUpdatedDate(stats.latestUpdatedAt)} UTC` : ''}
          </p>
        </section>
      </main>
      <div className="border-t border-white/5">
        <SponsorBanner />
      </div>
    </div>
  )
}
