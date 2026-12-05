import Link from 'next/link'
import {
  FEATURE_CATALOG,
  getUpgradePath,
  type FeatureKey,
  type FeatureTier,
} from '@/app/lib/entitlements'

export interface ProGateCardProps {
  feature: FeatureKey
  title?: string
  reason?: string
  ctaLabel?: string
  ctaHref?: string
  secondaryLabel?: string
  secondaryHref?: string
  compact?: boolean
  className?: string
}

const TIER_BADGE_LABEL: Record<FeatureTier, string> = {
  free: 'FREE',
  pro: 'PRO · EARLY ACCESS',
  team: 'TEAMS · EARLY ACCESS',
}

export default function ProGateCard({
  feature,
  title,
  reason,
  ctaLabel,
  ctaHref,
  secondaryLabel,
  secondaryHref,
  compact = false,
  className = '',
}: ProGateCardProps) {
  const meta = FEATURE_CATALOG[feature]
  const resolvedTitle = title ?? meta.title
  const resolvedReason = reason ?? meta.reason
  const resolvedHref = ctaHref ?? getUpgradePath(meta.tier)
  const resolvedCtaLabel =
    ctaLabel ?? (meta.tier === 'team' ? 'Request team access' : 'Join Pro waitlist')
  const resolvedSecondaryHref =
    secondaryHref ?? (resolvedHref === '/pricing' ? undefined : '/pricing')
  const resolvedSecondaryLabel = secondaryLabel ?? 'Compare plans'

  return (
    <section
      aria-label={`${resolvedTitle} requires ${meta.tier === 'team' ? 'PROVN Teams' : 'PROVN Pro'}`}
      className={`pv-card no-print relative overflow-hidden border-[#2ee59d]/25 shadow-[0_20px_60px_rgba(46,229,157,0.06)] ${
        compact ? 'p-4 sm:p-5' : 'p-6 sm:p-7'
      } ${className}`.trim()}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#2ee59d]/50 to-transparent"
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="pv-mono inline-flex items-center gap-1.5 rounded-full border border-[#2ee59d]/35 bg-[#2ee59d]/10 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-[#2ee59d]">
          <svg
            width="12"
            height="12"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect
              x="3"
              y="7"
              width="10"
              height="7"
              rx="1.75"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          {TIER_BADGE_LABEL[meta.tier]}
        </span>

        <span className="pv-chip pv-mono !text-[11px]">{meta.priceHint}</span>
      </div>

      <h3
        className={`font-bold tracking-tight text-white ${
          compact ? 'mt-3 text-[16px]' : 'mt-4 text-[20px]'
        }`}
      >
        {resolvedTitle}
      </h3>

      <p
        className={`pv-muted leading-relaxed ${
          compact ? 'mt-1.5 text-[13px]' : 'mt-2 text-[14px]'
        }`}
      >
        {resolvedReason}
      </p>

      <div className={`flex flex-wrap items-center gap-3 ${compact ? 'mt-4' : 'mt-5'}`}>
        <Link
          href={resolvedHref}
          className={compact ? 'pv-btn pv-btn-sm' : 'pv-btn'}
        >
          {resolvedCtaLabel}
        </Link>

        {resolvedSecondaryHref && (
          <Link
            href={resolvedSecondaryHref}
            className={compact ? 'pv-btn-ghost pv-btn-sm' : 'pv-btn-ghost'}
          >
            {resolvedSecondaryLabel}
          </Link>
        )}
      </div>

      {!compact && (
        <p className="pv-faint mt-4 text-[12px]">
          No charge today. Public GitHub profiles, Year Cards, README cards, and PDF résumés stay free forever.
        </p>
      )}
    </section>
  )
}
