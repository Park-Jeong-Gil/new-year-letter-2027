import * as T from 'three'
import glyphs from './lettering.json'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import sheepSeal from '../ram.svg?raw'
import { batch } from './inlay'
import { ease, satin } from './shapes'
import { inCanvas, type Box } from './layout'

// 근하신년 in Deogon Princess and 2027 in Nanum Myeongjo Bold (see docs/art.md).
// Each glyph has an ink face, a slightly rounded shoulder and a gold edge.
function carve(
  word: typeof glyphs.title,
  face: T.Material,
  edge: T.Material,
  start: number,
  end: number,
) {
  const result = new T.Group()
  let advance = 0
  for (const [index, { commands, width }] of word.entries()) {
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
    // Trace each glyph downwards on a diagonal, overlapping the next
    // brushstroke. Front, side and bevel all use the same local coordinates.
    geometry.computeBoundingBox()
    const { min, max } = geometry.boundingBox!
    const position = geometry.getAttribute('position')
    const trail = new Float32Array(position.count)
    for (let n = 0; n < trail.length; n++) {
      const u = (position.getX(n) - min.x) / (max.x - min.x)
      const v = (max.y - position.getY(n)) / (max.y - min.y)
      const order = (index + 1.75 * (0.42 * u + 0.58 * v)) / (word.length + 0.75)
      trail[n] = start + (end - start) * order
    }
    geometry.setAttribute('writtenAt', new T.BufferAttribute(trail, 1))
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
  const ink = satin('#182d29', 0.24, 0.28)
  const dateInk = satin('#903d1f', 0.18)
  const pen = { value: 1 }
  for (const material of [dateInk, ink, gold]) {
    material.onBeforeCompile = (program) => {
      program.uniforms.pen = pen
      program.vertexShader =
        'attribute float writtenAt; varying float traceTime;\n' +
        program.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n traceTime = writtenAt;',
        )
      program.fragmentShader =
        'uniform float pen; varying float traceTime;\n' +
        program.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\n if (pen < traceTime + .003 * sin(vViewPosition.x * 740.)) discard;',
        )
    }
  }
  const year = carve(glyphs.year, dateInk, gold, 0.14, 0.294)
  const title = carve(glyphs.title, ink, gold, 0.258, 0.574)
  const stamp = redSeal()
  root.add(title.result, stamp, year.result)
  function pose(camera: T.Camera, canvas: Box, amount: number, yaw: number, intro: number) {
    const host = document.querySelector('header')
    root.visible = !!host && amount > 0 && host.offsetHeight > 0
    if (!host || !root.visible) return
    const { width: w, height: h } = canvas
    pen.value = intro
    if (intro < 1) {
      host.style.setProperty('--date-in', String(ease(intro, 0.09, 0.26)))
      host.style.setProperty('--words-in', String(ease(intro, 0.52, 0.73)))
    }
    const distance = 1.82
    const unit = (distance * 2 * Math.tan(Math.PI / 10)) / h
    root.position
      .set(0, (1 - amount) * h * unit * 0.23, -distance)
      .applyQuaternion(camera.quaternion)
      .add(camera.position)
    root.quaternion.copy(camera.quaternion)
    root.scale.setScalar(unit)
    const align = (model: T.Group, selector: string) => {
      const rect = inCanvas(host.querySelector(selector)!.getBoundingClientRect(), canvas)
      model.position.set(rect.left + (rect.width - w) / 2, (h - rect.height) / 2 - rect.top, 0)
      model.rotation.y = yaw * 0.095
      return rect
    }
    const box = align(title.result, 'h1')
    const k = box.width / title.size.x
    title.result.scale.set(k * amount, k * amount, k * 1.3)
    const tag = align(stamp, '.seal')
    const press = ease(intro, 0.535, 0.656)
    const size = amount * (1 + 0.37 * (1 - press) - 0.08 * Math.sin(Math.PI * ease(intro, 0.62, 0.735)))
    stamp.visible = intro >= 0.535
    stamp.position.z = (1 - press) * 38
    stamp.scale.set(tag.width * 0.9 * size, tag.height * 0.91 * size, tag.width)
    stamp.rotation.z = -0.11 + 0.15 * (1 - press)
    const span = align(year.result, '.year span')
    year.result.visible = span.width > 0
    year.result.scale.setScalar((span.width / year.size.x) * amount)
  }
  return { root, pose }
}
