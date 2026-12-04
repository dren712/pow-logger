'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import PrintButton from '@/app/components/PrintButton'
import { trackEvent } from '@/app/lib/analytics'

export interface ResumeShareBarProps {
  username: string
  profileUrl: string
}

export default function ResumeShareBar({ username, profileUrl }: ResumeShareBarProps) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const baseUrl = profileUrl.replace(/\/+$/, '')
  const resumeUrl = baseUrl.endsWith('/resume') ? baseUrl : `${baseUrl}/resume`
  const yearCardHref = `/gh/${encodeURIComponent(username)}/2026`

  const handleCopy = async () => {
    trackEvent('share_click', { source: 'resume' })
    try {
      await navigator.clipboard.writeText(resumeUrl)
      setCopied(true)
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div
      className="no-print flex flex-wrap items-center gap-2"
      role="toolbar"
      aria-label="Résumé actions"
    >
      <PrintButton label="Print / Save PDF" className="pv-btn-sm" />
      <button
        type="button"
        className="pv-btn-ghost pv-btn-sm"
        onClick={handleCopy}
        aria-label={copied ? 'Résumé link copied' : 'Copy résumé link'}
      >
        {copied ? (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 6L9 17l-5-5" />
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
        )}
        <span>{copied ? 'Copied' : 'Copy résumé link'}</span>
      </button>
      <Link href={yearCardHref} className="pv-btn-ghost pv-btn-sm">
        <span>View 2026 card</span>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12h14m-6-6 6 6-6 6" />
        </svg>
      </Link>
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? 'Résumé link copied to clipboard' : ''}
      </span>
    </div>
  )
}
