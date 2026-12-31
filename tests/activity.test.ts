import assert from 'node:assert/strict'
import test from 'node:test'
import activity from '../api/activity.ts'
import { actions } from '../src/activity.ts'
import { koreaDay, readCounts } from '../server/counts.ts'

const origin = 'https://example.org'
const url = origin + '/api/activity'
const headers = { origin, 'x-letter-action': 'opened' }
const post = { method: 'POST', headers }

test('count days change at midnight in Seoul', () => {
  assert.equal(koreaDay(Date.parse('2026-12-31T14:59:59Z')), '2026-12-31')
  assert.equal(koreaDay(Date.parse('2026-12-31T15:00:00Z')), '2027-01-01')
})

test('only empty same-origin production requests can increment activity or visits', async (t) => {
  const env = { ...process.env }
  t.after(() => { process.env = env })
  process.env.KV_REST_API_URL = 'https://redis.example.org'
  process.env.KV_REST_API_TOKEN = 'test-write'
  process.env.KV_REST_API_READ_ONLY_TOKEN = 'test-read'
  const commands: unknown[][] = []
  let unavailable = false
  t.mock.method(globalThis, 'fetch', async (target: string, init: RequestInit) => {
    if (unavailable) throw new Error('Unavailable')
    assert.equal(target, process.env.KV_REST_API_URL)
    const command = JSON.parse(String(init.body))
    commands.push(command)
    const read = command[0] === 'HGETALL'
    assert.equal(new Headers(init.headers).get('authorization'), 'Bearer test-' + (read ? 'read' : 'write'))
    return Response.json({ result: read ? ['2027-01-01:drawn', '3', '2027-01-01:copied', '4'] : 1 })
  })
  process.env.VERCEL_ENV = 'preview'
  assert.equal((await activity.fetch(new Request(url, post))).status, 404)
  process.env.VERCEL_ENV = 'production'
  for (const request of [
    new Request(url),
    new Request(url, { ...post, headers: { ...headers, origin: 'https://other.example.org' } }),
    new Request(url, { ...post, headers: { ...headers, 'sec-fetch-site': 'cross-site' } }),
    new Request(url, { ...post, headers: { ...headers, 'x-letter-action': 'toString' } }),
    new Request(url, { ...post, headers: { ...headers, 'x-letter-action': 'unexpected' } }),
    new Request(url, { ...post, body: 'private text' }),
    new Request(url + '?name=private', post),
  ]) assert.ok((await activity.fetch(request)).status >= 400)
  assert.equal(commands.length, 0)
  t.mock.method(Date, 'now', () => Date.parse('2026-12-31T15:00:00Z'))
  for (const action of Object.keys(actions)) {
    const request = new Request(url, { ...post, headers: { origin, 'x-letter-action': action } })
    const response = await activity.fetch(request)
    assert.equal(response.status, 204)
    assert.deepEqual(commands.at(-1), ['HINCRBY', 'new-year:2027:daily', '2027-01-01:' + action, 1])
  }
  assert.equal(commands.length, 6)
  const visit = new Request(url, { ...post, headers: { origin, 'x-letter-action': 'visit' } })
  assert.equal((await activity.fetch(visit)).status, 204)
  assert.deepEqual(commands.at(-1), ['INCR', 'new-year:2027:visitors'])
  assert.deepEqual((await readCounts()).get('2027-01-01'), { drawn: 3, copied: 4 })
  unavailable = true
  assert.equal((await activity.fetch(new Request(url, post))).status, 503)
})
