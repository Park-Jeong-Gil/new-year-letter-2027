import * as T from 'three'
import { batch, samples, surface } from './inlay'
import { brush, inkStroke } from './brush'
import { makePaperGrain } from './wash'
import { makePlumage } from './plumage'
import { ease, oval, part, strand, type XYZ } from './shapes'

const { sin, cos, PI } = Math
const mix = T.MathUtils.lerp
// Horizontal sections of the rump, keel, breast, nape and crown.
// Columns are height, dorsal limit, ventral limit and half breadth.
const profile = [
  [-0.337, -0.442, -0.437, 0.003],
  [-0.323, -0.574, -0.309, 0.106],
  [-0.282, -0.703, -0.168, 0.183],
  [-0.223, -0.917, -0.064, 0.238],
  [-0.155, -1.069, 0.032, 0.285],
  [-0.081, -1.093, 0.118, 0.317],
  [0.015, -0.932, 0.196, 0.336],
  [0.118, -0.744, 0.27, 0.332],
  [0.213, -0.575, 0.309, 0.296],
  [0.306, -0.399, 0.319, 0.26],
  [0.394, -0.23, 0.316, 0.228],
  [0.472, -0.149, 0.33, 0.214],
  [0.543, -0.102, 0.372, 0.223],
  [0.601, -0.064, 0.443, 0.234],
  [0.671, -0.023, 0.463, 0.232],
  [0.741, 0.033, 0.404, 0.198],
  [0.796, 0.108, 0.328, 0.141],
  [0.822, 0.176, 0.262, 0.069],
  [0.827, 0.221, 0.223, 0.002],
]

// Both orbits use the same coordinates in the undeformed head. The cornea
// slopes into the socket without ever projecting beyond the cheek feathers.
const orbit = new T.Vector4(0.269, 0.658, 0.047, 0.042)
function plumageSkin(paper: T.Texture, blink: T.IUniform<number>) {
  return brush(
    paper,
    `
    uniform float blink;
    uniform vec4 orbit;
    void main(){
      vec3 n = normalize(faceNormal);
      vec2 p = vec2(rest.x - rest.y*.51, rest.y + rest.z*.14);
      vec4 g = grain(p*228.);
      // Drag the wet tip down the nape and across the flank. Vary the
      // length of the stroke at the junction of the black and white bib.
      vec2 flow = vec2(p.x + rest.z*.42 + .014*g.r, p.y);
      vec4 hair = texture2D(paper,flow*vec2(5.8,.84))-.5;
      vec4 cloud = texture2D(paper,vec2(rest.x*.94-rest.z*.6,p.y)*.63 + .018*g.rg)-.5;
      float bristle = .56*hair.r+.28*hair.g+.16*g.g;
      float grainInk = .41*g.r + .62*bristle + .53*cloud.r;
      float side = dot(n,normalize(vec3(-.51,.88,.27)));
      float light = side + .43*grainInk;
      float pressure = .18*hair.r + .28*g.r + .082*g.g;
      float border = contour(pressure+.032);
      float pale = smoothstep(.048,.67,dye.r+.32*bristle);
      float charge = smoothstep(.14,.77,light) * (.73+cloud.r);
      vec3 dark = mix(vec3(.064,.066,.083),vec3(.322,.339,.354),charge);
      // Distinct transitions between ink, dilute ink and unpainted paper.
      dark += (.206*grainInk + .056*g.b) * (.74 + charge);
      float dry = smoothstep(.155,.389,bristle + .11*g.r);
      dark = mix(dark,vec3(.57,.558,.51),dry*.44);
      vec3 white = mix(vec3(.653,.655,.64),vec3(.88,.855,.799),smoothstep(-.94,-.44,light));
      white = mix(white,sizing,smoothstep(-.43,.28,light));
      white += .22*grainInk + .077*g.b;
      vec3 ink = mix(dark,white,pale);
      ink = mix(ink,soot,border*(.82-.36*dry));
      // The eye sits in the painted head, still tracking the skull and lids.
      vec2 eye = (rest.xy-orbit.xy)/orbit.zw;
      float radius = length(eye);
      float aa = clamp(fwidth(radius)*.56,.024,.36);
      if(radius<1.6){
        float arc=max(0.,1.-eye.x*eye.x);
        float lid = eye.y-eye.x*.086;
        float aperture = min(mix(.7,.08,blink)*arc-lid,lid-mix(-.87,.08,blink)*sqrt(arc));
        float iris = smoothstep(.55-aa,.64+aa,radius)*(1.-smoothstep(.74-aa,.85+aa,radius));
        vec3 pupil = vec3(.032,.031,.039) + iris*vec3(.27,.213,.153)*(.78-.56*lid);
        float glint=length(eye-vec2(.22,.32));
        pupil+=vec3(.91,.889,.82)*(1.-smoothstep(.08-aa*.62,.184+aa,glint));
        float rim = 1.-smoothstep(.0,.095+aa,abs(radius-.97));
        ink += vec3(.39,.364,.327)*rim*(.65-lid)*.67;
        float exposed = (1.-smoothstep(.86-aa,.86+aa,radius))*smoothstep(-aa,aa,aperture);
        ink = mix(ink,pupil,exposed*(1.-blink*blink));
      }
      gl_FragColor=vec4(ink,1.);
    }
  `,
    { blink, orbit: { value: orbit } },
    true,
  )
}

