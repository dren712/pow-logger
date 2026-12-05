import { NextResponse } from 'next/server'
import { getGithubPoolStatus, type GithubPoolStatus } from '@/app/lib/githubClient'
import { isTailorEnabled } from '@/app/lib/resumeTailor'
import { getCircuitStates, type CircuitStatesSnapshot } from '@/app/lib/systemGuard'

export const dynamic = 'force-dynamic'

type HealthStatus = 'ok' | 'degraded'

interface HealthPayload {
  status: HealthStatus
  version: 'v2'
  timestamp: string
  checks: {
    githubTokenConfigured: boolean
    supabaseConfigured: boolean
    aiTailorEnabled: boolean
  }
  killSwitches: {
    disableImageGen: boolean
    disablePublicApi: boolean
    disableRepoSpotlight: boolean
  }
  githubPool: GithubPoolStatus
  circuits: CircuitStatesSnapshot
}

const PLACEHOLDER_SUPABASE_URLS = new Set([
  'https://placeholder.supabase.co',
  'https://your-project.supabase.co',
])

const PLACEHOLDER_SECRETS = new Set([
  'placeholder',
  'your-anon-public-key',
  'your-service-role-secret-key',
])

function isTruthyFlag(value: string | undefined): boolean {
  if (!value) return false
  const normalized = value.trim().toLowerCase()
  return normalized === 'true' || normalized === '1' || normalized === 'yes' || normalized === 'on'
}

function hasConfiguredSecret(value: string | undefined): boolean {
  const trimmed = value?.trim()
  if (!trimmed) return false
  return !PLACEHOLDER_SECRETS.has(trimmed.toLowerCase())
}

function hasConfiguredGithubToken(env: NodeJS.ProcessEnv): boolean {
  if (env.GITHUB_TOKENS) {
    const hasPoolToken = env.GITHUB_TOKENS.split(/[,\n]/).some((part) => hasConfiguredSecret(part))
    if (hasPoolToken) return true
  }
  return hasConfiguredSecret(env.GITHUB_TOKEN)
}

function isConfiguredSupabaseUrl(value: string | undefined): boolean {
  const trimmed = value?.trim()
  if (!trimmed || PLACEHOLDER_SUPABASE_URLS.has(trimmed.toLowerCase())) {
    return false
  }
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

function hasConfiguredSupabase(env: NodeJS.ProcessEnv): boolean {
  if (!isConfiguredSupabaseUrl(env.NEXT_PUBLIC_SUPABASE_URL)) {
    return false
  }
  return (
    hasConfiguredSecret(env.SUPABASE_SERVICE_ROLE_KEY) ||
    hasConfiguredSecret(env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  )
}

function buildHealthSnapshot(env: NodeJS.ProcessEnv): { payload: HealthPayload; httpStatus: 200 | 503 } {
  const githubTokenConfigured = hasConfiguredGithubToken(env)
  const supabaseConfigured = hasConfiguredSupabase(env)
  const aiTailorEnabled = isTailorEnabled(env)

  const disableImageGen = isTruthyFlag(env.PROVN_DISABLE_IMAGE_GEN)
  const disablePublicApi = isTruthyFlag(env.PROVN_DISABLE_PUBLIC_API)
  const disableRepoSpotlight = isTruthyFlag(env.PROVN_DISABLE_REPO_SPOTLIGHT)

  const allKillSwitchesActive = disableImageGen && disablePublicApi && disableRepoSpotlight
  const anyKillSwitchActive = disableImageGen || disablePublicApi || disableRepoSpotlight
  const criticalBackendsMissing = !githubTokenConfigured && !supabaseConfigured

  const fullDegradation = allKillSwitchesActive || criticalBackendsMissing
  const isDegraded =
    fullDegradation || anyKillSwitchActive || !githubTokenConfigured || !supabaseConfigured

  const githubPool = getGithubPoolStatus(env)
  const circuits = getCircuitStates()

  return {
    httpStatus: fullDegradation ? 503 : 200,
    payload: {
      status: isDegraded ? 'degraded' : 'ok',
      version: 'v2',
      timestamp: new Date().toISOString(),
      checks: {
        githubTokenConfigured,
        supabaseConfigured,
        aiTailorEnabled,
      },
      killSwitches: {
        disableImageGen,
        disablePublicApi,
        disableRepoSpotlight,
      },
      githubPool,
      circuits,
    },
  }
}

export async function GET(): Promise<NextResponse<HealthPayload>> {
  const headers = {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  }

  try {
    const { payload, httpStatus } = buildHealthSnapshot(process.env)
    return NextResponse.json(payload, { status: httpStatus, headers })
  } catch {
    return NextResponse.json(
      {
        status: 'degraded',
        version: 'v2',
        timestamp: new Date().toISOString(),
        checks: {
          githubTokenConfigured: false,
          supabaseConfigured: false,
          aiTailorEnabled: false,
        },
        killSwitches: {
          disableImageGen: false,
          disablePublicApi: false,
          disableRepoSpotlight: false,
        },
        githubPool: {
          poolSize: 0,
          availableTokens: 0,
          coolingDownTokens: 0,
        },
        circuits: getCircuitStates(),
      },
      { status: 503, headers }
    )
  }
}
