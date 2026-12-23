import dns from 'node:dns/promises'
import fs from 'node:fs/promises'
import net from 'node:net'
import path from 'node:path'

const MAX_IMAGE_BYTES = 10 * 1024 * 1024 // 10 MB safety limit
const FETCH_TIMEOUT_MS = 8000
const MAX_REDIRECTS = 3
const MIN_WATERMARK_WIDTH = 180
const MIN_WATERMARK_HEIGHT = 100

type SharpConstructor = typeof import('sharp')

let cachedBadgeBuffer: Buffer | null = null
let sharpLoaderPromise: Promise<SharpConstructor | null> | null = null
let warnedNoSharp = false

async function getSharp(): Promise<SharpConstructor | null> {
  if (!sharpLoaderPromise) {
    sharpLoaderPromise = import('sharp')
      .then((mod) => {
        const candidate = (mod as unknown as { default?: SharpConstructor }).default ?? mod
        return candidate as SharpConstructor
      })
      .catch((err) => {
        if (!warnedNoSharp) {
          warnedNoSharp = true
          console.warn(
            '[watermark] sharp runtime unavailable in this environment; serving original image bytes:',
            err instanceof Error ? err.message : String(err)
          )
        }
        return null
      })
  }
  return sharpLoaderPromise
}

async function getWatermarkBadge(): Promise<Buffer> {
  if (cachedBadgeBuffer) return cachedBadgeBuffer
  const badgePath = path.join(process.cwd(), 'public', 'watermark-badge.png')
  cachedBadgeBuffer = await fs.readFile(badgePath)
  return cachedBadgeBuffer
}

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number)
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true
  }
  const [a, b] = parts
  if (a === 0 || a === 10 || a === 127) return true
  if (a === 100 && b >= 64 && b <= 127) return true // CGNAT
  if (a === 169 && b === 254) return true // Link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true // RFC1918
  if (a === 192 && b === 168) return true // RFC1918
  if (a === 192 && b === 0) return true // TEST-NET / IETF
  if (a === 198 && (b === 18 || b === 19)) return true // Benchmarking
  if (a >= 224) return true // Multicast / reserved
  return false
}

function expandIpv6MappedIpv4(ip: string): string | null {
  const lower = ip.toLowerCase()
  const idx = lower.lastIndexOf(':')
  if (idx === -1) return null

  const tail = lower.slice(idx + 1)
  if (net.isIP(tail) === 4) {
    return tail
  }

  // Handle hex-normalized IPv4-mapped IPv6 like "::ffff:7f00:1"
  const parts = lower.split('::')
  if (parts.length > 2) return null
  const left = parts[0] ? parts[0].split(':') : []
  const right = parts[1] ? parts[1].split(':') : []
  const missing = 8 - (left.length + right.length)
  if (missing < 0) return null
  const full = [...left, ...Array(missing).fill('0'), ...right]
  if (full.length !== 8) return null

  const prefixZero = full.slice(0, 5).every((g) => parseInt(g, 16) === 0)
  const fifth = parseInt(full[5], 16)
  if (prefixZero && fifth === 0xffff) {
    const hi = parseInt(full[6], 16)
    const lo = parseInt(full[7], 16)
    if (Number.isNaN(hi) || Number.isNaN(lo)) return null
    return `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`
  }

  return null
}

function isPrivateIp(ip: string): boolean {
  const family = net.isIP(ip)
  if (family === 4) return isPrivateIpv4(ip)
  if (family === 6) {
    const normalized = ip.toLowerCase()
    if (normalized === '::' || normalized === '::1') return true
    const mappedIpv4 = expandIpv6MappedIpv4(normalized)
    if (mappedIpv4) return isPrivateIpv4(mappedIpv4)
    if (/^(fc|fd)/.test(normalized)) return true // Unique local fc00::/7
    if (/^fe[89ab]/.test(normalized)) return true // Link-local fe80::/10
    if (normalized.startsWith('ff')) return true // Multicast
    return false
  }
  return true
}

