import * as T from 'three'
import { bags, type Bag } from '../fortunes'
import { desktop } from './desk'
import { gilding } from './finish'
import { batch, samples, surface } from './inlay'
import { ease, oval, part, satin, strand, type XYZ } from './shapes'

export const pouchRow = { pitch: 0.606, depth: 0.42, turn: 0.132 }
const { pitch, depth, turn } = pouchRow
const exchange = 0.31
const unit = 0.00366
const collar = (159 - 55) * unit
const handleHeight = 0.901
const { sin, cos, PI } = Math

// Width and depth of horizontal sections, in the embroidery's 160 × 178 coordinate system.
// The seams draw inward near the neck and the bottom has a flat gusset.
const sections = [
  [55, 28, 14],
  [63, 33, 17],
  [73, 46, 22],
  [85, 71, 26],
  [98, 67, 30],
  [119, 63, 31],
  [140, 55, 27],
  [152, 40, 21],
  [158, 26, 13],
  [159, 0, 0],
]

export function makePouch(bag: Bag, map: T.Texture) {
  const root = new T.Group()
  const gold = gilding()
  const cloth = satin(bag.silk, 0.08, 0.49)
  const knot = satin(bag.cord, 0.12, 0.4)
  const silk = satin('#fffaf5', 0.06, 0.55)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  silk.map = map
  const body = surface(root, silk, 64, 36, (u, v) => {
    const t = v * (sections.length - 1)
    const a = Math.min(Math.floor(t), sections.length - 2)
    const at = (i: number) => T.MathUtils.lerp(sections[a][i], sections[a + 1][i], t - a)
    const theta = (u - 0.5) * 2 * PI
    const fold = sin(12 * theta + 0.8 * v) * (1 - ease(v, 0, 0.67))
    return [
      sin(theta) * (at(1) + fold) * unit,
      (159 - at(0)) * unit,
      cos(theta) * (at(2) + 2.4 * fold) * unit,
    ]
  })
  const { uv, position } = body.geometry.attributes
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (80 + position.getX(i) / unit) / 160, (19 + position.getY(i) / unit) / 178)
  }

  // Fluted silk, gold piping, a double drawstring and two knotted loops.
  function ruffle(u: number, v: number): XYZ {
    const a = 2 * PI * u
    const pleat = sin(14 * a)
    return [
      (0.1 + 0.059 * v + 0.009 * pleat) * sin(a),
      collar + v * (0.13 + 0.012 * pleat + 0.011 * cos(a * 2)),
      (0.053 + 0.032 * v + 0.014 * pleat) * cos(a),
    ]
  }
  surface(root, cloth, 96, 5, ruffle)
  for (const t of [0.87, 1])
    strand(
      root,
      gold,
      samples(100, (u) => ruffle(u, t)),
      t === 1 ? 0.005 : 0.0025,
    )
  for (const dy of [-0.009, 0.006]) {
    strand(
      root,
      gold,
      samples(40, (a) => [0.106 * sin(a * PI * 2), collar + dy, 0.065 * cos(a * PI * 2)]),
      0.008,
    )
  }
  for (const s of [-1, 1]) {
    const ear = part(root, new T.Group(), [0, collar, 0])
    ear.scale.x = s
    strand(
      ear,
      gold,
      [
        [0.08, 0, -0.02],
        [0.162, 0.03, -0.017],
        [0.248, 0.11, -0.007],
        [0.27, 0.066, 0.008],
        [0.215, 0.004, 0.016],
        [0.105, -0.01, 0.012],
        [0.068, 0.004, 0],
      ],
      0.01,
    )
    strand(
      ear,
      knot,
      [
        [0.073, -0.007, 0.042],
        [0.161, -0.014, 0.028],
        [0.213, 0.025, 0.029],
        [0.204, 0.048, 0.022],
        [0.108, 0, 0.029],
      ],
      0.008,
    )
    strand(
      ear,
      knot,
      [
        [0, 0, 0.062],
        [0.054, 0.023, 0.084],
        [0.079, -0.019, 0.073],
        [0.047, -0.037, 0.08],
        [0, -0.009, 0.09],
        [0.08, -0.106, 0.104],
      ],
      0.009,
    )
    oval(ear, gold, [0.08, -0.106, 0.104], [0.016, 0.016, 0.016])
  }
  oval(root, gold, [0, collar - 0.011, 0.096], [0.047, 0.047, 0.023])
  const medallion = part(root, new T.Mesh(new T.CircleGeometry(0.04, 32), silk), [
    0,
    collar - 0.011,
    0.119,
  ])
  const stamp = medallion.geometry.attributes.uv
  for (let i = 0; i < stamp.count; i++)
    stamp.setXY(i, (70 + 20 * stamp.getX(i)) / 160, (110 + 20 * stamp.getY(i)) / 178)
  batch(root)
  root.children.forEach((mesh) => {
    mesh.castShadow = true
  })
  return root
}

