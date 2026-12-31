import * as T from 'three'
import { batch, samples, surface } from './inlay'
import { nacre, urushi } from './finish'
import { makePaperGrain } from './wash'
import { blossomPaint } from './brush'
import { snow, snowBank } from './snow'
import { oval, part, strand, vec, type XYZ } from './shapes'
const { PI, sin, cos } = Math

// Master pieces are cut in local space. The outlines are folded into the
// edge, and tips curl out of the lacquer, so a highlight follows the lip.
function cut(work: T.Group, shell: T.Material, outline: T.Material, leaf: boolean) {
  const point = (t: number, s: number): XYZ => {
    const w = Math.pow(Math.max(0, sin(PI * t)), leaf ? 0.85 : 0.52)
    const r = leaf ? 0.23 * w : 0.595 * w * (0.47 + 0.62 * t)
    const z =
      (leaf ? 0.083 * (1 - Math.abs(s)) : 0.074 * s * s) * w + 0.18 * t * t + 0.065 * t + 0.036 * s * t
    const scallop = leaf ? 0 : 0.056 * Math.exp(-s * s * 13) * t * t * t
    return [0.038 + t - scallop, s * r + (leaf ? 0.133 * sin(PI * t) : 0), z]
  }
  surface(work, shell, 10, 6, (u, v) => point(u, v * 2 - 1))
  for (const edge of [-1, 1]) {
    surface(work, outline, 11, 2, (t, d) => {
      const [x, y, z] = point(t, edge * (0.946 + 0.054 * d))
      return [x, y, z + 0.007 - 0.075 * Math.max(0, d - 0.5)]
    })
  }
  if (leaf) {
    const vein = (from: number, end: number, side: number, width: number) => {
      surface(work, outline, 6, 1, (u, v) => {
        const [x, y, z] = point(from + (end - from) * u, side * u)
        return [x, y + (v - 0.5) * width * (1 - 0.91 * u), z + 0.008]
      })
    }
    vein(0.01, 0.985, 0, 0.026)
    for (const s of [-1, 1]) for (const t of [0.16, 0.37, 0.56]) vein(t, t + 0.247, 0.8 * s, 0.012)
  }
}

export function blossomKit(paper = makePaperGrain()) {
  const { bark: umber, white: moonstone, rose: blush, filament, bud: red } = blossomPaint(paper)
  const edge = urushi()
  edge.color.setScalar(0.056)
  const a = new T.Group(),
    b = new T.Group(),
    leaf = new T.Group()
  cut(a, moonstone, filament, false)
  cut(b, blush, filament, false)
  cut(leaf, nacre(0.62), edge, true)
  batch(a)
  batch(b)
  batch(leaf)
  function blossom(pink: boolean) {
    const f = new T.Group()
    for (let i = 0; i < 5; i++) {
      const petal = part(f, (pink ? b : a).clone())
      petal.rotation.order = 'ZYX'
      petal.rotation.set(0.147 + 0.086 * sin(2 * i), -0.12 - 0.13 * sin(i * 3.15 + 0.72), i * PI * 0.4)
    }
    oval(f, umber, [0, 0, 0.06], [0.12, 0.12, 0.085], 0, 10)
    for (let i = 0; i < 13; i++) {
      const d = i * 2.4,
        k = (i + 1) / 13
      const x = cos(d) * (0.124 + 0.194 * k),
        y = sin(d) * (0.124 + 0.194 * k),
        z = 0.366 - 0.135 * k
      const stamen = part(f, new T.Mesh(new T.CylinderGeometry(0.01, 0.015, 1, 4), filament), [
        0.6 * x,
        0.6 * y,
        (0.064 + z) * 0.5,
      ])
      const dir = new T.Vector3(0.8 * x, 0.8 * y, z - 0.064)
      stamen.scale.y = dir.length()
      stamen.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize())
      oval(f, filament, [x, y, z], [0.038, 0.033, 0.044], d, 5)
    }
    return batch(f)
  }
  const white = blossom(false),
    rose = blossom(true)
  const bud = new T.Group()
  oval(bud, red, [0.48, 0, 0.08], [0.464, 0.302, 0.288], 0, 14)
  for (let i = 0; i < 5; i++) {
    const d = i * PI * 0.4
    const hull = oval(
      bud,
      umber,
      [0.202, 0.166 * cos(d), 0.08 + 0.166 * sin(d)],
      [0.281, 0.083, 0.116],
      0,
      9,
    )
    hull.rotation.set(d, 0, 0.38)
  }
  batch(bud)
  function set(parent: T.Group, master: T.Group, pos: XYZ, k: number, angle: number, tilt: number) {
    const obj = part(parent, master.clone(), pos)
    obj.scale.setScalar(k)
    obj.rotation.order = 'ZYX'
    obj.rotation.set(0.24 * sin(angle * 2) * tilt, tilt, angle)
    return obj
  }
  // Share the cuts with the garden blossoms, but keep pigment off the inlay.
  const wire = nacre(0.44, 4.2)
  const finishes = new Map<T.Material, T.Material>([
    [moonstone, nacre(1)],
    [blush, nacre(0.78)],
    [red, nacre(0.72)],
    [filament, edge],
    [umber, edge],
  ])
  function inlaid(master: T.Group) {
    const copy = master.clone()
    copy.traverse((piece) => {
      if (piece instanceof T.Mesh) piece.material = finishes.get(piece.material) ?? wire
    })
    return copy
  }
  const inlay = {
    white: inlaid(white),
    rose: inlaid(rose),
    bud: inlaid(bud),
    leaf,
    wire,
    edge,
    vine: nacre(0.72, 4.2),
    set,
  }
  return { white, rose, bud, set, umber, snow: snow(), inlay, paper }
}
export type BlossomKit = ReturnType<typeof blossomKit>

