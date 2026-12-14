'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'

interface Snowflake {
  x: number
  y: number
  radius: number
  speedY: number
  swayAmplitude: number
  swayFrequency: number
  phase: number
  opacity: number
}

function createSnowflake(width: number, height: number, randomY: boolean): Snowflake {
  // Depth factor gives smaller flakes slower fall & lower opacity for subtle parallax
  const depth = 0.35 + Math.random() * 0.65
  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -10 - Math.random() * 40,
    radius: 1.0 + depth * 1.6,
    speedY: 12 + depth * 22,
    swayAmplitude: 6 + depth * 14,
    swayFrequency: 0.35 + Math.random() * 0.5,
    phase: Math.random() * Math.PI * 2,
    opacity: 0.14 + depth * 0.32,
  }
}

function getFlakeCount(width: number): number {
  return Math.min(44, Math.max(18, Math.floor(width / 36)))
}

/**
 * Subtle seasonal snowfall overlay that adapts to light/dark themes,
 * pauses in background tabs, and respects reduced-motion preferences.
 */
export function FestiveSnow() {
  const pathname = usePathname()
  const { resolvedTheme } = useTheme()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const isDarkRef = useRef(false)
  const [mounted, setMounted] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  const isAdmin = pathname?.startsWith('/admin') ?? false

  useEffect(() => {
    setMounted(true)

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mediaQuery.matches)

    const onChange = (event: MediaQueryListEvent) => {
      setReducedMotion(event.matches)
    }

    mediaQuery.addEventListener('change', onChange)
    return () => mediaQuery.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    isDarkRef.current =
      resolvedTheme === 'dark' ||
      (resolvedTheme === undefined && document.documentElement.classList.contains('dark'))
  }, [resolvedTheme])

  useEffect(() => {
    if (!mounted || reducedMotion || isAdmin) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = window.innerWidth
    let height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    let flakes: Snowflake[] = []
    let animationFrameId = 0
    let lastTimestamp = 0
    let elapsed = 0

    const resizeCanvas = () => {
      const prevWidth = width || window.innerWidth
      const prevHeight = height || window.innerHeight
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)

      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const targetCount = getFlakeCount(width)
      if (flakes.length === 0) {
        flakes = Array.from({ length: targetCount }, () =>
          createSnowflake(width, height, true)
        )
        return
      }

      const scaleX = width / prevWidth
      const scaleY = height / prevHeight
      flakes.forEach((flake) => {
        flake.x *= scaleX
        flake.y *= scaleY
      })

      if (flakes.length < targetCount) {
        for (let i = flakes.length; i < targetCount; i++) {
          flakes.push(createSnowflake(width, height, true))
        }
      } else if (flakes.length > targetCount) {
        flakes.length = targetCount
      }
    }

    const renderFrame = (timestamp: number) => {
      if (document.hidden) {
        lastTimestamp = 0
        return
      }

      if (lastTimestamp === 0) {
        lastTimestamp = timestamp
      }

      const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05)
      lastTimestamp = timestamp
      elapsed += dt

      ctx.clearRect(0, 0, width, height)

      // Cool slate-blue flakes read softly on warm cream; crisp ice-white on dark slate
      const rgb = isDarkRef.current ? '241, 245, 249' : '120, 149, 184'

      for (const flake of flakes) {
        flake.y += flake.speedY * dt
        const driftX = Math.sin(elapsed * flake.swayFrequency + flake.phase) * flake.swayAmplitude

        if (flake.y - flake.radius > height) {
          Object.assign(flake, createSnowflake(width, height, false))
        }

        const drawX = (((flake.x + driftX) % width) + width) % width

        ctx.beginPath()
        ctx.arc(drawX, flake.y, flake.radius, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(${rgb}, ${flake.opacity})`
        ctx.fill()
      }

      animationFrameId = window.requestAnimationFrame(renderFrame)
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(animationFrameId)
        lastTimestamp = 0
      } else {
        lastTimestamp = 0
        animationFrameId = window.requestAnimationFrame(renderFrame)
      }
    }

    resizeCanvas()
    if (!document.hidden) {
      animationFrameId = window.requestAnimationFrame(renderFrame)
    }

    window.addEventListener('resize', resizeCanvas)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      window.cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', resizeCanvas)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [mounted, reducedMotion, isAdmin])

  if (!mounted || reducedMotion || isAdmin) {
    return null
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 h-full w-full"
    />
  )
}
