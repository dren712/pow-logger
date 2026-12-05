import { NextRequest, NextResponse } from 'next/server'
import { gatekeepApiRequest } from '@/app/lib/apiGatekeeper'
import {
  buildConditionalHeaders,
  CACHE_HEADERS,
  computeWeakEtag,
  matchesIfNoneMatch,
} from '@/app/lib/cachePolicy'
import { isValidGithubLogin } from '@/app/lib/githubProfile'
import { loadBuilderProfile } from '@/app/lib/builderProfileCache'
import { SITE } from '@/app/lib/profileFormat'
import { getSystemFlags } from '@/app/lib/systemGuard'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, If-None-Match',
}

const SUCCESS_CACHE_CONTROL = CACHE_HEADERS.publicApi
const ERROR_CACHE_CONTROL = CACHE_HEADERS.noStore

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      ...CORS_HEADERS,
      'Cache-Control': 'public, max-age=86400',
    },
  })
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  if (getSystemFlags().disablePublicApi) {
    return NextResponse.json(
      {
        error: 'public_api_disabled',
        message: 'Public Builder API is temporarily disabled.',
      },
      {
        status: 503,
        headers: {
          ...CORS_HEADERS,
          'Cache-Control': ERROR_CACHE_CONTROL,
        },
      }
    )
  }

  const gate = gatekeepApiRequest(request.headers, 'public_api')
  if (!gate.allowed) {
    return NextResponse.json(
      {
        error: gate.status === 403 ? 'forbidden' : 'rate_limited',
        message: gate.reason,
      },
      {
        status: gate.status,
        headers: {
          ...CORS_HEADERS,
          'Cache-Control': ERROR_CACHE_CONTROL,
          ...(gate.retryAfterSeconds > 0 ? { 'Retry-After': String(gate.retryAfterSeconds) } : {}),
        },
      }
    )
  }

  const { username } = await params
  const login = username.trim()

  if (!isValidGithubLogin(login)) {
    return NextResponse.json(
      {
        error: 'invalid_username',
        message: 'Invalid GitHub username. Usernames use letters, numbers, and single hyphens.',
      },
      {
        status: 400,
        headers: {
          ...CORS_HEADERS,
          'Cache-Control': ERROR_CACHE_CONTROL,
        },
      }
    )
  }

  const result = await loadBuilderProfile(login)

  if (!result.ok) {
    const errorMap = {
      invalid: {
        status: 400,
        error: 'invalid_username',
        message: 'Invalid GitHub username.',
      },
      not_found: {
        status: 404,
        error: 'not_found',
        message: 'GitHub user not found. Organization accounts do not have builder profiles.',
      },
      rate_limited: {
        status: 429,
        error: 'rate_limited',
        message: 'GitHub API rate limit reached. Try again in a few minutes.',
      },
      unavailable: {
        status: 503,
        error: 'unavailable',
        message: 'GitHub could not be reached. Try again shortly.',
      },
    } as const

    const mapped = errorMap[result.reason]
    return NextResponse.json(
      {
        error: mapped.error,
        message: mapped.message,
      },
      {
        status: mapped.status,
        headers: {
          ...CORS_HEADERS,
          'Cache-Control': ERROR_CACHE_CONTROL,
        },
      }
    )
  }

  const p = result.profile
  const encodedLogin = encodeURIComponent(p.login)

  const body = JSON.stringify({
    login: p.login,
    name: p.name,
    score: p.score,
    tier: p.tier,
    stats: p.stats,
    contributionsCapped: p.contributionsCapped,
    languages: p.languages,
    fingerprint: p.fingerprint,
    profileUrl: `${SITE}/gh/${encodedLogin}`,
    resumeUrl: `${SITE}/gh/${encodedLogin}/resume`,
    generatedAt: p.generatedAt,
  })
  const etag = computeWeakEtag(body)
  const headers = buildConditionalHeaders(etag, SUCCESS_CACHE_CONTROL, {
    ...CORS_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
  })

  if (matchesIfNoneMatch(request.headers.get('if-none-match'), etag)) {
    return new NextResponse(null, { status: 304, headers })
  }

  return new NextResponse(body, { status: 200, headers })
}
