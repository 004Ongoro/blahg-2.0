'use client'

import { useEffect, useState } from 'react'
import { ArrowUp } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ScrollProgress() {
  const [progress, setProgress] = useState(0)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      const scrolled = window.scrollY
      const maxHeight = document.documentElement.scrollHeight - window.innerHeight
      const pct = maxHeight > 0 ? Math.min(100, Math.max(0, (scrolled / maxHeight) * 100)) : 0
      setProgress(pct)
      setIsVisible(scrolled > 280)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <>
      {/* Top gradient reading progress bar matching george.geohack.top */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 h-[3.5px] z-[70] pointer-events-none transition-[width] duration-75"
        style={{
          width: `${progress}%`,
          background: 'linear-gradient(90deg, var(--tangerine), var(--marigold), var(--cobalt))',
        }}
      />

      {/* Floating back-to-top tactile button */}
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className={cn(
          'fixed bottom-6 right-6 z-40 flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-border bg-card text-foreground shadow-tactile-sm hover:bg-tangerine hover:text-[#16161A] hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0 active:translate-y-0 transition-all cursor-pointer',
          isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6 pointer-events-none'
        )}
        aria-label="Back to top"
        title={`Back to top (${Math.round(progress)}%)`}
      >
        <ArrowUp className="h-4 w-4" />
      </button>
    </>
  )
}
