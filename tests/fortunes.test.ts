import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { bags, draw, readings } from '../src/fortunes.ts'
import { giftFlight, makePouch, pouchRow } from '../src/scene/pouches.ts'
import { release } from '../src/scene/shapes.ts'

test('each motif draws a fortune from its own eight readings', () => {
  const categories = { 솔잎: '성장운', 매화: '인연운', 구름: '기회운' }
  const titles = new Set<string>()
  for (const bag of bags) {
    const pool = readings[bag.name]
    assert.equal(pool.length, 8)
    const card = draw(bag)
    assert.equal(card.bag, bag)
    assert.ok(pool.some((entry) => entry === card.reading))
    for (const reading of pool) {
      const [category, title, forecast, action] = reading
      assert.equal(category, categories[bag.name])
      assert.ok(forecast && action)
      titles.add(title)
    }
  }
  assert.equal(titles.size, 24)
})

test('the envelope leaves the frame before the magpie returns with the red pouch', () => {
  for (const aspect of [320 / 812, 390 / 844, 1, 16 / 9, 2.6]) {
    const wide = 8.43 / Math.min(1, aspect * 1.34)
    const at = (t: number) => giftFlight(t, aspect, wide)
    const start = at(0)
    assert.equal(start.x, 0)
    assert.equal(start.scale, 1)
    assert.equal(start.flying, 0)
    const flight = Array.from({ length: 1001 }, (_, i) => at(i / 1000))
    const swap = flight.findIndex((frame) => !frame.outbound)
    assert.ok(swap > 0)
    for (const frame of [flight[swap - 1], flight[swap]]) {
      const edge = (wide - frame.z) * Math.tan(Math.PI / 10) * aspect
      assert.ok(Math.abs(frame.x + 0.25) - frame.scale * 2.5 > edge)
    }
    const end = at(1)
    assert.equal(end.flight, 1)
    assert.equal(Math.abs(end.x) + Math.abs(end.y) + Math.abs(end.z), 0)
    assert.equal(end.scale, 1)
    assert.equal(end.flying, 0)
  }
})

test('three embroidered pouches have depth and meet the writing desk without overlapping', () => {
  assert.equal(bags[1].name, '매화')
  const row = new T.Box3()
  for (const [i, bag] of bags.entries()) {
    assert.ok(existsSync(new URL('../public' + bag.image, import.meta.url)))
    const model = makePouch(bag, new T.Texture())
    model.position.set((i - 1) * pouchRow.pitch, 0, pouchRow.depth)
    model.rotation.y = (1 - i) * pouchRow.turn
    const box = new T.Box3().setFromObject(model, true)
    assert.ok(Math.abs(box.min.y) < 1e-6)
    assert.ok(box.max.z - box.min.z > 0.2)
    assert.ok(box.max.z < 0.555)
    const vertex = new T.Vector3()
    model.traverse((mesh) => {
      if (!(mesh instanceof T.Mesh)) return
      const position = mesh.geometry.attributes.position
      for (let p = 0; p < position.count; p++) {
        vertex.fromBufferAttribute(position, p).applyMatrix4(mesh.matrixWorld)
        // Clearance above the two different heights of the envelope stand.
        if (vertex.y < 0.0675) assert.ok(vertex.z > 0.317)
        if (vertex.y < 0.024) assert.ok(vertex.z > 0.325)
      }
    })
    assert.ok(!row.intersectsBox(box))
    row.union(box)
    release(model)
  }
  assert.ok(row.min.x > -0.97 && row.max.x < 0.97)
})
