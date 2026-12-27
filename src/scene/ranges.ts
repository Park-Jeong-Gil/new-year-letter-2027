import * as T from 'three'
import { batch, surface } from './inlay'
import { enamel, motherOfPearl, ribbon } from './shell'
import { part } from './shapes'

type Peak = [x: number, summit: number, left: number, right: number]
type Range = { depth: number; tone: string; stroke: string; peaks: Peak[] }

// Read from the far bank towards the viewer. Each overlaid piece has
// its own shoulder widths and grain. Leave a valley below the lettering.
const ranges: Range[] = [
  {
    depth: -21,
    tone: '#dcae9e',
    stroke: '#ae7965',
    peaks: [
      [-1180, 153, 580, 370],
      [-836, 123, 362, 374],
      [-584, 207, 308, 355],
      [-348, 130, 332, 301],
      [-189, 57, 254, 240],
      [71, 12, 245, 221],
      [250, 89, 291, 266],
      [464, 69, 199, 225],
      [691, 164, 258, 320],
      [928, 116, 296, 570],
      [1274, 183, 339, 555],
    ],
  },
  {
    depth: -15.1,
    tone: '#989fba',
    stroke: '#655366',
    peaks: [
      [-1190, 110, 545, 322],
      [-932, 81, 304, 212],
      [-759, 146, 273, 334],
      [-458, 130, 358, 285],
      [-258, 61, 246, 286],
      [-71, -12, 196, 216],
      [178, 22, 269, 323],
      [364, 53, 220, 219],
      [630, 97, 307, 243],
      [809, 132, 261, 401],
      [1097, 98, 314, 522],
    ],
  },
  {
    depth: -10.3,
    tone: '#537e85',
    stroke: '#253a49',
    peaks: [
      [-1324, 106, 405, 511],
      [-916, 95, 493, 275],
      [-549, 54, 353, 274],
      [-302, -14, 237, 242],
      [-79, -44, 183, 193],
      [115, -68, 195, 209],
      [336, 6, 321, 244],
      [560, -9, 199, 291],
      [766, 68, 319, 267],
      [1028, 41, 255, 548],
      [1390, 107, 290, 430],
    ],
  },
  {
    depth: -6.3,
    tone: '#19494c',
    stroke: '#10252b',
    peaks: [
      [-1270, 67, 444, 421],
      [-837, 9, 403, 352],
      [-663, -34, 297, 296],
      [-463, -69, 232, 310],
      [-175, -79, 361, 250],
      [25, -80, 278, 269],
      [192, -85, 241, 254],
      [389, -70, 251, 283],
      [609, -62, 207, 275],
      [827, 12, 275, 379],
      [1144, 53, 359, 404],
      [1432, 6, 334, 452],
    ],
  },
]

const samples = 88
const { sin, cos, PI, pow, abs } = Math

