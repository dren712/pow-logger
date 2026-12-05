export type PricingCurrency = 'USD' | 'INR'

export type PricingPlanId = 'free' | 'pro' | 'job-hunt-pass' | 'teams'

export type PricingPlanAvailability = 'available' | 'early-access'

export type PricingCtaKind = 'link' | 'pro-waitlist' | 'recruiter-waitlist'

export interface CurrencyPrice {
  currency: PricingCurrency
  amount: number
  display: string
  cadence: string
  annualAmount?: number
  annualDisplay?: string
  sublabel: string
}

export interface PricingPlan {
  id: PricingPlanId
  name: string
  tagline: string
  badge?: string
  availability: PricingPlanAvailability
  earlyAccessBadge?: string
  highlighted?: boolean
  prices: Record<PricingCurrency, CurrencyPrice>
  features: readonly string[]
  ctaLabel: string
  ctaKind: PricingCtaKind
  ctaHref?: string
}

export interface PricingFaqItem {
  id: 'billing' | 'free-tier' | 'privacy' | 'sponsorships'
  question: string
  answer: string
}

export const PRICING_CURRENCIES: readonly {
  code: PricingCurrency
  label: string
  shortLabel: string
}[] = [
  { code: 'USD', label: 'Global (USD)', shortLabel: 'USD' },
  { code: 'INR', label: 'India (INR)', shortLabel: 'INR' },
] as const

export const EARLY_ACCESS_LABEL = 'Early Access — join waitlist (no charge today)'

export const PRICING_PLANS: readonly PricingPlan[] = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'Everything you need to turn public GitHub work into verifiable proof.',
    badge: 'Live now',
    availability: 'available',
    prices: {
      USD: {
        currency: 'USD',
        amount: 0,
        display: '$0',
        cadence: 'forever',
        sublabel: 'No login or credit card required',
      },
      INR: {
        currency: 'INR',
        amount: 0,
        display: '₹0',
        cadence: 'forever',
        sublabel: 'No login or credit card required',
      },
    },
    features: [
      'Public GitHub profile & builder score',
      '2026 Year Card with 1200×630 share image',
      'Embeddable GitHub README cards',
      'Side-by-side developer Compare tool',
      'Public verified builder Leaderboard',
      'JSON, Markdown & printable PDF résumé',
    ],
    ctaLabel: 'Get your free profile',
    ctaKind: 'link',
    ctaHref: '/#start',
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'Tailored résumés, custom presentation, and deeper profile insights.',
    badge: 'Most popular',
    availability: 'early-access',
    earlyAccessBadge: EARLY_ACCESS_LABEL,
    highlighted: true,
    prices: {
      USD: {
        currency: 'USD',
        amount: 9,
        display: '$9',
        cadence: '/mo',
        annualAmount: 59,
        annualDisplay: '$59/yr',
        sublabel: 'or $59/yr (save 45%)',
      },
      INR: {
        currency: 'INR',
        amount: 899,
        display: '₹899',
        cadence: '/yr',
        annualAmount: 899,
        annualDisplay: '₹899/yr',
        sublabel: 'India annual pricing · ~₹75/mo',
      },
    },
    features: [
      'Everything in Free',
      'AI résumé tailoring to specific job posts',
      'Multiple résumé templates & saved versions',
      'Custom branding removal on résumés & cards',
      'Profile view & link-click analytics',
      'Private-repo verification (coming soon)',
    ],
    ctaLabel: 'Join Pro waitlist',
    ctaKind: 'pro-waitlist',
  },
  {
    id: 'job-hunt-pass',
    name: '30-Day Job-Hunt Pass',
    tagline: 'Full Pro access for an active interview cycle — pay once, never forget to cancel.',
    badge: 'No subscription',
    availability: 'early-access',
    earlyAccessBadge: EARLY_ACCESS_LABEL,
    prices: {
      USD: {
        currency: 'USD',
        amount: 15,
        display: '$15',
        cadence: 'one-time',
        sublabel: '30 days of full Pro · no auto-renewal',
      },
      INR: {
        currency: 'INR',
        amount: 149,
        display: '₹149',
        cadence: 'one-time',
        sublabel: '30 days of full Pro · no auto-renewal',
      },
    },
    features: [
      'Full Pro access for 30 consecutive days',
      'AI résumé tailoring for every role you apply to',
      'All résumé templates & clean branding removal',
      'Profile analytics during your job search',
      'One-time payment — zero recurring charges',
    ],
    ctaLabel: 'Join Pass waitlist',
    ctaKind: 'pro-waitlist',
  },
  {
    id: 'teams',
    name: 'Teams & Recruiters',
    tagline: 'Verify engineering candidates faster with batch workflows and shared shortlists.',
    badge: 'Hiring teams',
    availability: 'early-access',
    earlyAccessBadge: EARLY_ACCESS_LABEL,
    prices: {
      USD: {
        currency: 'USD',
        amount: 49,
        display: '$49',
        cadence: '/seat/mo',
        sublabel: 'Single candidate lookups are free today',
      },
      INR: {
        currency: 'INR',
        amount: 49,
        display: '$49',
        cadence: '/seat/mo',
        sublabel: 'Billed in USD globally · GST/INR invoicing on request',
      },
    },
    features: [
      'Bulk candidate verification from GitHub URL lists',
      'Shared team shortlists for hiring panels',
      'ATS export & structured verification dossiers',
      'Side-by-side merged PR & language comparisons',
      'Priority support for recruiting teams',
    ],
    ctaLabel: 'Request team access',
    ctaKind: 'recruiter-waitlist',
  },
] as const

