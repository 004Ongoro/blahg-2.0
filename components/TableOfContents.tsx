'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { ChevronDown, ChevronUp, List, X, Layers } from 'lucide-react'

interface TOCItem {
  id: string
  text: string
  level: number
}

interface TableOfContentsProps {
  content: string
  isSidebar?: boolean
}

export function TableOfContents({ content, isSidebar = false }: TableOfContentsProps) {
  const [headings, setHeadings] = useState<TOCItem[]>([])
  const [activeId, setActiveId] = useState<string>('')
  const [isMobileCollapsed, setIsMobileCollapsed] = useState(true)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [showFloatingBar, setShowFloatingBar] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      const articleElement = document.querySelector('.prose-brutal, .prose')
      if (!articleElement) return

      const headingElements = articleElement.querySelectorAll('h1, h2, h3')
      const items: TOCItem[] = Array.from(headingElements)
        .map((el) => ({
          id: el.id,
          text: (el.querySelector('span') || el).textContent || '',
          level: parseInt(el.tagName.substring(1)),
        }))
        .filter((item) => item.id)

      setHeadings(items)

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) setActiveId(entry.target.id)
          })
        },
        { rootMargin: '-10% 0% -80% 0%' }
      )

      headingElements.forEach((el) => {
        if (el.id) observer.observe(el)
      })

      return () => observer.disconnect()
    }, 100)

    return () => clearTimeout(timer)
  }, [content])

  useEffect(() => {
    const handleScroll = () => setShowFloatingBar(window.scrollY > 260)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  if (headings.length === 0) return null

  const scrollTo = (id: string) => {
    const element = document.getElementById(id)
    if (element) {
      const top = element.getBoundingClientRect().top + window.scrollY - 96
      window.scrollTo({ top, behavior: 'smooth' })
    }
  }

  const activeIndex = headings.findIndex((h) => h.id === activeId)
  const activeHeading = activeIndex !== -1 ? headings[activeIndex] : headings[0]
  const activeTitle = activeHeading ? activeHeading.text : 'On this page'

  if (isSidebar) {
    return (
      <nav className="flex flex-col gap-1.5 font-sans text-xs">
        {headings.map((heading) => (
          <button
            key={heading.id}
            type="button"
            onClick={() => scrollTo(heading.id)}
            className={cn(
              'text-left font-medium transition-all rounded-lg px-2.5 py-1.5 cursor-pointer',
              activeId === heading.id
                ? 'bg-lime text-[#16161A] font-bold border-[1.5px] border-border'
                : 'border-[1.5px] border-transparent text-muted-foreground hover:text-foreground hover:bg-secondary',
              heading.level === 3 && 'ml-3 text-[11px]'
            )}
          >
            {heading.text}
          </button>
        ))}
      </nav>
    )
  }

  return (
    <>
      <div className="lg:hidden my-6">
        <div className="bg-card border-[1.5px] border-border rounded-2xl overflow-hidden shadow-tactile-sm">
          <button
            type="button"
            onClick={() => setIsMobileCollapsed(!isMobileCollapsed)}
            className="w-full flex items-center justify-between p-4 text-xs font-mono font-bold uppercase tracking-wider text-foreground cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate pr-2">
              <List size={14} className="text-tangerine shrink-0" />
              <span className="truncate">{activeTitle}</span>
            </span>
            <ChevronDown
              size={14}
              className={cn('transition-transform duration-200 shrink-0', !isMobileCollapsed && 'rotate-180')}
            />
          </button>

          <div
            className={cn(
              'transition-all duration-200 overflow-hidden',
              isMobileCollapsed ? 'max-h-0 opacity-0' : 'max-h-[460px] opacity-100 p-4 pt-0'
            )}
          >
            <div className="h-[1.5px] bg-secondary mb-3" />
            <nav className="flex flex-col gap-2">
              {headings.map((heading) => (
                <button
                  key={heading.id}
                  type="button"
                  onClick={() => {
                    scrollTo(heading.id)
                    setIsMobileCollapsed(true)
                  }}
                  className={cn(
                    'text-left text-sm font-semibold transition-colors cursor-pointer',
                    activeId === heading.id ? 'text-tangerine font-bold' : 'text-muted-foreground hover:text-foreground',
                    heading.level === 3 && 'pl-4 text-xs'
                  )}
                >
                  {heading.text}
                </button>
              ))}
            </nav>
          </div>
        </div>
      </div>

      {showFloatingBar && (
        <div className="lg:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-40">
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            className="flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-card border-[1.5px] border-border text-foreground shadow-tactile-md max-w-[85vw] cursor-pointer"
            aria-label="Open table of contents"
          >
            <span className="h-2 w-2 rounded-full bg-tangerine shrink-0" />
            <span className="font-display text-xs font-bold truncate max-w-[180px] sm:max-w-[260px]">
              {activeTitle}
            </span>
            <span className="flex items-center gap-1 pl-2 border-l border-soft font-mono text-[10px] text-muted-foreground shrink-0">
              <span>{activeIndex !== -1 ? `${activeIndex + 1}/${headings.length}` : ''}</span>
              <ChevronUp size={13} className="text-tangerine" />
            </span>
          </button>
        </div>
      )}

      {isDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-[70]">
          <div onClick={() => setIsDrawerOpen(false)} className="absolute inset-0 bg-black/50 backdrop-blur-xs" />
          <div className="absolute bottom-0 left-0 right-0 max-h-[75vh] bg-card border-t-2 border-border rounded-t-3xl p-6 shadow-tactile-lg overflow-y-auto flex flex-col">
            <div className="flex items-center justify-between pb-4 mb-4 border-b-[1.5px] border-dashed border-soft">
              <div className="flex items-center gap-2 min-w-0">
                <Layers className="w-4 h-4 text-tangerine shrink-0" />
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground truncate">
                  On this page ({headings.length})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="h-8 w-8 rounded-full border-[1.5px] border-border bg-background flex items-center justify-center cursor-pointer"
                aria-label="Close drawer"
              >
                <X size={16} />
              </button>
            </div>

            <nav className="flex flex-col gap-2">
              {headings.map((heading, idx) => {
                const isActive = activeId === heading.id
                return (
                  <button
                    key={heading.id}
                    type="button"
                    onClick={() => {
                      scrollTo(heading.id)
                      setIsDrawerOpen(false)
                    }}
                    className={cn(
                      'w-full flex items-center justify-between text-left p-2.5 rounded-xl font-semibold border-[1.5px] transition-all cursor-pointer',
                      isActive
                        ? 'bg-lime text-[#16161A] border-border font-bold'
                        : 'border-transparent hover:bg-secondary text-muted-foreground hover:text-foreground',
                      heading.level === 3 && 'ml-3 text-xs'
                    )}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span className="text-[10px] font-mono opacity-60 shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="truncate">{heading.text}</span>
                    </span>
                  </button>
                )
              })}
            </nav>
          </div>
        </div>
      )}
    </>
  )
}