// Down at the crown, throat and belly breaks the smooth outline. Roots and
// tips use the same bone weights as the adjacent skin, including in flight.
function down(points: T.BufferGeometry, around: number, count: number) {
  const geometry = new T.BufferGeometry(),
    p = points.getAttribute('position'),
    n = points.getAttribute('normal')
  const positions: number[] = [],
    colours: number[] = [],
    skin: number[] = [],
    weights: number[] = [],
    indices: number[] = []
  const normals: number[] = [],
    uv: number[] = []
  const xyz = new T.Vector3(),
    normal = new T.Vector3(),
    ink = new T.Color()
  for (let j = 9; j < count - 2; j += 2)
    for (let i = 0; i < around; i += 2) {
      const t = j / count,
        a = (2 * PI * i) / around
      if ((t > 0.67 && cos(a) > 0.075) || (t < 0.36 && cos(a) < -0.2)) continue
      const seed = sin(j * 17.6 + i * 7.51)
      const start = positions.length / 3
      for (let v = 0; v < 3; v++) {
        const u = (i + (v === 1 ? 2 : v === 2 ? 1 : 0) + (j % 4 === 1 ? 1 : 0)) % around
        const k = (j - (v === 2 ? 3 + (seed > 0 ? 1 : 0) : 0)) * (around + 1) + u
        normal.fromBufferAttribute(n, k)
        xyz.fromBufferAttribute(p, k).addScaledVector(normal, v === 2 ? 0.007 + 0.006 * seed : -0.001)
        if (v === 2) xyz.x -= 0.012 * (1 + 0.68 * seed)
        positions.push(...xyz.toArray())
        normals.push(...normal.toArray())
        ink.fromBufferAttribute(points.getAttribute('color'), k).multiplyScalar(0.98 + 0.085 * seed)
        colours.push(...ink.toArray())
        const f = points.getAttribute('skinWeight').getY(k)
        skin.push(0, 1, 0, 0)
        weights.push(1 - f, f, 0, 0)
        uv.push(u / around, t)
      }
      indices.push(start, start + 1, start + 2)
    }
  geometry.setIndex(indices)
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(skin, 4))
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  return geometry
}