export function mountains() {
  const root = new T.Group()
  const glint = enamel('#f5d49a')
  const white = motherOfPearl('#f3f5f4', 0.355, 0.28)
  const silver = motherOfPearl('#a2c6d5', 0.8, -0.33)

  ranges.forEach(({ depth, tone, stroke, peaks }, layer) => {
    const panel = part(root, new T.Group(), [0, 0, depth])
    const scale = ((8.6 - depth) * 0.64984) / 1000
    panel.scale.setScalar(scale)
    const ink = enamel(stroke)
    const fronts = [-0.42, 0.23, 0.55].map((dir, i) =>
      motherOfPearl(tone, [0.36, 0.51, 0.67, 0.53][layer], dir + 0.09 * (layer + i)),
    )
    const pearl = motherOfPearl(
      ['#ffe3c5', '#dfe5ef', '#a8cbd3', '#82aca9'][layer],
      0.6 + 0.12 * layer,
      0.37 - layer * 0.23,
    )
    const shore = -1.56 / scale
    peaks.forEach(([x, top, left, right], index) => {
      // The water cuts each sheet at the same world elevation.
      const z = (index % 2) * 8 + (index % 3) * 2
      const floor = shore - 8
      const seed = 7 * layer + 4.37 * index
      const lean = 0.105 * sin(seed)
      const peak = (u: number) => {
        const s = 2 * u - 1
        const t = abs(s)
        const drop = pow(0.5 - 0.5 * cos(t * PI), 0.76)
        const shoulder = t * (1 - t) * (0.155 * sin(seed + 11 * s) + 0.1 * cos(seed * 2 + 17 * s))
        return new T.Vector2(
          x + (s < 0 ? left : right) * (s + lean * sin(PI * t)),
          top - (drop + shoulder) * (top - floor),
        )
      }
      const curve = Array.from({ length: samples + 1 }, (_, i) => peak(i / samples))
      const front = fronts[index % fronts.length]
      surface(panel, front, samples, 1, (u, v) => {
        const p = curve[Math.round(u * samples)]
        return [p.x, T.MathUtils.lerp(floor, p.y, v), z]
      })
      // A fine top edge and dark vertical bevel isolate neighbouring cuts.
      surface(panel, ink, samples, 1, (u, v) => {
        const p = curve[Math.round(u * samples)]
        return [p.x, p.y, z - 0.95 * v]
      })
      const weight = 1.65 + 0.52 * layer
      ribbon(panel, ink, curve, z + 0.16, weight + 1.2)
      ribbon(panel, glint, curve, z + 0.25, 1.08)
      const cap = (u: number) => {
        const d = abs(u - 0.5) * 2
        const lip = 0.6 + 0.2 * sin(51 * u + seed) + 0.13 * cos(82 * u + seed) + 0.1 * sin(135 * u)
        return (2.3 + lip * (top - floor) * 0.153 * pow(Math.max(0, 1 - 1.44 * d), 1.1)) * (1 - d * d)
      }
      // Broken edges of snow taper along both flanks, with a blue underside.
      for (const [material, offset, depth] of [
        [silver, 4.2, 0.32],
        [white, 0, 0.44],
      ] as const) {
        surface(panel, material, samples, 1, (u, v) => {
          const p = curve[Math.round(u * samples)]
          const end = cap(u) + offset * (1 - abs(u * 2 - 1))
          return [p.x, p.y - 1.7 - v * end, z + depth]
        })
      }
      if (top - shore < 38) return
      // Chased lines form nested peaks. Alternate long and broken strokes
      // so each arc terminates with a hand-cut point.
      const start = 0.115 + 0.03 * sin(seed)
      for (let j = 0; j < (layer === 0 ? 2 : 3); j++) {
        const span = 0.83 - j * 0.178
        const shift = 0.07 * sin(seed + j * 0.82)
        const fall = (top - floor) * (0.2 + 0.21 * j)
        const length = 38
        const contour = Array.from({ length: length + 1 }, (_, k) => {
          const t = k / length
          const p = peak(start + 0.76 * t)
          const xOffset = (p.x - x) * span + (left + right) * 0.29 * shift
          const y = p.y - fall * (1 - 0.46 * abs(t * 2 - 1))
          return new T.Vector2(x + xOffset, y)
        })
        const taper = (t: number) => pow(Math.max(0, sin(PI * t)), 0.55)
        ribbon(panel, ink, contour, z + 0.6, (t) => (weight + 2.2) * taper(t))
        if (layer > 0 || j === 0) {
          const inside = contour.map((p) => new T.Vector2(p.x, p.y - 2.5))
          ribbon(panel, pearl, inside, z + 0.71, (t) => (layer === 3 ? 4.2 : 2.2) * taper(t))
        }
      }
      // Short forked cuts running down from the shoulder.
      if (layer > 0)
        for (const side of [-1, 1]) {
          const u = 0.5 + side * (0.115 + 0.043 * sin(seed))
          const a = peak(u)
          const b = peak(u + 0.143 * side)
          const incision = new T.CubicBezierCurve(
            new T.Vector2(a.x, a.y - (top - floor) * 0.18),
            new T.Vector2(a.x + side * 12, a.y - (top - floor) * 0.11),
            new T.Vector2(b.x, b.y - 18),
            new T.Vector2(b.x + side * 40, b.y - 40),
          ).getPoints(14)
          ribbon(panel, ink, incision, z + 0.84, (t) => weight * 1.2 * (1 - t))
        }
    })
    batch(panel)
  })
  return root
}
