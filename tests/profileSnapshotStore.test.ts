import assert from 'assert'
import {
  DEFAULT_MAX_STALE_SECONDS,
  evaluateSnapshotFreshness,
  isMissingSnapshotTableError,
  readProfileSnapshot,
  snapshotCacheKey,
  writeProfileSnapshot,
  type SnapshotKind,
} from '../app/lib/profileSnapshotStore'

async function run() {
  console.log('Testing profileSnapshotStore...')

  // 1. Key normalization
  assert.strictEqual(snapshotCacheKey('profile', '  Octo-Cat  '), 'profile:octo-cat')
  assert.strictEqual(snapshotCacheKey('year', 'Dren712:2025'), 'year:dren712:2025')
  assert.strictEqual(snapshotCacheKey('repo', '/Vercel/Next.js/'), 'repo:vercel/next.js')
  assert.strictEqual(snapshotCacheKey('repo', '  Owner_1/Repo-2.ts  '), 'repo:owner_1/repo-2.ts')

  for (const badId of ['', '   ', '///', 'octo cat', 'octo\ncat', 'octo?x=1', 'a'.repeat(201)]) {
    assert.throws(() => snapshotCacheKey('profile', badId), RangeError, `expected reject: ${badId}`)
  }
  assert.throws(() => snapshotCacheKey('invalid' as SnapshotKind, 'octocat'), RangeError)
  console.log('  ✓ key normalization and input validation')

  // 2. Fresh vs stale vs expired evaluation
  const fetchedAt = '2026-01-01T00:00:00.000Z'
  const expiresAt = '2026-01-02T00:00:00.000Z' // +24h
  const fetchedMs = Date.parse(fetchedAt)
  const expiresMs = Date.parse(expiresAt)

  assert.strictEqual(evaluateSnapshotFreshness(fetchedAt, expiresAt, fetchedMs, 3600), 'fresh')
  assert.strictEqual(evaluateSnapshotFreshness(fetchedAt, expiresAt, expiresMs - 1, 3600), 'fresh')
  assert.strictEqual(evaluateSnapshotFreshness(fetchedAt, expiresAt, expiresMs, 3600), 'stale')
  assert.strictEqual(
    evaluateSnapshotFreshness(fetchedAt, expiresAt, expiresMs + 3600 * 1000 - 1, 3600),
    'stale'
  )
  assert.strictEqual(
    evaluateSnapshotFreshness(fetchedAt, expiresAt, expiresMs + 3600 * 1000, 3600),
    'expired'
  )
  assert.strictEqual(evaluateSnapshotFreshness(fetchedAt, expiresAt, expiresMs, 0), 'expired')
  assert.strictEqual(evaluateSnapshotFreshness(fetchedAt, expiresAt, expiresMs, -60), 'expired')
  assert.strictEqual(
    evaluateSnapshotFreshness(
      fetchedAt,
      expiresAt,
      expiresMs + DEFAULT_MAX_STALE_SECONDS * 1000 - 1
    ),
    'stale'
  )
  assert.strictEqual(
    evaluateSnapshotFreshness(fetchedAt, expiresAt, expiresMs + DEFAULT_MAX_STALE_SECONDS * 1000),
    'expired'
  )
  // Invalid timestamps / inverted window
  assert.strictEqual(evaluateSnapshotFreshness('not-a-date', expiresAt, fetchedMs, 3600), 'expired')
  assert.strictEqual(evaluateSnapshotFreshness(fetchedAt, 'not-a-date', fetchedMs, 3600), 'expired')
  assert.strictEqual(evaluateSnapshotFreshness(fetchedAt, expiresAt, Number.NaN, 3600), 'expired')
  assert.strictEqual(evaluateSnapshotFreshness(expiresAt, fetchedAt, fetchedMs, 3600), 'expired')
  console.log('  ✓ fresh vs stale vs expired evaluation')

  // 3. Missing-table error helper
  assert.strictEqual(isMissingSnapshotTableError({ code: '42P01' }), true)
  assert.strictEqual(isMissingSnapshotTableError({ code: 'PGRST205' }), true)
  assert.strictEqual(isMissingSnapshotTableError({ code: '23505' }), false)
  assert.strictEqual(isMissingSnapshotTableError(null), false)
  assert.strictEqual(isMissingSnapshotTableError(undefined), false)
  console.log('  ✓ missing-table error detection (42P01 / PGRST205)')

  // 4. Graceful no-op when env vars are missing or dummy/placeholder
  const origUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const origKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  try {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
    delete process.env.SUPABASE_SERVICE_ROLE_KEY

    assert.strictEqual(await readProfileSnapshot('profile:octocat'), null)
    assert.strictEqual(await readProfileSnapshot('profile:octocat', { allowStale: true }), null)
    assert.strictEqual(
      await writeProfileSnapshot('profile:octocat', 'profile', { score: 88 }, 3600),
      false
    )

    // Dummy / placeholder Supabase URL must also be a graceful no-op
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://dummy-test.supabase.co'
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'dummy-service-key'
    assert.strictEqual(await readProfileSnapshot('profile:octocat'), null)
    assert.strictEqual(
      await writeProfileSnapshot('profile:octocat', 'profile', { score: 88 }, 3600),
      false
    )

    // Invalid inputs never throw
    assert.strictEqual(await readProfileSnapshot(''), null)
    assert.strictEqual(await writeProfileSnapshot('', 'profile', { score: 88 }, 3600), false)
    assert.strictEqual(
      await writeProfileSnapshot('profile:octocat', 'profile', { score: 88 }, 0),
      false
    )
    assert.strictEqual(
      await writeProfileSnapshot('profile:octocat', 'profile', null, 3600),
      false
    )
  } finally {
    if (origUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL
    else process.env.NEXT_PUBLIC_SUPABASE_URL = origUrl
    if (origKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY
    else process.env.SUPABASE_SERVICE_ROLE_KEY = origKey
  }
  console.log('  ✓ graceful no-op when env vars are missing or dummy')

  console.log('profileSnapshotStore tests passed.')
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
