import type { Metadata } from 'next'
import Link from 'next/link'
import {
  isValidGithubLogin,
  PROFILE_REVALIDATE_SECONDS,
  type BuilderProfile,
} from '@/app/lib/githubProfile'
import { loadBuilderProfile } from '@/app/lib/builderProfileCache'
import {
  SITE,
  PROFILE_ERRORS,
  compact,
  formatMonth,
  languageColor,
} from '@/app/lib/profileFormat'
import { cleanText } from '@/app/components/builder-qa/RichText'
import ScoreRing from '@/app/components/ScoreRing'
import SiteNav from '@/app/components/SiteNav'
import CompareForm, { CompareShareActions } from '@/app/components/CompareForm'

export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams: Promise<{ a?: string | string[]; b?: string | string[] }>
}

function readParam(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value
  return (raw || '').trim().replace(/^@/, '')
}

type Winner = 'a' | 'b' | 'tie'

function pickWinner(a: number, b: number, aCapped = false, bCapped = false): Winner {
  if (aCapped && bCapped) return 'tie'
  if (aCapped) return a > b ? 'a' : 'tie'
  if (bCapped) return b > a ? 'b' : 'tie'
  if (a > b) return 'a'
  if (b > a) return 'b'
  return 'tie'
}

interface MetricRow {
  label: string
  hint: string
  aValue: number
  bValue: number
  aCapped?: boolean
  bCapped?: boolean
  aDisplay: string
  bDisplay: string
  aTitle: string
  bTitle: string
  winner: Winner
}

