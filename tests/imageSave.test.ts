import assert from 'node:assert/strict'
import test from 'node:test'
import { bags, readings } from '../src/fortunes.ts'
import { chromeIntent, decodeSave, saveMode, saveUrl } from '../src/imageSave.ts'
import { printableLetter } from '../src/letterPrint.ts'
import {
  decodeFields, decodeLetter, encodeFields, greetings, letterUrl, type Greeting, type Letter,
} from '../src/letters.ts'

const origin = 'https://new-year-letter-2027.vercel.app'
const sample: Letter = { id: 'w1', from: '한별', to: '다온', body: '따뜻한 새해\n복 많이 받으세요 🌸' }

test('Kakao download modes do not affect regular browsers', () => {
  assert.equal(saveMode('Android 15; wv) Mobile Safari KAKAOTALK 26.1.0 (INAPP)'), 'android')
  assert.equal(saveMode('iPhone; CPU iPhone OS 18_1 Mobile/15E148 KakaoTalk/26.1.0'), 'ios')
  assert.equal(saveMode('Linux; Android 15 Chrome/135 Mobile Safari/537.36'), 'download')
  assert.equal(saveMode('AppleWebKit iPhone Mobile Safari'), 'download')
  assert.equal(saveMode('Android Instagram 1.0'), 'download')
})

test('only visible print fields reach Chrome, and the private card stays out of the request URL', () => {
  const body = '#Intent;scheme=file;end ?open=1 & 테스트\n' + '가'.repeat(200)
  for (const hideNames of [true, false]) {
    const letter = { ...sample, body }
    const url = new URL(saveUrl({ kind: 'letter', letter, hideNames }, origin))
    assert.equal(url.href.split('#')[0], origin + '/?save=letter')
    assert.deepEqual(decodeFields(url.hash.slice(4)), [hideNames ? '' : '한별', hideNames ? '' : '다온', 'w1', body])
    assert.equal(decodeLetter(url.hash), null)
    const intent = chromeIntent(url.href)
    assert.equal(intent, 'intent://new-year-letter-2027.vercel.app/?save=letter' +
      url.hash + '#Intent;scheme=https;package=com.android.chrome;end')
    assert.equal(intent.split('#Intent;').length, 2)
    const restored = decodeSave(url)
    assert.ok(restored?.kind === 'letter')
    assert.deepEqual(printableLetter(restored.letter, restored.hideNames), printableLetter(letter, hideNames))
  }
})

test('legacy greetings, all stationery styles and anonymous prints survive the handoff', () => {
  for (const id of Object.keys(greetings) as Greeting[]) {
    for (const hideNames of [true, false]) {
      const letter = { id, from: '한별', to: '' }
      const restored = decodeSave(new URL(saveUrl({ kind: 'letter', letter, hideNames }, origin)))
      assert.ok(restored?.kind === 'letter')
      assert.deepEqual(printableLetter(restored.letter, hideNames), printableLetter(letter, hideNames))
    }
  }
})

test('each of the 24 fortunes opens the same pouch and reading without a redraw', () => {
  for (const bag of bags) {
    for (const reading of readings[bag.name]) {
      const source = { kind: 'fortune', sender: '정길', card: { bag, reading } } as const
      const url = new URL(saveUrl(source, origin))
      assert.equal(url.href.split('#')[0], origin + '/?save=fortune')
      assert.deepEqual(decodeSave(url), source)
    }
  }
})

test('damaged, mismatched and invalid save links never load as incoming letters', () => {
  const valid = saveUrl({ kind: 'letter', letter: sample, hideNames: true }, origin)
  for (const bad of [
    valid.split('#')[0], valid.slice(0, -2), valid + '0', valid + '#Intent;scheme=custom;end',
    valid.replace('save=letter', 'save=fortune'), valid.replace('s1.', 's2.'),
    letterUrl(sample, origin), origin + '/?save=letter#s1.' + 'a'.repeat(2045),
  ]) assert.equal(decodeSave(new URL(bad)), null)
  for (const fields of [
    ['', '받는 이', 'w1', '비공개'], ['a', '', 'w1', ' '], ['a', '', 'w1', 'x'.repeat(241)],
    ['a', '', '__proto__', '안녕'], ['a', '', 'w1', '안녕', '추가'],
    ['x'.repeat(16), '', 'c1', '안녕'], ['a', '솔잎', '없는 운세'], ['', '매화', '귀인이 온다'],
  ]) {
    const kind = fields.length === 3 ? 'fortune' : 'letter'
    assert.equal(decodeSave(new URL(origin + '/?save=' + kind + '#s1.' + encodeFields(fields))), null)
  }
})
