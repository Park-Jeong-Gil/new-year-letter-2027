import * as T from 'three'
import { bags, type Bag } from '../fortunes'
import { desktop } from './desk'
import { batch, samples, surface } from './inlay'
import { brush, inkStroke } from './brush'
import { makePaperGrain, pigment } from './wash'
import { embroidery } from './embroidery'
import { ease, oval, part, vec, type XYZ } from './shapes'

export const pouchRow = { pitch: 0.606, depth: 0.414, turn: 0.132 }
const { pitch, depth, turn } = pouchRow
const exchange = 0.31
const collar = 0.377
const handleHeight = 0.901
const { sin, cos, PI } = Math
const circle = 2 * PI

// Height, half-width and depth from the flat gusset through the gathered neck.
const profile = new T.CatmullRomCurve3(
  [
    [0, 0.001, 0.001],
    [0, 0.103, 0.039],
    [0.014, 0.16, 0.062],
    [0.052, 0.204, 0.081],
    [0.122, 0.23, 0.101],
    [0.19, 0.225, 0.108],
    [0.252, 0.202, 0.099],
    [0.321, 0.144, 0.081],
    [0.357, 0.093, 0.058],
    [collar, 0.078, 0.051],
  ].map(([y, x, z]) => new T.Vector3(x, y, z)),
)

function fabric(bag: Bag, stitches: T.Texture, paper: T.Texture) {
  return brush(
    paper,
    `
    uniform sampler2D stitches;
    uniform vec3 silk;
    void main(){
      vec4 g = grain(rest.xy*1240.+rest.z*312.);
      float angle = (mark.x-.5)*6.2831853;
      float gather = smoothstep(.19,.38,rest.y);
      float fold = .54*cos(11.*angle+.92*sin(angle*3.)+rest.y*16.)+
                   .28*sin(17.*angle+rest.y*24.)+.18*sin(24.*angle-rest.y*8.);
      float edge = contour(.095*g.r+.043*g.g);
      vec3 n=normalize(faceNormal) * (gl_FrontFacing ? 1. : -1.);
      float light=dot(n,normalize(vec3(-.49,.81,.48)));
      float wet=light+.145*g.r+.083*g.g+fold*(.12+.41*gather);
      float glow=.25*smoothstep(-.76,.12,wet)+.46*smoothstep(-.19,.68,wet)+.29*smoothstep(.61,1.07,wet);
      float crease = 1.-.34*exp(-abs(rest.y-.373)*64.);
      float base = smoothstep(-.01,.155,rest.y);
      vec3 cloth = silk * (.59+.32*base+.46*glow);
      cloth = mix(cloth, sizing,.16*glow*glow+.033*g.r);
      cloth *= (.83+.17*smoothstep(.01,.1,rest.z));
      cloth += g.g*.056 + g.b*.059;
      // A woven jacquard of tiny staggered four-petal blossoms.
      vec2 q = (rest.xy + vec2(.016*gather*fold, .02*rest.z)) * 29.;
      q.x += .5*floor(q.y);
      vec2 v = fract(q)-.5;
      float petals=length(abs(v)-vec2(.083));
      float thread = 1.-smoothstep(.032,.084,petals);
      float visible=1.-smoothstep(.17,.57,length(fwidth(q)));
      cloth+=thread*visible*.056;
      vec4 stitch=texture2D(stitches, vec2(.5 + rest.x*2., .5 + (rest.y-.176)*2.));
      float mask=stitch.a*(1.-smoothstep(.314,.346,rest.y))*smoothstep(.002,.026,rest.z);
      float floss = (rest.x+.31*rest.y)*1800.;
      vec3 ivory=stitch.rgb*(.91+.10*glow+.08*g.b+.044*cos(floss)*(1.-smoothstep(.9,3.,fwidth(floss))));
      vec3 c = mix(cloth,ivory,mask)*crease;
      c=mix(c,silk*.33,edge*.73);
      gl_FragColor=vec4(c,1.);
    }
  `,
    { silk: { value: pigment(bag.silk) }, stitches: { value: stitches } },
  )
}