function buildMetrics(a: BuilderProfile, b: BuilderProfile): MetricRow[] {
  const rows: Omit<MetricRow, 'winner'>[] = [
    {
      label: 'Builder score',
      hint: 'out of 100',
      aValue: a.score,
      bValue: b.score,
      aDisplay: `${a.score}`,
      bDisplay: `${b.score}`,
      aTitle: `${a.score} / 100`,
      bTitle: `${b.score} / 100`,
    },
    {
      label: 'Merged external PRs',
      hint: 'in other projects',
      aValue: a.stats.mergedExternalPrs,
      bValue: b.stats.mergedExternalPrs,
      aDisplay: compact(a.stats.mergedExternalPrs),
      bDisplay: compact(b.stats.mergedExternalPrs),
      aTitle: `${a.stats.mergedExternalPrs.toLocaleString('en-US')} merged PRs`,
      bTitle: `${b.stats.mergedExternalPrs.toLocaleString('en-US')} merged PRs`,
    },
    {
      label: 'Projects contributed to',
      hint: 'external repositories',
      aValue: a.stats.externalRepos,
      bValue: b.stats.externalRepos,
      aCapped: a.contributionsCapped,
      bCapped: b.contributionsCapped,
      aDisplay: `${compact(a.stats.externalRepos)}${a.contributionsCapped ? '+' : ''}`,
      bDisplay: `${compact(b.stats.externalRepos)}${b.contributionsCapped ? '+' : ''}`,
      aTitle: `${a.stats.externalRepos.toLocaleString('en-US')}${a.contributionsCapped ? '+' : ''} projects`,
      bTitle: `${b.stats.externalRepos.toLocaleString('en-US')}${b.contributionsCapped ? '+' : ''} projects`,
    },
    {
      label: 'Stars',
      hint: 'on own repositories',
      aValue: a.stats.stars,
      bValue: b.stats.stars,
      aDisplay: compact(a.stats.stars),
      bDisplay: compact(b.stats.stars),
      aTitle: `${a.stats.stars.toLocaleString('en-US')} stars`,
      bTitle: `${b.stats.stars.toLocaleString('en-US')} stars`,
    },
    {
      label: 'Public repos',
      hint: 'own non-fork repositories',
      aValue: a.stats.ownRepos,
      bValue: b.stats.ownRepos,
      aDisplay: compact(a.stats.ownRepos),
      bDisplay: compact(b.stats.ownRepos),
      aTitle: `${a.stats.ownRepos.toLocaleString('en-US')} public repos`,
      bTitle: `${b.stats.ownRepos.toLocaleString('en-US')} public repos`,
    },
    {
      label: 'Followers',
      hint: 'on GitHub',
      aValue: a.followers,
      bValue: b.followers,
      aDisplay: compact(a.followers),
      bDisplay: compact(b.followers),
      aTitle: `${a.followers.toLocaleString('en-US')} followers`,
      bTitle: `${b.followers.toLocaleString('en-US')} followers`,
    },
    {
      label: 'Years on GitHub',
      hint: 'account tenure',
      aValue: a.stats.accountYears,
      bValue: b.stats.accountYears,
      aDisplay: `${a.stats.accountYears.toFixed(1)}y`,
      bDisplay: `${b.stats.accountYears.toFixed(1)}y`,
      aTitle: `Since ${formatMonth(a.memberSince)}`,
      bTitle: `Since ${formatMonth(b.memberSince)}`,
    },
  ]

  return rows.map((row) => ({
    ...row,
    winner: pickWinner(row.aValue, row.bValue, row.aCapped, row.bCapped),
  }))
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const sp = await searchParams
  const rawA = readParam(sp.a)
  const rawB = readParam(sp.b)

  if (
    rawA &&
    rawB &&
    rawA.toLowerCase() !== rawB.toLowerCase() &&
    isValidGithubLogin(rawA) &&
    isValidGithubLogin(rawB)
  ) {
    const [resA, resB] = await Promise.all([
      loadBuilderProfile(rawA),
      loadBuilderProfile(rawB),
    ])

    if (resA.ok && resB.ok) {
      const a = resA.profile
      const b = resB.profile
      const nameA = cleanText(a.name) || a.login
      const nameB = cleanText(b.name) || b.login
      const title = `${nameA} vs ${nameB} — ${a.score} vs ${b.score} — PROVN`
      const description = `Head-to-head GitHub proof of work: @${a.login} (${a.score}/100, ${compact(a.stats.mergedExternalPrs)} merged PRs, ${compact(a.stats.stars)} stars) vs @${b.login} (${b.score}/100, ${compact(b.stats.mergedExternalPrs)} merged PRs, ${compact(b.stats.stars)} stars).`
      const url = `${SITE}/compare?${new URLSearchParams({ a: a.login, b: b.login }).toString()}`
      const ogImageUrl = `${SITE}/api/compare-card?a=${encodeURIComponent(a.login)}&b=${encodeURIComponent(b.login)}`
      return {
        title,
        description,
        openGraph: {
          title,
          description,
          url,
          siteName: 'PROVN',
          type: 'website',
          images: [{ url: ogImageUrl, width: 1200, height: 630, alt: `${nameA} vs ${nameB} on PROVN` }],
        },
        twitter: {
          card: 'summary_large_image',
          title,
          description,
          images: [ogImageUrl],
        },
      }
    }

    const fallbackTitle = `@${rawA} vs @${rawB} — Compare builders — PROVN`
    const fallbackDescription = `Compare @${rawA} and @${rawB} side by side using verified public GitHub data.`
    const fallbackOgImageUrl = `${SITE}/api/compare-card?a=${encodeURIComponent(rawA)}&b=${encodeURIComponent(rawB)}`
    return {
      title: fallbackTitle,
      description: fallbackDescription,
      openGraph: {
        title: fallbackTitle,
        description: fallbackDescription,
        siteName: 'PROVN',
        type: 'website',
        images: [{ url: fallbackOgImageUrl, width: 1200, height: 630, alt: `@${rawA} vs @${rawB} on PROVN` }],
      },
      twitter: {
        card: 'summary_large_image',
        title: fallbackTitle,
        description: fallbackDescription,
        images: [fallbackOgImageUrl],
      },
    }
  }

  return {
    title: 'Compare builders — PROVN',
    description:
      'Compare two GitHub developers head-to-head on merged external pull requests, projects, stars, and builder score. Every number links to GitHub.',
  }
}

