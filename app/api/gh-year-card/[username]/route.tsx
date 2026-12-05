import { ImageResponse } from 'next/og'
import { NextResponse, type NextRequest } from 'next/server'
import { gatekeepApiRequest } from '@/app/lib/apiGatekeeper'
import { CACHE_HEADERS } from '@/app/lib/cachePolicy'
import { isValidGithubLogin } from '@/app/lib/githubProfile'
import { getSystemFlags } from '@/app/lib/systemGuard'
import { monthName } from '@/app/lib/yearStats'
import { loadYearStats } from '@/app/lib/yearStatsCache'
import { getYearCardTheme, parseYearCardTheme } from '@/app/lib/yearCardThemes'

export const runtime = 'nodejs'

const CARD_WIDTH = 1200
const CARD_HEIGHT = 630
const YEAR = 2026

const SUCCESS_CACHE_CONTROL = CACHE_HEADERS.ogPng
const ERROR_CACHE_CONTROL = CACHE_HEADERS.noStore

interface RouteContext {
  params: Promise<{ username: string }>
}

function renderErrorCard(
  themeId: ReturnType<typeof parseYearCardTheme>,
  title: string,
  subtitle: string,
  status: number
) {
  const theme = getYearCardTheme(themeId)
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: theme.bgGradient,
          color: theme.text,
          padding: 56,
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: '0.16em',
              color: theme.accent,
            }}
          >
            <span>PROVN</span>
            <span style={{ color: theme.faint }}>·</span>
            <span>{YEAR} YEAR IN REVIEW</span>
          </div>
          <div
            style={{
              display: 'flex',
              padding: '8px 16px',
              borderRadius: 999,
              border: `1px solid ${theme.border}`,
              background: theme.surface,
              color: theme.muted,
              fontSize: 15,
              fontWeight: 600,
            }}
          >
            provn-sol.vercel.app
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            padding: 40,
            borderRadius: 20,
            border: `1px solid ${theme.border}`,
            background: theme.surface,
          }}
        >
          <div style={{ display: 'flex', fontSize: 44, fontWeight: 700, letterSpacing: '-0.02em' }}>
            {title}
          </div>
          <div style={{ display: 'flex', fontSize: 22, color: theme.muted, marginTop: 14 }}>
            {subtitle}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, color: theme.faint }}>
          <span>Public GitHub merged PRs · No login required</span>
          <span>1200×630</span>
        </div>
      </div>
    ),
    {
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      status,
      headers: {
        'Cache-Control': ERROR_CACHE_CONTROL,
        'X-Content-Type-Options': 'nosniff',
      },
    }
  )
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  if (getSystemFlags().disableImageGen) {
    return NextResponse.json(
      { error: 'image_gen_disabled', message: 'Image generation is temporarily disabled.' },
      { status: 503, headers: { 'Cache-Control': ERROR_CACHE_CONTROL, 'X-Content-Type-Options': 'nosniff' } }
    )
  }

  const gate = gatekeepApiRequest(request.headers, 'image_gen')
  if (!gate.allowed) {
    return NextResponse.json(
      { error: gate.status === 403 ? 'forbidden' : 'rate_limited', message: gate.reason },
      {
        status: gate.status,
        headers: {
          'Cache-Control': ERROR_CACHE_CONTROL,
          'X-Content-Type-Options': 'nosniff',
          ...(gate.retryAfterSeconds > 0 ? { 'Retry-After': String(gate.retryAfterSeconds) } : {}),
        },
      }
    )
  }

  const { username: rawParam } = await params
  const login = rawParam.replace(/\.png$/i, '').trim()
  const themeId = parseYearCardTheme(request.nextUrl.searchParams.get('theme'))
  const downloadParam = request.nextUrl.searchParams.get('download')
  const shouldDownload = downloadParam === '1' || downloadParam === 'true'

  if (!isValidGithubLogin(login)) {
    return renderErrorCard(
      themeId,
      'Invalid GitHub username',
      'Usernames use letters, numbers, and single hyphens (e.g. torvalds).',
      400
    )
  }

  const result = await loadYearStats(login, YEAR)
  if (!result.ok) {
    if (result.reason === 'not_found') {
      return renderErrorCard(
        themeId,
        `@${login} was not found`,
        'Check the GitHub handle spelling. Organization accounts do not generate builder cards.',
        404
      )
    }
    if (result.reason === 'invalid') {
      return renderErrorCard(
        themeId,
        'Invalid GitHub username',
        'Usernames use letters, numbers, and single hyphens (e.g. torvalds).',
        400
      )
    }
    return renderErrorCard(
      themeId,
      'Year stats temporarily unavailable',
      'GitHub search could not be reached right now. Please try again shortly.',
      503
    )
  }

  const stats = result.stats
  const theme = getYearCardTheme(themeId)
  const safeLogin = stats.username.toLowerCase()
  const topLanguages = stats.languages.map((l) => l.name).join(' · ') || '—'
  const bestMonthText = stats.bestMonth
    ? `${monthName(stats.bestMonth.month)} · ${stats.bestMonth.mergedPrs.toLocaleString('en-US')} PRs`
    : '—'
  const primaryLanguage = stats.languages[0]?.name ?? 'Open Source'

  const headers: Record<string, string> = {
    'Cache-Control': SUCCESS_CACHE_CONTROL,
    'X-Content-Type-Options': 'nosniff',
  }
  if (shouldDownload) {
    headers['Content-Disposition'] = `attachment; filename="provn-${YEAR}-${safeLogin}-${themeId}.png"`
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          background: theme.bgGradient,
          color: theme.text,
          fontFamily: 'sans-serif',
          position: 'relative',
        }}
      >
        {/* Top accent hairline */}
        <div
          style={{
            width: '100%',
            height: 6,
            background: theme.accent,
            display: 'flex',
          }}
        />

        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '44px 56px 40px 56px',
          }}
        >
          {/* Top header bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                fontSize: 18,
                fontWeight: 700,
                letterSpacing: '0.16em',
                color: theme.accent,
              }}
            >
              <span>PROVN</span>
              <span style={{ color: theme.faint }}>·</span>
              <span>{YEAR} YEAR IN REVIEW</span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 16px',
                borderRadius: 999,
                border: `1px solid ${theme.accentBorder}`,
                background: theme.accentSoft,
                color: theme.accent,
                fontSize: 14,
                fontWeight: 700,
                letterSpacing: '0.06em',
              }}
            >
              <span>VERIFIED PUBLIC GITHUB DATA</span>
            </div>
          </div>

          {/* Hero identity & tier */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              marginTop: 18,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div
                style={{
                  display: 'flex',
                  fontSize: 54,
                  fontWeight: 700,
                  letterSpacing: '-0.03em',
                  lineHeight: 1.05,
                }}
              >
                {YEAR} in merged PRs
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  marginTop: 12,
                  fontSize: 28,
                  color: theme.muted,
                }}
              >
                <span>@{stats.username.slice(0, 39)}</span>
                <span style={{ color: theme.faint }}>·</span>
                <span style={{ fontSize: 22, color: theme.faint }}>{primaryLanguage}</span>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-end',
                gap: 6,
              }}
            >
              <span
                style={{
                  fontSize: 13,
                  letterSpacing: '0.14em',
                  color: theme.faint,
                  fontWeight: 600,
                }}
              >
                YEAR TIER
              </span>
              <div
                style={{
                  display: 'flex',
                  padding: '10px 22px',
                  borderRadius: 999,
                  border: `1.5px solid ${theme.tierBorder}`,
                  background: theme.tierBg,
                  color: theme.tierText,
                  fontSize: 24,
                  fontWeight: 700,
                }}
              >
                {stats.tier}
              </div>
            </div>
          </div>

          {/* Primary KPI panels */}
          <div style={{ display: 'flex', gap: 24, marginTop: 28 }}>
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: '24px 28px',
                borderRadius: 18,
                border: `1px solid ${theme.border}`,
                background: theme.surface,
              }}
            >
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  letterSpacing: '0.12em',
                  color: theme.muted,
                }}
              >
                MERGED PRS IN {YEAR}
              </span>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 12,
                  marginTop: 10,
                }}
              >
                <span
                  style={{
                    fontSize: 68,
                    fontWeight: 700,
                    lineHeight: 1,
                    color: theme.accent,
                    letterSpacing: '-0.03em',
                  }}
                >
                  {stats.total.toLocaleString('en-US')}
                </span>
                <span style={{ fontSize: 18, color: theme.muted }}>public merges</span>
              </div>
            </div>

            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: '24px 28px',
                borderRadius: 18,
                border: `1px solid ${theme.border}`,
                background: theme.surface,
              }}
            >
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  letterSpacing: '0.12em',
                  color: theme.muted,
                }}
              >
                REPOSITORIES SHIPPED TO
              </span>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 12,
                  marginTop: 10,
                }}
              >
                <span
                  style={{
                    fontSize: 68,
                    fontWeight: 700,
                    lineHeight: 1,
                    color: theme.text,
                    letterSpacing: '-0.03em',
                  }}
                >
                  {stats.repos.toLocaleString('en-US')}
                  {stats.capped ? '+' : ''}
                </span>
                <span style={{ fontSize: 18, color: theme.muted }}>
                  {stats.repos === 1 ? 'repository' : 'repositories'}
                </span>
              </div>
            </div>
          </div>

          {/* Secondary metadata row */}
          <div style={{ display: 'flex', gap: 24, marginTop: 18 }}>
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                padding: '16px 22px',
                borderRadius: 14,
                border: `1px solid ${theme.border}`,
                background: theme.surfaceAlt,
              }}
            >
              <span style={{ fontSize: 13, letterSpacing: '0.1em', color: theme.faint, fontWeight: 600 }}>
                BEST MONTH
              </span>
              <span style={{ fontSize: 22, fontWeight: 600, color: theme.text, marginTop: 6 }}>
                {bestMonthText}
              </span>
            </div>

            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                padding: '16px 22px',
                borderRadius: 14,
                border: `1px solid ${theme.border}`,
                background: theme.surfaceAlt,
              }}
            >
              <span style={{ fontSize: 13, letterSpacing: '0.1em', color: theme.faint, fontWeight: 600 }}>
                TOP LANGUAGES
              </span>
              <span style={{ fontSize: 22, fontWeight: 600, color: theme.text, marginTop: 6 }}>
                {topLanguages}
              </span>
            </div>
          </div>

          {/* Footer bar */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: 22,
              paddingTop: 16,
              borderTop: `1px solid ${theme.border}`,
              fontSize: 15,
              color: theme.faint,
            }}
          >
            <span>
              {stats.capped ? 'Breakdowns cover first 1,000 PRs · ' : ''}
              Public merged PRs · Updated daily
            </span>
            <span style={{ color: theme.muted, fontWeight: 600 }}>
              provn-sol.vercel.app/gh/{safeLogin}/{YEAR}
            </span>
          </div>
        </div>
      </div>
    ),
    {
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      status: 200,
      headers,
    }
  )
}
