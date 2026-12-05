import { NextRequest, NextResponse } from 'next/server'
import { gatekeepApiRequest } from '@/app/lib/apiGatekeeper'
import { loadBuilderProfile } from '@/app/lib/builderProfileCache'
import { fetchLeaderboard } from '@/app/lib/builderLeaderboard'
import {
  buildConditionalHeaders,
  CACHE_HEADERS,
  computeWeakEtag,
  matchesIfNoneMatch,
} from '@/app/lib/cachePolicy'
import { renderRankCard } from '@/app/lib/rankCard'
import { getSystemFlags } from '@/app/lib/systemGuard'

export async function GET(request: NextRequest, { params }: { params: Promise<{ username: string }> }) {
  if (getSystemFlags().disableImageGen) {
    return NextResponse.json(
      { error: 'service_unavailable', message: 'Image generation is temporarily disabled.' },
      { status: 503, headers: { 'Cache-Control': CACHE_HEADERS.noStore } }
    )
  }

  const gate = gatekeepApiRequest(request.headers, 'svg_card')
  if (!gate.allowed) {
    return NextResponse.json(
      { error: gate.status === 403 ? 'forbidden' : 'rate_limited', message: gate.reason },
      {
        status: gate.status,
        headers: {
          'Cache-Control': CACHE_HEADERS.noStore,
          ...(gate.retryAfterSeconds > 0 ? { 'Retry-After': String(gate.retryAfterSeconds) } : {}),
        },
      }
    )
  }

  const { username } = await params
  const login = username.replace(/\.svg$/i, '')
  const result = await loadBuilderProfile(login)
  const rows = result.ok ? await fetchLeaderboard() : null
  const index = rows?.findIndex(row => row.login.toLowerCase() === login.toLowerCase()) ?? -1
  const body = renderRankCard({
    username: result.ok ? result.profile.login : login.slice(0, 39),
    score: result.ok ? result.profile.score : null,
    tier: result.ok ? result.profile.tier : 'Unknown builder',
    rank: index >= 0 ? index + 1 : null,
    theme: request.nextUrl.searchParams.get('theme') === 'light' ? 'light' : 'dark',
  })

  if (!result.ok) {
    return new NextResponse(body, {
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': CACHE_HEADERS.noStore,
      },
    })
  }

  const etag = computeWeakEtag(body)
  const headers = buildConditionalHeaders(etag, CACHE_HEADERS.svgCard, {
    'Content-Type': 'image/svg+xml; charset=utf-8',
  })

  if (matchesIfNoneMatch(request.headers.get('if-none-match'), etag)) {
    return new NextResponse(null, { status: 304, headers })
  }

  return new NextResponse(body, { status: 200, headers })
}