function cord(parent: T.Group, material: T.Material, points: XYZ[], radius: number, closed = false) {
  const curve = new T.CatmullRomCurve3(points.map(vec), closed)
  const geometry = new T.TubeGeometry(curve, Math.max(10, points.length * 4), radius, 7, closed)
  const uv = geometry.attributes.uv
  const turns = curve.getLength() / (radius * 6)
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * turns)
  part(parent, new T.Mesh(geometry, material))
}

export function makePouch(bag: Bag, map: T.Texture, paper: T.Texture = makePaperGrain()) {
  const root = new T.Group()
  const silk = fabric(bag, map, paper)
  const thread = inkStroke(paper, '#986036', '#ffe4a4', true)
  const knot = inkStroke(paper, bag.cord, bag.thread, true)
  const edge = inkStroke(paper, '#4c392d', '#be9263')
  const bead = inkStroke(paper, '#99846a', '#fff5d3')
  const lining = inkStroke(paper, '#211d20', bag.silk)
  const seed = bag.name === '솔잎' ? 1 : bag.name === '매화' ? 2 : 3
  const fold = (a: number, y: number) =>
    0.54 * cos(11 * a + 0.92 * sin(a * 3) + y * 16) +
    0.28 * sin(17 * a + y * 24) +
    0.18 * sin(24 * a - y * 8)
  surface(root, silk, 112, 36, (u, v) => {
    const { x, y, z } = profile.getPoint(v)
    const a = (u - 0.5) * circle
    const gather = ease(y, 0.18, 0.38)
    const pleat = fold(a, y) * (0.003 + 0.011 * gather + 0.003 * (1 - ease(y, 0, 0.12)))
    const hem = (0.002 * sin(5 * a + seed) + 0.0015 * sin(8 * a)) * (1 - ease(y, 0.012, 0.12))
    const w = x + pleat * ease(v, 0, 0.22)
    return [w * sin(a), Math.max(0, y + hem), (z + pleat * ease(v, 0, 0.22)) * cos(a)]
  })
  // A double layer of fabric turns back on itself, exposing a dark lining.
  function mouth(u: number, v: number, inset = 0): XYZ {
    const a = (u - 0.5) * circle
    const pleat = cos(9 * a + 0.56 * sin(3 * a) + seed * 0.63 + 0.48 * v) + 0.25 * cos(15 * a - 0.6 * v)
    const w = 0.077 + 0.073 * Math.pow(v, 1.35) + 0.012 * pleat - inset
    const h = 0.127 + 0.012 * cos(3 * a + seed) + 0.007 * sin(6 * a) + 0.007 * pleat - 0.017 * cos(a)
    return [w * sin(a), collar - 0.006 + v * h, (0.05 + 0.044 * v + 0.015 * pleat - inset) * cos(a)]
  }
  surface(root, silk, 120, 12, mouth)
  surface(root, lining, 120, 8, (u, v) => mouth(u, v, 0.007))
  surface(root, thread, 120, 2, (u, v) => mouth(u, 1, v * 0.007))
  surface(root, lining, 90, 1, (u, v) => {
    const [x, y, z] = mouth(u, 0.08)
    return [x * v, y, z * v]
  })
  for (const t of [0.846, 0.99]) {
    const lip = samples(145, (u) => mouth(u, t))
    lip.pop()
    const path = new T.CatmullRomCurve3(lip.map(vec), true)
    part(root, new T.Mesh(new T.TubeGeometry(path, 176, t > 0.9 ? 0.003 : 0.0014, 6, true), thread))
  }
  // Narrow woven cords pass round the neck before crossing at the front.
  for (const [i, dy] of [-0.014, 0, 0.013].entries()) {
    const belt = samples(18, (u) => [
      0.097 * sin(u * circle),
      collar + dy + 0.004 * sin(2 * u * circle),
      0.072 * cos(u * circle),
    ])
    belt.pop()
    cord(root, i === 1 ? knot : thread, belt, i === 1 ? 0.009 : 0.0058, true)
  }
  for (const s of [-1, 1]) {
    const half = part(root, new T.Group(), [0, collar, 0])
    half.scale.x = s
    const height = s > 0 ? 0.077 : 0.067
    cord(
      half,
      knot,
      [
        [0.007, 0, 0.084],
        [0.092, 0.023, 0.069],
        [0.159, height, 0.043],
        [0.181, height * 0.58, 0.033],
        [0.152, 0.005, 0.025],
        [0.093, -0.011, 0.048],
        [0.02, -0.008, 0.094],
      ],
      0.0074,
    )
    cord(
      half,
      thread,
      [
        [0.02, 0.006, 0.084],
        [0.098, 0.013, 0.076],
        [0.142, 0.04, 0.066],
        [0.154, 0.02, 0.062],
        [0.11, -0.002, 0.066],
        [0.026, -0.012, 0.096],
      ],
      0.0041,
    )
    // Interwoven petal loops, not a printed coin.
    cord(
      half,
      thread,
      [
        [0.006, -0.002, 0.092],
        [0.036, 0.018, 0.09],
        [0.064, -0.001, 0.082],
        [0.038, -0.023, 0.095],
        [0.005, 0.007, 0.102],
      ],
      0.0065,
    )
    cord(
      half,
      knot,
      [
        [0.003, 0.01, 0.088],
        [0.042, -0.009, 0.098],
        [0.034, -0.037, 0.095],
        [0.009, -0.043, 0.099],
        [0, -0.01, 0.097],
      ],
      0.0062,
    )
    oval(half, bead, [0.07, -0.006, 0.084], [0.01, 0.01, 0.01], 0, 14)
  }
  oval(root, edge, [0, collar - 0.005, 0.1], [0.028, 0.028, 0.012])
  oval(root, thread, [0, collar - 0.005, 0.104], [0.026, 0.026, 0.011])
  oval(root, bead, [0, collar - 0.005, 0.113], [0.018, 0.018, 0.01])
  // The two silk tassels hang at different heights and fan out over the flank.
  for (const s of [-1, 1]) {
    const x = s > 0 ? 0.166 : -0.151
    const y = s > 0 ? 0.247 : 0.29
    const z = s > 0 ? 0.09 : 0.083
    cord(
      root,
      s > 0 ? knot : thread,
      [
        [s * 0.045, collar - 0.007, 0.086],
        [s * 0.114, 0.347, 0.071],
        [x, 0.323, 0.077],
        [x, y + 0.007, z],
      ],
      0.0055,
    )
    oval(root, thread, [x, y + 0.011, z], [0.012, 0.008, 0.012], 0, 16)
    oval(root, bead, [x, y, z], [0.013, 0.014, 0.012], 0, 18)
    for (let j = 0; j < 15; j++) {
      const a = (j * circle) / 15
      const end = y - (s > 0 ? 0.134 : 0.088) + 0.003 * cos(3 * a)
      cord(
        root,
        j % 4 ? knot : thread,
        [
          [x + 0.009 * sin(a), y - 0.016, z + 0.008 * cos(a)],
          [x + 0.013 * sin(a) + s * 0.008, y - 0.047, z + 0.01 * cos(a)],
          [x + 0.022 * sin(a) + s * 0.014, end, z + 0.014 * cos(a) + 0.007],
        ],
        0.0048,
      )
    }
    for (const offset of [0.019, 0.026]) {
      oval(root, thread, [x, y - offset, z], [0.018, 0.005, 0.016], 0, 16)
    }
  }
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
  paper: T.Texture,
  shadeAt: (w: number, d: number, y: number, z: number) => T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>,
) {
  const root = new T.Group()
  const mist = morningMist(root)
  const sparkle = gleam(root)
  const pieces = bags.map((bag, i) => {
    const model = makePouch(bag, embroidery(bag), paper)
    root.add(model)
    const shadow = shadeAt(0.62, 0.25, desktop + 0.002, depth)
    shadow.position.x = (i - 1) * pitch
    shadow.visible = false
    return { model, shadow, hover: 0, lift: 0 }
  })
  const handle = part(pieces[1].model, new T.Group(), [0, collar, 0])
  const gold = inkStroke(paper, '#956536', '#ffdead', true)
  for (const s of [1, -1])
    cord(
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
