import type { Metadata } from 'next'
import Link from 'next/link'
import SiteNav from '@/app/components/SiteNav'
import SponsorBanner from '@/app/components/SponsorBanner'
import PricingToggle from '@/app/components/PricingToggle'
import { PRICING_FAQS } from '@/app/lib/pricingPlans'
import { SITE } from '@/app/lib/profileFormat'

const TITLE = 'Pricing — PROVN'
const DESCRIPTION =
  'Free forever for public GitHub profiles, 2026 Year Cards, README cards, and PDF résumés. Early Access plans for Pro ($9/mo or $59/yr · India ₹249/mo or ₹1,499/yr), 60-Day Job-Hunt Pass ($15 / ₹399), and Teams ($49/seat/mo / ₹1,499/seat/mo).'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: `${SITE}/pricing`,
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: `${SITE}/pricing`,
    siteName: 'PROVN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
}

export default function PricingPage() {
  return (
    <div className="pv flex flex-1 flex-col">
      <SiteNav />
      <SponsorBanner />
      <main className="pv-main flex-1">
        <section className="hero-glow">
          <div className="mx-auto w-full max-w-5xl px-5 pb-10 pt-12 sm:pb-12 sm:pt-16">
            <span className="pv-chip">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2ee59d]" aria-hidden="true" />
              Transparent pricing · No charge today
            </span>
            <h1 className="mt-5 max-w-3xl text-balance text-[36px] font-bold leading-[1.06] tracking-[-0.035em] text-white sm:text-[50px]">
              Free for public proof.{' '}
              <span className="pv-accent">Paid only for an edge.</span>
            </h1>
            <p className="pv-muted mt-5 max-w-2xl text-[17px] leading-relaxed">
              Your public GitHub profile, builder score, 2026 Year Card, README badges, and PDF
              résumé stay free forever. Pro, the 60-Day Job-Hunt Pass, and Teams are in Early Access
              with localized India (INR) pricing and zero charge today.
            </p>
          </div>
        </section>

        <section className="mx-auto w-full max-w-5xl px-5 pb-14 pt-2">
          <PricingToggle />
        </section>

        <section id="faq" className="mx-auto w-full max-w-5xl px-5 py-12">
          <p className="pv-eyebrow">FAQ</p>
          <h2 className="mt-3 text-[24px] font-bold tracking-tight text-white sm:text-[28px]">
            Common questions
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {PRICING_FAQS.map((item) => (
              <article key={item.id} className="pv-card p-6">
                <h3 className="pv-h2">{item.question}</h3>
                <p className="pv-muted mt-2.5 text-[14px] leading-relaxed">{item.answer}</p>
                {item.id === 'sponsorships' && (
                  <p className="mt-3 text-[13px]">
                    <Link href="/sponsor" className="pv-underline">
                      View sponsorship slots &amp; rates →
                    </Link>
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-5xl px-5 pb-12 pt-4">
          <div className="pv-card flex flex-col items-start justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="max-w-xl">
              <p className="pv-eyebrow">Start in 5 seconds</p>
              <h2 className="mt-2 text-[22px] font-bold tracking-tight text-white">
                Generate your free verified profile now.
              </h2>
              <p className="pv-muted mt-2 text-[14px] leading-relaxed">
                No sign-up, no OAuth required. Paste any public GitHub username to build your score,
                2026 Year Card, and printable résumé.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/#start" className="pv-btn">
                Get your free profile
              </Link>
              <Link href="/sponsor" className="pv-btn-ghost">
                Sponsor PROVN
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
