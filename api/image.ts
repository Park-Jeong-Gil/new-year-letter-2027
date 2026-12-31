import { filePattern, maxPngBytes } from '../src/download.js'
import { isKakaoTalk } from '../src/kakaoShare.js'
import { isPrintPng } from '../server/printPng.js'
import { loadImage, storeImage } from '../server/temporaryImages.js'

const headers = {
  'Cache-Control': 'private, no-store, max-age=0',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
}
const empty = (status: number) => new Response(null, { status, headers })

export default {
  async fetch(request: Request) {
    if (process.env.VERCEL_ENV !== 'production') return empty(404)
    const url = new URL(request.url)
    try {
      if (request.method === 'POST') {
        const h = request.headers
        const ua = h.get('user-agent') ?? ''
        const site = h.get('sec-fetch-site')
        if (h.get('origin') !== url.origin || (site && site !== 'same-origin') ||
            !isKakaoTalk(ua) || !/Android/i.test(ua)) return empty(403)
        if (url.search || h.get('content-type') !== 'image/png' || h.has('content-encoding')) return empty(400)
        if (Number(h.get('content-length')) > maxPngBytes) return empty(413)
        const png = Buffer.from(await request.arrayBuffer())
        if (png.length > maxPngBytes) return empty(413)
        if (!isPrintPng(png)) return empty(400)
        const file = await storeImage(png)
        if (!file) return empty(429)
        return Response.json({ file }, { status: 201, headers })
      }

      // The Android download manager can probe with HEAD, retry with GET,
      // and send a different user agent without webview cookies or origin.
      if (request.method !== 'GET' && request.method !== 'HEAD') return empty(405)
      const file = url.searchParams.get('file')
      if (!file || !filePattern.test(file) || url.search !== '?file=' + file) return empty(404)
      const image = await loadImage(file, request.method === 'HEAD')
      if (!image) return empty(404)
      if (image === 'limited') return empty(429)
      return new Response(image.body, {
        headers: {
          ...headers,
          'Content-Type': 'image/png',
          'Content-Disposition': 'attachment; filename="2027-new-year.png"',
          'Content-Length': String(image.length),
        },
      })
    } catch {
      return empty(503)
    }
  },
}
