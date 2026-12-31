import { actions, type Action } from '../src/activity.js'
import { increment } from '../server/counts.js'

function empty(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } })
}

// Only allow increments from our own app. Daily records stay private.
export default {
  async fetch(request: Request) {
    if (process.env.VERCEL_ENV !== 'production') return empty(404)
    if (request.method !== 'POST') return empty(405)
    const url = new URL(request.url)
    const site = request.headers.get('sec-fetch-site')
    if (request.headers.get('origin') !== url.origin || (site && site !== 'same-origin')) {
      return empty(403)
    }
    const action = request.headers.get('x-letter-action')
    if (!action || (action !== 'visit' && !Object.hasOwn(actions, action)) || url.search) return empty(400)
    // Some adapters expose a stream even for an empty POST.
    if (request.body && !(await request.body.getReader().read()).done) return empty(400)
    try {
      await increment(action as Action | 'visit')
      return empty(204)
    } catch {
      return empty(503)
    }
  },
}
