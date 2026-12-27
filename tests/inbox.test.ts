import assert from 'node:assert/strict'
import test from 'node:test'
import { cardKey, collection, keep, shelf } from '../src/inbox.ts'
import type { Letter } from '../src/letters.ts'

const letter: Letter = { from: '다온', to: '우리', id: 'c1', body: '올해도\n행복하자 🐑' }
function memory() {
  const entries = new Map<string, string>()
  return {
    get length() {
      return entries.size
    },
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => entries.set(key, value),
    key: (index: number) => [...entries.keys()][index] ?? null,
    removeItem: (key: string) => entries.delete(key),
  }
}

test('newest letters lead the rack and a replay preserves the original arrival', () => {
  const store = memory()
  const common = { ...letter, to: '' }
  const other = { ...letter, body: '새해 복 많이 받아!' }
  keep(store, letter, 1)
  keep(store, common, 2)
  keep(store, other, 3)
  keep(store, letter, 4)
  assert.deepEqual(
    collection(store).map((c) => [c.letter, c.received]),
    [
      [other, 3],
      [common, 2],
      [letter, 1],
    ],
  )
  store.removeItem(cardKey(common))
  assert.deepEqual(
    collection(store).map((c) => c.letter),
    [other, letter],
  )
})

test('malformed storage and unrelated records do not hide valid legacy cards', () => {
  const store = memory()
  const old: Letter = { from: '민지', to: '', id: 'w2' }
  store.setItem(cardKey(letter), 'bad date')
  store.setItem('unrelated', '12')
  store.setItem(shelf + '#v2.abc', '756')
  keep(store, old, 123)
  assert.deepEqual(
    collection(store).map((c) => c.letter),
    [old],
  )
  keep(store, letter, 456)
  assert.deepEqual(
    collection(store).map((c) => c.letter),
    [letter, old],
  )
})
