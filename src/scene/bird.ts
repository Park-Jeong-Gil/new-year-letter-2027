import * as T from 'three'
import { batch, samples, surface } from './inlay'
import { makePlumage } from './plumage'
import { ease, oval, part, satin, strand, type XYZ } from './shapes'

const { sin, cos, PI } = Math
const mix = T.MathUtils.lerp
// Horizontal sections of the rump, keel, breast, nape and crown.
// Columns are height, dorsal limit, ventral limit and half breadth.
const profile = [
  [-0.428, -0.705, -0.697, 0.003],
  [-0.407, -0.81, -0.414, 0.11],
  [-0.352, -0.911, -0.214, 0.207],
  [-0.25, -0.982, -0.037, 0.271],
  [-0.111, -0.911, 0.116, 0.331],
  [0.018, -0.825, 0.207, 0.363],
  [0.141, -0.675, 0.264, 0.351],
  [0.254, -0.522, 0.305, 0.297],
  [0.353, -0.362, 0.345, 0.253],
  [0.447, -0.246, 0.39, 0.245],
  [0.535, -0.194, 0.444, 0.258],
  [0.626, -0.145, 0.457, 0.255],
  [0.705, -0.103, 0.423, 0.226],
  [0.773, -0.031, 0.369, 0.183],
  [0.819, 0.044, 0.268, 0.113],
  [0.835, 0.12, 0.192, 0.04],
  [0.838, 0.157, 0.16, 0.001],
]

