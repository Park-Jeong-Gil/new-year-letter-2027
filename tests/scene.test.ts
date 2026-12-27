import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { makeBird } from '../src/scene/bird.ts'
import { blossomKit } from '../src/scene/blossom.ts'
import { cloudScroll, goldCloud } from '../src/scene/clouds.ts'
import { makeDeckModel } from '../src/scene/props.ts'
import { pavilion } from '../src/scene/pavilion.ts'
import { letterRest } from '../src/scene/desk.ts'
import { makeInkProjection } from '../src/scene/paper.ts'
import { mountains } from '../src/scene/ranges.ts'
import { deckZ, makeBalustrade, makeVeranda } from '../src/scene/veranda.ts'
import { release } from '../src/scene/shapes.ts'

test('letter text meets at the fold and lands at the same pixels as the reading view', () => {
  const project = makeInkProjection()
  for (const [w, h, width, height, top] of [
    [390, 844, 358, 413.5, 194.25],
    [1366, 850, 612, 514, 126],
    [568, 320, 536, 405, -76],
  ]) {
    const camera = new T.PerspectiveCamera(36, w / h, 0.32, 120)
    camera.position.set(0.12, 0.5, 8.6)
    camera.lookAt(0, -1.5, 0)
    camera.updateMatrixWorld()
    const rect = { left: (w - width) / 2, top, width, height }
    const distance = 1.72
    const pixel = (2 * distance * Math.tan(Math.PI / 10)) / h
    const sheet = new T.Group()
    const flap = new T.Group()
    sheet.add(flap)
    sheet.position
      .set(0, ((h - height) / 2 - top) * pixel, -distance)
      .applyQuaternion(camera.quaternion)
      .add(camera.position)
    sheet.quaternion.copy(camera.quaternion)
    sheet.scale.set(width * pixel, height * pixel, 0.73)
    for (const angle of [1, 0.5, 0]) {
      flap.rotation.x = angle
      sheet.updateMatrixWorld(true)
      const transform = project(camera, flap, rect, w, h)
      for (const x of [0, width / 2, width]) {
        for (const y of angle ? [height / 2] : [0, height / 2, height]) {
          const point = new T.Vector3(x, y, 0).applyMatrix4(transform)
          assert.ok(Math.abs(point.x - x) < 1e-6 && Math.abs(point.y - y) < 1e-6)
        }
      }
    }
  }
})

test('shell reliefs stay thin and the mountain layers separate in depth across the lake', () => {
  const ridges = mountains()
  const clouds = [cloudScroll(true), cloudScroll(false), goldCloud(true), goldCloud(false)]
  const bounds = (piece: T.Object3D) => {
    const box = new T.Box3().setFromObject(piece)
    const size = box.getSize(new T.Vector3())
    assert.ok(size.z > 0 && size.z < size.y * 0.1)
    return box
  }
  const layers = ridges.children.map(bounds)
  assert.equal(layers.length, 4)
  for (const [i, layer] of layers.entries()) {
    // Each range must extend below the waterline even when seen obliquely.
    assert.ok(layer.min.y < -1.56 && layer.max.y > -1.56)
    if (i > 0) assert.ok(layers[i - 1].max.z < layer.min.z)
  }
  for (const cloud of clouds) {
    bounds(cloud)
    release(cloud)
  }
  release(ridges)
})

test('the pavilion and winter pines fit a shallow relief at the waterline', () => {
  const model = pavilion()
  const box = new T.Box3().setFromObject(model)
  const size = box.getSize(new T.Vector3())
  assert.ok(size.z > 0 && size.z < size.y * 0.25)
  assert.ok(box.min.y <= 0 && box.max.y > 0)
  model.traverse((obj) => {
    if (obj instanceof T.Mesh) {
      assert.ok(obj.geometry.getAttribute('position').array.every(Number.isFinite))
    }
  })
  release(model)
})

test('the landing point meets the desk groove across the full width of the envelope', () => {
  const { root, desk, surface, restingPoint } = makeDeckModel(blossomKit(), new T.Texture())
  root.position.set(0, -1.3, deckZ)
  root.rotation.y = 0.067
  root.updateMatrixWorld()
  const point = new T.Vector3()
  restingPoint(point, 0, 0.195)
  assert.ok(Math.abs(point.y - surface.getWorldPosition(new T.Vector3()).y - letterRest) < 1e-6)
  const ray = new T.Raycaster()
  for (const x of [-0.646, 0, 0.646]) {
    const start = desk.localToWorld(new T.Vector3(x, 1, 0.195))
    ray.set(start, new T.Vector3(0, -1, 0))
    const hit = ray.intersectObject(desk)[0]
    assert.ok(hit && Math.abs(hit.point.y - point.y) < 1e-6)
  }
  release(root)
})

