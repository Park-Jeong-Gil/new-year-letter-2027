import * as T from 'three'
import { batch, block, nacre } from './inlay'
import type { BlossomKit } from './blossom'
import { ease, part, satin, strand } from './shapes'
import { hanji } from './textures'

function hingedPaper(kit: BlossomKit) {
  const root = new T.Group()
  const frame = satin('#b48038', 0.42, 0.35)
  const gold = satin('#edbd68', 0.42, 0.32)
  const paper = new T.MeshBasicMaterial({ map: hanji(false), toneMapped: false })
  const halves = [-1, 1].map((side) => {
    const hinge = part(root, new T.Group())
    const edge = part(hinge, new T.Group())
    block(edge, frame, [0, 0.25 * side, -0.005], [1, 0.5, 0.005])
    // Hanji on both faces, with a thin gilded cut edge on the fold.
    block(edge, paper, [0, 0.25 * side, -0.008], [0.995, 0.499, 0.0015])
    block(edge, paper, [0, 0.25 * side, 0], [0.997, 0.5001, 0.006])
    for (const s of [-1, 1]) {
      for (const d of [0.018, 0.025]) {
        const m = d === 0.018 ? frame : gold
        block(edge, m, [(0.5 - d) * s, (side * (0.5 - d)) / 2, 0.0035], [0.0019, 0.5 - d, 0.002])
        block(edge, m, [0, side * (0.5 - d), 0.0035], [1 - 2 * d, 0.0019, 0.002])
      }
      // The corner is a miniature of the plum sprig on the veranda.
      const corner = part(edge, new T.Group(), [s * 0.468, side * 0.468, 0.004])
      corner.scale.set(-s, -side, 0.37)
      strand(
        corner,
        frame,
        [
          [0, 0, 0],
          [0.031, 0.008, 0.001],
          [0.058, 0.003, 0.002],
          [0.091, 0.008, 0.001],
        ],
        0.0011,
      )
      strand(
        corner,
        frame,
        [
          [0, 0, 0],
          [0.007, 0.018, 0],
          [0.004, 0.055, 0.001],
        ],
        0.001,
      )
      kit.set(corner, kit.white, [0.011, 0.011, 0.003], 0.02, 0.36, -0.14)
      kit.set(corner, kit.rose, [0.054, 0.004, 0.005], 0.012, 0.21, -0.06)
      kit.set(corner, kit.bud, [0.003, 0.043, 0.005], 0.016, 1.2, 0.12)
      kit.set(corner, kit.leaf, [0.026, 0.008, 0.003], 0.023, 0.58, -0.11)
      kit.set(corner, kit.leaf, [0.066, 0.005, 0.003], 0.023, 0.14, 0.04)
    }
    batch(edge)
    return hinge
  })
  return { root, top: halves[1], bottom: halves[0] }
}

// Map the browser's top-left text coordinates into the hinged paper's
// unit square, then project back to CSS pixels relative to the read card.
export function makeInkProjection() {
  const local = new T.Matrix4()
  const css = new T.Matrix4()
  return (
    camera: T.Camera,
    face: T.Object3D,
    rect: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>,
    w: number,
    h: number,
  ) => {
    local.makeScale(1 / rect.width, -1 / rect.height, 1).setPosition(-0.5, 0.5, 0)
    return css
      .makeScale(w / 2, -h / 2, -1)
      .setPosition(w / 2 - rect.left, h / 2 - rect.top, 0)
      .multiply(camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse)
      .multiply(face.matrixWorld)
      .multiply(local)
  }
}

function plaque(primary: boolean) {
  const button = new T.Group()
  const face = primary ? nacre('#09443d', 0.074, 1.4) : satin('#fff5dc')
  if (!primary) face.emissive.set('#6e6148')
  else face.emissive.set('#002a24')
  // The front is exactly on the measured plane. The native button draws
  // the one-pixel gold rim, independent of camera parallax and pixel ratio.
  block(button, face, [0, 0, -0.004], [1, 1, 0.008])
  return button
}

// A translucent layer just behind the sheet and title keeps the enamel
// visible, but softens the darkest strokes as the reader unfolds the letter.
function paperBackdrop() {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { strength: { value: 0 }, reading: { value: 0 } },
    vertexShader: `
      varying vec2 at;
      void main(){
        at=position.xy;
        gl_Position=vec4(at,0.704,1.);
      }
    `,
    fragmentShader: `
      varying vec2 at;
      uniform float strength;
      uniform float reading;
      void main(){
        float edge=smoothstep(.1,1.5,length(at*vec2(1.,.84)));
        vec3 veil = mix(vec3(.995,.937,.838), vec3(.80,.812,.773),edge);
        veil = mix(veil,vec3(.295,.362,.35),.74*reading);
        float opacity = mix(.39-.175*edge, .50+.047*edge,reading);
        gl_FragColor=vec4(veil,opacity*strength);
      }
    `,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  mesh.frustumCulled = false
  mesh.renderOrder = 6
  return mesh
}

