import * as T from 'three'
import { batch, surface } from './inlay'
import { part } from './shapes'
import { enamel, motherOfPearl, ribbon } from './shell'

// The gold wire folds back on itself, with a second fine arc inside each bend.
// Each pair specifies the horizontal turning point and the bend radius.
const longTurns = [
  [-73, 10],
  [47, 6],
  [-10, 10],
  [110, 6],
  [-109, 8],
]
const shortTurns = [
  [-88, 7],
  [45, 10],
  [-29, 7],
]

export function goldCloud(short: boolean) {
  const group = new T.Group()
  // Feather the two edges in screen pixels so the wire stays continuous
  // as it drifts by fractions of a pixel on smaller displays.
  const gold = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    forceSinglePass: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 wire;
      void main() {
        wire = vec2(position.x, uv.y - 0.5);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 wire;
      void main() {
        float pixel = max(fwidth(wire.y), .0001);
        float halfWidth = max(.15 / pixel, .5);
        float cover = clamp(halfWidth + .5 - abs(wire.y) / pixel, 0., 1.);
        float glint = .5 + .5 * cos(.049 * wire.x + wire.y * 7.);
        vec3 tint = mix(vec3(.66,.38,.1), vec3(1.,.87,.49), glint);
        gl_FragColor = vec4(tint, cover);
      }`,
  })
  const turns = short ? shortTurns : longTurns
  let y = turns.reduce((total, [, radius]) => total + radius, 0)
  const path = [new T.Vector2(short ? 100 : 34, y)]
  for (const [i, [x, radius]] of turns.entries()) {
    const side = i % 2 ? 1 : -1
    const inner: T.Vector2[] = []
    y -= radius
    for (let j = 0; j <= 20; j++) {
      const angle = (j * Math.PI) / 20
      const p = new T.Vector2(x + side * radius * Math.sin(angle), y + radius * Math.cos(angle))
      path.push(p)
      inner.push(new T.Vector2(p.x - side * 8, p.y))
    }
    ribbon(group, gold, inner, 0.5, 6)
    y -= radius
  }
  path.push(new T.Vector2(short ? 82 : -26, y))
  ribbon(group, gold, path, 0, 8)
  return batch(group)
}

type Cubic = [number, number, number, number, number, number]
type Pattern = [[number, number], ...Cubic[]]

// Curling Korean cloud scrolls. Coordinates run along the face of each
// sheet. Each lobe and the long trailing wisps are separate shell cuts.
const crown: Pattern = [
  [-117, -9],
  [-147, -6, -131, 24, -108, 17],
  [-105, 37, -77, 46, -58, 31],
  [-45, 68, 17, 61, 20, 29],
  [48, 45, 70, 24, 66, 9],
  [101, 14, 108, -22, 80, -23],
  [61, -24, 61, -6, 74, -7],
  [71, -14, 83, -14, 82, -7],
  [79, 3, 66, 0, 60, -10],
  [51, -29, 28, -36, 6, -25],
  [-9, -18, -31, -20, -42, -25],
  [-61, -36, -75, -24, -95, -16],
  [-103, -12, -109, -9, -117, -9],
]
const curls: Pattern[] = [
  [
    [-118, -3],
    [-130, 10, -111, 19, -104, 7],
    [-98, -6, -87, -11, -72, -5],
    [-50, 4, -68, 25, -80, 16],
    [-88, 8, -76, 3, -73, 10],
  ],
  [
    [-81, -12],
    [-53, -13, -42, 22, -17, 19],
    [4, 16, 3, 39, -14, 36],
    [-26, 34, -23, 25, -17, 28],
  ],
  [
    [-61, 31],
    [-49, 21, -40, 24, -34, 29],
    [-27, 34, -31, 43, -32, 48],
  ],
  [
    [-46, -17],
    [-41, 5, -20, 9, -8, 3],
    [9, -6, 15, 25, 32, 23],
    [54, 21, 48, 1, 39, 3],
    [31, 4, 34, 13, 38, 10],
  ],
  [
    [-21, -10],
    [-3, -2, 10, -19, 29, -16],
    [47, -14, 51, 6, 67, 9],
  ],
]
const wisp: Pattern = [
  [-211, -31],
  [-170, -40, -141, -1, -109, -13],
  [-90, -20, -92, -32, -65, -34],
  [-95, -48, -108, -21, -130, -29],
  [-149, -35, -182, -51, -211, -31],
]
const tail: Pattern = [
  [-157, -52],
  [-112, -35, -76, -57, -34, -38],
  [-3, -24, 5, -45, 44, -36],
  [15, -54, -3, -36, -35, -47],
  [-93, -66, -100, -39, -157, -52],
]
const plume: Pattern = [
  [-99, -10],
  [-116, 10, -90, 27, -67, 21],
  [-58, 53, -5, 46, -1, 23],
  [17, 39, 50, 33, 55, 15],
  [80, 23, 85, -5, 108, -8],
  [88, -21, 74, -3, 58, -6],
  [37, -10, 32, -34, 3, -27],
  [-24, -21, -28, -8, -53, -20],
  [-77, -31, -98, -22, -99, -10],
]
const plumeCuts: Pattern[] = [
  [
    [-81, -19],
    [-109, 3, -68, 21, -69, 2],
    [-68, -6, -79, -7, -77, 1],
  ],
  [
    [-69, 22],
    [-43, 18, -58, -23, -33, -10],
    [-21, -5, -18, 19, -34, 18],
    [-45, 16, -40, 6, -36, 10],
  ],
  [
    [-23, -11],
    [-6, -12, -2, 17, 18, 15],
    [36, 14, 30, -7, 18, -4],
    [13, -3, 13, 3, 18, 3],
  ],
  [
    [2, -27],
    [31, -25, 35, 12, 61, 14],
  ],
]

function draw(pattern: Pattern) {
  const shape = new T.Shape()
  const [origin, ...segments] = pattern
  shape.moveTo(...origin)
  for (const coords of segments) shape.bezierCurveTo(...coords)
  return shape
}

export function cloudScroll(short: boolean) {
  const group = new T.Group()
  const base = enamel('#283e48')
  const gold = enamel('#e9bb75')
  const opal = motherOfPearl(short ? '#b9d7d6' : '#accdd4', 0.88, short ? -0.38 : 0.28)
  const light = motherOfPearl('#f4e7d8', 0.46, -0.3)
  const carve = (shape: Pattern, material: T.Material, z: number) => {
    const outline = draw(shape)
    const pts = outline.getPoints(8)
    const n = pts.length - 1
    surface(group, base, n, 1, (u, v) => {
      const p = pts[Math.round(u * n)]
      return [p.x, p.y, z - 3 * v]
    })
    part(group, new T.Mesh(new T.ShapeGeometry(outline, 8), material), [0, 0, z])
    ribbon(group, base, pts, z + 0.12, 4.3)
    ribbon(group, gold, pts, z + 0.27, 1.45)
  }
  if (!short) {
    carve(wisp, opal, -1)
    carve(tail, light, -1)
  }
  carve(short ? plume : crown, opal, 0)
  for (const shape of short ? plumeCuts : curls) {
    const line = draw(shape).getPoints(10)
    const weight = (t: number) => 0.42 + Math.pow(Math.max(0, Math.sin(t * Math.PI)), 0.54)
    ribbon(group, base, line, 0.55, (t) => weight(t) * 2.9)
    ribbon(
      group,
      light,
      line.map((p) => new T.Vector2(p.x, p.y - 2.2)),
      0.76,
      (t) => weight(t) * 1.3,
    )
  }
  return batch(group)
}
