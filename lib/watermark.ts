import crypto from 'node:crypto'
import { getBaseUrl } from '@/lib/utils'

const WATERMARK_ENDPOINT = '/api/watermark'

// External hosts serving non-article assets (video thumbnails, badges, favicons, avatars)
const EXCLUDED_HOSTS = [
  'i.ytimg.com',
  'img.youtube.com',
  'img.shields.io',
  'badgen.net',
  'badge.fury.io',
  'avatars.githubusercontent.com',
  'icons.duckduckgo.com',
]

const EXCLUDED_PATH_PREFIXES = [
  '/api/watermark',
  '/api/og',
  '/opengraph-image',
  '/watermark-badge.png',
  '/ongoro-badge.svg',
  '/logo.png',
]

function getWatermarkSecret(): string {
  return (
    process.env.WATERMARK_SECRET ||
    process.env.JWT_SECRET ||
    'fallback-secret-key-change-in-production'
  )
}

/**
 * Generates a compact HMAC-SHA256 signature for a watermark target URL.
 * Prevents /api/watermark from being abused as an open image proxy / SSRF vector.
 */
export function signWatermarkUrl(src: string): string {
  return crypto
    .createHmac('sha256', getWatermarkSecret())
    .update(src)
    .digest('hex')
    .slice(0, 24)
}

/**
 * Constant-time signature verification for /api/watermark requests.
 */
export function verifyWatermarkSignature(src: string, signature: string | null): boolean {
  if (!signature || !/^[a-f0-9]{24}$/i.test(signature)) {
    return false
  }
  const expected = signWatermarkUrl(src)
  const actualBuf = Buffer.from(signature.toLowerCase(), 'utf8')
  const expectedBuf = Buffer.from(expected.toLowerCase(), 'utf8')
  if (actualBuf.length !== expectedBuf.length) {
    return false
  }
  return crypto.timingSafeEqual(actualBuf, expectedBuf)
}

/**
 * Normalizes supported image URLs before signing/checking.
 */
export function normalizeImageUrl(rawSrc: string): string {
  const trimmed = rawSrc.trim()
  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`
  }
  return trimmed
}

/**
 * Determines whether an image URL should be routed through the watermark endpoint.
 * Skips SVGs, data/blob URIs, already-watermarked URLs, YouTube thumbnails, badges, and favicons.
 */
export function shouldWatermarkUrl(rawSrc: string): boolean {
  if (!rawSrc) return false
  const src = normalizeImageUrl(rawSrc)

  if (
    src.startsWith('data:') ||
    src.startsWith('blob:') ||
    src.startsWith('#')
  ) {
    return false
  }

  // Extract pathname without query/hash for extension and path checks
  let pathname = src
  if (src.startsWith('http://') || src.startsWith('https://')) {
    try {
      const parsed = new URL(src)
      const host = parsed.hostname.toLowerCase()
      pathname = parsed.pathname.toLowerCase()

      if (EXCLUDED_HOSTS.includes(host)) return false
      if (host === 'www.google.com' && pathname.startsWith('/s2/favicons')) return false
      if (pathname.startsWith('/api/watermark') || pathname.startsWith('/api/og')) return false
      if (pathname.endsWith('/opengraph-image')) return false
      if (pathname.endsWith('.svg')) return false
      return true
    } catch {
      return false
    }
  }

  // Local relative URL (must start with '/')
  if (!src.startsWith('/')) return false

  const cleanPath = src.split('?')[0].split('#')[0].toLowerCase()
  if (EXCLUDED_PATH_PREFIXES.some((prefix) => cleanPath === prefix || cleanPath.startsWith(prefix + '/'))) {
    return false
  }
  if (cleanPath.endsWith('/opengraph-image') || cleanPath.endsWith('.svg')) {
    return false
  }

  return true
}

/**
 * Converts a blog image URL into a signed /api/watermark URL so both viewing and
 * downloading serve the image with the subtle branded watermark baked into its pixels.
 */
export function getWatermarkedImageUrl(
  rawSrc: string,
  options?: { absolute?: boolean }
): string {
  const src = normalizeImageUrl(rawSrc)
  if (!shouldWatermarkUrl(src)) {
    return rawSrc
  }

  const sig = signWatermarkUrl(src)
  const relative = `${WATERMARK_ENDPOINT}?url=${encodeURIComponent(src)}&sig=${sig}`
  if (options?.absolute) {
    return `${getBaseUrl().replace(/\/$/, '')}${relative}`
  }
  return relative
}

function decodeHtmlAttr(value: string): string {
  return value.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
}

function escapeHtmlAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
}

/**
 * Rewrites <img src="..."> attributes inside an HTML string to signed watermark URLs.
 * Respects data-no-watermark attributes and skips non-blog assets.
 */
export function watermarkHtmlImages(
  html: string,
  options?: { absolute?: boolean }
): string {
  if (!html) return html

  return html.replace(/<img\s+([^>]*?)>/gi, (match, attrs: string) => {
    if (/data-no-watermark/i.test(attrs)) return match

    const srcMatch = attrs.match(/\bsrc="([^"]*)"/i)
    if (!srcMatch) return match

    const originalSrc = decodeHtmlAttr(srcMatch[1])
    if (!shouldWatermarkUrl(originalSrc)) return match

    const watermarkedSrc = getWatermarkedImageUrl(originalSrc, options)
    return match.replace(srcMatch[0], `src="${escapeHtmlAttr(watermarkedSrc)}"`)
  })
}
