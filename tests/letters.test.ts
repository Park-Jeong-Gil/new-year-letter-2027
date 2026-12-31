import test from 'node:test'
import assert from 'node:assert/strict'
import {
  bodyError,
  bodyLimit,
  countCharacters,
  linkError,
  messageOf,
  shuffle,
  suggestions,
  tones,
  greetingForTone,
  greetings,
  decodeLetter,
  letterUrl,
  nameError,
  longName,
  envelopeLines,
  recipientError,
  salutation,
  type Tone,
  type Letter,
} from '../src/letters.ts'

const base = 'https://example.org/'
const sample: Letter = { from: '정길 🌿', to: '지민', id: 'c1' }
const link = (letter: Letter) => new URL(letterUrl(letter, base))
test('a common card has no salutation and a named card requires a valid recipient', () => {
  assert.equal(recipientError(null), '')
  assert.ok(recipientError('   '))
  assert.ok(recipientError('가'.repeat(16)))
  assert.equal(recipientError('지민'), '')
  const common = { ...sample, body: '새해 복 많이 받으세요!', to: '' }
  const restored = decodeLetter(link(common).hash)!
  assert.equal(restored.to, '')
  assert.equal(salutation(restored), '')
  assert.equal(salutation(sample), '지민에게')
  assert.equal(salutation({ ...sample, id: 'f1' }), '지민 님께')
})
test('round trips the same letter without names in request path or query', () => {
  for (const to of ['', '혜 수', '🌸💌', '가나다라마바사아자차카타', 'A+/=?&#']) {
    const letter = { ...sample, to }
    const url = link(letter)
    assert.equal(url.pathname + url.search, '/?open=1')
    assert.match(url.hash, /^#v1\.[\w-]+$/)
    assert.deepEqual(decodeLetter(url.hash), letter)
    assert.equal(link(letter).href, url.href)
  }
})

test('rejects broken links, unknown versions, and invalid fields', () => {
  const good = link(sample).hash
  for (const hash of [
    '',
    good.slice(0, -1),
    good.replace('v1', 'v2'),
    '#v1.B!',
    '#v1.eyJ',
    '#v1.' + 'a'.repeat(2049),
  ])
    assert.equal(decodeLetter(hash), null)
  for (const bad of [
    { from: '' },
    { from: '\u200B' },
    { from: '가'.repeat(16) },
    { to: '가'.repeat(16) },
    { to: 'a\nb' },
    { to: '  \u202e' },
    { id: 'x' },
    { id: 'constructor' },
    { id: '__proto__' },
    { to: 1 },
  ])
    assert.equal(decodeLetter(link({ ...sample, ...bad } as Letter).hash), null)
})

test('names count graphemes and preserve common emoji', () => {
  assert.equal(nameError('까치'.repeat(6), true), '')
  assert.equal(nameError('❤️'.repeat(12), true), '')
  assert.equal(nameError('❤️'.repeat(15), true), '')
  assert.equal(nameError('가'.repeat(16), true), '이름은 15자까지 적을 수 있어요.')
  assert.ok(nameError('   ', true))
  assert.equal(nameError('   ', false), '')
})

test('both names round trip up to 15 visible characters with the existing link formats', () => {
  assert.equal(longName('  ' + '❤️'.repeat(9)), false)
  assert.equal(longName('❤️'.repeat(10)), true)
  for (const name of ['가'.repeat(12), '나'.repeat(13), '새해빛 토건 (주) 김민수', '한'.repeat(15)]) {
    assert.equal(nameError(name, true), '')
    assert.equal(recipientError(name), '')
    for (const body of [undefined, '복'.repeat(240)]) {
      const letter = { ...sample, from: name, to: name, ...(body && { body }) }
      assert.equal(linkError(letter), '')
      assert.deepEqual(decodeLetter(link(letter).hash), letter)
    }
  }
})

test('an envelope wraps at a space or between whole graphemes', () => {
  assert.deepEqual(envelopeLines('김민수'), ['김민수'])
  assert.deepEqual(envelopeLines('새해빛 토건 (주) 김민수'), ['새해빛 토건', '(주) 김민수'])
  assert.deepEqual(envelopeLines('❤️'.repeat(15)), ['❤️'.repeat(8), '❤️'.repeat(7)])
})

test('a custom letter keeps the selected stationery and its text through sharing', () => {
  for (const tone of Object.keys(tones) as Tone[]) {
    const id = greetingForTone('w5', tone)
    const draft = { ...sample, id, body: '직접 쓴 새해 인사' }
    const decoded = decodeLetter(link(draft).hash)!
    assert.equal(greetings[decoded.id][0], tone)
    assert.equal(messageOf(decoded), draft.body)
    assert.equal(salutation(decoded), tone === 'casual' ? '지민에게' : '지민 님께')
    assert.equal(greetingForTone(id, tone), id)
  }
  assert.equal(greetingForTone('w5', 'warm'), 'w5')
})

test('ten distinct messages per tone and no immediate repeat', () => {
  for (const tone of Object.keys(tones) as Tone[]) {
    assert.equal(
      new Set(
        Object.entries(suggestions)
          .filter(([id]) => greetings[id as Letter['id']][0] === tone)
          .map(([, text]) => text),
      ).size,
      10,
    )
    let previous = shuffle(tone)
    for (let i = 0; i < 100; i++) {
      const id = shuffle(tone, previous)
      assert.equal(greetings[id][0], tone)
      assert.notEqual(id, previous)
      assert.equal(decodeLetter(link({ ...sample, id }).hash)?.id, id)
      previous = id
    }
  }
})

test('current suggestions travel as written and the original v1 cards retain their wording', () => {
  for (const id of Object.keys(suggestions) as Letter['id'][]) {
    const original = decodeLetter(link({ ...sample, id }).hash)!
    assert.equal(messageOf(original), greetings[id][1])
    const updated = { ...sample, id, body: suggestions[id] }
    assert.equal(bodyError(updated.body), '')
    const decoded = decodeLetter(link(updated).hash)!
    assert.equal(messageOf(decoded), suggestions[id])
    assert.equal(salutation(decoded), salutation(original))
  }
  assert.equal(
    messageOf(decodeLetter('#v1.WyLri6TsmKgiLCLsp4Drr7wiLCJ3MiJd')!),
    '새해 첫 햇살처럼 따스한 행복이\n당신의 하루하루에 깃들길 바라요.',
  )
})

test('v2 keeps edited multiline text, emoji and punctuation verbatim and v1 still reads', () => {
  const body = '  반가워! 👨‍👩‍👧‍👧\n\n올해도 함께 <웃자> + / ? # & " '
  const letter = { ...sample, body }
  const url = link(letter)
  assert.match(url.hash, /^#v2\.[\w-]+$/)
  assert.equal(url.pathname + url.search, '/?open=1')
  assert.deepEqual(decodeLetter(url.hash), letter)
  assert.equal(messageOf(decodeLetter(url.hash)!), body)
  assert.equal(decodeLetter(url.hash.replace('v2', 'v1')), null)
  assert.equal(messageOf(decodeLetter(link(sample).hash)!), greetings[sample.id][1])
})

test('validates required content, visible character limit and total URL size', () => {
  for (const body of ['', '  \n\n', '\u200b', '\u0000X', '안녕\u202e', '가'.repeat(bodyLimit + 1)]) {
    assert.ok(bodyError(body))
    assert.equal(decodeLetter(link({ ...sample, body }).hash), null)
  }
  const body = '복'.repeat(bodyLimit)
  assert.equal(bodyError(body), '')
  assert.equal(linkError({ ...sample, body }), '')
  assert.equal(decodeLetter(link({ ...sample, body }).hash)?.body, body)
  assert.equal(countCharacters('🌤️한👩‍👩‍👦'), 3)
  assert.ok(linkError({ ...sample, body: '👩‍👩‍👦'.repeat(bodyLimit) }))
})