// Depart with the letter to the right. Change cargo beyond the frame, then
// re-enter on the left and join the existing descent toward the veranda.
export function giftFlight(u: number, aspect: number, wide: number) {
  const outbound = u < exchange
  const flight = T.MathUtils.clamp((u - exchange) / 0.57, 0, 1)
  const lift = ease(u, 0.067, 0.206)
  const exit = outbound
    ? Math.max(0, (u - 0.089) / (exchange - 0.089)) ** 2.2
    : Math.max(0, 1 - flight / 0.39) ** 1.65
  const reach = (wide + 3.5) * aspect * 0.34 + 2.55
  return {
    outbound,
    flight,
    wingbeats: 3 * Math.min(u / exchange, 1),
    flying: lift * (1 - ease(flight, 0.21, 0.38)),
    x: (outbound ? 1 : -1) * reach * exit,
    y: 0.8 * lift * (1 - ease(flight, 0.08, 0.42)) + 0.88 * exit,
    z: -3.4 * exit,
    scale: 1 - 0.38 * exit,
  }
}

// Let the morning mist brighten the distant ridges behind the title. A
// depth-tested plane keeps the bird, railing and desk in front of the light.
function morningMist(root: T.Group) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { amount: { value: 0 } },
    vertexShader: `
      varying vec4 clip;
      void main(){
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        clip = gl_Position;
      }
    `,
    fragmentShader: `
      varying vec4 clip;
      uniform float amount;
      void main(){
        float veil = .26 + .67*smoothstep(.16,.73,clip.y/clip.w);
        gl_FragColor=vec4(1.,.952,.858,amount*veil);
      }
    `,
  })
  const mesh = part(root, new T.Mesh(new T.PlaneGeometry(60, 30), material), [0, 0, -0.39])
  mesh.renderOrder = 1
  return (amount: number) => {
    mesh.visible = amount > 0
    material.uniforms.amount.value = amount
  }
}

// Short glints follow the two new bags as they open out on the desk.
function gleam(root: T.Group) {
  const shape = new T.Shape()
  shape.moveTo(0, 1)
  for (let i = 1; i < 9; i++) {
    const r = i % 2 ? 0.23 : 1
    shape.lineTo(sin((i * PI) / 4) * r, cos((i * PI) / 4) * r)
  }
  const sparks = part(
    root,
    new T.InstancedMesh(
      new T.ShapeGeometry(shape),
      new T.MeshBasicMaterial({ color: '#fff1b5', toneMapped: false }),
      16,
    ),
  )
  sparks.frustumCulled = false
  const point = new T.Object3D()
  return (base: T.Vector3, t: number) => {
    sparks.visible = t > 0.785 && t < 1
    if (!sparks.visible) return
    sparks.position.copy(base)
    for (let i = 0; i < sparks.count; i++) {
      const n = Math.floor(i / 2)
      const side = i % 2 === 0 ? -1 : 1
      const f = T.MathUtils.clamp((t - 0.785 - (n % 3) * 0.016 - (side > 0 ? 0.017 : 0)) / 0.164, 0, 1)
      const r = sin(PI * f) * (0.019 + 0.008 * (n % 4))
      point.position.set(
        side * (0.177 + f * (0.24 + n * 0.088)),
        0.135 + 0.28 * f + cos(5 * n) * 0.193 + 0.21 * sin(PI * f),
        0.16,
      )
      point.rotation.z = n + f
      point.scale.set(r, r * 1.52, r)
      point.updateMatrix()
      sparks.setMatrixAt(i, point.matrix)
    }
    sparks.instanceMatrix.needsUpdate = true
  }
}

