import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import summary from '../api/summary.ts'
import { validCounts } from '../src/activity.ts'

const url = 'https://example.org/api/summary'
const request = () => summary.fetch(new Request(url))

function database(t: TestContext) {
  const env = { ...process.env }
  t.after(() => { process.env = env })
  process.env.VERCEL_ENV = 'production'
  process.env.KV_REST_API_URL = 'https://redis.example.org'
  process.env.KV_REST_API_READ_ONLY_TOKEN = 'read'
  const data = { daily: [] as string[], visitors: '68', commands: [] as string[] }
  t.mock.method(globalThis, 'fetch', async (target: string, init: RequestInit) => {
    assert.equal(target, process.env.KV_REST_API_URL)
    assert.equal(new Headers(init.headers).get('authorization'), 'Bearer read')
    const command = JSON.parse(String(init.body))
    data.commands.push(command[0])
    if (command[0] === 'GET') {
      assert.deepEqual(command, ['GET', 'new-year:2027:visitors'])
      return Response.json({ result: data.visitors })
    }
    assert.deepEqual(command, ['HGETALL', 'new-year:2027:daily'])
    return Response.json({ result: data.daily })
  })
  return data
}

test('only the visit total is public while either activity is below ten', async (t) => {
  const data = database(t)
  for (const [opened, drawn] of [[0, 0], [9, 10], [12, 9]]) {
    data.daily = ['2026-12-29:opened', String(opened), '2026-12-29:drawn', String(drawn),
      '2026-12-29:created', '128', '2026-12-29:share', '99']
    const response = await request()
    assert.equal(response.status, 200)
    assert.match(response.headers.get('cache-control') ?? '', /s-maxage=60/)
    const payload = await response.json()
    assert.deepEqual(payload, { visitors: 68 })
    assert.ok(validCounts(payload))
  }
})

test('at ten each, only actual cumulative first opens and draws are public', async (t) => {
  const data = database(t)
  data.daily = ['2026-12-29:opened', '9', '2026-12-29:drawn', '6', '2026-12-29:copied', '50',
    '2026-12-30:opened', '1', '2026-12-30:drawn', '4', '2026-12-30:save', '21']
  const payload = await (await request()).json()
  assert.deepEqual(payload, { opened: 10, drawn: 10 })
  assert.ok(validCounts(payload))
  data.daily.push('2026-12-31:drawn', '3')
  assert.deepEqual(await (await request()).json(), { opened: 10, drawn: 13 })
  assert.deepEqual(data.commands, ['HGETALL', 'HGETALL'])
})

test('non-production or invalid requests cannot access the data and errors are not cached', async (t) => {
  const data = database(t)
  process.env.VERCEL_ENV = 'preview'
  assert.equal((await request()).status, 404)
  process.env.VERCEL_ENV = 'production'
  assert.equal((await summary.fetch(new Request(url, { method: 'POST' }))).status, 405)
  assert.equal((await summary.fetch(new Request(url + '?name=private'))).status, 400)
  assert.deepEqual(data.commands, [])
  data.visitors = ''
  const failure = await request()
  assert.equal(failure.status, 503)
  assert.equal(failure.headers.get('cache-control'), 'no-store')
  assert.equal(await failure.text(), '')
  for (const value of [null, {}, { visitors: 0 }, { visitors: '8' }, { opened: 9, drawn: 10 },
    { opened: 10, drawn: 9 }, { opened: 10.5, drawn: 15 }]) assert.equal(validCounts(value), false)
})