// Vary pressure on the turns of the twig. Keep the grain parallel to the
// path, including where the twig bends towards or away from the camera.
function twig(parent: T.Group, kit: BlossomKit, points: XYZ[], r0: number, r1: number) {
  const path = new T.CatmullRomCurve3(points.map(vec))
  const n = points.length * 12
  const frames = path.computeFrenetFrames(n, false)
  const coords = samples(n, (t) => path.getPointAt(t).toArray())
  const powKnot = (u: number) => cos(u * PI) ** 16
  function point(t: number, v: number): XYZ {
    const i = Math.round(n * t)
    const d = v * 2 * PI
    const bend = powKnot(t * (points.length - 1))
    const drag = 0.78 + 0.27 * bend + 0.073 * sin(t * 127) + 0.07 * sin(t * 41 + d * 3)
    const r = T.MathUtils.lerp(r0, r1, t) * drag * (0.97 + 0.05 * cos(6 * d + t * 17))
    return vec(coords[i])
      .addScaledVector(frames.normals[i], cos(d) * r)
      .addScaledVector(frames.binormals[i], sin(d) * r)
      .toArray()
  }
  surface(parent, kit.umber, n, 13, point)
  // Short stray bristles trail the thicker strokes. The few dry gaps
  // between them expose the scenery through the split tip of the brush.
  const runs = r0 > 0.085 ? 15 : r0 > 0.03 ? 6 : 2
  for (let j = 0; j < runs; j++) {
    const s = j % 2 ? -1 : 1
    const from = (0.73 + 0.45 * sin(2.9 * j + r0)) * 0.67
    const length = 0.051 + 0.168 * (0.5 + 0.5 * cos(j * 4.37))
    surface(parent, kit.umber, 10, 1, (t, v) => {
      const u = from + t * length
      const centre = path.getPointAt(u)
      const tangent = path.getTangentAt(u)
      const radius = T.MathUtils.lerp(r0, r1, u)
      const width = (0.052 + 0.096 * sin(j * 7) ** 2) * (1 - t)
      const offset =
        s * radius * (0.63 + 0.32 * sin(t * PI) + 0.086 * sin(j + t * 14) + (v - 0.5) * width)
      return [centre.x - tangent.y * offset, centre.y + tangent.x * offset, centre.z + radius * 0.31]
    })
  }
  const lengths = path.getLengths(140)
  for (const [j, point] of points.entries()) {
    if (j === 0 || j === points.length - 1) continue
    const k = T.MathUtils.lerp(
      r0,
      r1,
      lengths[Math.round((140 * j) / (points.length - 1))] / lengths[140],
    )
    for (let l = 0; l < 3; l++) {
      const angle = 2.4 * l + j * 1.7
      const radius = k * (0.26 + 0.14 * sin(j * 13 + l))
      oval(
        parent,
        kit.umber,
        [point[0] + k * 0.87 * cos(angle), point[1] + k * 0.8 * sin(angle), point[2] + k * 0.58],
        [radius * 1.28, radius, radius],
        angle,
        7,
      )
    }
  }
  return { wood: path, lengths }
}

