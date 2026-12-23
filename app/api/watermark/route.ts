import { verifyWatermarkSignature, shouldWatermarkUrl, normalizeImageUrl } from '@/lib/watermark'
import { loadSourceImage, applyWatermark } from '@/lib/watermark-server'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const rawUrl = searchParams.get('url')
    const signature = searchParams.get('sig')

    if (!rawUrl) {
      return new Response('Missing url parameter', { status: 400 })
    }

    const src = normalizeImageUrl(rawUrl)

    if (!verifyWatermarkSignature(src, signature)) {
      return new Response('Invalid signature', { status: 403 })
    }

    if (!shouldWatermarkUrl(src)) {
      return new Response('URL not eligible for watermarking', { status: 400 })
    }

    const loaded = await loadSourceImage(src)
    const result = await applyWatermark(loaded)

    const headers = new Headers({
      'Content-Type': result.contentType,
      'Content-Disposition': `inline; filename="${result.filename}"`,
      'X-Content-Type-Options': 'nosniff',
      'X-Watermark-Status': result.status,
      'Netlify-Vary': 'query',
      'Vary': 'Accept-Encoding, query',
    })

    if (result.contentType === 'image/svg+xml') {
      headers.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'")
    }

    if (result.status === 'unavailable') {
      headers.set('Cache-Control', 'public, max-age=60')
    } else {
      headers.set('Cache-Control', 'public, max-age=31536000, immutable')
      headers.set('CDN-Cache-Control', 'public, s-maxage=31536000')
    }

    return new Response(new Uint8Array(result.buffer), {
      status: 200,
      headers,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to process image'
    const isClientError =
      message.includes('Invalid') ||
      message.includes('Disallowed') ||
      message.includes('Unsupported') ||
      message.includes('not an image')

    console.error('[api/watermark]', message)
    return new Response(message, { status: isClientError ? 400 : 502 })
  }
}
