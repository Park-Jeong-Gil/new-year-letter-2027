import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { type PublicCounts, validCounts } from './activity'
import { countAction, recordFirstVisit } from './analytics'

const production = import.meta.env.PROD && import.meta.env.VITE_VERCEL_ENV === 'production'
const numbers = new Intl.NumberFormat('ko-KR')

function Count({ value, unit }: { value: number; unit: string }) {
  return <strong><span>{numbers.format(value)}</span>{unit}</strong>
}

export function CommunityCounts({ active }: { active: boolean }) {
  const [totals, setTotals] = useState<PublicCounts>()
  const row = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!production) return
    // Include arrivals via shared letters, even when the editor is never opened.
    const visit = () => {
      if (document.hidden) return
      document.removeEventListener('visibilitychange', visit)
      void recordFirstVisit(() => countAction('visit'))
    }
    document.addEventListener('visibilitychange', visit)
    visit()
    return () => document.removeEventListener('visibilitychange', visit)
  }, [])

  useEffect(() => {
    if (!production || !active) return
    let request: AbortController | undefined
    const refresh = async () => {
      if (document.hidden || request) return
      const controller = new AbortController()
      request = controller
      const timeout = window.setTimeout(() => controller.abort(), 8000)
      try {
        const response = await fetch('/api/summary', {
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          signal: controller.signal,
        })
        if (!response.ok) return
        const next: unknown = await response.json()
        if (!controller.signal.aborted && validCounts(next)) setTotals(next)
      } catch {
        // Keep the last verified figures if a refresh fails.
      } finally {
        clearTimeout(timeout)
        request = undefined
      }
    }
    void refresh()
    const timer = window.setInterval(refresh, 60_000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      request?.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [active])

  // Measure the actual type at this width. Both labels should stay on the
  // same baseline even when just one of the numbers gains another digit.
  useLayoutEffect(() => {
    const el = row.current
    if (!el || !totals || 'visitors' in totals) return
    let width = -1
    const fit = () => {
      if (width === el.clientWidth) return
      width = el.clientWidth
      el.removeAttribute('data-stacked')
      el.toggleAttribute('data-stacked', el.scrollWidth > width)
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(el)
    return () => {
      observer.disconnect()
      el.removeAttribute('data-stacked')
    }
  }, [totals])

  if (!totals) return null
  return (
    <aside ref={row} className="community-counts" aria-label="새해 인사 누적 기록">
      {'visitors' in totals ? (
        <p>지금까지 <Count value={totals.visitors} unit="명" />이 새해 인사를 나누러 다녀갔어요.</p>
      ) : (
        <>
          <p className="total">
            <span>까치가 전한 연하장</span> <Count value={totals.opened} unit="장" />
          </p>
          <svg viewBox="-14 -14 28 28" fill="currentColor" aria-hidden="true">
            {[0, 72, 144, 216, 288].map((angle) => (
              <ellipse key={angle} transform={`rotate(${angle})`} cy="-7.5" rx="4.2" ry="5.5" />
            ))}
            <circle r="2" />
          </svg>
          <p className="total">
            <span>열어 본 복주머니</span> <Count value={totals.drawn} unit="개" />
          </p>
        </>
      )}
    </aside>
  )
}
