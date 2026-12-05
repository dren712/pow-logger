const GITHUB_API_ORIGIN = 'https://api.github.com'
export const DEFAULT_GITHUB_TIMEOUT_MS = 8_000
export const MAX_COOLDOWN_MS = 15 * 60 * 1000
export const DEFAULT_COOLDOWN_MS = 60 * 1000

export interface GithubPoolStatus {
  poolSize: number
  availableTokens: number
  coolingDownTokens: number
}

export interface GithubFetchOptions {
  headers?: Record<string, string>
  timeoutMs?: number
  method?: 'GET' | 'HEAD'
  env?: Record<string, string | undefined>
  fetchImpl?: typeof fetch
  now?: () => number
}

export interface GithubFetchResult<T = unknown> {
  status: number
  ok: boolean
  data: T | null
  rateLimited: boolean
  resetAt: number | null
}

type GithubQuotaScope = 'core' | 'search'

const cooldowns = new Map<string, number>()
let roundRobinCursor = 0
const inFlight = new Map<string, Promise<GithubFetchResult<unknown>>>()

function quotaScopeForUrl(normalizedUrl: string): GithubQuotaScope {
  try {
    const parsed = new URL(normalizedUrl)
    return parsed.pathname.startsWith('/search/') ? 'search' : 'core'
  } catch {
    return 'core'
  }
}

function cooldownKey(token: string, scope: GithubQuotaScope): string {
  return `${scope}:${token}`
}

function tokenFromCooldownKey(key: string): string {
  const idx = key.indexOf(':')
  return idx >= 0 ? key.slice(idx + 1) : key
}

export function parseGithubTokens(
  env: Record<string, string | undefined> = process.env
): string[] {
  const seen = new Set<string>()
  const addRaw = (raw: string | undefined, splitMulti: boolean) => {
    if (!raw || typeof raw !== 'string') return
    const parts = splitMulti ? raw.split(/[\r\n,]+/) : [raw]
    for (const part of parts) {
      const token = part.trim()
      if (token.length > 0 && !seen.has(token)) {
        seen.add(token)
      }
    }
  }

  addRaw(env.GITHUB_TOKENS, true)
  addRaw(env.GITHUB_TOKEN, false)
  return [...seen]
}

function pruneExpiredCooldowns(nowMs: number, activeTokens?: Set<string>): void {
  for (const [key, until] of cooldowns.entries()) {
    const token = tokenFromCooldownKey(key)
    if (until <= nowMs || (activeTokens && !activeTokens.has(token))) {
      cooldowns.delete(key)
    }
  }
}

export function getGithubPoolStatus(
  env: Record<string, string | undefined> = process.env,
  nowMs: number = Date.now()
): GithubPoolStatus {
  const tokens = parseGithubTokens(env)
  const activeSet = new Set(tokens)
  pruneExpiredCooldowns(nowMs, activeSet)

  let coolingDownTokens = 0
  for (const token of tokens) {
    const coreUntil = cooldowns.get(cooldownKey(token, 'core'))
    const searchUntil = cooldowns.get(cooldownKey(token, 'search'))
    if (
      (coreUntil !== undefined && coreUntil > nowMs) ||
      (searchUntil !== undefined && searchUntil > nowMs)
    ) {
      coolingDownTokens += 1
    }
  }

  return {
    poolSize: tokens.length,
    availableTokens: tokens.length - coolingDownTokens,
    coolingDownTokens,
  }
}

function normalizeGithubUrl(url: string): string {
  if (typeof url !== 'string') {
    throw new Error('Invalid GitHub API URL')
  }
  const trimmed = url.trim()
  if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) {
    throw new Error('Invalid GitHub API URL')
  }
  if (trimmed.startsWith('//')) {
    throw new Error('Invalid GitHub API URL')
  }

  const fullUrl = trimmed.startsWith('/') ? `${GITHUB_API_ORIGIN}${trimmed}` : trimmed
  let parsed: URL
  try {
    parsed = new URL(fullUrl)
  } catch {
    throw new Error('Invalid GitHub API URL')
  }

  if (
    parsed.origin !== GITHUB_API_ORIGIN ||
    parsed.username !== '' ||
    parsed.password !== '' ||
    parsed.port !== ''
  ) {
    throw new Error('Invalid GitHub API URL')
  }

  return parsed.toString()
}

