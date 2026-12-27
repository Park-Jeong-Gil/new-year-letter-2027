import * as T from 'three'
import { batch, surface } from './inlay'
import { enamel, motherOfPearl, ribbon } from './shell'
import { part } from './shapes'

type Point = [number, number]
const { cos, sin, PI } = Math

// The same cut patterns appear on the distant shore and either side of the hall.
export function pineMotif(
  bank: T.Group,
  { lacquer, pine, sap, pearl }: Record<'lacquer' | 'pine' | 'sap' | 'pearl', T.Material>,
) {
  function fan(parent: T.Group, x: number, y: number, r: number, z: number, turn: number) {
    const leaves = part(parent, new T.Group(), [x, y, z])
    leaves.rotation.z = turn
    const point = (t: number, d: number): Point => {
      const a = PI * t
      const flutes = 1 - 0.075 * Math.cos(22 * a)
      return [d * r * cos(a) * flutes, d * r * 0.64 * sin(a) * flutes]
    }
    surface(leaves, pine, 44, 1, (u, v) => [...point(u, v), 0])
    const outline = Array.from({ length: 45 }, (_, j) => new T.Vector2(...point(j / 44, 1)))
    outline.push(outline[0])
    ribbon(leaves, lacquer, outline, 0.08, 2.2)
    // Each open fan has long narrow notches cut into the shell.
    for (let i = 1; i < 11; i++) {
      surface(leaves, lacquer, 6, 1, (u, v) => {
        const fraction = 0.22 + 0.6 * u
        const angle = i / 11 + 0.037 * (v - 0.5) * sin(PI * u)
        return [...point(angle, fraction), 0.11]
      })
    }
    surface(leaves, pearl, 28, 1, (u, v) => {
      const a = PI * u
      const snow = sin(a) * (0.18 + 0.075 * sin(a * 5) + 0.085 * sin(a * 8))
      return [cos(a) * r, r * (sin(a) * 0.62 + v * snow), 0.24]
    })
  }

  return function tree(x: number, y: number, size: number, flip: number, depth = 3) {
    const trunk = part(bank, new T.Group(), [x, y, depth])
    trunk.scale.set(size * flip, size, Math.min(size, 1.4))
    const branch = (knots: Point[], radius: number) => {
      const path = new T.SplineCurve(knots.map(([x, y]) => new T.Vector2(x, y))).getPoints(24)
      ribbon(trunk, lacquer, path, 0, (t) => radius * (1 - 0.73 * t) + 2.8)
      ribbon(trunk, sap, path, 0.14, (t) => radius * (1 - 0.73 * t))
      ribbon(trunk, lacquer, path, 0.26, (t) => 1.08 * (1 - t))
    }
    branch(
      [
        [0, 0],
        [-6, 14],
        [0, 26],
        [14, 34],
        [17, 46],
        [14, 60],
        [23, 73],
      ],
      10,
    )
    branch(
      [
        [1, 25],
        [-21, 29],
        [-32, 37],
        [-36, 46],
      ],
      4,
    )
    branch(
      [
        [16, 48],
        [33, 49],
        [43, 60],
      ],
      4,
    )
    branch(
      [
        [16, 42],
        [-2, 50],
        [-9, 66],
      ],
      4,
    )
    branch(
      [
        [-18, 28],
        [-18, 39],
        [-11, 45],
      ],
      3,
    )
    const boughs = [
      [-35, 41, 24, 0.073],
      [-12, 43, 18, -0.12],
      [-8, 62, 21, 0.025],
      [43, 56, 23, -0.11],
      [23, 71, 25, -0.025],
      [6, 66, 15, 0.085],
      [31, 47, 16, 0.01],
    ]
    boughs.forEach(([cx, cy, r, turn], i) => fan(trunk, cx, cy, r, 1 + 0.45 * i, turn))
  }
}
// The small pine motifs stand on their own bank in front of the mountain sheets.
export function winterBank() {
  const bank = new T.Group()
  const lacquer = enamel('#193139')
  const pine = motherOfPearl('#60a39a', 0.78, 0.35)
  const sap = motherOfPearl('#b2c1b2', 0.95, -0.55)
  const pearl = motherOfPearl('#e9edf1', 0.44, 0.11)
  const blue = motherOfPearl('#668890', 0.67, 0.63)
  const gold = enamel('#f1ce94')

  const tree = pineMotif(bank, { lacquer, pine, sap, pearl })

  // Swells of snow and their fine parallel reflections in the ice.
  function shore(x: number, w: number, height: number, z: number) {
    z += 1 + sin(x)
    const edge = (t: number) => {
      const fringe = sin(t * 23 + x) * 0.17 + cos(31 * t) * 0.12 + sin(t * 49 + x) * 0.05
      return height * (0.82 + fringe) * Math.pow(Math.max(0, sin(PI * t)), 0.76)
    }
    const path = Array.from(
      { length: 83 },
      (_, i) => new T.Vector2(x + (i / 82 - 0.5) * w, edge(i / 82)),
    )
    surface(bank, blue, 82, 1, (u, v) => [x + (u - 0.5) * w, 0.3 + edge(u) * v, z])
    surface(bank, pearl, 82, 1, (u, v) => [
      x + (u - 0.5) * w,
      0.3 + edge(u) * (0.55 + v * 0.45),
      z + 0.09,
    ])
    ribbon(bank, lacquer, path, z + 0.26, 1.52)
    ribbon(bank, gold, path, z + 0.34, 0.64)
    for (const i of [0, 1, 2, 3]) {
      const line = new T.LineCurve(
        new T.Vector2(x - w * (0.5 - i * 0.07), 0.8),
        new T.Vector2(x + w * (0.49 - i * 0.052), 0.8),
      )
      ribbon(bank, i % 2 ? pearl : lacquer, line.getPoints(2), z + 1 + i * 9, (t) => sin(t * PI) * 1.8)
    }
  }

  for (const [x, w, h] of [
    [-1230, 750, 28],
    [-736, 509, 28],
    [-382, 476, 18],
    [-167, 203, 9],
    [136, 237, 12],
    [483, 578, 24],
    [854, 454, 22],
    [1158, 626, 28],
  ]) {
    shore(x, w, h, 0)
  }
  for (const [x, y, k, flip] of [
    [-900, 11, 0.8, 1],
    [-799, 15, 1.02, -1],
    [-637, 12, 0.56, 1],
    [-345, 7, 0.87, -1],
    [-397, 9, 0.43, 1],
    [-189, 6, 0.42, -1],
    [204, 3, 0.52, 1],
    [279, 6, 0.7, -1],
    [766, 8, 0.64, -1],
    [819, 9, 0.94, 1],
    [1050, 8, 0.79, 1],
  ]) {
    tree(x, y, k, flip)
  }
  for (const [x, w, h] of [
    [-823, 273, 13],
    [-518, 374, 12],
    [-305, 237, 10],
    [-101, 193, 6],
    [282, 385, 11],
    [807, 246, 15],
    [1157, 515, 15],
  ]) {
    shore(x, w, h, 14)
  }
  bank.position.set(0, -1.56, -4.78)
  bank.scale.setScalar(((8.6 + 4.78) * 0.64984) / 1000)
  return batch(bank)
}
