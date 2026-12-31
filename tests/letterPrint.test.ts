import assert from 'node:assert/strict'
import test from 'node:test'
import { encode } from 'uqr'
import { characters, greetings, messageOf, type Letter } from '../src/letters.ts'
import {
  imageName, imageShare, layoutLetter, layoutMessage, printableLetter, printSheet,
} from '../src/letterPrint.ts'
import { editorUrl } from '../src/printAddress.ts'

const letter: Letter = { from: '보낸이', to: '받는이', id: 'w1', body: '본문에 적은 이름은 유지해요.' }

test('a private PNG omits both name fields and any letter identifiers', () => {
  const hidden = printableLetter(letter, true)
  assert.deepEqual(hidden, { tone: 'warm', message: letter.body, recipient: '', signature: '' })
  assert.deepEqual(printableLetter({ ...letter, from: '다른 사람', to: '' }, true), hidden)
  assert.equal(editorUrl, 'https://new-year-letter-2027.vercel.app/')
  assert.equal(imageName, '2027-새해연하장.png')
  assert.equal(letter.from, '보낸이')
})

test('opt-in names follow the original stationery and old letters retain their original greeting', () => {
  for (const id of Object.keys(greetings) as Letter['id'][]) {
    const original = { ...letter, id, body: undefined }
    const copy = printableLetter(original, false)
    assert.equal(copy.tone, greetings[id][0])
    assert.equal(copy.message, messageOf(original))
    assert.equal(copy.signature, copy.tone === 'casual' ? '보낸이' : '보낸이 드림')
    assert.equal(copy.recipient, copy.tone === 'casual' ? '받는이에게' : '받는이 님께')
    assert.equal(printableLetter({ ...original, to: '' }, false).recipient, '')
  }
})

const measure = (s: string, size: number) => characters(s).length * size
const layout = (s: string) => layoutMessage(s, 880, 477, measure)

test('letter QR cells stay aligned to whole pixels at 540px including the blank border', () => {
  const { size } = encode(editorUrl, { ecc: 'M', border: 4 })
  for (const tone of ['warm', 'casual', 'formal'] as const) {
    const copy = { ...printableLetter(letter, false), tone }
    const { qr } = layoutLetter(copy, measure, 1.55)
    const cell = qr.size / size / 2
    assert.ok(Number.isInteger(cell) && cell >= 2)
    assert.equal((printSheet.x + qr.right - qr.size) % 2, 0)
    assert.equal((printSheet.y + qr.bottom - qr.size) % 2, 0)
  }
})

test('the morning glories share the lower margin with the QR, clear of the writing and code', () => {
  for (const from of ['정길', '가나다 건설 (주) 홍길동', '가'.repeat(15)]) {
    for (const body of ['새해 복 많이 받아요.', '복'.repeat(240), '봄\n'.repeat(119) + '겨울']) {
      for (const hide of [false, true]) {
        const copy = printableLetter({ ...letter, from, to: '나'.repeat(15), body }, hide)
        const page = layoutLetter(copy, measure, 1.55)
        const { ornament: vine, qr, signatureY, seal } = page
        assert.ok(vine)
        assert.ok(vine.x > qr.right)
        assert.ok(vine.y + vine.height > qr.bottom - qr.size)
        assert.ok(vine.x + vine.width <= printSheet.width - 40)
        assert.ok(vine.y + vine.height <= printSheet.height - 40)
        assert.ok(page.bodyTop + page.body.lines.length * page.body.leading < vine.y)
        assert.ok(signatureY + seal / 2 < qr.bottom - qr.size)
        assert.ok(measure(copy.signature, page.signatureSize) <= page.signatureWidth)
        if (!hide) assert.ok(signatureY + seal / 2 < vine.y)
      }
    }
  }
})

test('the print fits short greetings to their intended line breaks', () => {
  const text = '가'.repeat(16) + '\n\n새해 복 많이 받으세요.'
  assert.deepEqual(layout(text).lines, text.split('\n'))
  assert.equal(layout(text).reflowed, false)
})

test('full-length unbroken text, decomposed Korean and family emoji stay intact and inside the frame', () => {
  for (const cluster of ['나', '가', '👨‍👩‍👧‍👦', '🌷', '🇰🇷']) {
    const message = cluster.repeat(240)
    const { lines, size, leading } = layout(message)
    assert.ok(lines.length * leading <= 477)
    assert.equal(lines.join(''), message)
    for (const line of lines) {
      assert.ok(measure(line, size) <= 880)
      assert.equal(line, cluster.repeat(characters(line).length))
    }
  }
})

test('excess blank lines and extreme line counts reflow with notice, never truncate', () => {
  for (const message of ['처음' + '\n'.repeat(236) + '끝', '가\n'.repeat(119) + '끝']) {
    const { lines, leading, reflowed } = layout(message)
    assert.equal(reflowed, true)
    assert.ok(lines.length * leading <= 477)
    assert.equal(lines.join('').replaceAll(' ', ''), message.replaceAll('\n', ''))
  }
})

test('the native share payload is a single PNG with no letter URL, title or text', async () => {
  const blob = new Blob(['mock-png'], { type: 'image/png' })
  const browser = {
    share: async () => {},
    canShare: (data: ShareData) => data.files?.length === 1,
  } as Navigator
  const payload = imageShare(blob, browser)!
  assert.deepEqual(Object.keys(payload), ['files'])
  const [file] = payload.files!
  assert.equal(file.type, 'image/png')
  assert.equal(file.name, imageName)
  assert.equal(await file.text(), await blob.text())
})

test('download alone works when native file sharing is missing, unsupported or blocked', () => {
  const share = async () => {}
  for (const browser of [{}, { share }, { share, canShare: () => false }, {
    share, canShare() { throw new Error('Blocked') },
  }]) {
    assert.equal(imageShare(new Blob(), browser as Navigator), undefined)
  }
})
