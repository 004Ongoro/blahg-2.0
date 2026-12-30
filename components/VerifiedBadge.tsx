import { useId } from 'react'
import { cn } from '@/lib/utils'

interface VerifiedBadgeProps {
  size?: 'xs' | 'sm' | 'md'
  showTooltip?: boolean
  tooltipText?: string
  tooltipSide?: 'top' | 'bottom'
  tooltipAlign?: 'center' | 'start'
  className?: string
}

const SIZE_MAP = {
  xs: 'h-3.5 w-3.5',
  sm: 'h-4 w-4',
  md: 'h-[19px] w-[19px]',
} as const

/**
 * Cute scalloped rosette verified seal for platform admin (George Ongoro).
 */
export function VerifiedBadge({
  size = 'sm',
  showTooltip = true,
  tooltipText = 'Verified · Platform Admin',
  tooltipSide = 'top',
  tooltipAlign = 'center',
  className,
}: VerifiedBadgeProps) {
  const rawId = useId()
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '')
  const sealGradId = `verified-seal-${uid}`
  const sheenGradId = `verified-sheen-${uid}`
  const glowId = `verified-glow-${uid}`

  const tooltipPositionClass =
    tooltipSide === 'bottom' ? 'top-full mt-1.5' : 'bottom-full mb-1.5'
  const tooltipAlignClass =
    tooltipAlign === 'start' ? 'left-0' : 'left-1/2 -translate-x-1/2'

  return (
    <span
      className={cn(
        'group/verified relative inline-flex shrink-0 items-center justify-center align-middle select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60 rounded-full',
        className
      )}
      role="img"
      aria-label="Verified platform admin: George Ongoro"
      tabIndex={showTooltip ? 0 : undefined}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(
          SIZE_MAP[size],
          'overflow-visible transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/verified:scale-115 group-hover/verified:-rotate-6 group-focus-visible/verified:scale-115 group-focus-visible/verified:-rotate-6',
          'drop-shadow-[0_1px_2px_rgba(234,88,12,0.32)] dark:drop-shadow-[0_1px_4px_rgba(251,146,60,0.42)]'
        )}
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id={sealGradId}
            x1="3"
            y1="2"
            x2="21"
            y2="22"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FCD34D" />
            <stop offset="48%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>

          <radialGradient
            id={sheenGradId}
            cx="32%"
            cy="24%"
            r="68%"
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
            <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>

          <linearGradient
            id={glowId}
            x1="6"
            y1="4"
            x2="18"
            y2="20"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#FDE68A" stopOpacity="0.18" />
          </linearGradient>
        </defs>

        {/* Puffy 8-lobe scalloped rosette seal */}
        <path
          d="M 8.36 3.21 A 4.10 4.10 0 0 1 15.64 3.21 A 4.10 4.10 0 0 1 20.79 8.36 A 4.10 4.10 0 0 1 20.79 15.64 A 4.10 4.10 0 0 1 15.64 20.79 A 4.10 4.10 0 0 1 8.36 20.79 A 4.10 4.10 0 0 1 3.21 15.64 A 4.10 4.10 0 0 1 3.21 8.36 A 4.10 4.10 0 0 1 8.36 3.21 Z"
          fill={`url(#${sealGradId})`}
          stroke="#FFF7ED"
          strokeWidth="0.65"
          strokeLinejoin="round"
        />

        {/* Soft candy-like top sheen */}
        <path
          d="M 8.36 3.21 A 4.10 4.10 0 0 1 15.64 3.21 A 4.10 4.10 0 0 1 20.79 8.36 A 4.10 4.10 0 0 1 20.79 15.64 A 4.10 4.10 0 0 1 15.64 20.79 A 4.10 4.10 0 0 1 8.36 20.79 A 4.10 4.10 0 0 1 3.21 15.64 A 4.10 4.10 0 0 1 3.21 8.36 A 4.10 4.10 0 0 1 8.36 3.21 Z"
          fill={`url(#${sheenGradId})`}
        />

        {/* Delicate inner pin ring */}
        <circle
          cx="12"
          cy="12"
          r="7.1"
          stroke={`url(#${glowId})`}
          strokeWidth="0.85"
          fill="none"
        />

        {/* Rounded cute checkmark */}
        <path
          d="M 8.15 12.25 L 10.7 14.85 L 16.05 9.25"
          stroke="#FFFDF9"
          strokeWidth="2.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Playful twinkle sparkle on top-right that glints on hover */}
        <path
          d="M 20.4 1.6 L 20.95 3.1 L 22.45 3.65 L 20.95 4.2 L 20.4 5.7 L 19.85 4.2 L 18.35 3.65 L 19.85 3.1 Z"
          fill="#FBBF24"
          className="[transform-box:fill-box] origin-center scale-75 opacity-85 transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/verified:scale-125 group-hover/verified:opacity-100 group-hover/verified:rotate-12"
        />
      </svg>

      {showTooltip && (
        <span
          role="tooltip"
          className={cn(
            'pointer-events-none absolute z-30 whitespace-nowrap rounded-full border border-amber-500/30 bg-popover/95 px-2.5 py-1 text-[10px] font-mono font-bold normal-case tracking-tight text-popover-foreground shadow-md backdrop-blur-xs',
            'opacity-0 scale-95 transition-all duration-200 ease-out group-hover/verified:opacity-100 group-hover/verified:scale-100 group-focus-visible/verified:opacity-100 group-focus-visible/verified:scale-100',
            tooltipPositionClass,
            tooltipAlignClass
          )}
        >
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-br from-amber-400 to-orange-500" />
            {tooltipText}
          </span>
        </span>
      )}
    </span>
  )
}

interface VerifiedAuthorPillProps {
  name?: string
  tooltipSide?: 'top' | 'bottom'
  tooltipAlign?: 'center' | 'start'
  className?: string
}

/**
 * Compact verified author pill matching PostCard metadata badges.
 */
export function VerifiedAuthorPill({
  name = 'George Ongoro',
  tooltipSide = 'bottom',
  tooltipAlign = 'start',
  className,
}: VerifiedAuthorPillProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-gradient-to-r from-amber-500/12 to-orange-500/10 pl-1 pr-2.5 py-0.5 text-[11px] font-mono font-bold normal-case tracking-normal text-foreground/90 transition-colors hover:border-amber-500/45 hover:from-amber-500/18 hover:to-orange-500/15',
        className
      )}
      title={`Verified platform admin: ${name}`}
    >
      <VerifiedBadge
        size="xs"
        tooltipSide={tooltipSide}
        tooltipAlign={tooltipAlign}
      />
      <span>{name}</span>
    </span>
  )
}
