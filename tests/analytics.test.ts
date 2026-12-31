import assert from 'node:assert/strict'
import test from 'node:test'
import { publicPageView, recordFirstVisit } from '../src/analytics.ts'
import { letterUrl, type Letter } from '../src/letters.ts'

const home = 'https://example.org/'
const draft: Letter = { from: '소희', to: '지민', id: 'w1' }

test('analytics sees only the homepage for the editor and both shared letter formats', () => {
  for (const url of [
    home,
    letterUrl(draft, home),
    letterUrl({ ...draft, body: '올해는 자주 보자!' }, home),
    home + '?open=1&from=private#v2.invalid',
  ]) {
    assert.deepEqual(publicPageView({ type: 'pageview', url }), { type: 'pageview', url: home })
  }
})

test('only page views can be sent to Web Analytics', () => {
  assert.equal(publicPageView({ type: 'event', url: home }), null)
})

test('a visit is recorded once per browser, including simultaneous mounts, and retried after failure', async (t) => {
  const store = new Map<string, string>()
  const localStorage = {
    getItem: (key: string) => store.get(key),
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  }
  Object.defineProperty(globalThis, 'window', { value: { localStorage }, configurable: true })
  t.after(() => { Reflect.deleteProperty(globalThis, 'window') })
  await recordFirstVisit(async () => false)
  await recordFirstVisit(async () => { throw new Error('offline') })
  assert.equal(store.size, 0)
  const record = t.mock.fn(async () => true)
  await Promise.all([recordFirstVisit(record), recordFirstVisit(record)])
  await recordFirstVisit(record)
  assert.equal(record.mock.callCount(), 1)
  assert.deepEqual([...store.values()], ['1'])
  Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked') } })
  await recordFirstVisit(record)
  assert.equal(record.mock.callCount(), 1)
})
