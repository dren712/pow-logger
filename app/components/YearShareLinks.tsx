'use client'

import { useState } from 'react'
import Link from 'next/link'
import { trackEvent } from '@/app/lib/analytics'

function extractUsernameFromYearUrl(url: string): string | null {
  const match = url.match(/\/gh\/([^/?#]+)\/\d{4}(?:[/?#]|$)/i)
  if (!match) return null
  try {
    return decodeURIComponent(match[1])
  } catch {
    return match[1]
  }
}

export default function YearShareLinks({ url }: { url: string }) {
  const [copied, setCopied] = useState(false)
  const username = extractUsernameFromYearUrl(url)
  const resumeHref = username ? `/gh/${encodeURIComponent(username)}/resume` : '/#start'

  const shareText = username
    ? `@${username}'s 2026 in merged PRs — verified from public GitHub data on PROVN. Get your 2026 card in 5 seconds (no login):`
    : 'My 2026 in merged PRs — verified from public GitHub data on PROVN. Get yours in 5 seconds (no login):'

  const xHref = `https://twitter.com/intent/tweet?${new URLSearchParams({ text: shareText, url }).toString()}`
  const linkedInHref = `https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url }).toString()}`

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="no-print mt-8 border-t border-[#1c222c] pt-6">
      <div className="flex flex-wrap gap-2.5">
        <a
          className="pv-btn"
          href={xHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent('share_click', { network: 'x', source: 'year' })}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
          Share on X
        </a>
        <a
          className="pv-btn-ghost"
          href={linkedInHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent('share_click', { network: 'linkedin', source: 'year' })}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13M7.12 20.45H3.56V9h3.56zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0" />
          </svg>
          Share on LinkedIn
        </a>
        <button type="button" className="pv-btn-ghost" onClick={copyLink}>
          {copied ? 'Copied' : 'Copy link'}
        </button>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13.5px]">
        <Link href={resumeHref} className="pv-underline">
          Get your verified résumé
        </Link>
        <Link href="/compare" className="pv-underline">
          Compare with a friend
        </Link>
      </div>
      <span className="sr-only" role="status">{copied ? 'Card link copied to clipboard' : ''}</span>
    </div>
  )
}
