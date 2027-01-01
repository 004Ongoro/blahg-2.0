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

/**
 * Subtle, pure-CSS animated site mascot (zero client JS, zero CLS).
 * Uses a ~12 KB WebP primary asset with a ~19 KB quantized PNG fallback
 * to minimize browser overhead and Netlify free-tier bandwidth.
 */
export function Mascot({
  variant = 'hero',
  tooltip,
  className,
  priority = false,
}: MascotProps) {
  const showAura = variant !== 'footer'

  return (
    <div
      aria-hidden="true"
      className={cn(
        'group relative inline-flex shrink-0 select-none items-center justify-center',
        variantClasses[variant],
        className
      )}
    >
      {/* Subtle warm ambient glow tying the mascot's sparks into the site accent */}
      {showAura && (
        <span
          className="mascot-aura pointer-events-none absolute inset-2 rounded-full bg-accent/15 blur-xl dark:bg-accent/20"
        />
      )}

      {/* Optional tiny hover-only mono speech chip */}
      {tooltip && (
        <span
          className={cn(
            'pointer-events-none absolute -top-2 right-0 z-10 translate-y-1 rounded-full border border-border bg-card/95 px-2 py-0.5',
            'font-mono text-[10px] font-bold tracking-wider text-foreground shadow-sm backdrop-blur-sm',
            'opacity-0 transition-all duration-300 ease-out',
            'group-hover:-translate-y-1 group-hover:opacity-100'
          )}
        >
          <span className="text-accent">&gt;</span> {tooltip}
        </span>
      )}

      {/* Pure GPU-composited floating motion; pauses smoothly on hover */}
      <div
        className={cn(
          'mascot-float relative w-full transition-transform duration-300 ease-out',
          'group-hover:scale-[1.04] group-hover:-rotate-[1.5deg]',
          variant === 'footer' && 'opacity-85 group-hover:opacity-100'
        )}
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
              'block h-auto w-full object-contain transition-[opacity,filter] duration-300',
              variant === 'footer'
                ? 'opacity-90 drop-shadow-[0_2px_6px_rgba(15,23,42,0.08)] dark:brightness-[0.9] dark:drop-shadow-[0_2px_8px_rgba(0,0,0,0.4)]'
                : 'opacity-[0.94] drop-shadow-[0_6px_14px_rgba(15,23,42,0.08)] group-hover:opacity-100 dark:brightness-[0.9] dark:contrast-[1.03] dark:opacity-[0.88] dark:drop-shadow-[0_8px_18px_rgba(0,0,0,0.45)] dark:group-hover:opacity-100'
            )}
          />
        </picture>
      </div>
    </div>
  )
}
