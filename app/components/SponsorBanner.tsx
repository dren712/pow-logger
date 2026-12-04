import Link from 'next/link'

function safeSponsorUrl(raw: string | undefined): string | null {
  const value = raw?.trim()
  if (!value) return null
  try {
    const parsed = new URL(value)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString()
  } catch {
    return null
  }
  return null
}

export default function SponsorBanner() {
  const sponsorName = process.env.NEXT_PUBLIC_SPONSOR_NAME?.trim()
  const sponsorUrl = safeSponsorUrl(process.env.NEXT_PUBLIC_SPONSOR_URL)
  const sponsorTagline = process.env.NEXT_PUBLIC_SPONSOR_TAGLINE?.trim()

  if (sponsorName && sponsorUrl) {
    return (
      <div className="no-print border-b border-white/5 bg-[#0a0d12]">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-5 py-2.5 text-[13px]">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="pv-mono rounded border border-[#1c222c] bg-[#11151c] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8b94a5]">
              Sponsored
            </span>
            <a
              href={sponsorUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="font-medium text-white hover:text-[#2ee59d]"
            >
              Sponsored by {sponsorName}
            </a>
            {sponsorTagline && <span className="pv-muted truncate">— {sponsorTagline}</span>}
          </div>
          <Link href="/sponsor" className="pv-faint shrink-0 text-[12px] hover:text-white">
            Sponsor →
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="no-print border-b border-white/5 bg-[#0a0d12]">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-center px-5 py-2 text-center text-[13px]">
        <Link href="/sponsor" className="pv-muted transition-colors hover:text-white">
          Reach developers shipping on GitHub — <span className="pv-accent font-medium">Sponsor PROVN →</span>
        </Link>
      </div>
    </div>
  )
}