function isRateLimitResponse(status: number, headers: Headers): boolean {
  if (status === 429) return true
  if (status !== 403) return false

  const remaining = headers.get('x-ratelimit-remaining')
  const retryAfter = headers.get('retry-after')
  const reset = headers.get('x-ratelimit-reset')

  if (remaining !== null) {
    return remaining.trim() === '0' || retryAfter !== null
  }
  return retryAfter !== null || reset !== null
}

function computeCooldownUntil(headers: Headers, nowMs: number): number {
  const retryAfter = headers.get('retry-after')?.trim()
  let rawResetAt: number | null = null

  if (retryAfter) {
    if (/^\d+(?:\.\d+)?$/.test(retryAfter)) {
      const seconds = Number(retryAfter)
      if (Number.isFinite(seconds) && seconds >= 0) {
        rawResetAt = nowMs + Math.round(seconds * 1000)
      }
    } else {
      const parsedDate = Date.parse(retryAfter)
      if (Number.isFinite(parsedDate)) {
        rawResetAt = parsedDate
      }
    }
  }

  if (rawResetAt === null) {
    const resetHeader = headers.get('x-ratelimit-reset')?.trim()
    if (resetHeader && /^\d+(?:\.\d+)?$/.test(resetHeader)) {
      const epochSec = Number(resetHeader)
      if (Number.isFinite(epochSec) && epochSec > 0) {
        rawResetAt = Math.round(epochSec * 1000)
      }
    }
  }

  if (rawResetAt === null || rawResetAt <= nowMs) {
    return nowMs + DEFAULT_COOLDOWN_MS
  }

  return Math.min(rawResetAt, nowMs + MAX_COOLDOWN_MS)
}

function pickNextHealthyToken(
  tokens: string[],
  tried: Set<string>,
  scope: GithubQuotaScope,
  nowMs: number
): string | null {
  if (tokens.length === 0) return null
  const start = roundRobinCursor % tokens.length
  for (let offset = 0; offset < tokens.length; offset++) {
    const idx = (start + offset) % tokens.length
    const token = tokens[idx]
    if (tried.has(token)) continue
    const key = cooldownKey(token, scope)
    const until = cooldowns.get(key)
    if (until !== undefined) {
      if (until <= nowMs) {
        cooldowns.delete(key)
      } else {
        continue
      }
    }
    roundRobinCursor = (idx + 1) % tokens.length
    return token
  }
  return null
}

function buildHeaders(
  customHeaders: Record<string, string> | undefined,
  token: string | null
): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'PROVN-GitHub-Client',
  }

  if (customHeaders) {
    for (const [key, value] of Object.entries(customHeaders)) {
      const lower = key.toLowerCase()
      if (lower === 'authorization') continue
      if (lower === 'accept') {
        headers.Accept = value
        continue
      }
      if (lower === 'user-agent') {
        headers['User-Agent'] = value
        continue
      }
      headers[key] = value
    }
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  return headers
}

async function parseResponseData<T>(res: Response): Promise<T | null> {
  if (res.status === 204) return null
  try {
    return (await res.json()) as T
  } catch {
    return null
  }
}

function cloneResult<T>(result: GithubFetchResult<T>): GithubFetchResult<T> {
  try {
    return structuredClone(result)
  } catch {
    return { ...result }
  }
}

