import * as T from 'three'
import type { BlossomKit } from './blossom'
import { urushi } from './finish'
import { batch, block, nacre } from './inlay'
import { oval, part, satin, strand } from './shapes'

export const desktop = 0.5

// Low writing desk (서안). The ring pull, turned feet and narrow rails are
// separate from the inlaid drawer. Coordinates start on the veranda floor.
export function writingDesk(kit: BlossomKit, grain: T.Texture) {
  const root = new T.Group()
  const wood = urushi()
  const rim = satin('#673521', 0.19, 0.38)
  const shell = nacre('#185951', 0.5, 2.8)
  const brass = kit.metal
  const dark = satin('#35201b')
  const slab = satin('#8d5b43', 0.14, 0.45)
  slab.map = grain

  for (const s of [-1, 1]) {
    const foot = part(root, new T.Group())
    foot.scale.x = s
    block(foot, wood, [0.766, 0.032, 0], [0.159, 0.065, 1.004])
    block(foot, rim, [0.766, 0.069, 0], [0.142, 0.028, 0.97])
    block(foot, brass, [0.766, 0.051, 0], [0.164, 0.009, 0.996])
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
        brass,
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
    [0.244, 1.765, 0.008, 0.961, brass],
    [0.324, 1.75, 0.155, 0.947, dark],
    [0.329, 1.687, 0.137, 0.964, wood],
    [0.41, 1.839, 0.042, 1.04, rim],
    [0.432, 1.899, 0.008, 1.063, brass],
    [0.456, 1.953, 0.045, 1.12, wood],
    [0.481, 1.965, 0.009, 1.129, brass],
    [desktop - 0.007, 1.943, 0.014, 1.11, slab],
  ] as const)
    block(root, m, [0, y, 0], [w, h, d])

  // Plum inlay ends either side of a brass chrysanthemum handle boss.
  for (const s of [-1, 1]) {
    const half = part(root, new T.Group())
    half.scale.x = s
    block(half, rim, [0.235, 0.322, 0.485], [0.021, 0.154, 0.017])
    block(half, brass, [0.235, 0.322, 0.494], [0.006, 0.13, 0.003])
    const vine = part(half, new T.Group(), [0, 0.32, 0.485])
    vine.scale.z = 0.45
    strand(
      vine,
      brass,
      [
        [0.268, 0.025, 0],
        [0.395, -0.009, 0],
        [0.58, 0.008, 0],
        [0.81, -0.026, 0],
      ],
      0.004,
    )
    for (const [x, y, a] of [
      [0.32, 0.012, 2.68],
      [0.398, -0.021, -0.23],
      [0.451, 0.021, 2.72],
      [0.567, -0.016, -2.53],
      [0.64, 0.024, 0.2],
      [0.723, -0.02, 3.51],
      [0.781, -0.008, 0.96],
    ]) {
      kit.set(vine, kit.leaf, [x, y, 0.005], 0.07, a, -0.08)
    }
    kit.set(vine, kit.white, [0.494, 0.005, 0.009], 0.054, 0.5, -0.11)
    kit.set(vine, kit.rose, [0.716, -0.008, 0.01], 0.038, 1.1, -0.12)
    kit.set(vine, kit.white, [0.352, -0.007, 0.01], 0.037, 1.3, -0.12)
    for (const x of [0.113, 0.794]) oval(half, brass, [x, 0.32, 0.49], [0.012, 0.012, 0.009])
    block(half, brass, [0, desktop + 0.001, s * 0.485], [1.783, 0.002, 0.006])
    block(half, brass, [0.891, desktop + 0.001, 0], [0.006, 0.002, 0.972])
    // A floral corner on the writing surface, lying flat.
    const corner = part(half, new T.Group(), [0.833, desktop + 0.003, 0.421])
    corner.rotation.x = -Math.PI / 2
    corner.scale.z = 0.29
    kit.set(corner, kit.white, [-0.023, 0.027, 0], 0.067, 0.26, -0.1)
    kit.set(corner, kit.leaf, [-0.094, 0.02, 0], 0.126, 3.24, -0.12)
    kit.set(corner, kit.leaf, [-0.01, 0.108, 0], 0.11, 1.502, -0.07)
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    oval(
      root,
      brass,
      [0.038 * Math.cos(a), 0.328 + 0.038 * Math.sin(a), 0.492],
      [0.021, 0.011, 0.009],
      a,
      10,
    )
  }
  oval(root, dark, [0, 0.328, 0.494], [0.038, 0.038, 0.009])
  oval(root, brass, [0, 0.335, 0.507], [0.019, 0.019, 0.026])
  part(root, new T.Mesh(new T.TorusGeometry(0.054, 0.008, 8, 36), brass), [0, 0.285, 0.536]).rotation.x =
    -0.12

  // A narrow groove receives the bottom edge of the folded envelope.
  block(root, wood, [0, desktop + 0.012, 0.192], [1.458, 0.024, 0.266])
  block(root, rim, [0, desktop + 0.027, 0.198], [1.426, 0.007, 0.244])
  for (const z of [0.1, 0.295]) {
    block(root, wood, [0, desktop + 0.044, z], [1.397, 0.041, 0.044])
    block(root, shell, [0, desktop + 0.047, z + 0.023], [1.36, 0.022, 0.004])
    block(root, brass, [0, desktop + 0.065, z], [1.396, 0.005, 0.045])
  }
  return batch(root)
}
export const letterRest = desktop + 0.0305
