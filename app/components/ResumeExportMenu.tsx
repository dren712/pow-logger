'use client'

import { useEffect, useRef, useState } from 'react'
import { trackEvent } from '@/app/lib/analytics'
import { resumeFilename } from '@/app/lib/resumeExport'

export interface ResumeExportMenuProps {
  username: string
  className?: string
}

type CopyState = 'idle' | 'loading' | 'copied' | 'error'

export default function ResumeExportMenu({ username, className = '' }: ResumeExportMenuProps) {
  const [copyState, setCopyState] = useState<CopyState>('idle')
  const cachedMarkdownRef = useRef<{ username: string; text: string } | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const encoded = encodeURIComponent(username)
  const jsonDownloadHref = `/api/gh-resume/${encoded}?format=json&download=1`
  const mdDownloadHref = `/api/gh-resume/${encoded}?format=md&download=1`
  const mdFetchHref = `/api/gh-resume/${encoded}?format=md`

  const handleCopyMarkdown = async () => {
    if (copyState === 'loading') return
    trackEvent('resume_download', { source: 'resume' })

    try {
      let markdown =
        cachedMarkdownRef.current?.username === username ? cachedMarkdownRef.current.text : null

      if (!markdown) {
        setCopyState('loading')
        const res = await fetch(mdFetchHref, { headers: { Accept: 'text/markdown' } })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        markdown = await res.text()
        cachedMarkdownRef.current = { username, text: markdown }
      }

      await navigator.clipboard.writeText(markdown)
      setCopyState('copied')
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => setCopyState('idle'), 2000)
    } catch {
      setCopyState('error')
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => setCopyState('idle'), 2500)
    }
  }

  const copyLabel =
    copyState === 'loading'
      ? 'Copying...'
      : copyState === 'copied'
        ? 'Copied Markdown'
        : copyState === 'error'
          ? 'Copy failed'
          : 'Copy Markdown'

  return (
    <div
      className={`no-print flex flex-wrap items-center gap-2 ${className}`.trim()}
      role="toolbar"
      aria-label="Export résumé"
    >
      <a
        href={jsonDownloadHref}
        download={resumeFilename(username, 'json')}
        className="pv-btn-ghost pv-btn-sm"
        onClick={() => trackEvent('resume_download', { source: 'resume' })}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        <span>Download JSON Resume</span>
      </a>

      <a
        href={mdDownloadHref}
        download={resumeFilename(username, 'md')}
        className="pv-btn-ghost pv-btn-sm"
        onClick={() => trackEvent('resume_download', { source: 'resume' })}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="12" y1="18" x2="12" y2="12" />
          <polyline points="9 15 12 18 15 15" />
        </svg>
        <span>Download Markdown</span>
      </a>

      <button
        type="button"
        className="pv-btn-ghost pv-btn-sm"
        onClick={handleCopyMarkdown}
        disabled={copyState === 'loading'}
        aria-label={copyState === 'copied' ? 'Markdown résumé copied' : 'Copy Markdown résumé'}
      >
        {copyState === 'copied' ? (
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M20 6L9 17l-5-5" />
          </svg>
        ) : (
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
        )}
        <span>{copyLabel}</span>
      </button>

      <span className="sr-only" role="status" aria-live="polite">
        {copyState === 'copied'
          ? 'Markdown résumé copied to clipboard'
          : copyState === 'error'
            ? 'Could not copy Markdown résumé'
            : ''}
      </span>
    </div>
  )
}
