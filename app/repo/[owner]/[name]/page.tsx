import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import SiteNav from '@/app/components/SiteNav'
import SponsorBanner from '@/app/components/SponsorBanner'
import RepoLookupForm, { RepoMarkdownCopy } from '@/app/components/RepoLookupForm'
import {
  buildRepoBadgeMarkdown,
  loadRepoSpotlight,
  REPO_SPOTLIGHT_ERRORS,
} from '@/app/lib/repoSpotlight'
import { compact, plural, SITE } from '@/app/lib/profileFormat'

export const revalidate = 3600

export async function generateStaticParams() {
  return []
}

interface RepoPageProps {
  params: Promise<{ owner: string; name: string }>
}

export async function generateMetadata({ params }: RepoPageProps): Promise<Metadata> {
  const { owner, name } = await params
  const result = await loadRepoSpotlight(owner, name)
  if (!result.ok) {
    return { title: 'Repo Spotlight — PROVN' }
  }
  const { repo } = result
  const title = `${repo.fullName} — Verified Contributors | PROVN`
  const description = repo.description
    ? `${repo.description} · ${compact(repo.stars)} stars · Top ${repo.contributors.length} verified contributors on PROVN.`
    : `${repo.fullName} (${compact(repo.stars)} stars) — Top ${repo.contributors.length} verified open-source contributors with PROVN profiles and résumés.`
  const url = `${SITE}/repo/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}`
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url,
      siteName: 'PROVN',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  }
}