type Stem = [XYZ[], number, number]
export function floweringBranch(kit: BlossomKit, perch: boolean) {
  const root = new T.Group()
  const stems: Stem[] = perch
    ? [
        [
          [
            [-7, -3, 0.04],
            [-3.5, -1.92, -0.1],
            [-2.32, -1.52, 0.1],
            [-1.67, -1.06, 0.04],
            [-1.1, -0.886, 0.02],
            [-0.58, -0.688, 0.01],
            [-0.255, -0.687, 0],
            [0.295, -0.79, -0.214],
          ],
          0.167,
          0.052,
        ],
        [
          [
            [-2.45, -1.54, 0.105],
            [-2.08, -0.96, -0.53],
            [-2.14, -0.61, -0.564],
            [-1.997, -0.168, -0.61],
            [-2.044, 0.25, -0.64],
            [-1.842, 0.58, -0.67],
          ],
          0.063,
          0.009,
        ],
        [
          [
            [-2.09, -0.571, -0.56],
            [-2.435, -0.339, -0.44],
            [-2.555, 0.012, -0.42],
            [-2.397, 0.32, -0.437],
          ],
          0.035,
          0.008,
        ],
        [
          [
            [-2.04, 0.224, -0.644],
            [-1.81, 0.37, -0.68],
            [-1.566, 0.393, -0.66],
            [-1.394, 0.582, -0.66],
          ],
          0.018,
          0.006,
        ],
        [
          [
            [-1.56, -1.006, 0.04],
            [-1.12, -1.159, 0.255],
            [-0.692, -1.218, 0.446],
            [-0.54, -1.395, 0.461],
            [-0.242, -1.423, 0.468],
          ],
          0.045,
          0.009,
        ],
        [
          [
            [-0.702, -1.217, 0.448],
            [-0.489, -1.106, 0.42],
            [-0.35, -1.094, 0.448],
          ],
          0.018,
          0.006,
        ],
        [
          [
            [-0.412, -0.702, 0.022],
            [-0.077, -0.832, 0.076],
            [0.159, -0.806, 0.089],
            [0.342, -0.952, 0.125],
          ],
          0.029,
          0.007,
        ],
        [
          [
            [-2.005, -0.17, -0.61],
            [-1.77, -0.035, -0.58],
            [-1.649, 0.152, -0.57],
          ],
          0.021,
          0.004,
        ],
      ]
    : [
        [
          [
            [-2, 0.876, 0],
            [-0.59, 0.132, 0.044],
            [0.172, -0.139, 0.052],
            [0.601, -0.052, 0.127],
            [0.931, -0.247, 0.067],
            [1.344, -0.309, -0.022],
            [1.632, -0.089, -0.141],
            [2.013, 0.055, -0.12],
          ],
          0.102,
          0.016,
        ],
        [
          [
            [0.135, -0.127, 0.043],
            [0.25, -0.455, 0.058],
            [0.592, -0.731, 0.288],
            [0.693, -0.993, 0.281],
            [0.948, -1.203, 0.152],
          ],
          0.041,
          0.006,
        ],
        [
          [
            [0.584, -0.062, 0.129],
            [0.909, 0.187, 0.178],
            [1.12, 0.37, 0.12],
            [1.266, 0.71, 0.072],
          ],
          0.036,
          0.008,
        ],
        [
          [
            [0.41, -0.589, 0.176],
            [0.755, -0.613, 0.23],
            [1.04, -0.786, 0.223],
            [1.423, -0.746, 0.222],
          ],
          0.019,
          0.005,
        ],
        [
          [
            [1.355, -0.28, -0.038],
            [1.58, -0.484, 0.019],
            [1.92, -0.511, 0.127],
          ],
          0.019,
          0.005,
        ],
      ]
  for (const [i, [points, r0, r1]] of stems.entries()) {
    const { wood, lengths } = twig(root, kit, points, r0, r1)
    if (i === 0 || (perch && i === 4) || (!perch && i === 3)) {
      const banks =
        i === 0
          ? perch
            ? [
                [0.32, 0.72],
                [0.86, 0.992],
              ]
            : [
                [0.045, 0.42],
                [0.46, 0.798],
              ]
          : [[0.04, 0.84]]
      for (const [start, end] of banks) {
        const ridge = samples(14, (t) => {
          const u = T.MathUtils.lerp(start, end, t)
          const p = wood.getPoint(u)
          p.y += 0.71 * T.MathUtils.lerp(r0, r1, lengths[Math.round(u * 140)] / lengths[140])
          return p.toArray()
        })
        const size = T.MathUtils.lerp(r0, r1, (start + end) * 0.5)
        snowBank(root, kit.snow, ridge, 1.15 * size, 0.77 * size)
      }
    }
    const begin = i === 0 ? (perch ? 3 : 1) : 1
    for (let j = begin; j < points.length; j++) {
      if (perch && ((i === 0 && (j === 5 || j === 6)) || (i === 5 && j === 1))) continue
      const [x, y, z] = points[j]
      const d = i * 14.12 + j * 3.71
      const k = (perch ? 0.168 : 0.187) * (1 + 0.235 * cos(d * 1.5))
      const front = z + (j === points.length - 1 ? 0.017 : r0 * 0.85)
      const angle = Math.atan2(y - points[j - 1][1], x - points[j - 1][0])
      if (j === points.length - 1) {
        if ((!perch && i === 3) || (perch && i === 5)) {
          kit.set(root, kit.rose, [x, y, front], k * 0.93, d, -0.24)
        } else {
          kit.set(root, kit.bud, [x, y, front], k * 0.88, angle, -0.31)
        }
      } else if ((i * 3 + j) % 4 === 0) {
        kit.set(root, i === 0 ? kit.white : kit.rose, [x, y, front], k * 0.91, d, 0.45 * sin(d))
      }
      if ((i + j) % 3 === 0 && (i * 3 + j) % 4 !== 0) {
        // Fork on bare wood, before the calyx of the terminal bud.
        const last = j === points.length - 1
        const fork = wood.getPoint((last ? j - 0.58 : j) / (points.length - 1))
        const a = last ? angle + (sin(d - angle + 0.72) > 0 ? 1.06 : -1.06) : d + 0.72
        const reach = k * 1.17
        const bend: XYZ = [
          fork.x + cos(a + 0.16) * reach * 0.58,
          fork.y + sin(a + 0.16) * reach * 0.58,
          fork.z + 0.016,
        ]
        const end: XYZ = [fork.x + cos(a) * reach, fork.y + sin(a) * reach, fork.z + 0.025]
        strand(root, kit.umber, [fork.toArray(), bend, end], 0.008)
        kit.set(root, kit.bud, end, k * 0.69, a - 0.22, -0.45)
      }
    }
  }
  // End a few boughs in bare, forked hairlines, with a single drop of
  // ink at a change of direction. Leave the open side of the perch clear.
  const twigs: XYZ[][] = perch
    ? [
        [
          [-2.14, -0.61, -0.564],
          [-2.38, -0.48, -0.55],
          [-2.49, -0.26, -0.48],
          [-2.76, -0.22, -0.45],
          [-2.88, -0.09, -0.4],
        ],
        [
          [-2.49, -0.26, -0.48],
          [-2.64, -0.11, -0.47],
          [-2.68, 0.06, -0.46],
        ],
        [
          [-1.56, -1.006, 0.04],
          [-1.31, -1.25, 0.11],
          [-1.11, -1.4, 0.13],
          [-1.05, -1.59, 0.14],
        ],
        [
          [-1.11, -1.4, 0.13],
          [-0.94, -1.46, 0.16],
          [-0.89, -1.45, 0.16],
        ],
      ]
    : [
        [
          [0.25, -0.455, 0.058],
          [0.05, -0.635, 0.08],
          [-0.03, -0.81, 0.1],
          [0.02, -0.995, 0.13],
          [-0.08, -1.11, 0.14],
        ],
        [
          [0.05, -0.635, 0.08],
          [-0.13, -0.64, 0.07],
          [-0.27, -0.71, 0.07],
        ],
      ]
  for (const bough of twigs) {
    const path = new T.CatmullRomCurve3(bough.map(vec))
    surface(root, kit.umber, 28, 1, (u, v) => {
      const p = path.getPoint(u)
      const d = path.getTangent(u)
      const w = (v - 0.5) * (0.028 - 0.027 * u) * (0.91 + 0.22 * cos(u * 49))
      return [p.x - w * d.y, p.y + w * d.x, p.z]
    })
    oval(root, kit.umber, bough[1], [0.022, 0.015, 0.012], 0.28, 7)
  }
  return batch(root)
}