test('the bill follows the animated skull and the wings fan out without a degenerate frame', () => {
  const { root, tip, pose } = makeBird()
  const wings: T.InstancedMesh[] = []
  root.traverse((o) => {
    if (o instanceof T.InstancedMesh && o.count > 20) wings.push(o)
    if (o instanceof T.SkinnedMesh) {
      const w = o.geometry.getAttribute('skinWeight')
      for (let i = 0; i < w.count; i++) assert.ok(Math.abs(1 - w.getX(i) - w.getY(i)) < 1e-6)
    }
  })
  assert.equal(wings.length, 2)
  const matrix = new T.Matrix4()
  const bill = new T.Vector3()
  let folded = 0,
    extended = 0
  for (let tick = 0; tick <= 24; tick++) {
    const spread = tick / 24
    pose(tick * 0.08, spread, 0.66 * Math.sin(tick * 0.54), spread)
    root.updateMatrixWorld(true)
    const grip = tip.getWorldPosition(new T.Vector3())
    if (tick) assert.ok(grip.distanceTo(bill) < 0.15)
    bill.copy(grip)
    for (const wing of wings) {
      for (let i = 0; i < wing.count; i++) {
        wing.getMatrixAt(i, matrix)
        assert.ok(matrix.elements.every(Number.isFinite))
        assert.ok(matrix.determinant() > 0)
        const span = Math.abs(new T.Vector3(1, 0, 0).applyMatrix4(matrix).z)
        if (tick === 0) folded = Math.max(folded, span)
        if (tick === 24) extended = Math.max(extended, span)
      }
    }
  }
  assert.ok(extended > folded * 3)
  release(root)
})

test('ornaments cull outside bays in portrait and restore them on resize', () => {
  const { root, fit } = makeBalustrade(blossomKit())
  function instances(width: number) {
    fit(width)
    let n = 0
    root.traverse((o) => {
      if (o instanceof T.InstancedMesh) {
        assert.ok(o.count > 0 && o.count <= o.instanceMatrix.count)
        n += o.count
      }
    })
    return n
  }
  const wide = instances(11)
  assert.ok(instances(2) < wide)
  assert.equal(instances(11), wide)
  release(root)
})

test('the rail stays level and meets the deck throughout opening, even at screen edges', () => {
  const kit = blossomKit()
  const { root: deck, surface } = makeDeckModel(kit, new T.Texture())
  const { root, rail, pose } = makeVeranda(kit, deck)
  const probe = new T.Raycaster()
  for (const aspect of [390 / 844, 1440 / 900, 21 / 9, 32 / 9]) {
    const camera = new T.PerspectiveCamera(36, aspect, 0.32, 120)
    const close = deckZ + 4.04 / Math.min(1, aspect * 1.19)
    for (let step = 0; step <= 16; step++) {
      const t = step / 16
      const approach = 1 - t
      const pan = 0.22 * Math.sin(t * 9)
      camera.position.set(pan, 1.05 * approach, T.MathUtils.lerp(close, 8.6, t))
      camera.lookAt(
        pan * 0.22,
        -(aspect < 0.53 ? 0.317 : 0.707) * approach - (aspect < 1 ? 1.33 * t : 0),
        deckZ * approach,
      )
      camera.updateMatrixWorld()
      pose(camera, aspect, approach)
      root.updateMatrixWorld()
      const cap = (x: number) => rail.localToWorld(new T.Vector3(x, 0.337, 0)).project(camera)
      const left = cap(-1)
      const right = cap(1)
      assert.ok(Math.abs(left.y - right.y) < 1e-9)

      // From just above the varnish, trace along the floor towards the
      // lower panel. It must hit the rail before reaching the floor's end.
      const rear = surface.position.z - surface.geometry.parameters.height / 2
      const direction = new T.Vector3(0, 0, -1).transformDirection(deck.matrixWorld)
      const y = surface.position.y + 0.001
      const seam = deck.worldToLocal(rail.getWorldPosition(new T.Vector3()))
      const row = deck.localToWorld(new T.Vector3(0, y, seam.z)).project(camera)
      for (const x of [-1, 0, 1]) {
        const start = deck.worldToLocal(new T.Vector3(x, row.y, row.z).unproject(camera))
        assert.ok(Math.abs(start.x) < surface.geometry.parameters.width / 2)
        start.z = 0
        probe.set(deck.localToWorld(start), direction)
        probe.far = -rear * root.scale.z
        assert.ok(probe.intersectObject(rail).length > 0, `gap at aspect ${aspect}, t=${t}, x=${x}`)
      }
    }
  }
  release(root)
})
