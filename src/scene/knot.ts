import * as T from 'three'
import { batch } from './inlay'
import { urushi, nacre } from './finish'
import { oval, part, vec, type XYZ } from './shapes'
import { inkStroke } from './brush'

// Wrapped silk follows the arc length of the centreline. Fine diagonal
// ridges run all the way round each turn, including the undersides.
function cord(parent: T.Object3D, material: T.Material, points: XYZ[], r: number, closed = false) {
  const spline = new T.CatmullRomCurve3(points.map(vec), closed)
  const length = spline.getLength()
  const geo = new T.TubeGeometry(spline, Math.max(8, Math.ceil(length / (r * 0.61))), r, 9, closed)
  const uv = geo.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) * length) / (r * 6))
  part(parent, new T.Mesh(geo, material))
}
// The loop is tall enough for the top fold to clear the breast in flight.
export const loopHeight = 0.82
export const loopDepth = 0.032

export function maedeup(root: T.Group, h: number, paper: T.Texture) {
  const vermilion = inkStroke(paper, '#98251d', '#eb6348', true),
    wine = inkStroke(paper, '#70201b', '#ce3827', true)
  const setting = urushi(),
    pearl = nacre(1, 24)
  const loop = part(root, new T.Group(), [0, h, loopDepth])
  cord(
    loop,
    wine,
    [
      [0, 0, 0],
      [-0.038, loopHeight * 0.44, 0.002],
      [-0.011, loopHeight * 0.93, -0.005],
      [0, loopHeight, 0],
      [0.011, loopHeight * 0.93, 0.002],
      [0.038, loopHeight * 0.44, -0.005],
      [0, 0, 0.001],
    ],
    0.009,
  )
  const belt = part(root, new T.Group(), [0, 0, 0.072])
  for (const s of [-1, 1]) {
    cord(
      belt,
      vermilion,
      [
        [s * 0.009, -h, -0.021],
        [s * 0.009, -h + 0.012, -0.006],
        [s * 0.01, 0, 0.004],
        [s * 0.009, h - 0.011, 0],
        [s * 0.009, h, -0.019],
      ],
      0.0098,
    )
  }
  batch(belt)
  const bow = part(root, new T.Group(), [0, -0.012, 0.106])
  // Paired loops dip alternately below and over the next petal of the knot.
  for (let j = 0; j < 4; j++) {
    const group = part(bow, new T.Group())
    group.rotation.z = j * Math.PI * 0.5
    for (const strand of [0, 1]) {
      const w = 0.032 + 0.018 * strand,
        l = 0.14 + 0.026 * strand
      cord(
        group,
        strand ? vermilion : wine,
        [
          [-0.019, 0.016, -0.01],
          [-w, 0.074, 0.004],
          [-w * 1.06, l - 0.029, 0.014],
          [0, l, 0.012],
          [w, l - 0.029, 0.008],
          [w, 0.077, -0.006],
          [0.023, 0.026, 0.016],
          [-0.027, -0.013, 0.022],
        ],
        0.0104,
      )
    }
    const offset = part(group, new T.Group())
    offset.rotation.z = PI4
    cord(
      offset,
      vermilion,
      [
        [-0.037, 0.018, 0.011],
        [-0.023, 0.056, 0.027],
        [0, 0.084, 0.032],
        [0.024, 0.059, 0.018],
        [0.041, 0.019, -0.009],
      ],
      0.012,
    )
  }
  cord(
    bow,
    wine,
    [
      [0, -0.115, 0],
      [-0.035, -0.197, 0.009],
      [0, -0.253, 0.002],
      [0.035, -0.197, -0.002],
      [0, -0.115, 0.001],
    ],
    0.01,
  )
  oval(bow, setting, [0, 0, 0.041], [0.046, 0.046, 0.013], 0, 24)
  oval(bow, pearl, [0, 0, 0.051], [0.026, 0.026, 0.015], 0, 20)
  batch(bow)
  return { bow, belt, loop }
}
const PI4 = Math.PI / 4
