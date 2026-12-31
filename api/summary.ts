import { readCounts, readVisitors } from '../server/counts.js'
import { publicMinimum } from '../src/activity.js'

// The public response includes just the numbers being displayed, never the daily report.
export default {
  async fetch(request: Request) {
    if (process.env.VERCEL_ENV !== 'production') return new Response(null, { status: 404 })
    if (request.method !== 'GET') return new Response(null, { status: 405 })
    if (new URL(request.url).search) return new Response(null, { status: 400 })
    try {
      let opened = 0
      let drawn = 0
      for (const day of (await readCounts()).values()) {
        opened += day.opened ?? 0
        drawn += day.drawn ?? 0
      }
      const totals = opened >= publicMinimum && drawn >= publicMinimum
        ? { opened, drawn }
        : { visitors: await readVisitors() }
      return Response.json(totals, {
        headers: { 'Cache-Control': 'public, max-age=0, s-maxage=60' },
      })
    } catch {
      return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } })
    }
  },
}
