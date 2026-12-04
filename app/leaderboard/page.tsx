import type { Metadata } from 'next'
import Link from 'next/link'
import { fetchLeaderboard } from '@/app/lib/builderLeaderboard'
import UsernameForm from '@/app/components/UsernameForm'
import LeaderboardFilter from '@/app/components/LeaderboardFilter'
import SiteNav from '@/app/components/SiteNav'
import SponsorBanner from '@/app/components/SponsorBanner'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Verified builder leaderboard — PROVN',
  description: 'Developers ranked by work that other maintainers merged. Every number links back to GitHub.',
}

export default async function LeaderboardPage() {
  const rows = await fetchLeaderboard(100)

  return (
    <div className="pv flex flex-1 flex-col">
      <SiteNav cta={false} />
      <main className="pv-main mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-5 py-10 sm:py-14">
        <div>
          <p className="pv-eyebrow">Leaderboard</p>
          <h1 className="mt-3 text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">Verified builders</h1>
          <p className="pv-muted mt-3 max-w-xl text-[15px] leading-relaxed">
            Ranked by work other maintainers merged, stars earned and time building in public. Create a profile to add yourself.
          </p>
          <div className="mt-6">
            <UsernameForm cta="Add me" />
          </div>
        </div>

        {rows === null || rows.length === 0 ? (
          <div className="pv-card flex flex-col items-center gap-2 px-6 py-14 text-center">
            <p className="text-balance text-[16px] font-semibold text-white">
              {rows === null ? 'The leaderboard is not available right now' : 'No builders yet'}
            </p>
            <p className="pv-muted text-[14px]">
              {rows === null ? 'Profiles still work. Check back shortly.' : 'Create your profile above to take the first spot.'}
            </p>
          </div>
        ) : (
          <LeaderboardFilter rows={rows} />
        )}

        <div className="pv-faint flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-center text-[13px]">
          <Link href="/compare" className="pv-underline">Compare builders</Link>
          <span aria-hidden="true">·</span>
          <Link href="/year-card" className="pv-underline">Year card</Link>
          <span aria-hidden="true">·</span>
          <span>
            Building on Solana? <Link href="/log" className="pv-underline">Open the proof logger →</Link>
          </span>
        </div>
      </main>
      <div className="border-t border-white/5">
        <SponsorBanner />
      </div>
    </div>
  )
}
