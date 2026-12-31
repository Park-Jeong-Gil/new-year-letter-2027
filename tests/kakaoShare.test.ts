import assert from 'node:assert/strict'
import test from 'node:test'
import { isKakaoTalk, kakaoCard, loadKakaoShare } from '../src/kakaoShare.ts'
import { decodeLetter, letterUrl, type Letter } from '../src/letters.ts'

test('only the KakaoTalk web view opts in to the SDK', () => {
  const android = 'Mozilla/5.0 (Linux; Android 14; wv) Chrome/136.0 Mobile Safari/537.36'
  const ios = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2) AppleWebKit/605.1.15 Mobile/15E148'
  assert.ok(isKakaoTalk(android + ' KAKAOTALK 26.1.0 (INAPP)'))
  assert.ok(isKakaoTalk(ios + ' KakaoTalk/26.1.0'))
  for (const agent of [android, ios + ' Safari/604.1', ios + ' Instagram', android + ' KAKAOSTORY', '']) {
    assert.equal(isKakaoTalk(agent), false)
  }
})

test('the custom card uses one complete fragment for short and long letters', () => {
  const origin = 'https://example.org'
  const letters: Letter[] = [
    { from: '보낸이', to: '', id: 'f1' },
    { from: '가'.repeat(15), to: '나'.repeat(15), id: 'c5', body: '행'.repeat(238) + '\n🌸' },
    { from: '보낸이', to: '받는이', id: 'w4', body: '🎉'.repeat(240) },
  ]
  for (const letter of letters) {
    const url = letterUrl(letter, origin)
    const card = kakaoCard(url, 123)
    assert.deepEqual(card, { templateId: 123, templateArgs: { LETTER: new URL(url).hash.slice(1) } })
    const destination = new URL('/?open=1#' + card.templateArgs.LETTER, origin)
    assert.equal(destination.href, url)
    assert.deepEqual(decodeLetter(destination.hash), letter)
  }
  assert.throws(() => kakaoCard(origin, 123), /Missing letter/)
})

test('SDK loading shares one request, recovers from failure and initializes only once', async (t) => {
  const scripts: HTMLScriptElement[] = []
  const scope = {
    setTimeout,
    clearTimeout,
    Kakao: undefined as unknown,
  }
  const doc = {
    createElement: (tag: string) => {
      assert.equal(tag, 'script')
      return { remove() { scripts.pop() } }
    },
    head: { appendChild: (script: HTMLScriptElement) => scripts.push(script) },
  }
  Object.assign(globalThis, { window: scope, document: doc })
  t.after(() => {
    Reflect.deleteProperty(globalThis, 'document')
    Reflect.deleteProperty(globalThis, 'window')
  })
  await assert.rejects(loadKakaoShare(''), /Missing Kakao/)
  assert.equal(scripts.length, 0)
  const first = loadKakaoShare('test')
  const second = loadKakaoShare('test')
  assert.equal(scripts.length, 1)
  assert.equal(new URL(scripts[0].src).origin, 'https://t1.kakaocdn.net')
  assert.match(scripts[0].integrity, /^sha384-/)
  assert.equal(scripts[0].crossOrigin, 'anonymous')
  assert.equal(scripts[0].referrerPolicy, 'no-referrer')
  scripts[0].onerror?.(new Event('error'))
  await Promise.all([assert.rejects(first), assert.rejects(second)])
  assert.equal(scripts.length, 0)

  const retry = loadKakaoShare('test')
  let initialized = 0
  const share = { sendCustom: () => {} }
  scope.Kakao = {
    init(key: string) {
      assert.equal(key, 'test')
      initialized++
    },
    isInitialized: () => initialized > 0,
    Share: share,
  }
  scripts[0].onload?.(new Event('load'))
  assert.equal(await retry, share)
  assert.equal(await loadKakaoShare('test'), share)
  assert.equal(initialized, 1)
  assert.equal(scripts.length, 1)
})
