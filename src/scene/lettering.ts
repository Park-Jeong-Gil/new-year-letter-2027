import * as T from 'three'
import glyphs from './lettering.json'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import sheepSeal from '../ram.svg?raw'
import { batch, nacre } from './inlay'
import { satin } from './shapes'

// 근하신년 in Deogon Princess and 2027 in Nanum Myeongjo Bold (see docs/art.md).
// Each glyph has an ink face, a slightly rounded shoulder and a gold edge.
function carve(word: typeof glyphs.title, face: T.Material, edge: T.Material) {
  const result = new T.Group()
  let advance = 0
  for (const { commands, width } of word) {
    const path = new T.ShapePath()
    for (const [cmd, x, y, u, v, a, b] of commands) {
      if (cmd === 0) path.moveTo(x, y)
      if (cmd === 1) path.lineTo(x, y)
      if (cmd === 2) path.quadraticCurveTo(x, y, u, v)
      if (cmd === 3) path.bezierCurveTo(x, y, u, v, a, b)
      if (cmd === 4) path.currentPath?.closePath()
    }
    const geometry = new T.ExtrudeGeometry(path.toShapes(false), {
      depth: 35,
      bevelThickness: 3,
      bevelSize: 2.1,
      bevelSegments: 2,
      curveSegments: 4,
    })
    geometry.translate(advance, 0, 0)
    result.add(new T.Mesh(geometry, [face, edge]))
    advance += width
  }
  const bounds = new T.Box3().setFromObject(result)
  const mid = bounds.getCenter(new T.Vector3())
  for (const child of result.children) child.position.sub(mid)
  return { result, size: bounds.getSize(new T.Vector3()) }
}

// Carve the same red ram used on the signature into the masthead seal.
function redSeal() {
  const group = new T.Group()
  const { paths } = new SVGLoader().parse(sheepSeal)
  paths.forEach((path, i) => {
    const material = new T.MeshBasicMaterial({ color: path.color })
    const geometry = new T.ExtrudeGeometry(SVGLoader.createShapes(path), {
      depth: i === 0 ? 8 : 1,
      bevelEnabled: false,
      curveSegments: 6,
    })
    geometry.translate(-50, -50, i === 0 ? -8 : i - 1)
    geometry.scale(0.01, -0.01, 0.01)
    material.side = T.DoubleSide
    group.add(new T.Mesh(geometry, material))
  })
  return batch(group)
}

export function makeMasthead() {
  const root = new T.Group()
  const gold = satin('#eeb961', 0.47, 0.26)
  const ink = nacre('#102923', 0.047, 0.002)
  const year = carve(glyphs.year, satin('#903d1f', 0.18), gold)
  const title = carve(glyphs.title, ink, gold)
  const stamp = redSeal()
  root.add(title.result, stamp, year.result)
  function pose(camera: T.Camera, w: number, h: number, amount: number, yaw: number) {
    const host = document.querySelector('header')
    root.visible = !!host && amount > 0
    if (!host || !root.visible) return
    const distance = 1.82
    const unit = (distance * 2 * Math.tan(Math.PI / 10)) / h
    root.position
      .set(0, (1 - amount) * h * unit * 0.23, -distance)
      .applyQuaternion(camera.quaternion)
      .add(camera.position)
    root.quaternion.copy(camera.quaternion)
    root.scale.setScalar(unit)
    const align = (model: T.Group, selector: string) => {
      const rect = host.querySelector(selector)!.getBoundingClientRect()
      model.position.set(rect.left + (rect.width - w) / 2, (h - rect.height) / 2 - rect.top, 0)
      model.rotation.y = yaw * 0.095
      return rect
    }
    const box = align(title.result, 'h1')
    const k = box.width / title.size.x
    title.result.scale.set(k * amount, k * amount, k * 1.3)
    const tag = align(stamp, '.seal')
    stamp.scale.set(tag.width * 0.9 * amount, tag.height * 0.91 * amount, tag.width)
    stamp.rotation.z = -0.11
    const span = align(year.result, '.year span')
    year.result.visible = span.width > 0
    year.result.scale.setScalar((span.width / year.size.x) * amount)
  }
  return { root, pose }
}
