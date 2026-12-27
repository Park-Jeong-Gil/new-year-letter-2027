import * as T from 'three'
import { pineMotif } from './bank'
import { batch, surface } from './inlay'
import { enamel, motherOfPearl, ribbon } from './shell'
import { part } from './shapes'

type Point = [number, number]
const { PI, abs, sin, cos } = Math

// Inlay is cut in hundredths of a world unit. The design is a front
// elevation, with the boughs, window screens, eaves and shore on separate planes.
export function pavilion() {
  const island = new T.Group()
  const lacquer = enamel('#17292e')
  const red = enamel('#733827')
  const gilt = enamel('#e3b978')
  const gold = motherOfPearl('#efc994', 0.39, -0.8)
  const jade = motherOfPearl('#367571', 0.65, 0.7)
  const tile = motherOfPearl('#435671', 0.71, 0.43)
  const pearl = motherOfPearl('#ebf2f0', 0.27, 0.06)
  const shadow = motherOfPearl('#a3b8cc', 0.55, -0.14)
  const sap = motherOfPearl('#ceac93', 0.83, -0.36)
  const pine = motherOfPearl('#45978b', 0.92, -0.38)
  const screens = motherOfPearl('#ffe5b3', 0.23, 0.39)
  const tree = pineMotif(island, { pine, sap, pearl, lacquer })
  tree(175, 22, 3.58, 1, -22)
  tree(246, 12, 1.55, -1, -12)
  tree(-162, 9, 1.31, -1, 9)
  tree(-221, 10, 0.71, 1, 16)

  const line = (m: T.Material, z: number, w: number, points: Point[]) =>
    ribbon(
      island,
      m,
      points.map((p) => new T.Vector2(...p)),
      z,
      w,
    )
  const box = (m: T.Material, z: number, x: number, y: number, w: number, h: number) =>
    surface(island, m, 1, 1, (u, v) => [x + (u - 0.5) * w, y + (v - 0.5) * h, z])
  const strip = (
    m: T.Material,
    z: number,
    x: number,
    w: number,
    lo: (u: number) => number,
    hi: (u: number) => number,
    n = 70,
  ) => surface(island, m, n, 1, (u, v) => [x + w * u, T.MathUtils.lerp(lo(u), hi(u), v), z])
  const arc = (
    m: T.Material,
    z: number,
    weight: number,
    x: number,
    w: number,
    height: (u: number) => number,
  ) =>
    line(
      m,
      z,
      weight,
      Array.from({ length: 71 }, (_, i) => [x + (w * i) / 70, height(i / 70)]),
    )
  function drop(m: T.Material, z: number, x: number, y: number, rx: number, ry: number) {
    part(island, new T.Mesh(new T.CircleGeometry(1, 20), m), [x, y, z]).scale.set(rx, ry, 1)
  }

  // Five bays of paper lattice with the framing staggered in front of them.
  box(lacquer, -7, 0, 99, 271, 148)
  box(screens, -6, 0, 98, 258, 122)
  for (let i = -10; i <= 10; i++) {
    box(red, -5, i * 12, 100, i % 4 === 0 ? 3.5 : 1.7, 118)
  }
  for (const y of [65, 72, 117, 125, 142]) box(red, -4, 0, y, 258, 2.45)
  for (const x of [-133, -72, -24, 24, 72, 133]) {
    box(lacquer, -3, x, 102, 12, 130)
    box(red, -2, x, 102, 8, 127)
    box(gold, -1, x - 2.7, 102, 1.7, 127)
    for (const y of [45, 142]) box(gilt, -0.6, x, y, 15, 6)
    box(jade, 0, x, 149, 24, 9)
    box(red, 1, x, 155, 33, 5)
    drop(gold, 1, x, 149, 3, 3)
  }
  for (const y of [42, 69]) {
    box(lacquer, 1.5, 0, y, 301, 7)
    box(gilt, 2, 0, y + 1, 301, 1.7)
  }
  for (let j = -9; j <= 9; j++) {
    const x = j * 16
    box(red, 2.2, x, 55, 4, 31)
    box(gilt, 2.3, x - 1.2, 55, 1.3, 31)
    if (j % 3 === 0) {
      box(lacquer, 2.4, x, 60, 7, 47)
      drop(gold, 2.55, x, 83, 5.2, 4)
    }
  }
  for (const side of [-1, 1]) {
    const x = side * 151
    line(red, 2.8, 2, [
      [x, 105],
      [x, 176],
    ])
    drop(red, 3, x, 128, 10, 14)
    drop(gold, 3.2, x, 128, 7.5, 12)
    line(gilt, 3.3, 2.3, [
      [x - 6, 114],
      [x + 6, 114],
    ])
    line(gilt, 3.3, 2.3, [
      [x - 6, 143],
      [x + 6, 143],
    ])
  }
  box(lacquer, 3, 0, 33, 316, 17)
  box(gold, 3.2, 0, 38, 311, 3)
  for (let i = 0; i < 3; i++) {
    box(shadow, 3.5 + i * 0.4, 0, 25 - 8 * i, 330 + 11 * i, 8)
    box(pearl, 3.6 + i * 0.4, 0, 28 - 8 * i, 330 + 11 * i, 3)
  }

  // The lower edge of the snow is scalloped over a fan of dark roof tiles.
  const eave = (u: number) => 172 + 33 * abs(2 * u - 1) ** 4.3
  const ridge = (u: number) => 261 + 15 * abs(2 * u - 1) ** 3.2
  const hip = (u: number) => {
    const t = abs(2 * u - 1)
    return t <= 0.5 ? ridge(u * 2 - 0.5) : 205 + 71 * ((1 - t) * 2) ** 2.8
  }
  const snowLine = (u: number) =>
    Math.min(
      hip(u),
      eave(u) +
        Math.min(1, 5 * (1 - abs(2 * u - 1))) *
          (28 + 5 * sin(19 * u) + 5 * cos(32 * u) + 4 * sin(93 * u) + 2.8 * sin(169 * u)),
    )
  strip(lacquer, 4, -204, 408, (u) => eave(u) - 17, hip)
  strip(
    jade,
    4.2,
    -199,
    398,
    (u) => eave(u) - 14,
    (u) => eave(u) - 6,
  )
  arc(gilt, 4.4, 1.9, -199, 398, (u) => eave(u) - 14)
  strip(tile, 4.5, -202, 404, eave, hip)
  for (let i = -17; i <= 17; i++) {
    const t = (i + 17) / 34,
      x = 195 * (2 * t - 1),
      y = eave(t)
    const pitch = x * 0.21
    line(lacquer, 4.7, 3, [
      [x, y - 2],
      [x - pitch * 0.6, y + 20],
      [x - pitch, y + 42],
    ])
    line(shadow, 4.8, 1.6, [
      [x + 2, y - 2],
      [x - pitch * 0.6 + 2, y + 20],
      [x - pitch + 2, y + 42],
    ])
    drop(lacquer, 5, x, y - 2, 5.2, 4.8)
    drop(gold, 5.2, x, y - 2, 2.7, 2.5)
  }
  strip(shadow, 5.4, -204, 408, snowLine, hip, 160)
  strip(pearl, 5.6, -204, 408, (u) => Math.min(hip(u), snowLine(u) + 5), hip, 160)
  arc(lacquer, 5.9, 4.3, -204, 408, hip)
  arc(gilt, 6.1, 1.9, -204, 408, (u) => hip(u) - 3)
  for (const side of [-1, 1]) {
    const tail = new T.CubicBezierCurve(
      new T.Vector2(90 * side, 263),
      new T.Vector2(108 * side, 228),
      new T.Vector2(164 * side, 180),
      new T.Vector2(214 * side, 214),
    ).getPoints(24)
    ribbon(island, lacquer, tail, 6.4, 10)
    ribbon(island, jade, tail, 6.6, 5.8)
    ribbon(island, gold, tail, 6.8, 1.7)
    drop(lacquer, 7, 214 * side, 214, 6.5, 6.5)
    drop(gold, 7.2, 214 * side, 214, 3.8, 3.8)
  }
  arc(lacquer, 7.1, 16, -108, 216, ridge)
  arc(jade, 7.2, 7, -108, 216, ridge)
  arc(gilt, 7.3, 1.9, -108, 216, ridge)
  strip(
    pearl,
    7.5,
    -113,
    226,
    (u) => ridge(u) + 4,
    (u) => ridge(u) + 5 + 8 * sin(PI * u) + 2 * sin(18 * u),
  )

  // Broken pieces of rock at the foot of the building and threadlike ripples.
  for (const [i, [x, rise, w]] of [
    [-210, 21, 126],
    [-112, 19, 168],
    [93, 22, 181],
    [208, 36, 152],
    [-28, 10, 91],
  ].entries()) {
    const y = (t: number) =>
      rise * sin(PI * t) ** 0.7 * (1 + 0.18 * sin(13 * t + i) + 0.13 * cos(19 * t))
    const z = 17 + 1.1 * i
    strip(tile, z, x - w / 2, w, () => -0.8, y)
    strip(pearl, z + 0.2, x - w / 2, w, (t) => y(t) * 0.58, y)
    arc(lacquer, z + 0.4, 1.7, x - w / 2, w, y)
    arc(gold, z + 0.5, 1.2, x - w / 2, w, (t) => y(t) * 0.43)
  }
  for (let i = 0; i < 4; i++) {
    const r = 292 - 15 * i
    const path = new T.LineCurve(new T.Vector2(-r, 1), new T.Vector2(r, 1)).getPoints(12)
    ribbon(island, i % 2 ? pearl : lacquer, path, 24 + 8 * i, (t) => sin(PI * t) * 2.2)
  }
  return batch(island)
}