function mantle(body: T.Group, paper: T.Texture, blink: T.IUniform<number>) {
  const around = 112
  const count = (profile.length - 1) * 5
  const points = new T.PlaneGeometry(1, 1, around, count)
  const pos = points.getAttribute('position')
  const weights: number[] = [],
    joints: number[] = [],
    tints: number[] = []
  const curves = profile[0].map(
    (_, column) => new T.SplineCurve(profile.map((row, i) => new T.Vector2(i, row[column]))),
  )
  const bib = new T.Color('#050810'),
    navy = new T.Color('#142334')
  const belly = new T.Color('#fffefa'),
    buff = new T.Color('#c1bfbb')
  for (let j = 0; j <= count; j++) {
    const v = j / count
    const [y, back, breast, r] = curves.map((c) => c.getPoint(v).y)
    for (let i = 0; i <= around; i++) {
      const u = (2 * PI * i) / around
      const f = cos(u)
      const x = mix(back, breast, 0.5 + 0.5 * f)
      const d = Math.hypot((x - orbit.x) / orbit.z, (y - orbit.y) / orbit.w)
      const socket = (0.004 + 0.005 * ease(d, 0, 0.91)) * (1 - ease(d, 0.91, 1.55))
      const z = sin(u) * (r * (1 + 0.065 * f) - socket)
      const feather = 0.0019 * sin(u * 21 + v * 25) * sin(PI * v)
      pos.setXYZ(j * (around + 1) + i, x + f * feather, y, z + sin(u) * feather)
      // The black bib follows the keel to a point. The white flank stops
      // well before the rump, leaving a dark bridge to the tail and thigh.
      const fringe = 0.009 * cos(23 * u + 4 * v) + 0.005 * sin(45 * u)
      const chin = 0.077 + y * 0.19 + fringe
      const hip = -0.6 - 0.35 * y + fringe
      const white =
        ease(x, hip - 0.044, hip + 0.012) *
        (1 - ease(x, chin - 0.016, chin + 0.012)) *
        (1 - ease(y, 0.156 + fringe, 0.195 + fringe))
      const colour = bib
        .clone()
        .lerp(navy, 0.46 - 0.43 * f)
        .lerp(buff.clone().lerp(belly, ease(y, -0.345, -0.062)), white)
      tints.push(...colour.toArray())
      const w = ease(y, 0.322, 0.554)
      joints.push(0, 1, 0, 0)
      weights.push(1 - w, w, 0, 0)
    }
  }
  points.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  points.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
  points.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  points.computeVertexNormals()
  const bird = part(body, new T.SkinnedMesh(points, plumageSkin(paper, blink)))
  // One continuous skin. The eye sockets, mandibles and cord anchor follow
  // the skull, while the flexible neck blends the two bone transforms.
  const chest = part(bird, new T.Bone())
  const head = part(chest, new T.Bone(), [0.146, 0.522, 0])
  bird.bind(new T.Skeleton([chest, head]))
  bird.frustumCulled = false
  const tips = part(body, new T.SkinnedMesh(down(points, around, count), bird.material))
  tips.bind(bird.skeleton, bird.bindMatrix)
  tips.frustumCulled = false
  return head
}