async function executeGithubFetch<T>(
  normalizedUrl: string,
  method: 'GET' | 'HEAD',
  options: GithubFetchOptions
): Promise<GithubFetchResult<T>> {
  const env = options.env ?? process.env
  const fetchFn = options.fetchImpl ?? fetch
  const nowFn = options.now ?? Date.now
  const timeoutMs =
    typeof options.timeoutMs === 'number' &&
    Number.isFinite(options.timeoutMs) &&
    options.timeoutMs > 0
      ? options.timeoutMs
      : DEFAULT_GITHUB_TIMEOUT_MS

  const tokens = parseGithubTokens(env)
  const activeSet = new Set(tokens)
  pruneExpiredCooldowns(nowFn(), activeSet)

  if (tokens.length === 0) {
    try {
      const res = await fetchFn(normalizedUrl, {
        method,
        headers: buildHeaders(options.headers, null),
        cache: 'no-store',
        signal: AbortSignal.timeout(timeoutMs),
      })
      const nowMs = nowFn()
      const rateLimited = isRateLimitResponse(res.status, res.headers)
      const resetAt = rateLimited ? computeCooldownUntil(res.headers, nowMs) : null
      const data = method === 'HEAD' ? null : await parseResponseData<T>(res)
      return {
        status: res.status,
        ok: res.ok,
        data,
        rateLimited,
        resetAt,
      }
    } catch {
      return {
        status: 0,
        ok: false,
        data: null,
        rateLimited: false,
        resetAt: null,
      }
    }
  }

  const scope = quotaScopeForUrl(normalizedUrl)
  const tried = new Set<string>()
  let lastRateLimitedResult: GithubFetchResult<T> | null = null
  let lastUnauthorizedResult: GithubFetchResult<T> | null = null

  while (tried.size < tokens.length) {
    const nowMs = nowFn()
    const token = pickNextHealthyToken(tokens, tried, scope, nowMs)
    if (!token) break
    tried.add(token)

    try {
      const res = await fetchFn(normalizedUrl, {
        method,
        headers: buildHeaders(options.headers, token),
        cache: 'no-store',
        signal: AbortSignal.timeout(timeoutMs),
      })
      const afterMs = nowFn()

      if (res.status === 401) {
        const until = afterMs + MAX_COOLDOWN_MS
        cooldowns.set(cooldownKey(token, 'core'), until)
        cooldowns.set(cooldownKey(token, 'search'), until)
        const data = method === 'HEAD' ? null : await parseResponseData<T>(res)
        lastUnauthorizedResult = {
          status: 401,
          ok: false,
          data,
          rateLimited: false,
          resetAt: null,
        }
        continue
      }

      const rateLimited = isRateLimitResponse(res.status, res.headers)

      if (rateLimited) {
        const until = computeCooldownUntil(res.headers, afterMs)
        cooldowns.set(cooldownKey(token, scope), until)
        const data = method === 'HEAD' ? null : await parseResponseData<T>(res)
        lastRateLimitedResult = {
          status: res.status,
          ok: false,
          data,
          rateLimited: true,
          resetAt: until,
        }
        continue
      }

      const data = method === 'HEAD' ? null : await parseResponseData<T>(res)
      return {
        status: res.status,
        ok: res.ok,
        data,
        rateLimited: false,
        resetAt: null,
      }
    } catch {
      return {
        status: 0,
        ok: false,
        data: null,
        rateLimited: false,
        resetAt: null,
      }
    }
  }

  let earliestReset: number | null = null
  for (const token of tokens) {
    const until = cooldowns.get(cooldownKey(token, scope))
    if (until !== undefined && (earliestReset === null || until < earliestReset)) {
      earliestReset = until
    }
  }

  if (lastRateLimitedResult) {
    return {
      ...lastRateLimitedResult,
      resetAt: earliestReset ?? lastRateLimitedResult.resetAt,
    }
  }

  if (lastUnauthorizedResult) {
    return lastUnauthorizedResult
  }

  // Every configured token is currently in cooldown.
  return {
    status: 429,
    ok: false,
    data: null,
    rateLimited: true,
    resetAt: earliestReset,
  }
}

export async function githubFetchJson<T = unknown>(
  url: string,
  options: GithubFetchOptions = {}
): Promise<GithubFetchResult<T>> {
  const normalizedUrl = normalizeGithubUrl(url)
  const method = options.method ?? 'GET'

  if (method !== 'GET') {
    return executeGithubFetch<T>(normalizedUrl, method, options)
  }

  const accept =
    options.headers?.Accept ??
    options.headers?.accept ??
    'application/vnd.github+json'
  const flightKey = `GET:${normalizedUrl}:${accept}`

  const existing = inFlight.get(flightKey)
  if (existing) {
    const shared = await existing
    return cloneResult(shared) as GithubFetchResult<T>
  }

  const promise = executeGithubFetch<T>(normalizedUrl, method, options)
  inFlight.set(flightKey, promise)

  try {
    const result = await promise
    return cloneResult(result)
  } finally {
    if (inFlight.get(flightKey) === promise) {
      inFlight.delete(flightKey)
    }
  }
}

export function _resetGithubClientForTests(): void {
  cooldowns.clear()
  roundRobinCursor = 0
  inFlight.clear()
}
