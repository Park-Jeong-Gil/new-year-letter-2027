import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { build } from 'vite'

test('the homepage and received link get different static previews before scripts run', async () => {
  const config = JSON.parse(readFileSync('vercel.json', 'utf8'))
  const route = config.routes.find((item: { dest: string }) => item.dest === '/letter.html')
  assert.equal(route.src, '^/$')
  assert.deepEqual(route.has, [{ type: 'query', key: 'open', value: '1' }])
  const result = await build({ logLevel: 'silent', build: { write: false } })
  if (!('output' in result)) throw Error('Expected one web build')
  const { output } = result
  function document(name: string) {
    const page = output.find((file) => file.fileName === name)
    assert.ok(page?.type === 'asset')
    return String(page.source)
  }
  const home = document('index.html')
  const arrival = document('letter.html')
  assert.match(home, /property="og:title" content="2027 근하신년 · 새해 연하장"/)
  assert.match(arrival, /property="og:title" content="새해 연하장이 도착했어요"/)
  for (const [page, art] of [[home, 'post'], [arrival, 'arrival']]) {
    const images = [...page.matchAll(/property="og:image" content="([^"]+)"/g)]
    assert.equal(images.length, 1)
    const url = new URL(images[0][1], 'https://example.org')
    assert.equal(url.pathname, '/art/' + art + '.jpg')
    assert.ok(existsSync('public' + url.pathname))
    assert.equal(url.search + url.hash, '')
  }
  assert.equal(arrival.split('<body>')[1], home.split('<body>')[1])
})