function bill(head: T.Bone, paper: T.Texture) {
  const base = part(head, new T.Group(), [0.18, 0.105, 0])
  const horn = inkStroke(paper, '#15141a', '#565250')
  const lower = inkStroke(paper, '#100f16', '#393c41')
  const seam = inkStroke(paper, '#0d0e11', '#181619')
  const glint = inkStroke(paper, '#5d5952', '#ac9b84')
  const length = 0.466
  const gape = (t: number) => -0.047 * t - 0.024 * t ** 4
  const breadth = (t: number) => 0.109 * (1 - t) ** 0.75 + 0.001
  function point(t: number, u: number, top: boolean): XYZ {
    const arch = sin(PI * u) ** (top ? 0.87 : 0.7)
    // A broad root and a convex culmen that turns down over the mandible.
    const h = top ? 0.098 * (1 - t) ** 0.63 : -0.061 * (1 - t) ** 1.14
    const lip = (top ? 0.003 : -0.003) * (1 - t)
    return [length * t, gape(t) + lip + h * arch, breadth(t) * cos(PI * u)]
  }
  for (const top of [true, false]) surface(base, top ? horn : lower, 30, 16, (t, u) => point(t, u, top))
  surface(base, seam, 30, 4, (t, u) => [length * t, gape(t), (1 - 2 * u) * breadth(t)])
  strand(
    base,
    glint,
    samples(16, (t) => point(0.27 + t * 0.65, 0.49, true)),
    0.0018,
  )
  for (const side of [1, -1]) {
    const nostril = oval(
      base,
      seam,
      point(0.384, side > 0 ? 0.143 : 0.857, true),
      [0.027, 0.007, 0.007],
      -0.19,
      12,
    )
    nostril.rotation.x = side * -0.52
    // Bristles from the lores overlap the hard edge at the bill's base.
    for (let j = 0; j < 8; j++) {
      const d = 0.018 + j * 0.045
      const u = side > 0 ? d : 1 - d
      strand(
        base,
        lower,
        samples(6, (t) => {
          const [x, y, z] = point(0.12 + t * (0.19 - 0.07 * d + 0.022 * sin(j * 3)), u, true)
          return [x, y + 0.002, z + side * 0.002]
        }),
        0.0026,
      )
    }
  }
  batch(base)
  return part(base, new T.Group(), point(1, 0.5, true))
}

export const footCenterX = -0.331

function leg(root: T.Group, s: number, paper: T.Texture) {
  const foot = part(root, new T.Group(), [footCenterX + 0.108 * s, -0.228, s * 0.084])
  const dark = inkStroke(paper, '#19191d', '#393637'),
    horn = inkStroke(paper, '#181818', '#343032'),
    band = inkStroke(paper, '#302e28', '#57524a')
  oval(foot, dark, [-0.086, -0.044, 0], [0.057, 0.137, 0.058], -0.5)
  strand(
    foot,
    dark,
    [
      [-0.135, -0.125, 0],
      [-0.082, -0.252, 0],
      [0.008, -0.385, 0],
    ],
    0.018,
  )
  for (let i = 0; i < 7; i++) {
    const t = i / 7
    oval(foot, band, [-0.084 + 0.092 * t, -0.249 - 0.138 * t, 0], [0.02, 0.005, 0.02], 0.472, 9)
  }
  for (const [i, x] of [
    [-1, 0.103],
    [0, 0.143],
    [1, 0.112],
    [0, -0.1],
  ]) {
    const h = i * 0.054
    strand(
      foot,
      dark,
      [
        [0.004, -0.381, 0],
        [x * 0.63, -0.375, h * 0.58],
        [x, -0.402, h],
      ],
      0.015,
    )
    strand(
      foot,
      horn,
      [
        [x, -0.401, h],
        [x * 1.14, -0.43, h],
        [x, -0.477, h * 0.92],
      ],
      0.009,
    )
  }
  return batch(foot)
}
export function makeBird(paper = makePaperGrain()) {
  const root = new T.Group(),
    body = part(root, new T.Group())
  const blink = { value: 0 }
  const head = mantle(body, paper, blink)
  const tip = bill(head, paper)
  const feet = [leg(root, -1, paper), leg(root, 1, paper)]
  const posePlumes = makePlumage(body, paper)
  function pose(time: number, spread: number, flap: number, glide: number, tailLift = 0) {
    const beat = sin(time * 3.16)
    body.position.y = 0.008 * beat
    head.rotation.z = 0.034 * sin(time * 1.7) + 0.025 * beat - 0.19 * glide
    head.rotation.y = (-0.091 + 0.114 * sin(time * 1.26) + 0.065 * sin(time * 2.3)) * (1 - glide)
    blink.value = ease(cos(1.31 * time + 1.13), 0.995, 1) * (1 - glide)
    for (const foot of feet) foot.rotation.z = -1.37 * glide
    posePlumes(time, spread, flap, glide, tailLift)
  }
  return { root, tip, pose }
}
