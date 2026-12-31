import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { lifetimeSeconds, requestDownload } from './download'

type Download = { href: string; until: number }
type Status = 'idle' | 'pending' | 'failed' | Download

// Only Android Kakao calls start, and only on an explicit save. Opening the
// preview or changing the privacy checkbox must never upload an image.
export function useImageDownload() {
  const [status, setStatus] = useState<Status>('idle')
  const controller = useRef<AbortController | null>(null)
  const anchor = useRef<HTMLAnchorElement>(null)
  const download = typeof status === 'object' ? status : null

  useLayoutEffect(() => () => {
    controller.current?.abort()
    controller.current = null
  }, [])

  useEffect(() => {
    if (!download) return
    // Use an ordinary HTTPS anchor. If the webview suppresses the automatic
    // click after a slow upload, the same anchor stays available for a tap.
    const timer = window.setTimeout(() => setStatus('idle'), download.until - Date.now())
    if (Date.now() < download.until) anchor.current?.click()
    return () => window.clearTimeout(timer)
  }, [download])

  async function start(png: Blob | string, busy?: (value: boolean) => void) {
    if (controller.current) return
    const request = new AbortController()
    controller.current = request
    const timer = window.setTimeout(() => request.abort(), 18000)
    const until = Date.now() + (lifetimeSeconds - 5) * 1000
    setStatus('pending')
    busy?.(true)
    try {
      // Older canvases can provide only a data URL for the fortune.
      if (typeof png === 'string' && !png.startsWith('data:image/png;base64,')) throw new Error()
      const blob = typeof png === 'string' ? await (await fetch(png)).blob() : png
      const href = await requestDownload(blob, request.signal)
      if (!request.signal.aborted && Date.now() < until) setStatus({ href, until })
      else if (controller.current === request) setStatus('failed')
    } catch {
      if (controller.current === request) setStatus('failed')
    } finally {
      window.clearTimeout(timer)
      if (controller.current === request) {
        controller.current = null
        busy?.(false)
      }
    }
  }
  return { status, download, anchor, start }
}
