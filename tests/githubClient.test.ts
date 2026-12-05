import assert from 'assert'
import {
  MAX_COOLDOWN_MS,
  _resetGithubClientForTests,
  getGithubPoolStatus,
  githubFetchJson,
  parseGithubTokens,
} from '../app/lib/githubClient'

function jsonResponse(
  body: unknown,
  status = 200,
  headers: Record<string, string> = {}
): Response {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json',
      ...headers,
    },
  })
}

async function run() {
  console.log('Testing GitHub token pool & single-flight client...')

  // 1. Token parsing and deduplication
  {
    const tokens = parseGithubTokens({
      GITHUB_TOKENS: ' ghp_alpha , ghp_beta\n\nghp_gamma,\r\nghp_alpha ,  ',
      GITHUB_TOKEN: '  ghp_beta  ',
    })
    assert.deepStrictEqual(tokens, ['ghp_alpha', 'ghp_beta', 'ghp_gamma'])

    const withFallback = parseGithubTokens({
      GITHUB_TOKENS: 'ghp_one',
      GITHUB_TOKEN: 'ghp_two',
    })
    assert.deepStrictEqual(withFallback, ['ghp_one', 'ghp_two'])

    const fallbackOnly = parseGithubTokens({
      GITHUB_TOKEN: 'ghp_only',
    })
    assert.deepStrictEqual(fallbackOnly, ['ghp_only'])

    const empty = parseGithubTokens({})
    assert.deepStrictEqual(empty, [])
    console.log('  ✓ token parsing and deduplication')
  }

  // 2. Rotation on 429 and 403 rate limits
  {
    _resetGithubClientForTests()
    const clock = 1_700_000_000_000
    const env = { GITHUB_TOKENS: 'ghp_secret_one,ghp_secret_two,ghp_secret_three' }
    const seenAuthHeaders: string[] = []

    const mockFetch: typeof fetch = async (_input, init) => {
      const headers = (init?.headers ?? {}) as Record<string, string>
      const auth = headers.Authorization ?? ''
      seenAuthHeaders.push(auth)

      if (auth === 'Bearer ghp_secret_one') {
        return jsonResponse({ message: 'Too many requests' }, 429, {
          'retry-after': '120',
        })
      }
      if (auth === 'Bearer ghp_secret_two') {
        return jsonResponse({ message: 'API rate limit exceeded' }, 403, {
          'x-ratelimit-remaining': '0',
          'x-ratelimit-reset': String(Math.floor((clock + 300_000) / 1000)),
        })
      }
      return jsonResponse({ login: 'octocat' }, 200)
    }

    const res = await githubFetchJson<{ login: string }>('/users/octocat', {
      env,
      fetchImpl: mockFetch,
      now: () => clock,
    })

    assert.strictEqual(res.ok, true)
    assert.strictEqual(res.status, 200)
    assert.strictEqual(res.rateLimited, false)
    assert.strictEqual(res.resetAt, null)
    assert.deepStrictEqual(res.data, { login: 'octocat' })
    assert.deepStrictEqual(seenAuthHeaders, [
      'Bearer ghp_secret_one',
      'Bearer ghp_secret_two',
      'Bearer ghp_secret_three',
    ])

    const status = getGithubPoolStatus(env, clock)
    assert.deepStrictEqual(status, {
      poolSize: 3,
      availableTokens: 1,
      coolingDownTokens: 2,
    })
    console.log('  ✓ token rotation on 429 and 403 rate limits')
  }

  // 3. Cooldown cap at 15 min & cooldown expiry
  {
    _resetGithubClientForTests()
    let clock = 1_700_000_000_000
    const env = { GITHUB_TOKENS: 'ghp_cap_one,ghp_cap_two' }

    const mockFetch: typeof fetch = async (_input, init) => {
      const headers = (init?.headers ?? {}) as Record<string, string>
      if (headers.Authorization === 'Bearer ghp_cap_one') {
        // 2 hours in the future — must be capped to 15 minutes
        return jsonResponse({ message: 'limit' }, 403, {
          'x-ratelimit-remaining': '0',
          'x-ratelimit-reset': String(Math.floor((clock + 2 * 60 * 60 * 1000) / 1000)),
        })
      }
      return jsonResponse({ message: 'limit' }, 429, {
        'retry-after': '30',
      })
    }

    const exhausted = await githubFetchJson('/users/torvalds', {
      env,
      fetchImpl: mockFetch,
      now: () => clock,
    })
    assert.strictEqual(exhausted.ok, false)
    assert.strictEqual(exhausted.rateLimited, true)
    // Earliest reset is token 2 (30s)
    assert.strictEqual(exhausted.resetAt, clock + 30_000)

    // Both cooling down now; next call should short-circuit without calling fetch
    let fetchCount = 0
    const shortCircuit = await githubFetchJson('/users/torvalds', {
      env,
      fetchImpl: async () => {
        fetchCount += 1
        return jsonResponse({ ok: true }, 200)
      },
      now: () => clock,
    })
    assert.strictEqual(fetchCount, 0)
    assert.strictEqual(shortCircuit.status, 429)
    assert.strictEqual(shortCircuit.rateLimited, true)
    assert.strictEqual(shortCircuit.resetAt, clock + 30_000)

    // Advance 31s: token 2 recovers, token 1 still cooling down
    clock += 31_000
    assert.deepStrictEqual(getGithubPoolStatus(env, clock), {
      poolSize: 2,
      availableTokens: 1,
      coolingDownTokens: 1,
    })

    // Advance to 14m 59s from start: token 1 still cooling down (proving cap is 15m, not shorter)
    clock = 1_700_000_000_000 + MAX_COOLDOWN_MS - 1_000
    assert.deepStrictEqual(getGithubPoolStatus(env, clock), {
      poolSize: 2,
      availableTokens: 1,
      coolingDownTokens: 1,
    })

    // Advance past 15m cap: token 1 recovers (proving 2h header was capped at 15m)
    clock = 1_700_000_000_000 + MAX_COOLDOWN_MS + 1
    assert.deepStrictEqual(getGithubPoolStatus(env, clock), {
      poolSize: 2,
      availableTokens: 2,
      coolingDownTokens: 0,
    })
    console.log('  ✓ cooldown 15-minute cap and expiry recovery')
  }

  // 4. Non-rate-limit 403 does not trigger cooldown
  {
    _resetGithubClientForTests()
    const clock = 1_700_000_000_000
    const env = { GITHUB_TOKEN: 'ghp_forbidden_check' }

    const res = await githubFetchJson('/repos/private/repo', {
      env,
      now: () => clock,
      fetchImpl: async () =>
        jsonResponse({ message: 'Forbidden' }, 403, {
          'x-ratelimit-remaining': '4999',
          'x-ratelimit-reset': String(Math.floor((clock + 3600_000) / 1000)),
        }),
    })

    assert.strictEqual(res.status, 403)
    assert.strictEqual(res.ok, false)
    assert.strictEqual(res.rateLimited, false)
    assert.strictEqual(res.resetAt, null)
    assert.deepStrictEqual(getGithubPoolStatus(env, clock), {
      poolSize: 1,
      availableTokens: 1,
      coolingDownTokens: 0,
    })
    console.log('  ✓ non-rate-limit 403 leaves token healthy')
  }

  // 5. Single-flight coalescing of concurrent identical GET calls
  {
    _resetGithubClientForTests()
    const env = { GITHUB_TOKEN: 'ghp_singleflight' }
    let upstreamCalls = 0
    let release!: () => void
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })

    const mockFetch: typeof fetch = async () => {
      upstreamCalls += 1
      await gate
      return jsonResponse({ login: 'dren712', stars: 42 }, 200)
    }

    const pending = Array.from({ length: 25 }, () =>
      githubFetchJson<{ login: string; stars: number }>(
        'https://api.github.com/users/dren712',
        { env, fetchImpl: mockFetch }
      )
    )

    release()
    const results = await Promise.all(pending)

    assert.strictEqual(upstreamCalls, 1, '25 concurrent requests should make only 1 upstream call')
    for (const r of results) {
      assert.strictEqual(r.ok, true)
      assert.strictEqual(r.status, 200)
      assert.deepStrictEqual(r.data, { login: 'dren712', stars: 42 })
    }

    // Verify results are cloned so caller mutation cannot corrupt siblings
    results[0].data!.stars = 999
    assert.strictEqual(results[1].data!.stars, 42)

    // Subsequent call after in-flight settles should make a fresh upstream call
    const after = await githubFetchJson('/users/dren712', {
      env,
      fetchImpl: async () => {
        upstreamCalls += 1
        return jsonResponse({ login: 'dren712', stars: 43 }, 200)
      },
    })
    assert.strictEqual(upstreamCalls, 2)
    assert.strictEqual((after.data as { stars: number }).stars, 43)
    console.log('  ✓ single-flight coalescing and result cloning')
  }

  // 6. Unauthenticated fallback and network/timeout error handling
  {
    _resetGithubClientForTests()
    let sawAuth = false
    let sawSignal = false
    const res = await githubFetchJson<{ ok: boolean }>('/users/octocat', {
      env: {},
      fetchImpl: async (_input, init) => {
        const headers = (init?.headers ?? {}) as Record<string, string>
        sawAuth = 'Authorization' in headers
        sawSignal = Boolean(init?.signal)
        return jsonResponse({ ok: true }, 200)
      },
    })
    assert.strictEqual(sawAuth, false)
    assert.strictEqual(sawSignal, true)
    assert.strictEqual(res.ok, true)

    const failed = await githubFetchJson('/users/octocat', {
      env: {},
      fetchImpl: async () => {
        throw new DOMException('The operation timed out.', 'TimeoutError')
      },
    })
    assert.deepStrictEqual(failed, {
      status: 0,
      ok: false,
      data: null,
      rateLimited: false,
      resetAt: null,
    })
    console.log('  ✓ unauthenticated fallback, AbortSignal timeout, and error safety')
  }

  // 7. Strict URL validation prevents token leakage to non-GitHub hosts
  {
    _resetGithubClientForTests()
    const badUrls = [
      '',
      'https://evil.example.com/users/octo',
      'http://api.github.com/users/octo',
      '//evil.example.com/users/octo',
      'https://user:pass@api.github.com/users/octo',
      'https://api.github.com:8443/users/octo',
      '/users/octo\r\nX-Injected: 1',
    ]
    for (const bad of badUrls) {
      await assert.rejects(
        () => githubFetchJson(bad, { env: { GITHUB_TOKEN: 'ghp_secret_leak_test' } }),
        /Invalid GitHub API URL/,
        `expected rejection for ${bad}`
      )
    }
    console.log('  ✓ strict GitHub API URL validation')
  }

  // 8. Safe status diagnostics never expose raw tokens
  {
    _resetGithubClientForTests()
    const secretA = 'ghp_SUPER_SECRET_TOKEN_AAA_999'
    const secretB = 'github_pat_SUPER_SECRET_BBB_888'
    const env = { GITHUB_TOKENS: `${secretA},${secretB}` }

    const status = getGithubPoolStatus(env)
    const serialized = JSON.stringify(status)
    assert.deepStrictEqual(Object.keys(status).sort(), [
      'availableTokens',
      'coolingDownTokens',
      'poolSize',
    ])
    assert.ok(!serialized.includes(secretA), 'status must never contain token A')
    assert.ok(!serialized.includes(secretB), 'status must never contain token B')
    assert.ok(!serialized.includes('ghp_'), 'status must never contain token prefix')
    assert.ok(!serialized.includes('github_pat_'), 'status must never contain pat prefix')
    console.log('  ✓ safe status output without leaking tokens')
  }

  console.log('GitHub token pool tests passed.')
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
