import type { Metadata } from 'next'
import Link from 'next/link'
import SiteNav from '@/app/components/SiteNav'
import SponsorBanner from '@/app/components/SponsorBanner'
import ScoreSimulator from '@/app/components/ScoreSimulator'
import UsernameForm from '@/app/components/UsernameForm'
import { SITE } from '@/app/lib/profileFormat'

const TITLE = 'Scoring Methodology & Simulator — PROVN'
const DESCRIPTION =
  'Every weight, log-scaling cap, and tier threshold behind the PROVN builder score — plus an interactive what-if simulator and honest caveats.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: `${SITE}/methodology`,
    siteName: 'PROVN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
}

const WHY_PRS_WIN = [
  {
    title: 'Green squares are trivially gamed',
    body: 'Cron jobs, empty README commits, and backdated git timestamps can turn any contribution graph solid green in under a minute — without shipping a line of real code.',
  },
  {
    title: 'Merged external PRs need a second party',
    body: 'A pull request merged into a repo you do not own means an independent maintainer reviewed, trusted, and accepted your change into their codebase.',
  },
  {
    title: 'Log scaling blocks single-metric skew',
    body: 'Every signal is capped and log-scaled. A single viral repo with 50,000 stars tops out at 25 points — reaching Legend requires shipping across multiple signals.',
  },
]

const SCORE_FACTORS = [
  {
    key: 'mergedExternalPrs',
    label: 'Merged external PRs',
    maxPoints: 35,
    cap: 200,
    scaling: 'log' as const,
    unit: 'PRs',
    source: 'author:<login> type:pr is:merged is:public -user:<login>',
    description: 'Public pull requests merged into repositories owned by other people or orgs.',
  },
  {
    key: 'externalRepos',
    label: 'Distinct external repos',
    maxPoints: 15,
    cap: 40,
    scaling: 'log' as const,
    unit: 'repos',
    source: 'Unique repositories across fetched merged external PRs',
    description: 'Breadth across independent codebases — rewards shipping beyond a single repo.',
  },
  {
    key: 'stars',
    label: 'Stars on own repos',
    maxPoints: 25,
    cap: 5000,
    scaling: 'log' as const,
    unit: 'stars',
    source: 'Sum of stargazers_count across non-fork owned repositories',
    description: 'Community adoption on your original public repos (forked repos are excluded).',
  },
  {
    key: 'ownRepos',
    label: 'Public own repos',
    maxPoints: 10,
    cap: 50,
    scaling: 'log' as const,
    unit: 'repos',
    source: 'Count of public owned repositories where fork === false',
    description: 'Original public repositories you created and published.',
  },
  {
    key: 'followers',
    label: 'GitHub followers',
    maxPoints: 10,
    cap: 2000,
    scaling: 'log' as const,
    unit: 'followers',
    source: 'user.followers from /users/<login>',
    description: 'Peer signal from developers following your public work.',
  },
  {
    key: 'accountYears',
    label: 'Account age',
    maxPoints: 5,
    cap: 8,
    scaling: 'linear' as const,
    unit: 'years',
    source: 'Elapsed years since user.created_at (floored to 0.1 yr)',
    description: 'Linear longevity credit up to 8 years on GitHub.',
  },
] as const

const TIER_THRESHOLDS = [
  {
    name: 'Legend',
    min: 80,
    max: 100,
    summary: 'Sustained multi-repo open-source track record with strong community validation.',
  },
  {
    name: 'Veteran',
    min: 60,
    max: 79,
    summary: 'Deep public shipping history across multiple external projects and own repos.',
  },
  {
    name: 'Shipper',
    min: 40,
    max: 59,
    summary: 'Consistent merged contributions or well-adopted public repositories.',
  },
  {
    name: 'Builder',
    min: 20,
    max: 39,
    summary: 'Active public builder with initial merged PRs or original repositories.',
  },
  {
    name: 'Starter',
    min: 0,
    max: 19,
    summary: 'Early public GitHub footprint — the first few merged PRs move the score quickly.',
  },
] as const

const NOT_MEASURED = [
  {
    title: 'Private & enterprise repositories',
    body: 'PROVN reads public GitHub APIs only — no OAuth, no private repo scopes. Years of proprietary company work will not appear in your public score.',
  },
  {
    title: 'Code reviews, triage & RFCs',
    body: 'Senior maintainers often spend more time reviewing pull requests, mentoring contributors, and writing design docs than opening external PRs themselves.',
  },
  {
    title: 'Non-GitHub & mailing-list workflows',
    body: 'Contributions on GitLab, Bitbucket, Codeberg, Gerrit, or email patch workflows (like the Linux kernel mailing list) are outside GitHub search.',
  },
  {
    title: 'PR size & GitHub search limits',
    body: 'A 2-line docs fix and a 2,000-line engine rewrite each count as one merged PR. GitHub search also caps detailed lists at 1,000 PRs, making external repo count a lower bound for prolific contributors.',
  },
]