function BuilderHeaderCard({
  profile,
  isLeader,
}: {
  profile: BuilderProfile
  isLeader: boolean
}) {
  const displayName = cleanText(profile.name) || profile.login
  return (
    <div
      className={`pv-card flex flex-col justify-between p-5 ${
        isLeader ? 'border-[#2ee59d]/40' : ''
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={profile.avatarUrl}
              alt=""
              width={64}
              height={64}
              className="h-16 w-16 shrink-0 rounded-2xl border border-white/10 bg-[#11151c] object-cover"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-[18px] font-bold leading-tight tracking-tight text-white">
                  {displayName}
                </h2>
                {isLeader && (
                  <span className="pv-mono rounded-full border border-[#2ee59d]/40 bg-[#2ee59d]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#2ee59d]">
                    Leader
                  </span>
                )}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <a
                  href={profile.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pv-mono pv-muted truncate text-[12.5px] hover:text-white"
                >
                  @{profile.login}
                </a>
                <span className={`pv-tier pv-tier-${profile.tier}`}>{profile.tier}</span>
              </div>
              <p className="pv-faint mt-1 text-[12px]">
                On GitHub since {formatMonth(profile.memberSince)}
              </p>
            </div>
          </div>
          <ScoreRing score={profile.score} size={76} />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#1c222c] pt-4">
        <Link href={`/gh/${profile.login}`} className="pv-btn-ghost pv-btn-sm flex-1">
          Full profile
        </Link>
        <Link href={`/gh/${profile.login}/resume`} className="pv-btn-ghost pv-btn-sm flex-1">
          Résumé
        </Link>
      </div>
    </div>
  )
}

function LanguageList({ profile }: { profile: BuilderProfile }) {
  const langs = profile.languages.slice(0, 6)
  const total = langs.reduce((sum, l) => sum + l.repos, 0)

  if (langs.length === 0) {
    return <p className="pv-faint text-[13px]">No public repositories with detected languages.</p>
  }

  return (
    <div>
      <div className="flex h-2 overflow-hidden rounded-full bg-[#1c222c]" aria-hidden="true">
        {langs.map((l, i) => (
          <span
            key={l.name}
            style={{ width: `${(l.repos / total) * 100}%`, background: languageColor(i) }}
          />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[13px]">
        {langs.map((l, i) => (
          <li key={l.name} className="flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: languageColor(i) }}
              aria-hidden="true"
            />
            <span className="text-[#c3cad6]">{l.name}</span>
            <span className="pv-faint tabular-nums">{l.repos}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function ErrorCard({
  title,
  items,
  validProfile,
}: {
  title: string
  items: { login?: string; heading: string; body: string }[]
  validProfile?: BuilderProfile
}) {
  return (
    <section className="pv-card p-6 sm:p-8" role="alert">
      <p className="pv-eyebrow">Comparison unavailable</p>
      <h2 className="mt-2 text-[20px] font-bold tracking-tight text-white">{title}</h2>
      <ul className="mt-4 flex flex-col gap-3">
        {items.map((item, idx) => (
          <li
            key={item.login || idx}
            className="rounded-xl border border-[#1c222c] bg-[#080a0e] px-4 py-3.5"
          >
            <p className="text-[14px] font-semibold text-white">
              {item.login ? (
                <>
                  <span className="pv-mono text-[#f5c451]">@{item.login}</span> — {item.heading}
                </>
              ) : (
                item.heading
              )}
            </p>
            <p className="pv-muted mt-1 text-[13px] leading-relaxed">{item.body}</p>
          </li>
        ))}
      </ul>
      {validProfile && (
        <p className="pv-muted mt-5 text-[13px]">
          <Link href={`/gh/${validProfile.login}`} className="pv-underline">
            View @{validProfile.login}&apos;s profile
          </Link>{' '}
          while you pick another opponent.
        </p>
      )}
    </section>
  )
}

export default async function ComparePage({ searchParams }: PageProps) {
  const sp = await searchParams
  const rawA = readParam(sp.a)
  const rawB = readParam(sp.b)
  const hasAny = Boolean(rawA || rawB)

  let content: React.ReactNode

  if (!hasAny) {
    content = (
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="pv-card p-5">
          <p className="pv-eyebrow">01 · Evidence</p>
          <h2 className="pv-h2 mt-2">Merged external PRs</h2>
          <p className="pv-muted mt-1.5 text-[13px] leading-relaxed">
            Compares pull requests merged into repositories owned by other people, not just self-merged commits.
          </p>
        </div>
        <div className="pv-card p-5">
          <p className="pv-eyebrow">02 · Reach</p>
          <h2 className="pv-h2 mt-2">Projects &amp; stars</h2>
          <p className="pv-muted mt-1.5 text-[13px] leading-relaxed">
            Measures external repositories contributed to, stars on own projects, public repos, and primary languages.
          </p>
        </div>
        <div className="pv-card p-5">
          <p className="pv-eyebrow">03 · Instant</p>
          <h2 className="pv-h2 mt-2">Zero login required</h2>
          <p className="pv-muted mt-1.5 text-[13px] leading-relaxed">
            Built from public GitHub data with a shareable matchup URL and links to each builder&apos;s full profile and résumé.
          </p>
        </div>
      </section>
    )
  } else if (!rawA || !rawB) {
    content = (
      <ErrorCard
        title="Enter two GitHub usernames"
        items={[
          {
            heading: 'One username is missing',
            body: 'Fill in both Developer A and Developer B above, or pick one of the quick matchups.',
          },
        ]}
      />
    )
  } else if (rawA.toLowerCase() === rawB.toLowerCase()) {
    content = (
      <ErrorCard
        title="Pick two different developers"
        items={[
          {
            login: rawA,
            heading: 'Same username on both sides',
            body: 'Enter a different GitHub username for Developer B to run a head-to-head comparison.',
          },
        ]}
      />
    )
  } else if (!isValidGithubLogin(rawA) || !isValidGithubLogin(rawB)) {
    const invalidItems: { login: string; heading: string; body: string }[] = []
    if (!isValidGithubLogin(rawA)) {
      invalidItems.push({
        login: rawA,
        heading: PROFILE_ERRORS.invalid.title,
        body: PROFILE_ERRORS.invalid.body,
      })
    }
    if (!isValidGithubLogin(rawB)) {
      invalidItems.push({
        login: rawB,
        heading: PROFILE_ERRORS.invalid.title,
        body: PROFILE_ERRORS.invalid.body,
      })
    }
    content = <ErrorCard title="Check the GitHub username" items={invalidItems} />
  } else {
    const [resA, resB] = await Promise.all([
      loadBuilderProfile(rawA),
      loadBuilderProfile(rawB),
    ])

    if (!resA.ok || !resB.ok) {
      const failureItems: { login: string; heading: string; body: string }[] = []
      if (!resA.ok) {
        const err = PROFILE_ERRORS[resA.reason] || PROFILE_ERRORS.unavailable
        failureItems.push({ login: rawA, heading: err.title, body: err.body })
      }
      if (!resB.ok) {
        const err = PROFILE_ERRORS[resB.reason] || PROFILE_ERRORS.unavailable
        failureItems.push({ login: rawB, heading: err.title, body: err.body })
      }
      const validProfile = resA.ok ? resA.profile : resB.ok ? resB.profile : undefined
      content = (
        <ErrorCard
          title="Could not load both profiles"
          items={failureItems}
          validProfile={validProfile}
        />
      )
    } else {
      const a = resA.profile
      const b = resB.profile
      const overallWinner = pickWinner(a.score, b.score)
      const metrics = buildMetrics(a, b)
      const aWins = metrics.filter((m) => m.winner === 'a').length
      const bWins = metrics.filter((m) => m.winner === 'b').length
      const scoreDiff = Math.abs(a.score - b.score)

      const matchupUrl = `${SITE}/compare?${new URLSearchParams({
        a: a.login,
        b: b.login,
      }).toString()}`
      const verdictText =
        overallWinner === 'tie'
          ? `Tied at ${a.score}/100`
          : overallWinner === 'a'
            ? `@${a.login} leads ${a.score} to ${b.score} (+${scoreDiff})`
            : `@${b.login} leads ${b.score} to ${a.score} (+${scoreDiff})`
      const shareText = `@${a.login} (${a.score}/100, ${compact(a.stats.mergedExternalPrs)} merged PRs) vs @${b.login} (${b.score}/100, ${compact(b.stats.mergedExternalPrs)} merged PRs) on PROVN.`

      const bLangSet = new Set(b.languages.map((l) => l.name))
      const sharedLanguages = a.languages
        .map((l) => l.name)
        .filter((name) => bLangSet.has(name))

      content = (
        <div className="flex flex-col gap-6">
          <section className="pv-card flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <p className="pv-eyebrow">Matchup verdict</p>
              <p className="mt-1 text-[17px] font-bold tracking-tight text-white">
                {verdictText}
              </p>
              <p className="pv-muted mt-0.5 text-[13px]">
                Category wins: <span className="text-white">@{a.login}</span> {aWins} ·{' '}
                <span className="text-white">@{b.login}</span> {bWins}
              </p>
            </div>
            <CompareShareActions url={matchupUrl} shareText={shareText} />
          </section>

          <section className="grid gap-4 md:grid-cols-2" aria-label="Builders being compared">
            <BuilderHeaderCard profile={a} isLeader={overallWinner === 'a'} />
            <BuilderHeaderCard profile={b} isLeader={overallWinner === 'b'} />
          </section>

          <section className="pv-card overflow-hidden" aria-label="Metric comparison">
            <div className="flex items-center justify-between border-b border-[#1c222c] px-5 py-4 sm:px-6">
              <div>
                <h2 className="pv-h2">Head-to-head breakdown</h2>
                <p className="pv-muted mt-0.5 text-[13px]">
                  Higher value highlighted in green for each metric.
                </p>
              </div>
              <div className="pv-mono pv-faint hidden items-center gap-3 text-[12px] sm:flex">
                <span>@{a.login}</span>
                <span>vs</span>
                <span>@{b.login}</span>
              </div>
            </div>

            <ul>
              {metrics.map((m) => {
                const total = m.aValue + m.bValue
                const aPct = total > 0 ? Math.round((m.aValue / total) * 100) : 50
                const bPct = 100 - aPct
                return (
                  <li
                    key={m.label}
                    className="border-b border-[#1c222c] px-5 py-4 last:border-b-0 sm:px-6"
                  >
                    <div className="grid grid-cols-[1fr_auto_1fr] items-baseline gap-3 sm:gap-6">
                      <div className="text-left" title={m.aTitle}>
                        <span
                          className={`text-[20px] font-bold leading-none tabular-nums sm:text-[22px] ${
                            m.winner === 'a'
                              ? 'text-[#2ee59d]'
                              : m.winner === 'tie'
                                ? 'text-white'
                                : 'text-[#8a93a3]'
                          }`}
                        >
                          {m.aDisplay}
                        </span>
                        {m.winner === 'a' && (
                          <span className="pv-mono ml-2 hidden text-[10px] font-semibold uppercase tracking-wider text-[#2ee59d] sm:inline">
                            Lead
                          </span>
                        )}
                      </div>

                      <div className="text-center">
                        <div className="text-[13px] font-semibold text-white">{m.label}</div>
                        <div className="pv-faint text-[11.5px]">{m.hint}</div>
                      </div>

                      <div className="text-right" title={m.bTitle}>
                        {m.winner === 'b' && (
                          <span className="pv-mono mr-2 hidden text-[10px] font-semibold uppercase tracking-wider text-[#2ee59d] sm:inline">
                            Lead
                          </span>
                        )}
                        <span
                          className={`text-[20px] font-bold leading-none tabular-nums sm:text-[22px] ${
                            m.winner === 'b'
                              ? 'text-[#2ee59d]'
                              : m.winner === 'tie'
                                ? 'text-white'
                                : 'text-[#8a93a3]'
                          }`}
                        >
                          {m.bDisplay}
                        </span>
                      </div>
                    </div>

                    <div
                      className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-[#1c222c]"
                      aria-hidden="true"
                    >
                      <span
                        style={{ width: `${aPct}%` }}
                        className={
                          m.winner === 'a'
                            ? 'bg-[#2ee59d]'
                            : m.winner === 'tie'
                              ? 'bg-[#5c6473]'
                              : 'bg-[#2a3240]'
                        }
                      />
                      <span
                        style={{ width: `${bPct}%` }}
                        className={
                          m.winner === 'b'
                            ? 'bg-[#2ee59d]'
                            : m.winner === 'tie'
                              ? 'bg-[#5c6473]'
                              : 'bg-[#2a3240]'
                        }
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="pv-card p-5 sm:p-6" aria-label="Top languages">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="pv-h2">Top languages</h2>
              {sharedLanguages.length > 0 && (
                <p className="pv-muted text-[12.5px]">
                  Overlap:{' '}
                  <span className="text-white">{sharedLanguages.slice(0, 4).join(', ')}</span>
                </p>
              )}
            </div>
            <p className="pv-muted mt-1 text-[13px]">By own public repositories.</p>

            <div className="mt-5 grid gap-6 md:grid-cols-2">
              <div>
                <p className="pv-mono mb-2.5 text-[12px] text-[#aab2c0]">@{a.login}</p>
                <LanguageList profile={a} />
              </div>
              <div>
                <p className="pv-mono mb-2.5 text-[12px] text-[#aab2c0]">@{b.login}</p>
                <LanguageList profile={b} />
              </div>
            </div>
          </section>

          <p className="pv-faint text-center text-[12.5px] leading-relaxed">
            Built from public GitHub data and refreshed at most once every{' '}
            {PROFILE_REVALIDATE_SECONDS / 3600} hours.{' '}
            <Link href="/leaderboard" className="pv-underline">
              See the leaderboard
            </Link>
            .
          </p>
        </div>
      )
    }
  }

  return (
    <div className="pv flex flex-1 flex-col">
      <SiteNav />
      <main className="pv-main mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-5 py-10 sm:py-12">
        <header>
          <p className="pv-eyebrow">Head-to-head</p>
          <h1 className="mt-2.5 text-[30px] font-bold leading-tight tracking-[-0.03em] text-white sm:text-[36px]">
            Compare two builders
          </h1>
          <p className="pv-muted mt-2 max-w-2xl text-[15px] leading-relaxed">
            Side-by-side GitHub proof of work: merged pull requests in other projects, stars,
            public repositories, languages, and builder score.
          </p>
        </header>

        <section className="pv-card p-5 sm:p-6">
          <CompareForm key={`${rawA}|${rawB}`} initialA={rawA} initialB={rawB} />
        </section>

        {content}
      </main>
    </div>
  )
}