export function makeStationery(kit: BlossomKit) {
  const sheet = hingedPaper(kit)
  const projectInk = makeInkProjection()
  const root = new T.Group()
  const backdrop = paperBackdrop()
  root.add(sheet.root, backdrop)
  const buttons = [part(root, plaque(false)), part(root, plaque(true))]
  const rule = new T.MeshBasicMaterial({ color: '#d6c7aa' })
  const lines = Array.from({ length: 5 }, () => block(root, rule, [0, 0, 0], [1, 1, 0.001]))
  const target = new T.Vector3(),
    dimensions = new T.Vector3()
  const point = new T.Vector3()
  const viewport = (camera: T.Camera, bounds: DOMRect, w: number, h: number, d: number, inset = 0) => {
    const unit = (2 * d * Math.tan(Math.PI / 10)) / h
    target.set(
      (bounds.left + (bounds.width - w) / 2) * unit,
      ((h - bounds.height) / 2 - bounds.top) * unit,
      -d,
    )
    target.applyQuaternion(camera.quaternion).add(camera.position)
    dimensions.set((bounds.width - inset * 2) * unit, (bounds.height - inset * 2) * unit, 0.73)
  }
  // t runs from a sealed envelope (0) to the screen-aligned sheet (1).
  function pose(
    camera: T.Camera,
    w: number,
    h: number,
    env: T.Group,
    t: number,
    reader: boolean,
    hide: number,
    settled: boolean,
    morph: number,
    entrance: number,
  ) {
    const sheetEl = document.getElementById(reader ? 'reading-paper' : 'writing-paper')
    root.visible = t > 0 && hide < 1 && !!sheetEl
    if (!root.visible || !sheetEl) return
    const r = sheetEl.getBoundingClientRect()
    if (morph < 1) {
      const start = document.getElementById('reading-paper')!.getBoundingClientRect()
      for (const key of ['x', 'y', 'width', 'height'] as const)
        r[key] = T.MathUtils.lerp(start[key], r[key], morph)
    }
    const out = ease(t, 0.23, 1)
    const open = ease(t, 0.39, 0.91)
    backdrop.material.uniforms.strength.value = ease(t, 0.54, 1) * (1 - hide) * (1 - entrance)
    backdrop.material.uniforms.reading.value = reader ? 1 : 1 - morph
    viewport(camera, r, w, h, 1.72)
    target.y -= hide * 1.37
    const note = sheet.root
    point.set(0, 0.315 + 0.798 * ease(t, 0.015, 0.33), 0.03 + 0.116 * ease(t, 0.26, 0.41))
    point.multiply(env.scale).applyQuaternion(env.quaternion).add(env.position)
    note.position.lerpVectors(point, target, out)
    note.quaternion.slerpQuaternions(env.quaternion, camera.quaternion, out)
    note.rotateY(0.24 * Math.sin(Math.PI * out))
    note.rotateX(-hide * 0.84 - 0.17 * Math.sin(morph * Math.PI))
    note.scale.set(1.175, 1.32, 0.58).multiply(env.scale).lerp(dimensions, out)
    // During the first reveal the sheet, rules and lacquer buttons travel
    // as a single object, pivoting around the center of the paper.
    root.position.set(0, 0, 0)
    root.quaternion.identity()
    if (entrance > 0) {
      const axis = point.set(1, 0, 0).applyQuaternion(camera.quaternion)
      root.quaternion.setFromAxisAngle(axis, -0.36 * entrance)
      root.position.copy(note.position).applyQuaternion(root.quaternion).negate().add(note.position)
      root.position.add(
        point.set(0, -1.04, -0.24).applyQuaternion(camera.quaternion).multiplyScalar(entrance),
      )
    }
    sheet.top.rotation.x = Math.PI * (1 - open)
    const ink = !settled && document.getElementById('fold-ink')
    if (ink) {
      // The inside faces are hidden until the upper flap passes vertical.
      const opacity = ease(open, 0.5, 0.8) * (reader ? 1 : 1 - ease(t, 0.91, 1))
      ink.style.opacity = String(opacity)
      if (opacity > 0) {
        const bounds = reader ? r : ink.getBoundingClientRect()
        camera.updateMatrixWorld()
        note.updateWorldMatrix(true, true)
        ink.toggleAttribute('data-flat', open === 1)
        const top = ink.firstElementChild as HTMLElement
        const bottom = ink.lastElementChild as HTMLElement
        top.style.transform = `matrix3d(${projectInk(camera, sheet.top, bounds, w, h).elements})`
        if (open < 1)
          bottom.style.transform = `matrix3d(${projectInk(camera, sheet.bottom, bounds, w, h).elements})`
      }
    }
    const area = document.getElementById('body')
    if (settled && !reader && area) {
      const bounds = area.getBoundingClientRect()
      const step = Number.parseFloat(getComputedStyle(area).lineHeight)
      for (const [i, line] of lines.entries()) {
        line.visible = (i + 1) * step <= bounds.height + 0.5
        if (!line.visible) continue
        const rect = new DOMRect(bounds.left, bounds.top + step * (i + 1) - 1, bounds.width, 1)
        viewport(camera, rect, w, h, 1.712)
        line.position.copy(target)
        line.quaternion.copy(camera.quaternion)
        line.scale.copy(dimensions)
      }
    } else
      lines.forEach((line) => {
        line.visible = false
      })
    for (let i = 0; i < 2; i++) {
      const el = reader
        ? document.querySelector(i ? '.after .primary' : '.after .secondary')
        : document.getElementById(i ? 'send-letter' : 'preview-letter')
      const button = buttons[i]
      button.visible = settled && !!el && hide === 0
      if (!button.visible || !el) continue
      // Stop the textured face halfway under the CSS rim to hide subpixel seams.
      viewport(camera, el.getBoundingClientRect(), w, h, 1.701, 0.5)
      button.position.copy(target)
      button.quaternion.copy(camera.quaternion)
      button.scale.copy(dimensions)
    }
  }
  return { root, pose }
}
