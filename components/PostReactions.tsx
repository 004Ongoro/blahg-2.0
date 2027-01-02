'use client'

import { useState, useEffect } from 'react'
import { ThumbsUp, Zap, Rocket } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PostReactionsProps {
  slug: string
  initialReactions: Record<string, number>
}

const REACTION_TYPES = [
  { id: 'like', icon: ThumbsUp, label: 'Cool', activeBg: 'bg-cobalt text-white' },
  { id: 'mindblown', icon: Zap, label: 'Nice', activeBg: 'bg-marigold text-[#16161A]' },
  { id: 'rocket', icon: Rocket, label: 'Ship it', activeBg: 'bg-tangerine text-[#16161A]' },
]

export function PostReactions({ slug, initialReactions }: PostReactionsProps) {
  const [reactions, setReactions] = useState(initialReactions)
  const [reacted, setReacted] = useState<Record<string, boolean>>({})
  const [animating, setAnimating] = useState<string | null>(null)

  useEffect(() => {
    const stored = localStorage.getItem(`reacted-${slug}`)
    if (stored) {
      setReacted(JSON.parse(stored))
    }

    const controller = new AbortController()
    fetch(`/api/posts/${slug}/react`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.reactions) setReactions(data.reactions)
      })
      .catch((err) => {
        if ((err as Error).name !== 'AbortError') {
          console.error('Failed to fetch reactions', err)
        }
      })

    return () => controller.abort()
  }, [slug])

  const handleReact = async (type: string) => {
    if (reacted[type]) return

    setAnimating(type)
    setTimeout(() => setAnimating(null), 650)

    try {
      const res = await fetch(`/api/posts/${slug}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
      })

      if (res.ok) {
        const data = await res.json()
        setReactions(data.reactions)
        const newReacted = { ...reacted, [type]: true }
        setReacted(newReacted)
        localStorage.setItem(`reacted-${slug}`, JSON.stringify(newReacted))
      }
    } catch (err) {
      console.error('Failed to react', err)
    }
  }

  return (
    <div className="rounded-[20px] border-[1.5px] border-border bg-card p-6 shadow-tactile-sm">
      <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4">
        Enjoyed this? Leave a reaction
      </h3>

      <div className="flex flex-wrap gap-2.5">
        {REACTION_TYPES.map((type) => {
          const Icon = type.icon
          const count = reactions[type.id] || 0
          const hasReacted = reacted[type.id]
          const isAnimating = animating === type.id

          return (
            <button
              key={type.id}
              type="button"
              onClick={() => handleReact(type.id)}
              disabled={hasReacted}
              className={cn(
                'inline-flex items-center gap-2 px-4 py-2 rounded-full border-[1.5px] border-border font-display text-sm font-bold transition-all shadow-[2px_2px_0_var(--shadow-color)]',
                hasReacted
                  ? cn(type.activeBg, 'cursor-default')
                  : 'bg-background text-foreground hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-lime hover:text-[#16161A] cursor-pointer'
              )}
            >
              <Icon className={cn('w-4 h-4', isAnimating && 'animate-bounce')} />
              <span>{type.label}</span>
              <span className="font-mono text-xs opacity-75 tabular-nums">{count}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
