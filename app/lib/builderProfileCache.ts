import { unstable_cache } from 'next/cache'
import {
  fetchBuilderProfile,
  isValidGithubLogin,
  PROFILE_REVALIDATE_SECONDS,
  type BuilderProfile,
  type ProfileResult,
} from './githubProfile'
import { removeFromLeaderboard, saveToLeaderboard } from './builderLeaderboard'
import {
  DEFAULT_MAX_STALE_SECONDS,
  readProfileSnapshot,
  snapshotCacheKey,
  writeProfileSnapshot,
} from './profileSnapshotStore'

class TransientProfileError extends Error {
  constructor(public reason: 'rate_limited' | 'unavailable') {
    super(reason)
  }
}

// One GitHub refresh and one leaderboard write per user per day. Temporary failures throw so they are never cached.
const cachedProfile = unstable_cache(
  async (login: string): Promise<ProfileResult> => {
    if (!isValidGithubLogin(login)) return { ok: false, reason: 'invalid' }

    const cacheKey = snapshotCacheKey('profile', login)
    const freshSnapshot = await readProfileSnapshot<BuilderProfile>(cacheKey, {
      allowStale: false,
    })
    if (freshSnapshot) {
      await saveToLeaderboard(freshSnapshot.payload)
      return { ok: true, profile: freshSnapshot.payload }
    }

    const result = await fetchBuilderProfile(login)
    if (!result.ok && (result.reason === 'rate_limited' || result.reason === 'unavailable')) {
      throw new TransientProfileError(result.reason)
    }
    if (result.ok) {
      await writeProfileSnapshot(cacheKey, 'profile', result.profile, PROFILE_REVALIDATE_SECONDS)
      await saveToLeaderboard(result.profile)
    } else if (result.reason === 'not_found') {
      await removeFromLeaderboard(login)
    }
    return result
  },
  ['builder-profile-v1'],
  { revalidate: PROFILE_REVALIDATE_SECONDS }
)

export async function loadBuilderProfile(login: string): Promise<ProfileResult> {
  if (!isValidGithubLogin(login)) return { ok: false, reason: 'invalid' }
  const normalized = login.toLowerCase()
  try {
    return await cachedProfile(normalized)
  } catch (error) {
    const staleSnapshot = await readProfileSnapshot<BuilderProfile>(
      snapshotCacheKey('profile', normalized),
      { allowStale: true, maxStaleSeconds: DEFAULT_MAX_STALE_SECONDS }
    )
    if (staleSnapshot) {
      return { ok: true, profile: staleSnapshot.payload }
    }
    return { ok: false, reason: error instanceof TransientProfileError ? error.reason : 'unavailable' }
  }
}
