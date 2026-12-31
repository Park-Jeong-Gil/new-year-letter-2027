import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { prepareFonts, webFonts } from '../src/fonts.ts'

function browser(t: TestContext, load: (family: string) => Promise<void>) {
  const requested: string[] = []
  const registered: string[] = []
  class Face {
    constructor(readonly family: string) {}
    async load() {
      requested.push(this.family)
      await load(this.family)
      return this
    }
  }
  const document = { fonts: { add: (face: Face) => registered.push(face.family) } }
  for (const [key, value] of Object.entries({ FontFace: Face, document })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous)
      else Reflect.deleteProperty(globalThis, key)
    })
  }
  return { requested, registered }
}

test('the first visit requests all stationery, fallback and fortune fonts together', async (t) => {
  let finish!: () => void
  const pending = new Promise<void>((resolve) => {
    finish = resolve
  })
  const { requested, registered } = browser(t, async (family) => {
    if (family === 'KyoboHandwriting2020A') await pending
  })
  const loading = prepareFonts()
  const families = webFonts.map(([family]) => family)
  assert.equal(new Set(families).size, 8)
  assert.deepEqual(requested, families)
  await new Promise((resolve) => setImmediate(resolve))
  assert.deepEqual(registered, [])
  finish()
  await loading
  assert.deepEqual(registered.sort(), families.sort())
})

test('failed and late fonts do not block the others or change an open letter', async (t) => {
  let finish!: () => void
  const pending = new Promise<void>((resolve) => {
    finish = resolve
  })
  const { registered } = browser(t, async (family) => {
    if (family === 'Gilwonok') throw new Error('unavailable')
    if (family === 'MaruBuri') await pending
  })
  await prepareFonts(0)
  assert.equal(registered.length, webFonts.length - 2)
  assert.ok(!registered.includes('Gilwonok') && !registered.includes('MaruBuri'))
  finish()
  await new Promise((resolve) => setImmediate(resolve))
  assert.ok(!registered.includes('MaruBuri'))
})
