import test from 'node:test'
import assert from 'node:assert/strict'
import { crc32, deflateSync } from 'node:zlib'
import image from '../api/image.ts'
import { requestDownload, maxPngBytes } from '../src/download.ts'
import { isPrintPng } from '../server/printPng.ts'

const origin = 'https://example.org'
const endpoint = origin + '/api/image'
const headers = { origin, 'user-agent': 'Android 16; KAKAOTALK 26.1', 'content-type': 'image/png' }

function uint32(n: number) {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(n)
  return b
}

function chunk(type: string, data: Buffer) {
  const contents = Buffer.concat([Buffer.from(type), data])
  return Buffer.concat([uint32(data.length), contents, uint32(crc32(contents))])
}

function png(height = 1350, width = 1080) {
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([uint32(width), uint32(height), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(Buffer.alloc((4 * width + 1) * height))),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const letter = png()
const post = { method: 'POST', headers, body: new Uint8Array(letter) }
const upload = () => image.fetch(new Request(endpoint, post))
const read = (url: string, method = 'GET') => image.fetch(new Request(url, { method }))

test('only valid letter and fortune PNGs of the expected dimensions are accepted', () => {
  assert.ok(isPrintPng(letter))
  assert.ok(isPrintPng(png(1440)))
  assert.ok(!isPrintPng(png(1440, 480)))
  assert.ok(!isPrintPng(png(1441)))
  const damaged = Buffer.from(letter)
  damaged[48] ^= 1
  assert.ok(!isPrintPng(damaged))
  assert.ok(!isPrintPng(letter.subarray(0, -12)))
  assert.ok(!isPrintPng(Buffer.concat([letter, Buffer.from('extra')])))
  assert.ok(!isPrintPng(Buffer.concat([letter.subarray(0, 33), chunk('IDAT', Buffer.of(1)), letter.subarray(-12)])))
})

test('invalid, cross-site and non-Kakao requests never reach storage', async (t) => {
  const env = { ...process.env }
  t.after(() => { process.env = env })
  const remote = t.mock.method(globalThis, 'fetch', async () => { throw Error() })
  process.env.VERCEL_ENV = 'preview'
  assert.equal((await upload()).status, 404)
  process.env.VERCEL_ENV = 'production'
  for (const request of [
    new Request(endpoint, { method: 'DELETE' }),
    new Request(endpoint, { ...post, headers: { ...headers, origin: 'https://other.example.org' } }),
    new Request(endpoint, { ...post, headers: { ...headers, 'sec-fetch-site': 'cross-site' } }),
    new Request(endpoint, { ...post, headers: { ...headers, 'user-agent': 'iPhone KakaoTalk/26' } }),
    new Request(endpoint, { ...post, headers: { ...headers, 'user-agent': 'Android Chrome' } }),
    new Request(endpoint, { ...post, headers: { ...headers, 'content-type': 'image/svg+xml' } }),
    new Request(endpoint, { ...post, body: 'text' }),
    new Request(endpoint, { ...post, body: new Uint8Array(maxPngBytes + 1) }),
    new Request(endpoint + '?name=private', post),
    new Request(endpoint + '?file=invalid.png'),
    new Request(endpoint + '?file=' + '0'.repeat(64) + '.png&name=x'),
  ]) {
    const r = await image.fetch(request)
    assert.ok(r.status >= 400 && r.status < 500)
    assert.match(r.headers.get('cache-control') ?? '', /no-store/)
  }
  assert.equal(remote.mock.callCount(), 0)
})

test('transient storage is opaque, expires atomically and permits probes and download retries', async (t) => {
  const env = { ...process.env }
  t.after(() => { process.env = env })
  process.env.VERCEL_ENV = 'production'
  const url = process.env.KV_REST_API_URL = 'https://redis.example.org'
  process.env.KV_REST_API_TOKEN = 'mock'
  const records = new Map<string, Buffer>()
  let limited = false
  let down = false
  t.mock.method(globalThis, 'fetch', async (target: string, init: RequestInit) => {
    if (down) return new Response(null, { status: 503 })
    const h = new Headers(init.headers)
    assert.equal(h.get('authorization'), 'Bearer mock')
    if (init.body instanceof Uint8Array) {
      assert.equal(limited, false)
      assert.match(target, /\/set\/.*\?EX=60$/)
      const key = decodeURIComponent(new URL(target).pathname.slice(5))
      records.set(key, Buffer.from(init.body))
      return Response.json({ result: 'OK' })
    }
    assert.equal(target, url)
    const [command, ...args] = JSON.parse(String(init.body))
    if (command === 'EVAL') {
      return Response.json({ result: limited ? -1 : args.at(-1) || records.get(args[2])?.length || 0 })
    }
    const data = records.get(args[0])
    if (command === 'STRLEN') return Response.json({ result: data?.length ?? 0 })
    assert.equal(command, 'GET')
    assert.equal(h.get('upstash-encoding'), 'base64')
    return Response.json({ result: data?.toString('base64') ?? null })
  })
  const response = await upload()
  assert.equal(response.status, 201)
  assert.match(response.headers.get('cache-control') ?? '', /no-store/)
  const { file } = await response.json()
  assert.match(file, /^[a-f0-9]{64}\.png$/)
  const link = endpoint + '?file=' + file
  const [[key, encrypted]] = records
  assert.ok(!key.includes(file.slice(0, -4)))
  assert.ok(!encrypted.includes(letter.subarray(0, 32)))
  assert.notEqual((await (await upload()).json()).file, file)
  for (const method of ['HEAD', 'GET', 'GET']) {
    const result = await read(link, method)
    assert.equal(result.status, 200)
    assert.equal(result.headers.get('content-type'), 'image/png')
    assert.equal(Number(result.headers.get('content-length')), letter.length)
    assert.match(result.headers.get('content-disposition') ?? '', /^attachment; .*\.png"/)
    assert.match(result.headers.get('cache-control') ?? '', /no-store/)
    assert.deepEqual(Buffer.from(await result.arrayBuffer()), method === 'HEAD' ? Buffer.alloc(0) : letter)
  }
  encrypted[16] ^= 1
  assert.equal((await read(link)).status, 503)
  records.clear()
  assert.equal((await read(link)).status, 404)
  limited = true
  assert.equal((await upload()).status, 429)
  assert.equal((await read(link)).status, 429)
  assert.equal(records.size, 0)
  down = true
  assert.equal((await upload()).status, 503)
})

test('browser posts the exact approved PNG and only navigates to its own file endpoint', async (t) => {
  const png = new Blob([new Uint8Array(letter)], { type: 'image/png' })
  const signal = new AbortController().signal
  let file = 'a'.repeat(64) + '.png'
  const remote = t.mock.method(globalThis, 'fetch', async (target: string, init: RequestInit) => {
    assert.equal(target, '/api/image')
    assert.equal(init.body, png)
    assert.equal(init.method, 'POST')
    assert.equal(init.credentials, 'omit')
    assert.equal(init.redirect, 'error')
    assert.equal(init.signal, signal)
    return Response.json({ file }, { status: 201 })
  })
  assert.equal(await requestDownload(png, signal), '/api/image?file=' + file)
  file = 'https://elsewhere.example.org/' + file
  await assert.rejects(requestDownload(png, signal))
  await assert.rejects(requestDownload(new Blob(['name']), signal))
  assert.equal(remote.mock.callCount(), 2)
})
