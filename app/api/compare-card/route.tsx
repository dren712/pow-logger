import { ImageResponse } from 'next/og'
import { NextResponse, type NextRequest } from 'next/server'
import { gatekeepApiRequest } from '@/app/lib/apiGatekeeper'
import { loadBuilderProfile } from '@/app/lib/builderProfileCache'
import { CACHE_HEADERS } from '@/app/lib/cachePolicy'
import {
  buildCompareMatchup,
  isSafeAvatarUrl,
  parseCompareParams,
  truncateDisplayText,
  type CompareBuilderSummary,
  type CompareMetric,
  type MatchupWinner,
} from '@/app/lib/compareCard'
import { getSystemFlags } from '@/app/lib/systemGuard'
import { OG, OG_SIZE, OgLogo, TIER_COLORS } from '@/app/components/site-shell/og'

export const runtime = 'nodejs'

const CACHE_OK = CACHE_HEADERS.ogPng
const CACHE_NO_STORE = CACHE_HEADERS.noStore

async function avatarDataUrl(url: string): Promise<string | null> {
  if (!isSafeAvatarUrl(url)) return null
  try {
    const sized = new URL(url)
    sized.searchParams.set('s', '200')
    const res = await fetch(sized, { signal: AbortSignal.timeout(3000) })
    const type = res.headers.get('content-type') || ''
    if (!res.ok || !/^image\/(png|jpeg|gif)/.test(type)) return null
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`
  } catch {
    return null
  }
}

function FallbackCard({
  headline,
  subtitle,
  eyebrow = 'HEAD-TO-HEAD COMPARE',
}: {
  headline: string
  subtitle: string
  eyebrow?: string
}) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '52px 64px',
        background: OG.bg,
        backgroundImage:
          'radial-gradient(circle at 80% -10%, rgba(46, 229, 157, 0.16) 0%, rgba(6, 7, 9, 0) 58%)',
        color: OG.text,
        fontFamily: 'sans-serif',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <OgLogo size={38} />
        <div
          style={{
            display: 'flex',
            fontSize: 18,
            fontWeight: 600,
            letterSpacing: '0.14em',
            color: OG.accent,
          }}
        >
          {eyebrow}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 980 }}>
        <div
          style={{
            display: 'flex',
            fontSize: headline.length > 32 ? 54 : 68,
            fontWeight: 700,
            lineHeight: 1.08,
            letterSpacing: '-0.03em',
            color: '#fff',
          }}
        >
          {headline}
        </div>
        <div
          style={{
            display: 'flex',
            marginTop: 22,
            fontSize: 25,
            lineHeight: 1.35,
            color: OG.muted,
          }}
        >
          {subtitle}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: `1px solid ${OG.line}`,
          paddingTop: 22,
        }}
      >
        <div style={{ display: 'flex', fontSize: 20, fontWeight: 600, color: OG.accent }}>
          provn-sol.vercel.app/compare
        </div>
        <div style={{ display: 'flex', fontSize: 18, color: OG.faint }}>
          Zero login · Public GitHub proof of work
        </div>
      </div>
    </div>
  )
}

function BuilderPanel({
  side,
  builder,
  avatar,
  isWinner,
  metrics,
}: {
  side: 'a' | 'b'
  builder: CompareBuilderSummary
  avatar: string | null
  isWinner: boolean
  metrics: CompareMetric[]
}) {
  const tierColor = TIER_COLORS[builder.tier] || TIER_COLORS.Starter
  const cardMetrics = metrics.slice(0, 3)

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        flex: 1,
        height: '100%',
        padding: '26px 28px',
        borderRadius: 22,
        border: isWinner ? `2px solid ${OG.accent}` : `1px solid ${OG.line}`,
        background: isWinner
          ? 'linear-gradient(160deg, rgba(46, 229, 157, 0.09) 0%, rgba(12, 15, 20, 0.98) 52%)'
          : OG.surface,
      }}
    >
      {/* Top identity row */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flex: 1, minWidth: 0 }}>
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
            <img
              src={avatar}
              width={66}
              height={66}
              style={{
                borderRadius: 16,
                border: isWinner
                  ? '2px solid rgba(46, 229, 157, 0.55)'
                  : '1px solid rgba(255, 255, 255, 0.12)',
              }}
            />
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 66,
                height: 66,
                borderRadius: 16,
                background: '#131822',
                border: `1px solid ${OG.line}`,
                fontSize: 30,
                fontWeight: 700,
                color: OG.muted,
              }}
            >
              {builder.displayName.charAt(0).toUpperCase() || '?'}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
            <div
              style={{
                display: 'flex',
                fontSize: builder.displayName.length > 16 ? 22 : 26,
                fontWeight: 700,
                lineHeight: 1.15,
                letterSpacing: '-0.02em',
                color: '#fff',
              }}
            >
              {builder.displayName}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6 }}>
              <div style={{ display: 'flex', fontSize: 17, color: OG.muted }}>{builder.handle}</div>
              <div
                style={{
                  display: 'flex',
                  padding: '2px 10px',
                  borderRadius: 999,
                  border: `1.5px solid ${tierColor}`,
                  background: `${tierColor}18`,
                  fontSize: 13,
                  fontWeight: 700,
                  color: tierColor,
                }}
              >
                {builder.tier}
              </div>
            </div>
          </div>
        </div>

        {isWinner && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '5px 12px',
              borderRadius: 999,
              background: 'rgba(46, 229, 157, 0.16)',
              border: `1.5px solid ${OG.accent}`,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: '0.1em',
              color: OG.accent,
            }}
          >
            WINNER
          </div>
        )}
      </div>

      {/* PROVN Score */}
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 14 }}>
        <div
          style={{
            display: 'flex',
            fontSize: 13,
            fontWeight: 600,
            letterSpacing: '0.12em',
            color: OG.faint,
          }}
        >
          PROVN SCORE
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 4 }}>
          <div
            style={{
              display: 'flex',
              fontSize: 70,
              fontWeight: 700,
              lineHeight: 1,
              letterSpacing: '-0.04em',
              color: isWinner ? OG.accent : '#fff',
            }}
          >
            {builder.score}
          </div>
          <div style={{ display: 'flex', fontSize: 22, fontWeight: 600, color: OG.faint }}>
            / 100
          </div>
        </div>
      </div>

      {/* Stat tiles */}
      <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
        {cardMetrics.map((metric) => {
          const val = side === 'a' ? metric.aDisplay : metric.bDisplay
          const metricWon = metric.winner === side
          const isTie = metric.winner === 'tie'
          return (
            <div
              key={metric.key}
              style={{
                display: 'flex',
                flexDirection: 'column',
                flex: 1,
                padding: '12px 14px',
                borderRadius: 14,
                border: metricWon
                  ? '1px solid rgba(46, 229, 157, 0.45)'
                  : `1px solid ${OG.line}`,
                background: metricWon ? 'rgba(46, 229, 157, 0.08)' : '#080a0e',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  fontSize: 26,
                  fontWeight: 700,
                  lineHeight: 1.1,
                  letterSpacing: '-0.02em',
                  color: metricWon ? OG.accent : isTie ? '#fff' : '#b2bac8',
                }}
              >
                {val}
              </div>
              <div style={{ display: 'flex', marginTop: 4, fontSize: 13, color: OG.muted }}>
                {metric.label}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function MatchupCard({
  a,
  b,
  avatarA,
  avatarB,
  overallWinner,
  verdictLabel,
  metrics,
}: {
  a: CompareBuilderSummary
  b: CompareBuilderSummary
  avatarA: string | null
  avatarB: string | null
  overallWinner: MatchupWinner
  verdictLabel: string
  metrics: CompareMetric[]
}) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '40px 52px',
        background: OG.bg,
        backgroundImage:
          'radial-gradient(circle at 50% -15%, rgba(46, 229, 157, 0.16) 0%, rgba(6, 7, 9, 0) 58%)',
        color: OG.text,
        fontFamily: 'sans-serif',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <OgLogo size={34} />
          <div style={{ display: 'flex', width: 1, height: 22, background: OG.line }} />
          <div
            style={{
              display: 'flex',
              fontSize: 15,
              fontWeight: 600,
              letterSpacing: '0.14em',
              color: OG.muted,
            }}
          >
            BUILDER SHOWDOWN
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '7px 16px',
            borderRadius: 999,
            border: `1.5px solid ${overallWinner === 'tie' ? OG.line : OG.accent}`,
            background:
              overallWinner === 'tie' ? OG.surface : 'rgba(46, 229, 157, 0.12)',
            fontSize: 15,
            fontWeight: 700,
            letterSpacing: '0.06em',
            color: overallWinner === 'tie' ? '#fff' : OG.accent,
          }}
        >
          {verdictLabel}
        </div>
      </div>

      {/* Main VS Arena */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          flex: 1,
          marginTop: 24,
          marginBottom: 20,
          gap: 18,
        }}
      >
        <BuilderPanel
          side="a"
          builder={a}
          avatar={avatarA}
          isWinner={overallWinner === 'a'}
          metrics={metrics}
        />

        {/* Center VS badge */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            width: 68,
            height: '100%',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', width: 2, flex: 1, background: OG.line }} />
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 62,
              height: 62,
              borderRadius: 31,
              border: `2px solid ${OG.accent}`,
              background: '#091410',
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: '0.04em',
              color: OG.accent,
            }}
          >
            VS
          </div>
          <div style={{ display: 'flex', width: 2, flex: 1, background: OG.line }} />
        </div>

        <BuilderPanel
          side="b"
          builder={b}
          avatar={avatarB}
          isWinner={overallWinner === 'b'}
          metrics={metrics}
        />
      </div>

      {/* Footer */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: `1px solid ${OG.line}`,
          paddingTop: 16,
        }}
      >
        <div style={{ display: 'flex', fontSize: 18, fontWeight: 600, color: OG.accent }}>
          provn-sol.vercel.app/compare
        </div>
        <div style={{ display: 'flex', fontSize: 16, color: OG.faint }}>
          Verified public GitHub proof of work
        </div>
      </div>
    </div>
  )
}

export async function GET(request: NextRequest) {
  if (getSystemFlags().disableImageGen) {
    return NextResponse.json(
      { error: 'image_gen_disabled', message: 'Image generation is temporarily disabled.' },
      { status: 503, headers: { 'Cache-Control': CACHE_NO_STORE } }
    )
  }

  const gate = gatekeepApiRequest(request.headers, 'image_gen')
  if (!gate.allowed) {
    return NextResponse.json(
      { error: gate.status === 403 ? 'forbidden' : 'rate_limited', message: gate.reason },
      {
        status: gate.status,
        headers: {
          'Cache-Control': CACHE_NO_STORE,
          ...(gate.retryAfterSeconds > 0 ? { 'Retry-After': String(gate.retryAfterSeconds) } : {}),
        },
      }
    )
  }

  const { searchParams } = new URL(request.url)
  const parsed = parseCompareParams(searchParams.get('a'), searchParams.get('b'))

  if (!parsed.ok) {
    if (parsed.reason === 'missing') {
      return new ImageResponse(
        (
          <FallbackCard
            headline="Compare GitHub builders head-to-head"
            subtitle="Merged external PRs, projects, stars, and PROVN score — every metric verified from public GitHub data."
          />
        ),
        { ...OG_SIZE, headers: { 'Cache-Control': CACHE_NO_STORE } }
      )
    }

    const subtitle =
      parsed.reason === 'same'
        ? 'Pick two different GitHub usernames to generate a head-to-head matchup card.'
        : 'Usernames must be valid GitHub handles (letters, numbers, and single hyphens).'

    return new ImageResponse(
      (
        <FallbackCard
          eyebrow="INVALID MATCHUP"
          headline="Compare GitHub builders head-to-head"
          subtitle={subtitle}
        />
      ),
      { ...OG_SIZE, status: 400, headers: { 'Cache-Control': CACHE_NO_STORE } }
    )
  }

  const [resA, resB] = await Promise.all([
    loadBuilderProfile(parsed.a),
    loadBuilderProfile(parsed.b),
  ])

  if (!resA.ok || !resB.ok) {
    const safeA = truncateDisplayText(parsed.a, 18)
    const safeB = truncateDisplayText(parsed.b, 18)
    return new ImageResponse(
      (
        <FallbackCard
          eyebrow="MATCHUP UNAVAILABLE"
          headline={`@${safeA} vs @${safeB}`}
          subtitle="Could not load both GitHub builder profiles right now. Open provn-sol.vercel.app/compare to retry."
        />
      ),
      { ...OG_SIZE, headers: { 'Cache-Control': CACHE_NO_STORE } }
    )
  }

  const matchup = buildCompareMatchup(resA.profile, resB.profile)
  const [avatarA, avatarB] = await Promise.all([
    avatarDataUrl(resA.profile.avatarUrl),
    avatarDataUrl(resB.profile.avatarUrl),
  ])

  return new ImageResponse(
    (
      <MatchupCard
        a={matchup.a}
        b={matchup.b}
        avatarA={avatarA}
        avatarB={avatarB}
        overallWinner={matchup.overallWinner}
        verdictLabel={matchup.verdictLabel}
        metrics={matchup.metrics}
      />
    ),
    {
      ...OG_SIZE,
      headers: {
        'Cache-Control': CACHE_OK,
      },
    }
  )
}
