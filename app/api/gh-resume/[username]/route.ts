import { NextRequest, NextResponse } from 'next/server'
import { gatekeepApiRequest } from '@/app/lib/apiGatekeeper'
import { loadBuilderProfile } from '@/app/lib/builderProfileCache'
import {
  buildConditionalHeaders,
  CACHE_HEADERS,
  computeWeakEtag,
  matchesIfNoneMatch,
} from '@/app/lib/cachePolicy'
import { isValidGithubLogin } from '@/app/lib/githubProfile'
import { PROFILE_ERRORS } from '@/app/lib/profileFormat'
import {
  parseResumeFormat,
  resumeFilename,
  toJsonResume,
  toMarkdownResume,
} from '@/app/lib/resumeExport'

export const dynamic = 'force-dynamic'

const CACHE_OK = CACHE_HEADERS.resumeExport
const CACHE_ERROR = CACHE_HEADERS.noStore

function errorStatus(reason: 'invalid' | 'not_found' | 'rate_limited' | 'unavailable'): number {
  switch (reason) {
    case 'invalid':
      return 400
    case 'not_found':
      return 404
    case 'rate_limited':
      return 429
    case 'unavailable':
      return 503
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const gate = gatekeepApiRequest(request.headers, 'resume_export')
  if (!gate.allowed) {
    return NextResponse.json(
      { error: gate.reason },
      {
        status: gate.status,
        headers: {
          'Cache-Control': CACHE_ERROR,
          ...(gate.retryAfterSeconds > 0 ? { 'Retry-After': String(gate.retryAfterSeconds) } : {}),
        },
      }
    )
  }

  const { username } = await params

  if (!isValidGithubLogin(username)) {
    return NextResponse.json(
      { error: PROFILE_ERRORS.invalid.title },
      { status: 400, headers: { 'Cache-Control': CACHE_ERROR } }
    )
  }

  const format = parseResumeFormat(request.nextUrl.searchParams.get('format'))
  if (!format) {
    return NextResponse.json(
      { error: 'Unsupported format. Use format=json or format=md.' },
      { status: 400, headers: { 'Cache-Control': CACHE_ERROR } }
    )
  }

  const result = await loadBuilderProfile(username)
  if (!result.ok) {
    return NextResponse.json(
      { error: PROFILE_ERRORS[result.reason].title },
      { status: errorStatus(result.reason), headers: { 'Cache-Control': CACHE_ERROR } }
    )
  }

  const downloadParam = request.nextUrl.searchParams.get('download')
  const isDownload = downloadParam === '1' || downloadParam === 'true'
  const filename = resumeFilename(result.profile.login, format)

  const extraHeaders: Record<string, string> = {
    'Content-Type':
      format === 'json'
        ? 'application/json; charset=utf-8'
        : 'text/markdown; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  }

  if (isDownload) {
    extraHeaders['Content-Disposition'] = `attachment; filename="${filename}"`
  }

  const body =
    format === 'json'
      ? JSON.stringify(toJsonResume(result.profile), null, 2)
      : toMarkdownResume(result.profile)

  const etag = computeWeakEtag(body)
  const headers = buildConditionalHeaders(etag, CACHE_OK, extraHeaders)

  if (matchesIfNoneMatch(request.headers.get('if-none-match'), etag)) {
    return new NextResponse(null, { status: 304, headers })
  }

  return new NextResponse(body, { status: 200, headers })
}