export function makeGifts(
  desk: T.Group,
  shadeAt: (w: number, d: number, y: number, z: number) => T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>,
) {
  const root = new T.Group()
  const mist = morningMist(root)
  const sparkle = gleam(root)
  const loader = new T.TextureLoader()
  const pieces = bags.map((bag, i) => {
    const model = makePouch(bag, loader.load(bag.image))
    root.add(model)
    const shadow = shadeAt(0.62, 0.25, desktop + 0.002, depth)
    shadow.position.x = (i - 1) * pitch
    shadow.visible = false
    return { model, shadow, hover: 0, lift: 0 }
  })
  const handle = part(pieces[1].model, new T.Group(), [0, collar, 0])
  const gold = gilding()
  for (const s of [1, -1])
    strand(
      handle,
      gold,
      [
        [0.097 * s, 0, 0],
        [0.083 * s, 0.185, 0],
        [0.038 * s, 0.393, 0],
        [0, handleHeight - collar, 0],
      ],
      0.007,
    )

  const base = new T.Vector3(),
    projected = new T.Vector3()
  function aimButtons(el: HTMLElement, camera: T.Camera) {
    camera.updateMatrixWorld()
    projected.copy(base).project(camera)
    const bottom = (1 - projected.y) * 50
    projected.copy(base).addScaledVector(up, 0.594).project(camera)
    const top = (1 - projected.y) * 50
    projected.copy(base)
    projected.x += 1.5 * pitch
    projected.y += 0.27
    projected.project(camera)
    el.style.width = (projected.x * 100).toFixed(3) + '%'
    el.style.top = top.toFixed(3) + '%'
    el.style.height = (bottom - top).toFixed(3) + '%'
  }
  const up = new T.Vector3(0, 1, 0)
  function pose(
    camera: T.Camera,
    grip: T.Vector3,
    swing: number,
    journey: number,
    release: number,
    dt: number,
    fade = 1,
  ) {
    root.visible = journey >= exchange && fade > 0
    if (!root.visible) {
      pieces.forEach(({ shadow }) => {
        shadow.visible = false
      })
      return
    }
    const controls = document.getElementById('pouch-choices')
    const choice = document.querySelector<HTMLElement>('.result [data-pouch]')?.dataset.pouch
    desk.localToWorld(base.set(0, desktop, depth))
    mist(ease(journey, 0.8, 1) * fade)
    sparkle(base, journey)
    if (controls) aimButtons(controls, camera)
    handle.scale.y = Math.max(0.001, 1 - release)
    handle.visible = release < 1
    for (const [i, piece] of pieces.entries()) {
      const side = i - 1
      const { model, shadow } = piece
      const spread = ease(journey, side === -1 ? 0.785 : 0.813, side === -1 ? 0.974 : 1)
      const arc = side ? sin(spread * PI) : 0
      const active = controls?.children[i].matches('[data-hover] button:hover,:focus-visible')
      piece.hover = T.MathUtils.damp(piece.hover, active ? 1 : 0, 12, dt)
      piece.lift = T.MathUtils.damp(piece.lift, choice === String(i) ? 1 : 0, 8, dt)
      const h = piece.hover
      const lift = piece.lift
      let scale = side ? spread + 0.13 * arc : 1 + 0.21 * (1 - release)
      scale *= fade
      model.visible = scale > 0
      model.scale.setScalar(scale * (1 + 0.21 * lift))
      model.position.copy(base)
      model.position.x += side * (pitch * spread - 0.14 * lift)
      model.position.y += 0.102 * arc + 0.049 * h + 0.28 * lift
      model.position.z += -0.305 * arc + 0.033 * h + 0.12 * lift
      model.rotation.set(
        -0.065 * h - 0.19 * lift,
        side * (-turn * spread - 0.435 * arc) + 0.165 * h,
        -side * 0.19 * arc + 0.045 * h + 0.14 * lift,
      )
      if (!side && release < 1) {
        const angle = swing - 0.24 * (1 - ease(journey, 0.34, 0.62))
        model.rotation.z = angle * (1 - release)
        model.rotation.y = 0.29 * sin(45 * journey) * (1 - release)
        // Pivot at the tip of the bill even when the cord swings out of plane.
        projected
          .set(0, -handleHeight * scale, 0)
          .applyQuaternion(model.quaternion)
          .add(grip)
        model.position.lerp(projected, 1 - release)
      }
      shadow.visible = model.visible && release > 0
      shadow.material.opacity = release * scale * (1 - arc * 0.6 - h * 0.4) * (1 - lift * 0.75)
    }
  }
  return { root, pose }
}
