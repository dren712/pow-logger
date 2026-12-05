import assert from 'assert'
import { GET } from '../app/api/health/route'

const TRACKED_ENV_KEYS = [
  'GITHUB_TOKEN',
  'GITHUB_TOKENS',
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'PROVN_SERVER_SECRET',
  'RESUME_TAILOR_ENABLED',
  'AI_GATEWAY_API_KEY',
  'IRYS_PRIVATE_KEY',
  'PROVN_DISABLE_IMAGE_GEN',
  'PROVN_DISABLE_PUBLIC_API',
  'PROVN_DISABLE_REPO_SPOTLIGHT',
  'PROVN_MAINTENANCE_NOTICE',
] as const

async function withEnv(
  overrides: Partial<Record<(typeof TRACKED_ENV_KEYS)[number], string | undefined>>,
  fn: () => Promise<void>
) {
  const snapshot: Record<string, string | undefined> = {}
  for (const key of TRACKED_ENV_KEYS) {
    snapshot[key] = process.env[key]
    delete process.env[key]
  }
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) {
      delete process.env[key]
    } else {
      process.env[key] = value
    }
  }
  try {
    await fn()
  } finally {
    for (const key of TRACKED_ENV_KEYS) {
      if (snapshot[key] === undefined) {
        delete process.env[key]
      } else {
        process.env[key] = snapshot[key]
      }
    }
  }
}

