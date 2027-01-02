'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

type MascotVariant = 'hero' | 'about' | 'footer' | 'empty'

interface MascotProps {
  variant?: MascotVariant
  tooltip?: string
  className?: string
  /** Set true only when above the fold on the primary landing view. */
  priority?: boolean
}

const variantClasses: Record<MascotVariant, string> = {
  hero: 'w-20 sm:w-28 md:w-32',
  about: 'w-20 sm:w-24 md:w-28',
  footer: 'w-11 sm:w-12',
  empty: 'w-24 sm:w-28',
}

const QUIPS = [
  'boop!',
  'hey there 👋',
  'ship it!',
  'read the logs',
  'coffee time?',
  'works on my box',
  'nice click!',
  'have fun exploring',
]

const SPARK_COLORS = ['#FF5D2A', '#2B5BFF', '#C7F266', '#FFB800']

/**
 * Interactive tactile site mascot.
 * Hover tilts gently toward cursor; click/tap boops with a speech bubble & spark burst.
 */
export function Mascot({
  variant = 'hero',
  tooltip,
  className,
  priority = false,
}: MascotProps) {
  const showAura = variant !== 'footer'
  const isFooter = variant === 'footer'

  const [boops, setBoops] = React.useState(0)
  const [bubble, setBubble] = React.useState<string | null>(null)
  const [isBooping, setIsBooping] = React.useState(false)
  const [tilt, setTilt] = React.useState({ x: 0, y: 0 })
  const [burstKey, setBurstKey] = React.useState(0)
  const timerRef = React.useRef<number | null>(null)
  const boopTimerRef = React.useRef<number | null>(null)

  React.useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
      if (boopTimerRef.current) window.clearTimeout(boopTimerRef.current)
    }
  }, [])

  const triggerBoop = (e: React.MouseEvent | React.KeyboardEvent) => {
    // Allow footer brand link to navigate if inside a link, otherwise just boop
    if (!isFooter) {
      e.preventDefault()
      e.stopPropagation()
    }

    const next = boops + 1
    setBoops(next)
    setIsBooping(false)
    requestAnimationFrame(() => setIsBooping(true))
    setBurstKey((k) => k + 1)

    const message =
      next === 5
        ? 'okay you win ★'
        : next === 10
          ? '10 boops! legend'
          : QUIPS[(next - 1) % QUIPS.length]
    setBubble(message)

    if (boopTimerRef.current) window.clearTimeout(boopTimerRef.current)
    boopTimerRef.current = window.setTimeout(() => setIsBooping(false), 520)

    if (timerRef.current) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setBubble(null), 2100)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (isFooter || e.pointerType !== 'mouse') return
    const rect = e.currentTarget.getBoundingClientRect()
    const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)
    const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)
    setTilt({ x: dx * 7, y: dy * 5 })
  }

  const handlePointerLeave = () => {
    setTilt({ x: 0, y: 0 })
  }

  const activeText = bubble || tooltip
  const showBubbleAlways = Boolean(bubble)

  if (isFooter) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          'group relative inline-flex shrink-0 select-none items-center justify-center',
          variantClasses[variant],
          className
        )}
      >
        <span className="mascot-float relative block w-full opacity-90 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6">
          <picture className="block w-full">
            <source srcSet="/mascot.webp?v=1" type="image/webp" />
            <img
              src="/mascot.png?v=1"
              alt=""
              width={280}
              height={256}
              loading="lazy"
              decoding="async"
              draggable={false}
              className="block h-auto w-full object-contain drop-shadow-[0_2px_6px_rgba(22,22,26,0.12)]"
            />
          </picture>
        </span>
      </span>
    )
  }

  return (
    <button
      type="button"
      onClick={triggerBoop}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label="Boop the mascot"
      className={cn(
        'group relative inline-flex shrink-0 select-none items-center justify-center rounded-2xl bg-transparent p-0 border-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        variantClasses[variant],
        className
      )}
    >
      {/* Ambient accent aura */}
      {showAura && (
        <span
          aria-hidden="true"
          className="mascot-aura pointer-events-none absolute inset-2 rounded-full bg-tangerine/20 blur-xl"
        />
      )}

      {/* Tactile spark burst on click */}
      {burstKey > 0 && !isFooter && (
        <span
          key={burstKey}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          {SPARK_COLORS.map((color, i) => {
            const angle = i * 90 + 35
            return (
              <span
                key={color}
                className="mascot-spark absolute h-2.5 w-2.5 rounded-full border-[1.5px] border-border"
                style={{
                  backgroundColor: color,
                  ['--spark-angle' as string]: `${angle}deg`,
                }}
              />
            )
          })}
        </span>
      )}

      {/* Tactile speech bubble */}
      {activeText && !isFooter && (
        <span
          role="status"
          aria-live="polite"
          className={cn(
            'pointer-events-none absolute -top-3 -right-2 z-20 whitespace-nowrap rounded-full border-[1.5px] border-border px-2.5 py-1',
            'font-mono text-[10px] font-bold tracking-wide shadow-[2px_2px_0_var(--shadow-color)]',
            'transition-all duration-200 ease-out',
            showBubbleAlways
              ? 'bg-lime text-[#16161A] opacity-100 -translate-y-1.5 scale-100 rotate-[-3deg]'
              : 'bg-card text-foreground opacity-0 translate-y-1 scale-95 group-hover:-translate-y-1 group-hover:opacity-100 group-hover:scale-100'
          )}
        >
          {activeText}
        </span>
      )}

      {/* Mascot body with float, hover tilt, and click boop spring */}
      <div
        className={cn(
          'relative w-full transition-transform duration-150 ease-out',
          !isBooping && 'mascot-float',
          isBooping && (boops === 5 || boops === 10 ? 'mascot-spin' : 'mascot-boop'),
          isFooter && 'opacity-90 group-hover:opacity-100'
        )}
        style={
          !isBooping && (tilt.x !== 0 || tilt.y !== 0)
            ? {
                transform: `translate3d(${tilt.x * 0.5}px, ${tilt.y * 0.5}px, 0) rotate(${tilt.x * 0.8}deg) scale(1.05)`,
              }
            : undefined
        }
      >
        <picture className="block w-full">
          <source srcSet="/mascot.webp?v=1" type="image/webp" />
          <img
            src="/mascot.png?v=1"
            alt=""
            width={280}
            height={256}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={priority ? 'low' : 'auto'}
            draggable={false}
            className={cn(
              'block h-auto w-full object-contain transition-[opacity,filter] duration-200',
              isFooter
                ? 'drop-shadow-[0_2px_6px_rgba(22,22,26,0.12)]'
                : 'drop-shadow-[0_6px_14px_rgba(22,22,26,0.12)] group-hover:drop-shadow-[0_10px_18px_rgba(22,22,26,0.16)]'
            )}
          />
        </picture>
      </div>
    </button>
  )
}
