'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { ThemeToggle } from './ThemeToggle'
import { ArrowUpRight, Menu, X } from 'lucide-react'

const navLinks = [
  { name: 'Posts', href: '/' },
  { name: 'Dispatches', href: '/newsletter/archive' },
  { name: 'Bookmarks', href: '/bookmarks' },
  { name: 'Setup', href: '/setup' },
  { name: 'About', href: '/about' },
  { name: 'Archive', href: '/archive' },
]

const mobileExtraLinks = [
  { name: 'Tags', href: '/tags' },
  { name: 'Series', href: '/series' },
  { name: 'Guestbook', href: '/guestbook' },
  { name: 'Guest Logs', href: 'https://guest-blog.geohack.top', external: true },
]

export function Header() {
  const pathname = usePathname()
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 18)
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    setIsMobileMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [isMobileMenuOpen])

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href)

  return (
    <>
      <header
        className={cn(
          'sticky top-0 z-50 h-[72px] w-full flex items-center transition-colors duration-200 border-b-[1.5px]',
          isScrolled
            ? 'bg-background/90 backdrop-blur-md border-border'
            : 'bg-transparent border-transparent'
        )}
      >
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
          {/* Brand */}
          <Link
            href="/"
            className="group inline-flex items-center gap-2.5 font-display font-extrabold text-[1.06rem] tracking-tight text-foreground shrink-0"
            aria-label="George Ongoro Blog — home"
          >
            <span className="brand-mark group-hover:-rotate-6 group-hover:scale-105">g.</span>
            <span className="hidden sm:inline">George Ongoro</span>
            <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full border-[1.5px] border-border bg-lime text-[#16161A]">
              blog
            </span>
          </Link>

          {/* Desktop Navigation Pill Bar */}
          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center gap-0.5 p-1 rounded-full border-[1.5px] border-soft bg-card/80 backdrop-blur-sm"
          >
            {navLinks.map((link) => {
              const active = isActive(link.href)
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  className={cn(
                    'px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition-all',
                    active
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                  )}
                >
                  {link.name}
                </Link>
              )
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />

            <a
              href="https://george.geohack.top"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border-[1.5px] border-border bg-tangerine text-[#16161A] font-display font-bold text-sm leading-none shadow-[2px_2px_0_var(--shadow-color)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-tactile-sm active:translate-x-0 active:translate-y-0 transition-all"
            >
              <span>Portfolio</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden inline-flex items-center justify-center h-[38px] w-[38px] rounded-full border-[1.5px] border-border bg-card text-foreground shadow-[2px_2px_0_var(--shadow-color)] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all cursor-pointer"
              aria-label="Open menu"
              aria-expanded={isMobileMenuOpen}
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-In Drawer */}
      <aside
        aria-hidden={!isMobileMenuOpen}
        aria-label="Mobile navigation"
        className={cn(
          'fixed inset-0 z-[60] lg:hidden bg-background p-5 flex flex-col gap-5 overflow-y-auto transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
        )}
      >
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5 font-display font-extrabold text-lg">
            <span className="brand-mark">g.</span>
            <span>George Ongoro</span>
          </Link>
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(false)}
            className="inline-flex items-center justify-center h-[38px] w-[38px] rounded-full border-[1.5px] border-border bg-card text-foreground shadow-[2px_2px_0_var(--shadow-color)] cursor-pointer"
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          {navLinks.map((link) => {
            const active = isActive(link.href)
            return (
              <Link
                key={link.name}
                href={link.href}
                className={cn(
                  'px-4 py-3 rounded-2xl border-[1.5px] border-border font-display text-xl font-bold shadow-tactile-sm transition-colors',
                  active ? 'bg-lime text-[#16161A]' : 'bg-card text-foreground hover:bg-marigold-soft'
                )}
              >
                {link.name}
              </Link>
            )
          })}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2">
          {mobileExtraLinks.map((link) =>
            link.external ? (
              <a
                key={link.name}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2.5 rounded-xl border-[1.5px] border-border bg-secondary font-mono text-xs font-semibold flex items-center justify-between"
              >
                <span>{link.name}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ) : (
              <Link
                key={link.name}
                href={link.href}
                className="px-3.5 py-2.5 rounded-xl border-[1.5px] border-border bg-secondary font-mono text-xs font-semibold"
              >
                {link.name}
              </Link>
            )
          )}
        </div>

        <div className="mt-auto pt-4 flex flex-col gap-3">
          <a
            href="https://george.geohack.top"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full border-[1.5px] border-border bg-tangerine text-[#16161A] font-display font-bold text-base shadow-tactile-sm"
          >
            <span>Visit Portfolio</span>
            <ArrowUpRight className="h-4 w-4" />
          </a>
          <p className="font-mono text-xs text-muted-foreground text-center">
            code.geohack.top · Nairobi, Kenya
          </p>
        </div>
      </aside>
    </>
  )
}