export async function assertSafeExternalUrl(rawUrl: string): Promise<URL> {
  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    throw new Error('Invalid image URL')
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Unsupported URL protocol')
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    throw new Error('Disallowed host')
  }

  if (net.isIP(host)) {
    if (isPrivateIp(host)) {
      throw new Error('Disallowed private IP address')
    }
    return parsed
  }

  const addresses = await dns.lookup(host, { all: true })
  if (!addresses.length || addresses.some((entry) => isPrivateIp(entry.address))) {
    throw new Error('Host resolves to a disallowed IP address')
  }

  return parsed
}

async function readResponseWithLimit(response: Response, maxBytes: number): Promise<Buffer> {
  const contentLength = response.headers.get('content-length')
  if (contentLength && Number(contentLength) > maxBytes) {
    throw new Error('Image exceeds maximum allowed size')
  }

  if (!response.body) {
    const ab = await response.arrayBuffer()
    if (ab.byteLength > maxBytes) throw new Error('Image exceeds maximum allowed size')
    return Buffer.from(ab)
  }

  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if (!value) continue
    total += value.byteLength
    if (total > maxBytes) {
      await reader.cancel()
      throw new Error('Image exceeds maximum allowed size')
    }
    chunks.push(value)
  }

  return Buffer.concat(chunks, total)
}

export interface LoadedImage {
  buffer: Buffer
  contentType: string
  filename: string
}

function sanitizeFilename(rawPath: string, fallbackExt: string): string {
  const base = path.basename(rawPath.split('?')[0].split('#')[0] || 'image')
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_')
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    return `image.${fallbackExt}`
  }
  return cleaned.length > 100 ? `${cleaned.slice(0, 88)}.${fallbackExt}` : cleaned
}

function guessContentType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase()
  switch (ext) {
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg'
    case '.png':
      return 'image/png'
    case '.webp':
      return 'image/webp'
    case '.avif':
      return 'image/avif'
    case '.gif':
      return 'image/gif'
    case '.svg':
      return 'image/svg+xml'
    default:
      return 'application/octet-stream'
  }
}

export async function loadSourceImage(src: string): Promise<LoadedImage> {
  if (src.startsWith('/')) {
    const publicDir = path.resolve(process.cwd(), 'public')
    const decodedPath = decodeURIComponent(src.split('?')[0].split('#')[0])
    const resolved = path.resolve(publicDir, '.' + decodedPath)

    if (!resolved.startsWith(publicDir + path.sep)) {
      throw new Error('Invalid local image path')
    }

    const stat = await fs.stat(resolved)
    if (!stat.isFile()) throw new Error('Image file not found')
    if (stat.size > MAX_IMAGE_BYTES) throw new Error('Image exceeds maximum allowed size')

    const buffer = await fs.readFile(resolved)
    const contentType = guessContentType(resolved)
    if (!contentType.startsWith('image/')) {
      throw new Error('Unsupported local file type')
    }

    return {
      buffer,
      contentType,
      filename: sanitizeFilename(decodedPath, 'png'),
    }
  }

  let currentUrl = src
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const safeUrl = await assertSafeExternalUrl(currentUrl)
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)

    let response: Response
    try {
      response = await fetch(safeUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          Accept: 'image/avif,image/webp,image/png,image/jpeg,image/gif,image/*;q=0.8',
          'User-Agent': 'BlahgWatermarkBot/1.0 (+https://code.geohack.top)',
        },
      })
    } finally {
      clearTimeout(timer)
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location')
      if (!location || hop === MAX_REDIRECTS) {
        throw new Error('Too many redirects fetching image')
      }
      currentUrl = new URL(location, safeUrl).toString()
      continue
    }

    if (!response.ok) {
      throw new Error(`Upstream image fetch failed with status ${response.status}`)
    }

    const rawType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
    const contentType = rawType.startsWith('image/') ? rawType : guessContentType(safeUrl.pathname)
    if (!contentType.startsWith('image/')) {
      throw new Error('Upstream resource is not an image')
    }

    const buffer = await readResponseWithLimit(response, MAX_IMAGE_BYTES)
    return {
      buffer,
      contentType,
      filename: sanitizeFilename(safeUrl.pathname, contentType.split('/')[1] || 'png'),
    }
  }

  throw new Error('Failed to fetch image')
}