export const PRICING_FAQS: readonly PricingFaqItem[] = [
  {
    id: 'billing',
    question: 'Will I be charged today if I join a paid plan?',
    answer:
      'No. Pro, the 30-Day Job-Hunt Pass, and Teams & Recruiters are currently in Early Access. Joining the waitlist reserves launch access and locks in early-bird updates with zero payment or commitment today. When billing opens, the 30-Day Job-Hunt Pass will be a single one-time charge with no auto-renewal.',
  },
  {
    id: 'free-tier',
    question: 'Is the Free tier really permanent?',
    answer:
      'Yes. Public GitHub profiles, builder scores, 2026 Year Cards, README cards, Compare, Leaderboard, and JSON/Markdown/PDF résumé exports are permanently free for individual builders. Paid plans exist to fund PROVN for job-search power features and recruiting teams — never to paywall your public proof of work.',
  },
  {
    id: 'privacy',
    question: 'What GitHub data does PROVN access?',
    answer:
      'Today, PROVN reads only public GitHub activity (public repositories and merged pull requests) — no GitHub login or OAuth token is required. When optional private-repo verification launches in Pro, it will use read-only, opt-in permissions and never publish private source code.',
  },
  {
    id: 'sponsorships',
    question: 'Can my company sponsor PROVN instead of buying seats?',
    answer:
      'Yes. Developer tools, infrastructure teams, and hiring engineering orgs can book a single, zero-tracker placement on the PROVN homepage and leaderboard. Sponsorships directly fund hosting and keep the Free tier open for every developer.',
  },
] as const

export function getPlanPrice(plan: PricingPlan, currency: PricingCurrency): CurrencyPrice {
  return plan.prices[currency]
}

export function getPlanById(id: PricingPlanId): PricingPlan | undefined {
  return PRICING_PLANS.find((plan) => plan.id === id)
}

export function formatPlanHeadlinePrice(plan: PricingPlan, currency: PricingCurrency): string {
  const price = getPlanPrice(plan, currency)
  if (price.cadence.startsWith('/')) {
    return `${price.display}${price.cadence}`
  }
  return `${price.display} ${price.cadence}`
}
