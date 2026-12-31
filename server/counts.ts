import { actions, type Action } from '../src/activity.js'

const key = 'new-year:2027:daily'
// Initialized once from the production Web Analytics total at cutover.
// Keep the historical visit count separate from measured letter/pouch events.
const visitorKey = 'new-year:2027:visitors'
export function koreaDay(time: number) {
  return new Date(time + 9 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

// Only the server and the owner's local report import this module.
async function command(args: (string | number)[], token: string | undefined) {
  const url = process.env.KV_REST_API_URL
  if (!url || !token) throw new Error('Missing Upstash settings')
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(4000),
  })
  if (!response.ok) throw new Error('Upstash request failed')
  const data = await response.json()
  if (data.error) throw new Error('Upstash command failed')
  return data.result as unknown
}

export async function increment(action: Action | 'visit') {
  const field = koreaDay(Date.now()) + ':' + action
  const count = await command(
    action === 'visit' ? ['INCR', visitorKey] : ['HINCRBY', key, field, 1],
    process.env.KV_REST_API_TOKEN,
  )
  if (!Number.isSafeInteger(count)) throw new Error('Invalid count')
}

export async function readVisitors() {
  const visitors = Number(await command(['GET', visitorKey], process.env.KV_REST_API_READ_ONLY_TOKEN))
  if (!Number.isSafeInteger(visitors) || visitors < 1) throw new Error('Missing visitor count')
  return visitors
}

export async function readCounts() {
  const pairs = await command(['HGETALL', key], process.env.KV_REST_API_READ_ONLY_TOKEN)
  if (!Array.isArray(pairs)) throw new Error('Invalid counts')
  const rows = new Map<string, Partial<Record<Action, number>>>()
  for (let i = 0; i < pairs.length; i += 2) {
    const [day, action] = String(pairs[i]).split(':')
    const count = Number(pairs[i + 1])
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Object.hasOwn(actions, action) || !Number.isSafeInteger(count) || count < 0) continue
    const row = rows.get(day) ?? {}
    row[action as Action] = count
    rows.set(day, row)
  }
  return rows
}