export default async function RepoSpotlightDetailPage({ params }: RepoPageProps) {
  const { owner, name } = await params
  const result = await loadRepoSpotlight(owner, name)

  if (!result.ok) {
    if (result.reason === 'rate_limited' || result.reason === 'unavailable') {
      await connection()
    }
    const err = REPO_SPOTLIGHT_ERRORS[result.reason]
    return (
      <div className="pv flex flex-1 flex-col">
        <SiteNav />
        <SponsorBanner />
        <main className="pv-main mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 px-5 py-20 text-center">
          <p className="pv-eyebrow">Repo Spotlight unavailable</p>
          <h1 className="text-balance text-2xl font-bold tracking-tight text-white">{err.title}</h1>
          <p className="pv-muted text-balance text-[15px] leading-relaxed">{err.body}</p>
          <div className="mt-4 flex w-full justify-center">
            <RepoLookupForm cta="Try another repo" showExamples />
          </div>
          <p className="pv-faint mt-2 text-[13px]">
            <Link href="/repo" className="pv-underline">
              Back to Repo Spotlight
            </Link>
          </p>
        </main>
      </div>
    )
  }

  const { repo } = result
  const badgeMarkdown = buildRepoBadgeMarkdown(repo.owner, repo.name)

  const statFacts = [
    { label: 'Stars', value: compact(repo.stars) },
    { label: 'Forks', value: compact(repo.forks) },
    { label: 'Language', value: repo.language ?? '—' },
    { label: 'License', value: repo.license ?? '—' },
  ]

  return (
    <div className="pv flex flex-1 flex-col">
      <SiteNav />
      <SponsorBanner />
      <main className="pv-main mx-auto w-full max-w-5xl flex-1 px-5 py-10 sm:py-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/repo" className="pv-muted text-sm hover:text-white">
            ← Repo Spotlight
          </Link>
          <a
            href={repo.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="pv-underline text-sm"
          >
            View on GitHub ↗
          </a>
        </div>

        <section className="pv-card mt-5 p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="pv-eyebrow">PROVN · Open-source repo spotlight</p>
            {repo.archived && <span className="pv-chip !text-[11px] !text-[#f5c451]">Archived</span>}
          </div>

          <h1 className="pv-mono mt-3 break-all text-[28px] font-bold leading-tight tracking-tight text-white sm:text-[38px]">
            <a
              href={repo.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#2ee59d]"
            >
              {repo.owner}
              <span className="pv-faint"> / </span>
              {repo.name}
            </a>
          </h1>

          {repo.description && (
            <p className="pv-muted mt-3 max-w-3xl text-[15.5px] leading-relaxed">
              {repo.description}
            </p>
          )}

          {repo.topics.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {repo.topics.map((topic) => (
                <span key={topic} className="pv-chip pv-mono !text-[11.5px]">
                  {topic}
                </span>
              ))}
            </div>
          )}

          <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-[#1c222c] pt-6 sm:grid-cols-4">
            {statFacts.map((fact) => (
              <div key={fact.label} className="rounded-xl border border-[#1c222c] bg-[#11151c] p-4">
                <dd className="truncate text-[22px] font-semibold leading-snug text-white tabular-nums">
                  {fact.value}
                </dd>
                <dt className="pv-muted mt-1 text-[12px]">{fact.label}</dt>
              </div>
            ))}
          </dl>

          {repo.homepage && (
            <p className="pv-faint mt-5 text-[13px]">
              Homepage:{' '}
              <a
                href={repo.homepage}
                target="_blank"
                rel="noopener noreferrer"
                className="pv-underline break-all"
              >
                {repo.homepage}
              </a>
            </p>
          )}
        </section>

        <section className="mt-10" aria-labelledby="top-contributors-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="pv-eyebrow">Verified contributor roster</p>
              <h2
                id="top-contributors-heading"
                className="mt-2 text-[22px] font-bold tracking-tight text-white sm:text-[26px]"
              >
                Top {repo.contributors.length} contributors
              </h2>
            </div>
            <p className="pv-faint text-[12.5px]">
              Human GitHub accounts ranked by public commits · bots excluded
            </p>
          </div>

          {repo.contributors.length === 0 ? (
            <div className="pv-card mt-5 p-8 text-center">
              <p className="pv-h2">No public human contributors found</p>
              <p className="pv-muted mt-2 text-[14px]">
                This repository has no indexed public commit history on GitHub yet.
              </p>
            </div>
          ) : (
            <ol className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {repo.contributors.map((contributor) => (
                <li
                  key={contributor.login}
                  className="pv-card pv-card-hover flex flex-col justify-between p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        {contributor.avatarUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={contributor.avatarUrl}
                            alt={`${contributor.login}'s GitHub avatar`}
                            width={44}
                            height={44}
                            className="h-11 w-11 shrink-0 rounded-full border border-[#1c222c] bg-[#11151c] object-cover"
                          />
                        ) : (
                          <span
                            className="pv-mono flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#1c222c] bg-[#11151c] text-sm font-semibold text-[#2ee59d]"
                            aria-hidden="true"
                          >
                            {contributor.login.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                        <div className="min-w-0">
                          <Link
                            href={contributor.provnProfilePath}
                            className="pv-link pv-mono block truncate text-[15px] font-semibold"
                          >
                            @{contributor.login}
                          </Link>
                          <p className="pv-muted mt-0.5 text-[12.5px] tabular-nums">
                            {plural(contributor.contributions, 'commit')}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`pv-mono shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                          contributor.rank <= 3
                            ? 'border-[#2ee59d]/40 bg-[#2ee59d]/10 text-[#2ee59d]'
                            : 'border-[#1c222c] bg-[#11151c] text-[#8a93a3]'
                        }`}
                      >
                        #{contributor.rank}
                      </span>
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-[11.5px]">
                        <span className="pv-faint">Share of top-{repo.contributors.length} commits</span>
                        <span className="pv-mono pv-muted tabular-nums">
                          {contributor.sharePercent.toFixed(1)}%
                        </span>
                      </div>
                      <div
                        className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#11151c]"
                        aria-hidden="true"
                      >
                        <div
                          className="h-full rounded-full bg-[#2ee59d]"
                          style={{ width: `${Math.min(100, Math.max(2, contributor.sharePercent))}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center gap-2 border-t border-[#1c222c] pt-4">
                    <Link
                      href={contributor.provnProfilePath}
                      className="pv-btn-ghost pv-btn-sm flex-1"
                    >
                      PROVN profile
                    </Link>
                    <Link
                      href={contributor.provnResumePath}
                      className="pv-btn pv-btn-sm flex-1"
                    >
                      Résumé
                    </Link>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="pv-card mt-10 p-6 sm:p-8" aria-labelledby="readme-badge-heading">
          <p className="pv-eyebrow">For repository maintainers</p>
          <h2 id="readme-badge-heading" className="mt-2 text-[20px] font-bold tracking-tight text-white">
            Add a Verified Contributors badge to your README
          </h2>
          <p className="pv-muted mt-2 max-w-2xl text-[14px] leading-relaxed">
            Paste this Markdown snippet into <code className="pv-code">{repo.fullName}</code>&apos;s{' '}
            <code className="pv-code">README.md</code> so contributors and visitors can verify the
            team behind the project on PROVN.
          </p>
          <RepoMarkdownCopy markdown={badgeMarkdown} />
        </section>

        <section className="pv-card mt-8 p-6 sm:p-8">
          <p className="pv-eyebrow">Spotlight another repository</p>
          <h2 className="mt-2 text-[18px] font-bold tracking-tight text-white">
            Inspect any public GitHub project
          </h2>
          <div className="mt-4">
            <RepoLookupForm cta="Spotlight repo" showExamples />
          </div>
        </section>
      </main>
    </div>
  )
}
