'use client'

import { useId, useMemo, useState } from 'react'
import Link from 'next/link'
import type { LeaderboardRow } from '@/app/lib/builderLeaderboard'
import { compact } from '@/app/lib/profileFormat'

const TIERS = ['All', 'Legend', 'Veteran', 'Shipper', 'Builder', 'Starter'] as const
type TierFilter = (typeof TIERS)[number]

interface RankedRow {
  row: LeaderboardRow
  rank: number
}

export default function LeaderboardFilter({ rows }: { rows: LeaderboardRow[] }) {
  const searchId = useId()
  const langId = useId()
  const [query, setQuery] = useState('')
  const [tier, setTier] = useState<TierFilter>('All')
  const [language, setLanguage] = useState('All')

  const rankedRows = useMemo<RankedRow[]>(
    () => rows.map((row, index) => ({ row, rank: index + 1 })),
    [rows],
  )

  const languages = useMemo(() => {
    const counts = new Map<string, number>()
    for (const r of rows) {
      if (r.top_language) {
        counts.set(r.top_language, (counts.get(r.top_language) || 0) + 1)
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }))
  }, [rows])

  const filtered = useMemo(() => {
    const needle = query.trim().replace(/^@/, '').toLowerCase()
    return rankedRows.filter(({ row }) => {
      if (tier !== 'All' && row.tier !== tier) return false
      if (language !== 'All' && row.top_language !== language) return false
      if (needle) {
        const loginMatch = row.login.toLowerCase().includes(needle)
        const nameMatch = row.name ? row.name.toLowerCase().includes(needle) : false
        if (!loginMatch && !nameMatch) return false
      }
      return true
    })
  }, [rankedRows, query, tier, language])

  const hasFilters = query.trim() !== '' || tier !== 'All' || language !== 'All'

  const resetFilters = () => {
    setQuery('')
    setTier('All')
    setLanguage('All')
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="pv-card flex flex-col gap-3 p-3.5 sm:p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <label htmlFor={searchId} className="sr-only">
              Search builders by username or name
            </label>
            <svg
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5c6473]"
            >
              <circle cx="7" cy="7" r="4.75" stroke="currentColor" strokeWidth="1.5" />
              <path d="M10.75 10.75L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by username or name"
              autoComplete="off"
              spellCheck={false}
              className="pv-input py-2 text-[14px]"
            />
          </div>

          <div className="sm:w-48">
            <label htmlFor={langId} className="sr-only">
              Filter by top language
            </label>
            <select
              id={langId}
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full cursor-pointer rounded-[10px] border border-[#272e3a] bg-[#080a0e] px-3 py-2 text-[14px] text-[#e8ecf2] outline-none transition hover:border-[#3a4250] focus:border-[#2ee59d] focus:shadow-[0_0_0_4px_rgba(46,229,157,0.12)]"
            >
              <option value="All">All languages</option>
              {languages.map((lang) => (
                <option key={lang.name} value={lang.name}>
                  {lang.name} ({lang.count})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by tier">
            {TIERS.map((t) => {
              const active = tier === t
              const cls = active
                ? t === 'All'
                  ? 'pv-chip cursor-pointer border-[#2ee59d] bg-[#2ee59d]/10 font-semibold text-[#2ee59d]'
                  : `pv-tier pv-tier-${t} cursor-pointer px-2.5 py-0.5 text-[12px]`
                : 'pv-chip cursor-pointer transition hover:border-[#272e3a] hover:text-white'
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTier(t)}
                  aria-pressed={active}
                  className={cls}
                >
                  {t}
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-3 text-[12px]">
            <span className="pv-faint pv-mono tabular-nums">
              {hasFilters
                ? `${filtered.length} of ${rows.length}`
                : `${rows.length} ${rows.length === 1 ? 'builder' : 'builders'}`}
            </span>
            {hasFilters && (
              <button type="button" onClick={resetFilters} className="pv-underline cursor-pointer text-[12px]">
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="pv-card flex flex-col items-center gap-2 px-6 py-12 text-center">
          <p className="text-[15px] font-semibold text-white">No builders match these filters</p>
          <p className="pv-muted text-[13.5px]">Try a different search, tier, or language.</p>
          <button type="button" onClick={resetFilters} className="pv-btn-ghost pv-btn-sm mt-2">
            Reset filters
          </button>
        </div>
      ) : (
        <ol className="pv-card overflow-hidden">
          {filtered.map(({ row: r, rank }) => (
            <li key={r.login} className="border-b border-[#1c222c] last:border-b-0">
              <Link href={`/gh/${r.login}`} className="pv-row flex items-center gap-3 px-4 py-3.5 sm:gap-4 sm:px-5">
                <span
                  className={`pv-mono w-6 shrink-0 text-right text-[13px] font-semibold tabular-nums sm:w-7 ${rank <= 3 ? 'text-[#f5c451]' : 'pv-faint'}`}
                >
                  {rank}
                </span>
                {r.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={r.avatar_url}
                    alt=""
                    width={40}
                    height={40}
                    loading="lazy"
                    className="h-10 w-10 shrink-0 rounded-full bg-[#1c222c]"
                  />
                ) : (
                  <span className="h-10 w-10 shrink-0 rounded-full bg-[#1c222c]" aria-hidden="true" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold text-white">{r.name || r.login}</span>
                  <span className="pv-muted block truncate text-[12.5px]">
                    {[
                      `@${r.login}`,
                      r.top_language,
                      `${compact(r.merged_external_prs)} merged PRs`,
                      `${compact(r.stars)} stars`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
                <span className={`pv-tier pv-tier-${r.tier} hidden shrink-0 sm:inline-flex`}>{r.tier}</span>
                <span
                  className="w-9 shrink-0 text-right text-[18px] font-bold tabular-nums text-[#2ee59d]"
                  aria-label={`Score ${r.score}`}
                >
                  {r.score}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
