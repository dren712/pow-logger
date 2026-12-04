import type { Metadata } from 'next'
import Link from 'next/link'
import SiteNav from '@/app/components/SiteNav'

export const metadata: Metadata = {
  title: 'Sponsor PROVN — PROVN',
  description:
    'Reach developers shipping on GitHub, job-seeking engineers, open-source contributors and Solana builders with one clean placement and zero ad trackers.',
}

const CONTACT_EMAIL = 'darshangaikwad712@gmail.com'
const MAILTO_HREF = `mailto:${CONTACT_EMAIL}?subject=Sponsor%20PROVN`

const AUDIENCE = [
  {
    title: 'Developers shipping on GitHub',
    body: 'Engineers who maintain public repositories and check their verified score and résumé link.',
  },
  {
    title: 'Job-seeking engineers',
    body: 'Candidates generating PDF résumés and profile links to attach to applications and recruiter outreach.',
  },
  {
    title: 'Open-source contributors',
    body: 'Developers with merged pull requests across external repositories who embed PROVN badges in READMEs.',
  },
  {
    title: 'Solana builders',
    body: 'Protocol and app developers using the PROVN proof logger and receipt verifier on Solana.',
  },
]

const DELIVERABLES = [
  'One clearly labelled placement on the homepage and the verified builder leaderboard.',
  'A direct link to your URL with a short tagline — no redirect wrappers or click trackers.',
  'Transparent, cookieless traffic numbers from Vercel Web Analytics before and after your run.',
  'Zero third-party ad scripts, zero retargeting pixels, and only one sponsor at a time.',
]

const TIERS = [
  {
    name: 'Weekly launch slot',
    price: '$150',
    cadence: 'per week',
    badge: 'Starter',
    summary: 'Best for a launch week, hiring push, hackathon, or developer tool release.',
    points: [
      '7 days on the homepage and leaderboard',
      'Direct link + one-line description',
      'End-of-week traffic summary',
    ],
  },
  {
    name: 'Monthly headline slot',
    price: '$400',
    cadence: 'per month',
    badge: 'Headline',
    summary: 'Consistent visibility across the month for dev tools, infrastructure, or engineering teams.',
    points: [
      '30 days on the homepage and leaderboard',
      'Direct link + one-line description',
      'Weekly traffic summaries and copy updates if needed',
    ],
  },
]

export default function SponsorPage() {
  return (
    <div className="pv flex flex-1 flex-col">
      <SiteNav />
      <main className="pv-main mx-auto flex w-full max-w-4xl flex-1 flex-col gap-12 px-5 py-12 sm:py-16">
        <section className="flex flex-col items-start gap-5">
          <span className="pv-chip">
            <span className="h-1.5 w-1.5 rounded-full bg-[#2ee59d]" aria-hidden="true" />
            Direct sponsorship · zero trackers
          </span>
          <h1 className="max-w-2xl text-balance text-[34px] font-bold leading-[1.08] tracking-[-0.03em] text-white sm:text-[46px]">
            Sponsor <span className="pv-accent">PROVN</span>
          </h1>
          <p className="pv-muted max-w-2xl text-[16px] leading-relaxed">
            PROVN turns public GitHub work into verified developer résumés. Sponsorship funds hosting and development while
            keeping profiles, PDF exports, badges and the leaderboard free for builders.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <a href={MAILTO_HREF} className="pv-btn">
              Email to sponsor
            </a>
            <span className="pv-mono pv-muted text-[13px]">{CONTACT_EMAIL}</span>
          </div>
        </section>

        <section>
          <p className="pv-eyebrow">Who reads PROVN</p>
          <h2 className="mt-3 text-[22px] font-bold tracking-tight text-white sm:text-[26px]">
            Engineers who ship in public
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {AUDIENCE.map((item) => (
              <div key={item.title} className="pv-card p-6">
                <h3 className="pv-h2">{item.title}</h3>
                <p className="pv-muted mt-2 text-[14px] leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <p className="pv-eyebrow">What a sponsor gets</p>
          <h2 className="mt-3 text-[22px] font-bold tracking-tight text-white sm:text-[26px]">
            One clean placement, honest numbers
          </h2>
          <div className="pv-card mt-5 p-6">
            <ul className="flex flex-col gap-3 text-[14px] leading-relaxed text-[#d9dee6]">
              {DELIVERABLES.map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <span className="pv-accent mt-0.5 shrink-0" aria-hidden="true">
                    ✓
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section>
          <p className="pv-eyebrow">Starter tiers</p>
          <h2 className="mt-3 text-[22px] font-bold tracking-tight text-white sm:text-[26px]">
            Simple, transparent pricing
          </h2>
          <p className="pv-muted mt-2 max-w-2xl text-[14px] leading-relaxed">
            These are suggested starter rates. Early sponsors can negotiate scope or pricing based on current traffic.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {TIERS.map((tier) => (
              <div key={tier.name} className="pv-card flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="pv-h2">{tier.name}</h3>
                    <span className="pv-chip !text-[11px]">{tier.badge}</span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-[32px] font-bold tracking-tight text-white tabular-nums">{tier.price}</span>
                    <span className="pv-faint text-[13px]">{tier.cadence}</span>
                  </div>
                  <p className="pv-muted mt-3 text-[14px] leading-relaxed">{tier.summary}</p>
                  <ul className="mt-5 flex flex-col gap-2 border-t border-[#1c222c] pt-4 text-[13.5px] text-[#c3cad6]">
                    {tier.points.map((point) => (
                      <li key={point} className="flex items-start gap-2">
                        <span className="pv-accent" aria-hidden="true">
                          ✓
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-6">
                  <a href={MAILTO_HREF} className="pv-btn-ghost w-full">
                    Book {tier.name.toLowerCase()}
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="pv-card flex flex-col items-start justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="max-w-xl">
              <p className="pv-eyebrow">Get in touch</p>
              <h2 className="mt-2 text-[22px] font-bold tracking-tight text-white">Reserve a slot</h2>
              <p className="pv-muted mt-2 text-[14px] leading-relaxed">
                Send your product URL, one-line description, and preferred dates to{' '}
                <a href={MAILTO_HREF} className="pv-underline pv-mono text-[#d9dee6]">
                  {CONTACT_EMAIL}
                </a>
                . You will get current traffic numbers before committing.
              </p>
            </div>
            <a href={MAILTO_HREF} className="pv-btn shrink-0">
              Sponsor PROVN
            </a>
          </div>
          <p className="pv-faint mt-4 text-[13px]">
            Want to see where the placement appears? View the{' '}
            <Link href="/" className="pv-underline">
              homepage
            </Link>{' '}
            or the{' '}
            <Link href="/leaderboard" className="pv-underline">
              leaderboard
            </Link>
            .
          </p>
        </section>
      </main>
    </div>
  )
}
