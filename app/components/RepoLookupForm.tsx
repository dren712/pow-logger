'use client'

import { useId, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

const GITHUB_OWNER_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/
const GITHUB_REPO_RE = /^[a-zA-Z0-9._-]{1,100}$/

export const REPO_EXAMPLES = [
  { owner: 'vercel', name: 'next.js', label: 'vercel/next.js' },
  { owner: 'facebook', name: 'react', label: 'facebook/react' },
  { owner: 'solana-labs', name: 'solana', label: 'solana-labs/solana' },
] as const

function parseClientRepoInput(raw: string): { owner: string; name: string } | null {
  const trimmed = raw.trim()
  if (!trimmed || trimmed.length > 300) return null
  if (/[\u0000-\u001f\u007f\s\\@]/.test(trimmed) || trimmed.includes('..')) return null

  let owner = ''
  let name = ''

  if (/^https?:\/\//i.test(trimmed) || /^(?:www\.)?github\.com\//i.test(trimmed)) {
    let parsed: URL
    try {
      parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`)
    } catch {
      return null
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    const host = parsed.hostname.toLowerCase()
    if (host !== 'github.com' && host !== 'www.github.com') return null
    if (parsed.username || parsed.password || parsed.port) return null
    if (parsed.search || parsed.hash) return null

    const segments = parsed.pathname.split('/').filter(Boolean)
    if (segments.length !== 2) return null
    try {
      owner = decodeURIComponent(segments[0])
      name = decodeURIComponent(segments[1])
    } catch {
      return null
    }
  } else {
    if (trimmed.includes('://') || trimmed.includes(':') || trimmed.includes('?') || trimmed.includes('#')) {
      return null
    }
    if (trimmed.startsWith('/') || trimmed.endsWith('/')) return null
    const parts = trimmed.split('/')
    if (parts.length !== 2) return null
    owner = parts[0]
    name = parts[1]
  }

  if (name.length > 4 && name.toLowerCase().endsWith('.git')) {
    name = name.slice(0, -4)
  }

  if (!GITHUB_OWNER_RE.test(owner)) return null
  if (!GITHUB_REPO_RE.test(name) || name === '.' || name === '..' || name.includes('..')) return null

  return { owner, name }
}

interface RepoLookupFormProps {
  cta?: string
  initialValue?: string
  showExamples?: boolean
}

export default function RepoLookupForm({
  cta = 'Spotlight repo',
  initialValue = '',
  showExamples = true,
}: RepoLookupFormProps) {
  const router = useRouter()
  const id = useId()
  const [value, setValue] = useState(initialValue)
  const [error, setError] = useState('')
  const [loading, startNavigation] = useTransition()

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = parseClientRepoInput(value)
    if (!parsed) {
      setError('Enter owner/repo or a GitHub URL, like vercel/next.js')
      return
    }
    setError('')
    const target = `/repo/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.name)}`
    startNavigation(() => router.push(target))
  }

  return (
    <div className="w-full max-w-xl">
      <form onSubmit={submit} noValidate>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <label className="sr-only" htmlFor={id}>
            GitHub repository
          </label>
          <div className="relative flex-1">
            <span
              className="pv-mono pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#5c6473]"
              aria-hidden="true"
            >
              /
            </span>
            <input
              id={id}
              value={value}
              onChange={(e) => {
                setValue(e.target.value)
                if (error) setError('')
              }}
              name="repo"
              placeholder="owner/repo or https://github.com/owner/repo"
              enterKeyHint="go"
              autoCorrect="off"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              className="pv-input"
            />
          </div>
          <button type="submit" className="pv-btn" disabled={loading} aria-busy={loading || undefined}>
            {loading && <span className="pv-spinner" aria-hidden="true" />}
            {loading ? 'Loading…' : cta}
          </button>
        </div>
        {error && (
          <p id={`${id}-error`} role="alert" className="mt-2 text-left text-[13px] text-[#f5c451]">
            {error}
          </p>
        )}
      </form>

      {showExamples && (
        <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[13px]">
          <span className="pv-faint">Try a live repo:</span>
          {REPO_EXAMPLES.map((ex) => (
            <Link
              key={ex.label}
              href={`/repo/${encodeURIComponent(ex.owner)}/${encodeURIComponent(ex.name)}`}
              className="pv-chip pv-mono hover:border-[#2ee59d]/50 hover:text-white"
            >
              {ex.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export function RepoMarkdownCopy({ markdown }: { markdown: string }) {
  const [status, setStatus] = useState('')

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown)
      setStatus('Markdown copied to clipboard')
      setTimeout(() => setStatus(''), 2500)
    } catch {
      setStatus('Could not copy automatically. Copy the snippet above.')
    }
  }

  return (
    <div className="mt-4">
      <div className="rounded-xl border border-[#1c222c] bg-[#080a0e] p-3.5">
        <code className="pv-mono block break-all text-[12px] leading-relaxed text-[#c3cad6]">
          {markdown}
        </code>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={handleCopy} className="pv-btn pv-btn-sm">
          Copy Markdown
        </button>
        {status && (
          <span role="status" className="pv-accent text-[13px]">
            {status}
          </span>
        )}
      </div>
    </div>
  )
}