const EXAMPLE_PROFILES = ['torvalds', 'gaearon', 'sindresorhus']

export default function MethodologyPage() {
  return (
    <div className="pv flex flex-1 flex-col">
      <SiteNav />
      <main className="pv-main flex-1">
        <section className="hero-glow border-b border-white/5">
          <div className="mx-auto w-full max-w-5xl px-5 py-12 sm:py-16">
            <span className="pv-chip">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2ee59d]" aria-hidden="true" />
              Open formula · Zero black-box weights
            </span>
            <h1 className="mt-5 max-w-3xl text-balance text-[34px] font-bold leading-[1.08] tracking-[-0.035em] text-white sm:text-[48px]">
              How the PROVN score works — every weight, cap, and caveat.
            </h1>
            <p className="pv-muted mt-4 max-w-2xl text-[16px] leading-relaxed sm:text-[17px]">
              PROVN scores public GitHub profiles on a 0–100 scale using six verifiable signals
              from GitHub&apos;s public API. Half of the score comes from pull requests merged into
              other people&apos;s repositories, and every factor is log-scaled so no single viral
              number can game the total.
            </p>
            <nav
              aria-label="Methodology sections"
              className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]"
            >
              <a href="#why-prs" className="pv-underline">
                Why merged PRs
              </a>
              <a href="#formula" className="pv-underline">
                Exact formula &amp; tiers
              </a>
              <a href="#simulator" className="pv-underline">
                Interactive simulator
              </a>
              <a href="#caveats" className="pv-underline">
                What we don&apos;t measure
              </a>
            </nav>
          </div>
        </section>

        <section id="why-prs" className="mx-auto w-full max-w-5xl scroll-mt-20 px-5 py-12">
          <p className="pv-eyebrow">01 · Signal design</p>
          <h2 className="mt-2.5 max-w-2xl text-balance text-[24px] font-bold leading-tight tracking-tight text-white sm:text-[28px]">
            Why merged external PRs beat green-square commit graphs
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {WHY_PRS_WIN.map((item, i) => (
              <article key={item.title} className="pv-card p-6">
                <span className="pv-mono flex h-8 w-8 items-center justify-center rounded-lg border border-[#1c222c] bg-[#11151c] text-[13px] font-semibold text-[#2ee59d]">
                  {i + 1}
                </span>
                <h3 className="pv-h2 mt-4">{item.title}</h3>
                <p className="pv-muted mt-2 text-[14px] leading-relaxed">{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="formula" className="mx-auto w-full max-w-5xl scroll-mt-20 px-5 py-10">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="pv-eyebrow">02 · Exact weights</p>
              <h2 className="mt-2.5 text-[24px] font-bold leading-tight tracking-tight text-white sm:text-[28px]">
                Six factors, 100 points total
              </h2>
            </div>
            <a
              href="https://github.com/dren712/pow-logger/blob/main/app/lib/githubProfile.ts"
              target="_blank"
              rel="noopener noreferrer"
              className="pv-underline text-[13px]"
            >
              Inspect scoreProfile() in source →
            </a>
          </div>

          <div className="pv-card mt-6 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-[13.5px]">
                <thead>
                  <tr className="border-b border-[#1c222c] bg-[#0a0d12] text-[11px] uppercase tracking-[0.12em] text-[#8a93a3]">
                    <th className="px-5 py-3.5 font-semibold">Factor</th>
                    <th className="px-4 py-3.5 text-right font-semibold">Max pts</th>
                    <th className="px-4 py-3.5 text-right font-semibold">Cap (100%)</th>
                    <th className="px-4 py-3.5 font-semibold">Scaling</th>
                    <th className="px-5 py-3.5 font-semibold">GitHub evidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1c222c]">
                  {SCORE_FACTORS.map((f) => (
                    <tr key={f.key} className="pv-row">
                      <td className="px-5 py-4 align-top">
                        <div className="font-semibold text-white">{f.label}</div>
                        <p className="pv-muted mt-0.5 text-[12.5px] leading-snug">
                          {f.description}
                        </p>
                      </td>
                      <td className="pv-mono px-4 py-4 text-right align-top font-semibold text-[#2ee59d] tabular-nums">
                        {f.maxPoints}
                      </td>
                      <td className="pv-mono px-4 py-4 text-right align-top text-white tabular-nums">
                        {f.cap.toLocaleString('en-US')} {f.unit}
                      </td>
                      <td className="px-4 py-4 align-top">
                        <span className="pv-chip !text-[11px]">
                          {f.scaling === 'log' ? 'log10(1 + x)' : 'linear'}
                        </span>
                      </td>
                      <td className="pv-mono pv-muted px-5 py-4 align-top text-[12px]">
                        {f.source}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="pv-card mt-5 p-5 sm:p-6">
            <p className="pv-eyebrow">Exact formula</p>
            <pre className="pv-mono mt-3 overflow-x-auto rounded-xl border border-[#1c222c] bg-[#060709] p-4 text-[12.5px] leading-relaxed text-[#d7dde8]">
{`scaled(v, cap, pts) = v <= 0 ? 0 : min(1, log10(1 + v) / log10(1 + cap)) * pts

score = round(min(100,
  scaled(mergedExternalPrs, 200, 35) +
  scaled(externalRepos,      40, 15) +
  scaled(stars,            5000, 25) +
  scaled(ownRepos,           50, 10) +
  scaled(followers,        2000, 10) +
  min(1, accountYears / 8) * 5
))`}
            </pre>
            <p className="pv-faint mt-3 text-[12.5px] leading-relaxed">
              Forked repositories are excluded from both <code className="pv-code">ownRepos</code>{' '}
              and <code className="pv-code">stars</code> so forking popular projects never inflates
              a profile.
            </p>
          </div>

          <div className="mt-8">
            <p className="pv-eyebrow">Tier thresholds</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {TIER_THRESHOLDS.map((t) => (
                <div key={t.name} className="pv-card flex flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`pv-tier pv-tier-${t.name}`}>{t.name}</span>
                      <span className="pv-mono text-[12px] font-semibold text-white tabular-nums">
                        {t.min}–{t.max}
                      </span>
                    </div>
                    <p className="pv-muted mt-3 text-[12.5px] leading-relaxed">{t.summary}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="simulator" className="mx-auto w-full max-w-5xl scroll-mt-20 px-5 py-10">
          <p className="pv-eyebrow">03 · What-if simulator</p>
          <h2 className="mt-2.5 text-[24px] font-bold leading-tight tracking-tight text-white sm:text-[28px]">
            Drag the sliders to see how each signal moves your score
          </h2>
          <p className="pv-muted mt-2 max-w-2xl text-[14.5px] leading-relaxed">
            Runs the exact same <code className="pv-code">scoreProfile</code> math in your browser.
            Try the <span className="text-white">Viral repo (0 PRs)</span> preset to see why stars
            alone cannot carry a profile to Legend.
          </p>
          <div className="mt-6">
            <ScoreSimulator />
          </div>
        </section>

        <section id="caveats" className="mx-auto w-full max-w-5xl scroll-mt-20 px-5 py-10">
          <p className="pv-eyebrow">04 · Honest caveats</p>
          <h2 className="mt-2.5 max-w-2xl text-balance text-[24px] font-bold leading-tight tracking-tight text-white sm:text-[28px]">
            What PROVN does not measure
          </h2>
          <p className="pv-muted mt-2 max-w-2xl text-[14.5px] leading-relaxed">
            A score is only useful when its blind spots are explicit. PROVN measures public GitHub
            shipping evidence — never total engineering ability.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {NOT_MEASURED.map((item) => (
              <article key={item.title} className="pv-card p-6">
                <h3 className="pv-h2">{item.title}</h3>
                <p className="pv-muted mt-2 text-[14px] leading-relaxed">{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-5xl px-5 pb-14 pt-6">
          <div className="pv-card p-6 sm:p-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-lg">
                <p className="pv-eyebrow">Check your own profile</p>
                <h2 className="mt-2 text-[24px] font-bold tracking-tight text-white">
                  See your live score in 5 seconds
                </h2>
                <p className="pv-muted mt-2 text-[14px] leading-relaxed">
                  No login, no private scopes. Enter any public GitHub username to inspect every
                  merged PR, repo, and point behind the score.
                </p>
              </div>
              <div className="w-full max-w-xl lg:max-w-md">
                <UsernameForm cta="Check my score" />
                <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[12.5px]">
                  <span className="pv-faint">Try:</span>
                  {EXAMPLE_PROFILES.map((login) => (
                    <Link
                      key={login}
                      href={`/gh/${login}`}
                      className="pv-chip hover:border-[#2ee59d]/50 hover:text-white"
                    >
                      @{login}
                    </Link>
                  ))}
                  <Link href="/compare" className="pv-underline ml-1">
                    Compare two profiles →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <div className="border-t border-white/5">
        <SponsorBanner />
      </div>
    </div>
  )
}
