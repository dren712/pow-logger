import { NextRequest, NextResponse } from 'next/server'
import { isValidGithubLogin } from '@/app/lib/githubProfile'
import { loadBuilderProfile } from '@/app/lib/builderProfileCache'
import { SITE } from '@/app/lib/profileFormat'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

const SUCCESS_CACHE_CONTROL = 'public, s-maxage=3600, stale-while-revalidate=86400'
const ERROR_CACHE_CONTROL = 'no-store'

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
  _request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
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

  return NextResponse.json(
    {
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
    },
    {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        'Cache-Control': SUCCESS_CACHE_CONTROL,
      },
    }
  )
}
