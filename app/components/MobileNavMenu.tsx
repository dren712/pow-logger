'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export const MOBILE_NAV_LINKS = [
  { label: '2026 Card', href: '/year-card' },
  { label: 'Compare', href: '/compare' },
  { label: 'Leaderboard', href: '/leaderboard' },
  { label: 'Logger', href: '/log' },
  { label: 'README Cards', href: '/readme-card' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Docs', href: '/docs' },
] as const

interface MobileNavMenuProps {
  cta?: boolean
}

export default function MobileNavMenu({ cta = true }: MobileNavMenuProps) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const menuId = useId()
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('pointerdown', handlePointerDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [open])

  const closeMenu = () => setOpen(false)

  return (
    <div ref={containerRef} className="relative md:hidden">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#1c222c] bg-[#0c0f14] text-[#aab2c0] transition-colors hover:border-[#2ee59d]/50 hover:text-white"
      >
        {open ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M18 6L6 18" />
            <path d="M6 6l12 12" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M4 7h16" />
            <path d="M4 12h16" />
            <path d="M4 17h16" />
          </svg>
        )}
      </button>

      {open && (
        <>
          <div
            className="fixed left-0 right-0 top-14 z-40 h-[calc(100dvh-3.5rem)] bg-black/60"
            onClick={closeMenu}
            aria-hidden="true"
          />
          <div
            id={menuId}
            role="region"
            aria-label="Mobile navigation"
            className="fixed left-0 right-0 top-14 z-50 max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-b border-[#1c222c] bg-[#060709]/95 px-5 py-4 shadow-[0_24px_64px_rgba(0,0,0,0.75)] backdrop-blur-xl"
          >
            <ul className="flex flex-col gap-1">
              {MOBILE_NAV_LINKS.map((item) => {
                const isActive =
                  pathname === item.href || Boolean(pathname?.startsWith(`${item.href}/`))
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={closeMenu}
                      aria-current={isActive ? 'page' : undefined}
                      className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-[15px] font-medium transition-colors ${
                        isActive
                          ? 'bg-white/[0.06] text-[#2ee59d]'
                          : 'text-[#c3cad6] hover:bg-white/[0.04] hover:text-white'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span className="pv-faint text-[12px]" aria-hidden="true">→</span>
                    </Link>
                  </li>
                )
              })}
            </ul>

            {cta && (
              <div className="mt-4 border-t border-[#1c222c] pt-4">
                <Link href="/#start" onClick={closeMenu} className="pv-btn w-full">
                  Get your profile
                </Link>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
