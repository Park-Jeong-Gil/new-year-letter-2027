import * as T from 'three'
import { ease, part, satin, strand, vec, type XYZ } from './shapes'
import { loopDepth, loopHeight, maedeup } from './knot'
import { batch, block } from './inlay'
import { urushi } from './finish'
import type { BlossomKit } from './blossom'
import { lacquer, envelopePaper } from './textures'
import { letterRest, writingDesk } from './desk'
import { deckZ, railZ } from './veranda'
import { envelopeLines } from '../letters'

function face(parent: T.Object3D, material: T.Material, vertices: XYZ[], offset = 0) {
  const geometry = new T.BufferGeometry().setFromPoints(vertices.map(vec))
  geometry.setAttribute(
    'uv',
    new T.Float32BufferAttribute(
      vertices.flatMap(([x, y]) => [0.5 + x / 1.292, 0.5 + (offset + y) / 0.786]),
      2,
    ),
  )
  const triangles = []
  for (let i = 2; i < vertices.length; i++) triangles.push(0, i - 1, i)
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  return part(parent, new T.Mesh(geometry, material))
}

function nameTag() {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 240
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#512f20'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'right'

  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const mesh = new T.Mesh(
    new T.PlaneGeometry(0.5, 0.15625),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  return {
    mesh,
    sign(from: string, family: string) {
      // The red cord bisects the envelope. Stay inside the right-hand fold.
      const lines = envelopeLines(from)
      const maxSize = lines.length === 1 ? 106 : 92
      ctx.font = `400 ${maxSize}px ${family}`
      const width = Math.max(1, ...lines.map((line) => ctx.measureText(line).width))
      const size = Math.min(maxSize, Math.floor((maxSize * 530) / width))
      ctx.font = `400 ${size}px ${family}`
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const start = (canvas.height - (lines.length - 1) * size * 1.17) / 2
      lines.forEach((line, i) => ctx.fillText(line, 590, start + i * size * 1.17, 530))
      map.needsUpdate = true
    },
  }
}

export const folded = { halfWidth: 0.646, halfHeight: 0.393, scale: 0.7 }

// Rotate around the actual tip of the red loop, including its offset
// in front of the paper. Keep the letter small until the bird lets go.
export function hangLetter(
  root: T.Group,
  grip: T.Vector3,
  swing: number,
  side: number,
  released: number,
) {
  root.rotation.y = T.MathUtils.lerp(-0.32 * side, root.rotation.y, released)
  root.rotation.z = swing
  root.scale.setScalar(T.MathUtils.lerp(folded.scale, 1, released))
  root.position
    .set(0, folded.halfHeight + loopHeight, loopDepth)
    .multiplyScalar(-folded.scale)
    .applyQuaternion(root.quaternion)
    .add(grip)
}

export function makeEnvelope(fibre: HTMLImageElement, paper: T.Texture) {
  const root = new T.Group()
  root.rotation.order = 'YXZ'
  const { halfWidth: w, halfHeight: h } = folded
  const back = satin('#a17751'),
    cream = satin('#ffefd2'),
    ivory = satin('#fffefa')
  const texture = envelopePaper(fibre)
  cream.map = ivory.map = texture
  cream.emissive.setHex(0x493422)
  ivory.emissive.setHex(0x523d27)
  const foldLine = satin('#93795a', 0, 0.87)
  for (const surface of [cream, ivory]) {
    surface.bumpMap = texture
    surface.bumpScale = 0.0016
    surface.roughness = 0.81
  }
  part(root, new T.Mesh(new T.BoxGeometry(w * 2, h * 2, 0.043), back))
  face(root, cream, [
    [-w, -h, 0.047],
    [0, 0.09, 0.049],
    [w, -h, 0.047],
  ])
  for (const s of [-1, 1]) {
    face(root, ivory, [
      [s * w, -h, 0.04],
      [s * w, h, 0.04],
      [0, 0.016, 0.041],
    ])
    strand(
      root,
      foldLine,
      [
        [s * w, -h, 0.049],
        [0, 0.09, 0.05],
      ],
      0.002,
    )
  }
  const fold = part(root, new T.Group(), [0, h, 0.055])
  face(
    fold,
    ivory,
    [
      [-w, 0, 0],
      [0, -0.467, 0.003],
      [w, 0, 0],
    ],
    h,
  )
  strand(
    fold,
    foldLine,
    [
      [-w, 0, 0.002],
      [0, -0.467, 0.005],
    ],
    0.0022,
  )
  strand(
    fold,
    foldLine,
    [
      [w, 0, 0.002],
      [0, -0.467, 0.005],
    ],
    0.0022,
  )
  const { loop, bow, belt } = maedeup(root, h, paper)
  const label = nameTag()
  part(root, label.mesh, [0.27, -0.285, 0.073])
  function pose(unhook: number, open: number, settle: number) {
    loop.scale.y = Math.max(0.001, 1 - unhook)
    const untie = ease(open, 0, 0.33)
    belt.scale.y = 1 - untie
    belt.visible = untie < 1
    bow.position.y = -0.012 - 0.248 * untie
    bow.rotation.z = untie * Math.PI * 0.68
    bow.scale.setScalar(1 - 0.35 * untie)
    const lift = ease(open, 0.17, 0.58)
    fold.rotation.x = -Math.PI * lift
    // Pull the crease flush with the back as the empty envelope tips down.
    fold.position.z = T.MathUtils.lerp(0.055, 0.0215, lift)
    root.rotation.x = T.MathUtils.lerp(-0.58 * unhook + 0.52 * untie, -Math.PI / 2, settle)
    root.rotation.y = -0.046 * unhook * (1 - untie)
    // Keep the lower fold inside the groove while the flap opens.
    const angle = root.rotation.x
    return {
      height: h * Math.cos(angle) - 0.0215 * Math.sin(angle),
      slide: T.MathUtils.lerp(0.195 + h * Math.sin(angle) + 0.0215 * Math.cos(angle), 0.24, settle),
    }
  }
  return { root, pose, sign: label.sign }
}

export function makeDeckModel(kit: BlossomKit, grain: T.Texture) {
  const deck = new T.Group()
  const width = 18
  const wood = urushi()
  wood.side = T.FrontSide
  wood.color.set('#777777')
  wood.clearcoat = 0.46
  wood.clearcoatRoughness = 0.35
  wood.map = grain
  const surface = part(deck, new T.Mesh(new T.PlaneGeometry(width, 6.88), wood), [0, -0.005, 1.75])
  surface.rotation.x = -Math.PI / 2
  wood.bumpMap = wood.map
  wood.bumpScale = 0.0017
  const shell = kit.inlay
  const trim = part(deck, new T.Group())
  for (const z of [-1.2, -0.67, 0.56, 1.85, 3.14]) {
    block(trim, shell.edge, [0, -0.004, z], [width, 0.004, 0.011])
  }
  for (const [x, z, r, k] of [
    [-1.21, 0.75, 1.2, 0.144],
    [1.04, 0.64, -0.47, 0.109],
    [-0.678, 0.84, 0.37, 0.077],
    [0.58, 1.17, 0.95, 0.072],
    [-0.79, -0.16, 1.15, 0.102],
  ]) {
    const fallen = shell.set(trim, k > 0.1 ? shell.white : shell.rose, [x, 0.006, z], k, r, -0.11)
    fallen.rotation.order = 'XYZ'
    fallen.rotation.x = -Math.PI * 0.5
    shell
      .set(trim, shell.leaf, [x + 0.093, 0.003, z + 0.071], k * 1.16, r - 0.91, -0.09)
      .rotation.set(-Math.PI * 0.5, 0, r - 0.91, 'XYZ')
  }
  // Close the area beneath the floor at shallow view angles.
  const backing = urushi()
  block(trim, backing, [0, -0.72, railZ - deckZ], [width, 1.43, 0.07])
  block(trim, backing, [0, -1.43, 1.75], [width, 0.1, 6.88])
  batch(trim)
  const desk = part(deck, writingDesk(kit, grain), [0, surface.position.y, 0])
  function restingPoint(target: T.Vector3, height: number, slide: number) {
    desk.localToWorld(target.set(0, letterRest, slide))
    target.y += height
  }
  return { root: deck, surface, desk, restingPoint }
}

export function makeDeck(kit: BlossomKit) {
  const model = makeDeckModel(kit, lacquer())
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const shade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  shade.addColorStop(0, '#000000ce')
  shade.addColorStop(1, '#00000000')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 128, 128)
  const map = new T.CanvasTexture(canvas)
  function shadeAt(width: number, depth: number, y: number, z: number) {
    const shadow = part(
      model.desk,
      new T.Mesh(
        new T.PlaneGeometry(width, depth),
        new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
      ),
      [0, y, z],
    )
    shadow.rotation.x = -Math.PI / 2
    shadow.renderOrder = 3
    return shadow
  }
  shadeAt(2.97, 1.62, 0.003, 0)
  for (const side of [-1, 1]) {
    shadeAt(0.43, 1.72, 0.004, 0).position.x = 0.766 * side
  }
  const shadow = shadeAt(1.95, 0.77, letterRest + 0.001, 0.135)
  return {
    ...model,
    shadeAt,
    contact(amount: number) {
      shadow.visible = amount > 0
      shadow.material.opacity = 0.6 * amount
    },
  }
}