export type WatermarkStatus =
  | 'applied'
  | 'skipped-svg'
  | 'skipped-animated'
  | 'skipped-small'
  | 'unavailable'

export interface WatermarkResult {
  buffer: Buffer
  contentType: string
  filename: string
  status: WatermarkStatus
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val))
}

function replaceExtension(filename: string, ext: string): string {
  const withoutExt = filename.replace(/\.[^.]+$/, '')
  return `${withoutExt || 'image'}.${ext}`
}

/**
 * Composites the subtle branded watermark pill onto the bottom-right corner of the image.
 * Preserves orientation, skips SVGs/animated GIFs/tiny icons, and falls back gracefully
 * if the sharp native binary is unavailable in local dev (e.g. android-arm64).
 */
export async function applyWatermark(loaded: LoadedImage): Promise<WatermarkResult> {
  if (loaded.contentType === 'image/svg+xml') {
    return { ...loaded, status: 'skipped-svg' }
  }

  const sharp = await getSharp()
  if (!sharp) {
    return { ...loaded, status: 'unavailable' }
  }

  const metadata = await sharp(loaded.buffer, { failOn: 'none' }).metadata()
  if (metadata.pages && metadata.pages > 1) {
    return { ...loaded, status: 'skipped-animated' }
  }

  // Account for EXIF orientation (5-8 swap width & height after auto-rotate)
  const rawW = metadata.width || 0
  const rawH = metadata.height || 0
  const rotates90 = typeof metadata.orientation === 'number' && metadata.orientation >= 5 && metadata.orientation <= 8
  const effectiveW = rotates90 ? rawH : rawW
  const effectiveH = rotates90 ? rawW : rawH

  if (effectiveW < MIN_WATERMARK_WIDTH || effectiveH < MIN_WATERMARK_HEIGHT) {
    return { ...loaded, status: 'skipped-small' }
  }

  const margin = Math.round(clamp(Math.min(effectiveW, effectiveH) * 0.032, 10, 44))
  const maxBadgeW = Math.max(88, effectiveW - margin * 2)
  const maxBadgeH = Math.max(18, Math.round(effectiveH * 0.14))
  const targetBadgeW = Math.round(clamp(effectiveW * 0.22, 118, 290))

  const badgeSource = await getWatermarkBadge()
  const resizedBadge = await sharp(badgeSource)
    .resize({
      width: Math.min(targetBadgeW, maxBadgeW),
      height: maxBadgeH,
      fit: 'inside',
    })
    .png()
    .toBuffer({ resolveWithObject: true })

  const left = Math.max(0, effectiveW - resizedBadge.info.width - margin)
  const top = Math.max(0, effectiveH - resizedBadge.info.height - margin)

  const pipeline = sharp(loaded.buffer, { failOn: 'none' })
    .rotate()
    .composite([
      {
        input: resizedBadge.data,
        left,
        top,
      },
    ])

  switch (metadata.format) {
    case 'jpeg':
      return {
        buffer: await pipeline.jpeg({ quality: 88, mozjpeg: true }).toBuffer(),
        contentType: 'image/jpeg',
        filename: replaceExtension(loaded.filename, 'jpg'),
        status: 'applied',
      }
    case 'png':
      return {
        buffer: await pipeline.png({ compressionLevel: 8 }).toBuffer(),
        contentType: 'image/png',
        filename: replaceExtension(loaded.filename, 'png'),
        status: 'applied',
      }
    case 'avif':
      return {
        buffer: await pipeline.avif({ quality: 80 }).toBuffer(),
        contentType: 'image/avif',
        filename: replaceExtension(loaded.filename, 'avif'),
        status: 'applied',
      }
    case 'webp':
    default:
      return {
        buffer: await pipeline.webp({ quality: 86 }).toBuffer(),
        contentType: 'image/webp',
        filename: replaceExtension(loaded.filename, 'webp'),
        status: 'applied',
      }
  }
}