function plumageSkin() {
  const mat = satin('#ffffff', 0.035, 0.65)
  mat.vertexColors = true
  mat.customProgramCacheKey = () => 'plumage-down'
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 downUV;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n downUV = uv;')
    shader.fragmentShader =
      'varying vec2 downUV;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
   #include <color_fragment>
   float longitude = downUV.x*6.2831853;
   float latitude = downUV.y;
   float curl = sin(longitude*7.+latitude*13.)+.33*sin(longitude*11.-latitude*18.);
   float u = longitude*84.+curl*1.7+sin(longitude)*sin(latitude*6.)*17.;
   float band = 1.-smoothstep(.94,3.15,fwidth(u));
   float hairs=.135*sin(u*1.33+latitude*12.)+.12*sin(u*.713)+.085*cos(u*.344);
   float tuft=cos(u*.095+latitude*14.)+sin(u*.023+latitude*59.);
   diffuseColor.rgb *= 1.+.046*tuft;
   float edge=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));
   diffuseColor.rgb *= 1.+band*hairs;
   diffuseColor.rgb+=vec3(.07,.092,.125) * pow(edge,3.) * (1.+band*hairs);
   diffuseColor.rgb+=vec3(.009,.012,.017)*(1.+sin(u*.132+latitude*25.));
  `,
      )
  }
  return mat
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
      if ((t > 0.694 && cos(a) > 0.097) || (t < 0.376 && cos(a) < -0.2)) continue
      const seed = sin(j * 17.6 + i * 7.51)
      const start = positions.length / 3
      for (let v = 0; v < 3; v++) {
        const u = (i + (v === 1 ? 2 : v === 2 ? 1 : 0) + (j % 4 === 1 ? 1 : 0)) % around
        const k = (j - (v === 2 ? 3 + (seed > 0 ? 1 : 0) : 0)) * (around + 1) + u
        normal.fromBufferAttribute(n, k)
        xyz.fromBufferAttribute(p, k).addScaledVector(normal, v === 2 ? 0.0075 + 0.005 * seed : -0.001)
        if (v === 2) xyz.x -= 0.011 * (1 + 0.51 * seed)
        positions.push(...xyz.toArray())
        normals.push(...normal.toArray())
        ink.fromBufferAttribute(points.getAttribute('color'), k).multiplyScalar(0.95 + 0.16 * seed)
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

function mantle(body: T.Group) {
  const around = 92
  const count = (profile.length - 1) * 5
  const points = new T.PlaneGeometry(1, 1, around, count)
  const pos = points.getAttribute('position')
  const weights: number[] = [],
    joints: number[] = [],
    tints: number[] = []
  const curves = profile[0].map(
    (_, column) => new T.SplineCurve(profile.map((row, i) => new T.Vector2(i, row[column]))),
  )
  const bib = new T.Color('#101722'),
    navy = new T.Color('#1c2d41')
  const belly = new T.Color('#fffbec'),
    buff = new T.Color('#dccdbb')
  for (let j = 0; j <= count; j++) {
    const v = j / count
    const [y, back, breast, r] = curves.map((c) => c.getPoint(v).y)
    for (let i = 0; i <= around; i++) {
      const u = (2 * PI * i) / around
      const f = cos(u)
      const x = mix(back, breast, 0.5 + 0.5 * f)
      const z = sin(u) * r * (1 + 0.065 * f)
      const feather = 0.0019 * sin(u * 21 + v * 25) * sin(PI * v)
      pos.setXYZ(j * (around + 1) + i, x + f * feather, y, z + sin(u) * feather)
      const border = 0.191 - 0.141 * Math.max(0, f) ** 3 + 0.006 * cos(17 * u) + 0.014 * sin(43 * u)
      const white = (1 - ease(y, border - 0.025, border + 0.019)) * ease(x, -0.696, -0.46)
      const colour = bib
        .clone()
        .lerp(navy, 0.52 - 0.49 * f)
        .lerp(buff.clone().lerp(belly, ease(y, -0.41, 0.03)), white)
      tints.push(...colour.toArray())
      const w = ease(y, 0.295, 0.528)
      joints.push(0, 1, 0, 0)
      weights.push(1 - w, w, 0, 0)
    }
  }
  points.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  points.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
  points.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  points.computeVertexNormals()
  const bird = part(body, new T.SkinnedMesh(points, plumageSkin()))
  // One continuous skin. The eye sockets, mandibles and cord anchor follow
  // the skull, while the flexible neck blends the two bone transforms.
  const chest = part(bird, new T.Bone())
  const head = part(chest, new T.Bone(), [0.124, 0.518, 0])
  bird.bind(new T.Skeleton([chest, head]))
  bird.frustumCulled = false
  const tips = part(body, new T.SkinnedMesh(down(points, around, count), bird.material))
  tips.bind(bird.skeleton, bird.bindMatrix)
  tips.frustumCulled = false
  return head
}

function bill(head: T.Bone) {
  const base = part(head, new T.Group(), [0.234, 0.094, 0])
  const horn = satin('#27313b', 0.27, 0.31)
  const lower = satin('#151824', 0.22, 0.33)
  const seam = satin('#05070a', 0.07, 0.5)
  const glint = satin('#737e83', 0.47, 0.25)
  function point(t: number, u: number, top: boolean): XYZ {
    const r = 0.092 * (1 - t) ** 0.78 + 0.0013
    const height = top ? 0.081 : -0.046
    const arc = sin(PI * u) ** (top ? 0.8 : 0.58)
    const line = -0.039 * t - 0.015 * t ** 2 + 0.004 * sin(PI * t)
    return [0.422 * t, line + (top ? 0.003 : -0.003) + height * arc * (1 - t) ** 0.84, r * cos(PI * u)]
  }
  for (const top of [true, false]) surface(base, top ? horn : lower, 26, 14, (t, u) => point(t, u, top))
  surface(base, seam, 22, 4, (t, u) => [
    0.422 * t,
    -0.039 * t - 0.015 * t * t + 0.004 * sin(PI * t),
    (0.5 - u) * 0.177 * (1 - t) ** 0.78,
  ])
  strand(
    base,
    glint,
    samples(12, (t) => point(t * 0.79, 0.49, true)),
    0.0026,
  )
  for (const side of [1, -1]) {
    const nostril = oval(base, seam, [0.124, 0.026, 0.051 * side], [0.028, 0.009, 0.009], -0.18, 12)
    nostril.rotation.x = side * -0.52
    for (let j = 0; j < 5; j++) {
      const d = j * 0.009
      strand(
        base,
        lower,
        [
          [0.004, 0.012 + d, side * 0.088],
          [0.047, 0.018 + d, side * 0.083],
          [0.083 - j * 0.004, 0.014 + d, side * 0.069],
        ],
        0.0031,
      )
    }
  }
  batch(base)
  return part(head, new T.Group(), [0.655, 0.04, 0])
}

function makeEye(head: T.Bone, s: number) {
  const socket = part(head, new T.Group(), [0.142, 0.116, s * 0.241])
  socket.rotation.y = s * 0.35
  socket.rotation.x = -s * 0.086
  const ink = satin('#0d121a', 0.14, 0.32)
  const rim = satin('#455256', 0.22, 0.32)
  const honey = satin('#855431', 0.28, 0.27)
  const lens = satin('#07090f', 0.17, 0.105)
  const catchlight = new T.MeshBasicMaterial({ color: '#fff6d9' })
  oval(socket, ink, [0, 0, 0], [0.068, 0.058, 0.014], 0.12, 20)
  oval(socket, honey, [0, 0, 0.009 * s], [0.049, 0.049, 0.018], 0, 22)
  oval(socket, lens, [0.002, 0.002, 0.016 * s], [0.04, 0.041, 0.024], 0, 26)
  for (const half of [-1, 1]) {
    strand(
      socket,
      half > 0 ? rim : ink,
      samples(12, (u) => [
        0.058 * cos(u * PI),
        half * 0.047 * sin(PI * u) + 0.007 * cos(u * PI),
        0.012 * s,
      ]),
      0.004,
    )
  }
  oval(socket, catchlight, [0.013, 0.018, 0.038 * s], [0.009, 0.008, 0.004], 0.44, 10)
  oval(socket, catchlight, [-0.014, -0.009, 0.039 * s], [0.003, 0.003, 0.002], 0, 8)
  return batch(socket)
}

function leg(root: T.Group, s: number) {
  const foot = part(root, new T.Group(), [-0.331 + 0.097 * s, -0.228, s * 0.119])
  const dark = satin('#313137', 0.23, 0.39),
    horn = satin('#15171c', 0.27, 0.32),
    band = satin('#514942', 0.21, 0.46)
  oval(foot, dark, [-0.06, -0.062, 0], [0.053, 0.124, 0.056], -0.63)
  strand(
    foot,
    dark,
    [
      [-0.114, -0.136, 0],
      [-0.069, -0.252, 0],
      [0.008, -0.385, 0],
    ],
    0.021,
  )
  for (let i = 0; i < 7; i++) {
    const t = i / 7
    oval(foot, band, [-0.077 + 0.088 * t, -0.24 - 0.152 * t, 0], [0.024, 0.006, 0.023], 0.472, 9)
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
export function makeBird() {
  const root = new T.Group(),
    body = part(root, new T.Group())
  const head = mantle(body)
  const tip = bill(head)
  const eyes = [makeEye(head, -1), makeEye(head, 1)]
  const feet = [leg(root, -1), leg(root, 1)]
  const posePlumes = makePlumage(body)
  function pose(time: number, spread: number, flap: number, glide: number, tailLift = 0) {
    const beat = sin(time * 3.16)
    body.position.y = 0.008 * beat
    head.rotation.z = 0.034 * sin(time * 1.7) + 0.025 * beat - 0.19 * glide
    head.rotation.y = (-0.091 + 0.114 * sin(time * 1.26) + 0.065 * sin(time * 2.3)) * (1 - glide)
    const blink = 1 - 0.956 * Math.pow(Math.max(0, cos(1.41 * time + 2.1)), 260)
    for (const socket of eyes) socket.scale.y = blink
    for (const foot of feet) foot.rotation.z = -1.37 * glide
    posePlumes(time, spread, flap, glide, tailLift)
  }
  return { root, tip, pose }
}
