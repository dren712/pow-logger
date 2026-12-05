'use client'

import { useId, useState } from 'react'
import Link from 'next/link'
import ProGateCard from '@/app/components/ProGateCard'
import { SITE } from '@/app/lib/profileFormat'

export type EmbedTheme = 'dark' | 'light'

export const GITHUB_LOGIN_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/

export const EMBED_EXAMPLES = ['torvalds', 'gaearon', 'sindresorhus'] as const

export function sanitizeEmbedUsername(raw: string): string | null {
  const trimmed = raw.trim().replace(/^@+/, '')
  const match = trimmed.match(/github\.com\/([^/?#\s]+)/i)
  const candidate = (match ? match[1] : trimmed).trim()
  if (!GITHUB_LOGIN_RE.test(candidate)) return null
  return candidate
}

export function sanitizeEmbedTheme(raw: string | null | undefined): EmbedTheme {
  return raw?.trim().toLowerCase() === 'light' ? 'light' : 'dark'
}

export function buildEmbedUrl(username: string, theme: EmbedTheme = 'dark', baseUrl: string = SITE): string {
  const login = sanitizeEmbedUsername(username)
  if (!login) throw new Error('Invalid GitHub username')
  const safeTheme = sanitizeEmbedTheme(theme)
  const origin = baseUrl.replace(/\/+$/, '')
  return `${origin}/embed/${encodeURIComponent(login)}?theme=${safeTheme}`
}

export function buildApiUrl(username: string, baseUrl: string = SITE): string {
  const login = sanitizeEmbedUsername(username)
  if (!login) throw new Error('Invalid GitHub username')
  const origin = baseUrl.replace(/\/+$/, '')
  return `${origin}/api/v1/builder/${encodeURIComponent(login)}`
}

export function buildIframeSnippet(
  username: string,
  theme: EmbedTheme = 'dark',
  baseUrl: string = SITE
): string {
  const login = sanitizeEmbedUsername(username)
  if (!login) throw new Error('Invalid GitHub username')
  const src = buildEmbedUrl(login, theme, baseUrl)
  return `<iframe src="${src}" title="${login} — Verified on PROVN" width="420" height="270" style="border:0;border-radius:16px;overflow:hidden;" loading="lazy"></iframe>`
}

export function buildReactSnippet(
  username: string,
  theme: EmbedTheme = 'dark',
  baseUrl: string = SITE
): string {
  const login = sanitizeEmbedUsername(username)
  if (!login) throw new Error('Invalid GitHub username')
  const src = buildEmbedUrl(login, theme, baseUrl)
  return `<iframe\n  src="${src}"\n  title="${login} — Verified on PROVN"\n  width={420}\n  height={270}\n  style={{ border: 0, borderRadius: 16, overflow: 'hidden' }}\n  loading="lazy"\n/>`
}

type CopyTarget = 'iframe' | 'react' | 'api'

export default function EmbedBuilder({ initialUsername = 'torvalds' }: { initialUsername?: string }) {
  const safeInitial = sanitizeEmbedUsername(initialUsername) ?? 'torvalds'
  const inputId = useId()
  const [input, setInput] = useState(safeInitial)
  const [username, setUsername] = useState(safeInitial)
  const [theme, setTheme] = useState<EmbedTheme>('dark')
  const [error, setError] = useState('')
  const [copiedTarget, setCopiedTarget] = useState<CopyTarget | null>(null)
  const [copyStatus, setCopyStatus] = useState('')

  const previewPath = `/embed/${encodeURIComponent(username)}?theme=${theme}`
  const iframeSnippet = buildIframeSnippet(username, theme)
  const reactSnippet = buildReactSnippet(username, theme)
  const apiUrl = buildApiUrl(username)

  function applyUsername(raw: string) {
    const login = sanitizeEmbedUsername(raw)
    if (!login) {
      setError('Enter a valid GitHub username, like torvalds')
      return
    }
    setError('')
    setInput(login)
    setUsername(login)
    setCopiedTarget(null)
    setCopyStatus('')
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    applyUsername(input)
  }

  async function copySnippet(target: CopyTarget, text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedTarget(target)
      setCopyStatus(`${label} copied`)
    } catch {
      setCopiedTarget(null)
      setCopyStatus(`Could not copy automatically. Copy the ${label.toLowerCase()} below.`)
    }
  }

  const snippets: { key: CopyTarget; title: string; subtitle: string; code: string; label: string }[] = [
    {
      key: 'iframe',
      title: 'HTML <iframe>',
      subtitle: 'Drop directly into any personal site, portfolio, Notion embed, or Markdown page.',
      code: iframeSnippet,
      label: 'HTML iframe snippet',
    },
    {
      key: 'react',
      title: 'React / JSX',
      subtitle: 'Ready for Next.js, Vite, Astro, or any React component.',
      code: reactSnippet,
      label: 'React JSX snippet',
    },
    {
      key: 'api',
      title: 'Public JSON API',
      subtitle: 'CORS-enabled read-only JSON endpoint with score, tier, stats, languages, and SHA-256 fingerprint.',
      code: apiUrl,
      label: 'Public JSON API URL',
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <section className="pv-card p-5 sm:p-6">
        <form onSubmit={handleSubmit} noValidate>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="sr-only" htmlFor={inputId}>
              GitHub username
            </label>
            <div className="relative flex-1">
              <span
                className="pv-mono pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#5c6473]"
                aria-hidden="true"
              >
                @
              </span>
              <input
                id={inputId}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value)
                  if (error) setError('')
                }}
                name="username"
                placeholder="torvalds"
                enterKeyHint="go"
                autoCorrect="off"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${inputId}-error` : undefined}
                className="pv-input"
              />
            </div>
            <button type="submit" className="pv-btn">
              Preview widget
            </button>
          </div>
          {error && (
            <p id={`${inputId}-error`} role="alert" className="mt-2 text-[13px] text-[#f5c451]">
              {error}
            </p>
          )}
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#1c222c] pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="pv-faint text-xs">Examples:</span>
            {EMBED_EXAMPLES.map((example) => {
              const active = username.toLowerCase() === example
              return (
                <button
                  key={example}
                  type="button"
                  onClick={() => applyUsername(example)}
                  className={`pv-chip pv-mono cursor-pointer transition-colors ${
                    active ? '!border-[#2ee59d] !text-[#2ee59d]' : 'hover:border-[#3a4250] hover:text-white'
                  }`}
                >
                  @{example}
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2" role="group" aria-label="Widget theme">
            <span className="pv-faint text-xs">Theme</span>
            <div className="inline-flex rounded-lg border border-[#272e3a] bg-[#080a0e] p-0.5">
              <button
                type="button"
                aria-pressed={theme === 'dark'}
                onClick={() => {
                  setTheme('dark')
                  setCopiedTarget(null)
                }}
                className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  theme === 'dark' ? 'bg-[#2ee59d] text-[#04130c]' : 'text-[#8a93a3] hover:text-white'
                }`}
              >
                Dark
              </button>
              <button
                type="button"
                aria-pressed={theme === 'light'}
                onClick={() => {
                  setTheme('light')
                  setCopiedTarget(null)
                }}
                className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  theme === 'light' ? 'bg-[#2ee59d] text-[#04130c]' : 'text-[#8a93a3] hover:text-white'
                }`}
              >
                Light
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="pv-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="pv-h2">Live preview</h2>
            <p className="pv-muted mt-1 text-sm">
              Frameless embed rendered from <code className="pv-code">{previewPath}</code>.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href={`/gh/${encodeURIComponent(username)}`} className="pv-btn-ghost pv-btn-sm">
              View profile
            </Link>
            <a
              href={previewPath}
              target="_blank"
              rel="noopener noreferrer"
              className="pv-btn-ghost pv-btn-sm"
            >
              Open raw card ↗
            </a>
          </div>
        </div>

        <div
          className={`mt-4 flex min-h-[290px] items-center justify-center rounded-xl border border-[#1c222c] p-4 transition-colors sm:p-6 ${
            theme === 'light' ? 'bg-[#eef2f6]' : 'bg-[#060709]'
          }`}
        >
          <iframe
            key={previewPath}
            src={previewPath}
            title={`@${username} PROVN embed preview (${theme} theme)`}
            width={420}
            height={270}
            className="w-full max-w-[420px] rounded-2xl border-0"
            style={{ overflow: 'hidden' }}
            loading="lazy"
          />
        </div>
      </section>

      <div className="grid gap-4">
        {snippets.map((item) => (
          <section key={item.key} className="pv-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="pv-h2">{item.title}</h2>
                <p className="pv-muted mt-1 text-sm">{item.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => copySnippet(item.key, item.code, item.label)}
                className={item.key === 'iframe' ? 'pv-btn pv-btn-sm' : 'pv-btn-ghost pv-btn-sm'}
              >
                {copiedTarget === item.key ? 'Copied' : `Copy ${item.title}`}
              </button>
            </div>
            <div className="mt-4 rounded-xl border border-[#1c222c] bg-[#080a0e] p-3.5">
              <pre className="pv-mono m-0 overflow-x-auto whitespace-pre-wrap break-all text-xs leading-relaxed text-[#c3cad6]">
                <code>{item.code}</code>
              </pre>
            </div>
          </section>
        ))}
      </div>

      <ProGateCard
        feature="embed_unbranded"
        title="White-label / remove PROVN branding"
        compact
      />

      <p role="status" aria-live="polite" className="pv-muted min-h-[1.25rem] text-sm">
        {copyStatus}
      </p>
    </div>
  )
}