async function run() {
  console.log('Testing /api/health endpoint...')

  // 1. Healthy configuration returns 200 ok with no-store and exact schema
  await withEnv(
    {
      GITHUB_TOKEN: 'ghp_example_test_token_123456',
      NEXT_PUBLIC_SUPABASE_URL: 'https://dummy-test.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'service-role-test-key',
      PROVN_SERVER_SECRET: 'provn-test-secret-value',
      RESUME_TAILOR_ENABLED: 'true',
    },
    async () => {
      const res = await GET()
      assert.strictEqual(res.status, 200)
      assert.strictEqual(res.headers.get('cache-control'), 'no-store')

      const body = await res.json()
      assert.deepStrictEqual(
        Object.keys(body).sort(),
        ['checks', 'circuits', 'githubPool', 'killSwitches', 'status', 'timestamp', 'version']
      )
      assert.strictEqual(body.status, 'ok')
      assert.strictEqual(body.version, 'v2')
      assert.ok(!Number.isNaN(Date.parse(body.timestamp)), 'timestamp must be valid ISO date')
      assert.deepStrictEqual(body.checks, {
        githubTokenConfigured: true,
        supabaseConfigured: true,
        aiTailorEnabled: true,
      })
      assert.deepStrictEqual(body.killSwitches, {
        disableImageGen: false,
        disablePublicApi: false,
        disableRepoSpotlight: false,
      })
      assert.deepStrictEqual(body.githubPool, {
        poolSize: 1,
        availableTokens: 1,
        coolingDownTokens: 0,
      })
      assert.strictEqual(body.circuits['github-rest'].state, 'closed')
      assert.strictEqual(body.circuits['github-search'].state, 'closed')
    }
  )
  console.log('  ✓ healthy configuration returns 200 ok with Cache-Control: no-store')

  // 2. GITHUB_TOKENS multi-token pool recognized; empty/commas-only rejected
  await withEnv(
    {
      GITHUB_TOKENS: 'ghp_pool_one, ghp_pool_two',
      NEXT_PUBLIC_SUPABASE_URL: 'https://dummy-test.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-test-key',
    },
    async () => {
      const res = await GET()
      assert.strictEqual(res.status, 200)
      const body = await res.json()
      assert.strictEqual(body.status, 'ok')
      assert.strictEqual(body.checks.githubTokenConfigured, true)
      assert.strictEqual(body.checks.supabaseConfigured, true)
      assert.strictEqual(body.checks.aiTailorEnabled, false)
    }
  )

  await withEnv(
    {
      GITHUB_TOKENS: ' , , \n ',
      NEXT_PUBLIC_SUPABASE_URL: 'https://dummy-test.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-test-key',
    },
    async () => {
      const res = await GET()
      assert.strictEqual(res.status, 200)
      const body = await res.json()
      assert.strictEqual(body.status, 'degraded')
      assert.strictEqual(body.checks.githubTokenConfigured, false)
      assert.strictEqual(body.checks.supabaseConfigured, true)
    }
  )
  console.log('  ✓ GITHUB_TOKENS pool and empty-token edge cases handled')

  // 3. Partial kill switch returns 200 degraded
  await withEnv(
    {
      GITHUB_TOKEN: 'ghp_example_test_token_123456',
      NEXT_PUBLIC_SUPABASE_URL: 'https://dummy-test.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-test-key',
      PROVN_DISABLE_IMAGE_GEN: 'true',
      PROVN_DISABLE_REPO_SPOTLIGHT: 'true',
    },
    async () => {
      const res = await GET()
      assert.strictEqual(res.status, 200)
      const body = await res.json()
      assert.strictEqual(body.status, 'degraded')
      assert.deepStrictEqual(body.killSwitches, {
        disableImageGen: true,
        disablePublicApi: false,
        disableRepoSpotlight: true,
      })
    }
  )
  console.log('  ✓ partial kill switches report 200 degraded')

  // 4. All three kill switches active returns 503 degraded
  await withEnv(
    {
      GITHUB_TOKEN: 'ghp_example_test_token_123456',
      NEXT_PUBLIC_SUPABASE_URL: 'https://dummy-test.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'service-role-test-key',
      PROVN_DISABLE_IMAGE_GEN: 'true',
      PROVN_DISABLE_PUBLIC_API: 'true',
      PROVN_DISABLE_REPO_SPOTLIGHT: 'true',
    },
    async () => {
      const res = await GET()
      assert.strictEqual(res.status, 503)
      assert.strictEqual(res.headers.get('cache-control'), 'no-store')
      const body = await res.json()
      assert.strictEqual(body.status, 'degraded')
      assert.deepStrictEqual(body.killSwitches, {
        disableImageGen: true,
        disablePublicApi: true,
        disableRepoSpotlight: true,
      })
    }
  )
  console.log('  ✓ all kill switches active returns 503 degraded')

  // 5. Missing/placeholder backends return 503 degraded without throwing
  await withEnv(
    {
      NEXT_PUBLIC_SUPABASE_URL: 'https://placeholder.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'placeholder',
    },
    async () => {
      const res = await GET()
      assert.strictEqual(res.status, 503)
      const body = await res.json()
      assert.strictEqual(body.status, 'degraded')
      assert.strictEqual(body.checks.githubTokenConfigured, false)
      assert.strictEqual(body.checks.supabaseConfigured, false)
      assert.strictEqual(body.checks.aiTailorEnabled, false)
    }
  )
  console.log('  ✓ missing or placeholder backends return 503 degraded safely')

  // 6. Zero-secret guarantee: no secret values, prefixes, or URLs leak into body or headers
  const canaries = {
    GITHUB_TOKEN: 'ghp_CANARY_PRIMARY_TOKEN_987654321',
    GITHUB_TOKENS: 'ghp_CANARY_POOL_A_111,ghp_CANARY_POOL_B_222',
    NEXT_PUBLIC_SUPABASE_URL: 'https://canary-secret-project-xyz.supabase.co',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'eyJ_CANARY_ANON_JWT_SECRET',
    SUPABASE_SERVICE_ROLE_KEY: 'eyJ_CANARY_SERVICE_ROLE_SECRET',
    PROVN_SERVER_SECRET: 'CANARY_PROVN_SERVER_SECRET_KEY',
    AI_GATEWAY_API_KEY: 'sk-canary-ai-gateway-key',
    IRYS_PRIVATE_KEY: 'CANARY_IRYS_WALLET_PRIVATE_KEY',
    PROVN_MAINTENANCE_NOTICE: 'CANARY_INTERNAL_MAINTENANCE_STRING',
  }

  await withEnv(canaries, async () => {
    const res = await GET()
    const rawBody = await res.text()
    const rawHeaders = Array.from(res.headers.entries())
      .map(([k, v]) => `${k}: ${v}`)
      .join('\n')
    const serialized = `${rawBody}\n${rawHeaders}`

    const forbiddenFragments = [
      ...Object.values(canaries),
      'ghp_',
      'eyJ_',
      'sk-canary',
      'canary-secret-project-xyz',
      'supabase.co',
      'CANARY_',
    ]

    for (const fragment of forbiddenFragments) {
      assert.strictEqual(
        serialized.includes(fragment),
        false,
        `Health response leaked forbidden secret fragment: ${fragment}`
      )
    }
  })
  console.log('  ✓ zero secrets, token prefixes, or URLs leak into serialized response or headers')

  console.log('/api/health endpoint tests passed.')
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
