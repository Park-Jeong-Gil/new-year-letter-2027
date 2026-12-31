import * as T from 'three'
import type { BlossomKit } from './blossom'
import { nacre, urushi } from './finish'
import { batch, block } from './inlay'
import { oval, part, strand } from './shapes'

export const desktop = 0.5

// Low writing desk (서안). The ring pull, turned feet and narrow rails are
// separate from the inlaid drawer. Coordinates start on the veranda floor.
export function writingDesk({ inlay: kit }: BlossomKit, grain: T.Texture) {
  const root = new T.Group()
  const wood = urushi()
  const rim = kit.edge
  const shell = nacre(0.38, 2.8)
  const wire = kit.wire
  const slab = urushi()
  slab.bumpMap = grain
  slab.bumpScale = 0.0007

  for (const s of [-1, 1]) {
    const foot = part(root, new T.Group())
    foot.scale.x = s
    block(foot, wood, [0.766, 0.032, 0], [0.159, 0.065, 1.004])
    block(foot, rim, [0.766, 0.069, 0], [0.142, 0.028, 0.97])
    block(foot, wire, [0.766, 0.051, 0], [0.164, 0.009, 0.996])
    for (const side of [-1, 1]) {
      // Paired bowed legs joined by a broad runner.
      const z = 0.382 * side
      strand(
        foot,
        wood,
        [
          [0.767, 0.06, z],
          [0.74, 0.159, z],
          [0.816, 0.29, z],
          [0.826, 0.423, z],
        ],
        0.061,
      )
      strand(
        foot,
        wire,
        [
          [0.767, 0.064, z + 0.06],
          [0.74, 0.159, z + 0.06],
          [0.816, 0.29, z + 0.06],
          [0.826, 0.423, z + 0.06],
        ],
        0.006,
      )
      block(foot, rim, [0.82, 0.317, z], [0.14, 0.16, 0.133])
    }
    block(foot, wood, [0.777, 0.282, 0], [0.09, 0.114, 0.82])
  }

  for (const [y, w, h, d, m] of [
    [0.225, 1.739, 0.033, 0.947, wood],
    [0.244, 1.765, 0.008, 0.961, wire],
    [0.324, 1.75, 0.155, 0.947, wood],
    [0.329, 1.687, 0.137, 0.964, wood],
    [0.41, 1.839, 0.042, 1.04, rim],
    [0.432, 1.899, 0.008, 1.063, wire],
    [0.456, 1.953, 0.045, 1.12, wood],
    [0.481, 1.965, 0.009, 1.129, wire],
    [desktop - 0.007, 1.943, 0.014, 1.11, slab],
  ] as const)
    block(root, m, [0, y, 0], [w, h, d])

  // Plum inlay ends either side of the chrysanthemum handle boss.
  for (const s of [-1, 1]) {
    const half = part(root, new T.Group())
    half.scale.x = s
    block(half, rim, [0.235, 0.322, 0.485], [0.021, 0.154, 0.017])
    block(half, wire, [0.235, 0.322, 0.494], [0.006, 0.13, 0.003])
    const vine = part(half, new T.Group(), [0, 0.324, 0.485])
    vine.scale.z = 0.45
    strand(
      vine,
      kit.vine,
      [
        [0.297, 0.013, 0],
        [0.395, -0.009, 0],
        [0.58, 0.008, 0],
        [0.754, -0.017, 0],
      ],
      0.0028,
    )
    for (const [x, y, a] of [
      [0.308, 0.009, 0.31],
      [0.463, -0.01, 3.45],
      [0.555, 0.011, 0.32],
      [0.632, -0.008, 3.36],
      [0.701, 0.005, 0.33],
    ]) {
      kit.set(vine, kit.leaf, [x, y, 0.005], 0.056, a, -0.08)
    }
    kit.set(vine, kit.white, [0.502, 0.004, 0.009], 0.038, 0.5, -0.11)
    kit.set(vine, kit.rose, [0.671, -0.006, 0.01], 0.027, 1.1, -0.12)
    kit.set(vine, kit.bud, [0.383, 0.004, 0.01], 0.039, 1.99, -0.12)
    for (const x of [0.113, 0.794]) oval(half, wire, [x, 0.32, 0.49], [0.012, 0.012, 0.009])
    block(half, wire, [0, desktop + 0.001, s * 0.485], [1.783, 0.002, 0.006])
    block(half, wire, [0.891, desktop + 0.001, 0], [0.006, 0.002, 0.972])
    // A floral corner on the writing surface, lying flat.
    const corner = part(half, new T.Group(), [0.833, desktop + 0.003, 0.421])
    corner.rotation.x = -Math.PI / 2
    corner.scale.z = 0.29
    kit.set(corner, kit.white, [-0.023, 0.027, 0], 0.047, 0.26, -0.1)
    kit.set(corner, kit.leaf, [-0.094, 0.02, 0], 0.096, 3.24, -0.12)
    kit.set(corner, kit.leaf, [-0.01, 0.108, 0], 0.083, 1.502, -0.07)
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    oval(
      root,
      wire,
      [0.038 * Math.cos(a), 0.328 + 0.038 * Math.sin(a), 0.492],
      [0.021, 0.011, 0.009],
      a,
      10,
    )
  }
  oval(root, wood, [0, 0.328, 0.494], [0.038, 0.038, 0.009])
  oval(root, wire, [0, 0.335, 0.507], [0.019, 0.019, 0.026])
  part(root, new T.Mesh(new T.TorusGeometry(0.054, 0.008, 8, 36), wire), [0, 0.285, 0.536]).rotation.x =
    -0.12

  // A narrow groove receives the bottom edge of the folded envelope.
  block(root, wood, [0, desktop + 0.012, 0.192], [1.458, 0.024, 0.266])
  block(root, rim, [0, desktop + 0.027, 0.198], [1.426, 0.007, 0.244])
  for (const z of [0.1, 0.295]) {
    block(root, wood, [0, desktop + 0.044, z], [1.397, 0.041, 0.044])
    block(root, shell, [0, desktop + 0.047, z + 0.023], [1.36, 0.022, 0.004])
    block(root, wire, [0, desktop + 0.065, z], [1.396, 0.005, 0.045])
  }
  return batch(root)
}
export const letterRest = desktop + 0.0305
