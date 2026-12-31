import * as T from 'three'
import { batch, ribbon, surface } from './inlay'
import { part } from './shapes'
import { makePaperGrain, watercolour } from './wash'

type Cubic = [number, number, number, number, number, number]
type Pattern = [[number, number], ...Cubic[]]

// The long scroll turns back into itself at the right. Its upper bank
// carries the blue wash and its lower edge opens into a pair of brush tips.
const scroll: Pattern = [
  [-199, -25],
  [-148, -24, -133, 3, -99, -1],
  [-101, 16, -79, 28, -57, 20],
  [-50, 55, 9, 62, 22, 26],
  [44, 42, 75, 25, 74, 9],
  [100, 13, 107, -15, 84, -17],
  [66, -19, 65, -3, 76, -3],
  [67, 3, 59, -5, 51, -12],
  [28, -36, -5, -9, -38, -20],
  [-93, -41, -103, -11, -140, -18],
  [-158, -22, -175, -28, -199, -25],
]
const turns: Pattern[] = [
  [
    [-99, -1],
    [-95, -1, -91, -3, -83, -5],
    [-61, -12, -47, 8, -64, 11],
    [-78, 14, -78, 1, -69, 3],
  ],
  [
    [-57, 20],
    [-41, 13, -30, 19, -25, 29],
    [-14, 52, 13, 34, 0, 24],
    [-10, 16, -21, 26, -11, 30],
  ],
  [
    [-124, -6],
    [-88, -8, -63, -27, -33, -3],
    [-9, 16, 4, 0, 22, 26],
  ],
  [
    [74, 9],
    [55, 5, 52, -15, 31, -8],
    [9, 0, 26, 23, 42, 18],
    [56, 13, 43, 1, 37, 7],
  ],
  [
    [-44, -15],
    [-15, 3, 6, -10, 24, -14],
  ],
]
const streamer: Pattern = [
  [-168, -39],
  [-129, -18, -105, -35, -79, -34],
  [-50, -35, -43, -20, -15, -26],
  [10, -30, 21, -32, 44, -26],
  [7, -45, -12, -24, -38, -33],
  [-97, -55, -103, -26, -168, -39],
]
const wisp: Pattern = [
  [-118, -16],
  [-97, -15, -98, 16, -69, 11],
  [-66, 35, -39, 41, -22, 28],
  [2, 51, 35, 34, 37, 13],
  [74, 17, 81, -16, 117, -12],
  [91, -25, 67, -5, 40, -12],
  [23, -17, 16, -28, -12, -20],
  [-62, -4, -83, -30, -118, -16],
]
const eddies: Pattern[] = [
  [
    [-69, 11],
    [-47, 9, -47, -10, -30, -6],
    [-12, -2, -24, 19, -36, 12],
    [-44, 8, -38, 2, -32, 4],
  ],
  [
    [-22, 28],
    [-12, 22, -19, 10, -5, 5],
    [11, -1, 35, 22, 15, 24],
    [5, 25, 3, 15, 12, 16],
  ],
  [
    [-72, -10],
    [-26, 0, -12, -36, 37, 13],
  ],
  [
    [29, -9],
    [46, 9, 66, -5, 82, -10],
  ],
]

function draw(pattern: Pattern) {
  const shape = new T.Shape()
  const [origin, ...segments] = pattern
  shape.moveTo(...origin)
  for (const coords of segments) shape.bezierCurveTo(...coords)
  return shape
}

export function cloudScroll(short: boolean, paper = makePaperGrain()) {
  const group = new T.Group()
  const paint = watercolour(paper)
  const ink = short ? paint('#98a09d', '#d9d6c9') : paint('#838e8d', '#cdcac0')
  const mist = short ? paint('#e6e6dc', '#fbf6ec') : paint('#dce1db', '#f8f5ec')
  const chalk = paint('#f0ecdf', '#fbf8ee')
  const blue = paint('#b6c1ba', '#e7e7dc')
  const pressure = (t: number) => Math.sqrt(Math.max(0, Math.sin(t * Math.PI)))
  function body(pattern: Pattern, fill: T.Material, z: number) {
    const shape = draw(pattern)
    const pts = shape.getPoints(12)
    const n = pts.length - 1
    surface(group, ink, n, 1, (u, v) => {
      const p = pts[Math.round(u * n)]
      return [p.x, p.y, z - 1.85 * v]
    })
    part(group, new T.Mesh(new T.ShapeGeometry(shape, 12), fill), [0, 0, z])
    ribbon(group, ink, pts, z + 0.13, (t) => 0.48 + pressure(t) * (2.28 + 0.78 * Math.sin(30 * t)))
  }
  if (!short) body(streamer, chalk, -1)
  body(short ? wisp : scroll, mist, 0)
  for (const [i, curve] of (short ? eddies : turns).entries()) {
    const path = draw(curve).getPoints(12)
    // A flat, wet stroke beneath a fine dry one. Leave the centre of each
    // curl unpainted, without a continuous outline around the colour.
    const pigment = i % 2 ? blue : chalk
    ribbon(group, pigment, path, 0.23, (t) => (i % 2 ? 7 : 10) * pressure(t))
    ribbon(group, ink, path, 0.41, (t) => pressure(t) * (3.25 + 0.84 * Math.sin(14 * t + i)))
  }
  return batch(group)
}
