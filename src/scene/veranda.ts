import * as T from 'three'
import type { BlossomKit } from './blossom'
import { batch, block, surface } from './inlay'
import { urushi, nacre } from './finish'
import { part, strand, vec, type XYZ } from './shapes'
import { snowBank } from './snow'

export const deckZ = 2.16
export const railZ = 0.952
// The two finials frame the open writing stand. The bird lands on the left one.
const railScale = 0.79
const spacing = 2.88
export const leftPostX = -0.5 * spacing * railScale

// The floor extends under the inlaid panels. Move the entire assembly about
// the rail so its joints stay fixed through the camera move and on resize.
export function makeVeranda(kit: BlossomKit, deck: T.Group) {
  const root = new T.Group()
  const { root: rail, fit } = makeBalustrade(kit)
  const landing = new T.Vector3(0, -1.111, railZ)
  const right = new T.Vector3()
  const view = new T.Vector3()
  const inverse = new T.Quaternion()
  rail.scale.setScalar(railScale)
  deck.position.set(0, -0.189, deckZ - railZ)
  root.add(rail, deck)

  function pose(camera: T.Camera, aspect: number, approach: number) {
    const distance = camera.position.z - 1.53
    const frustum = 2 / camera.projectionMatrix.elements[5]
    const height = distance * frustum
    const size = T.MathUtils.clamp(aspect * 0.338, 0.179, 0.232)
    root.position
      .set(0, height * -0.426, -distance)
      .applyQuaternion(camera.quaternion)
      .add(camera.position)
      .lerp(landing, approach)
    root.scale.setScalar(T.MathUtils.lerp((height * size) / rail.scale.x, 1, approach))

    // Align both long edges with the screen while leaving the floor horizontal.
    right.set(1, 0, 0).applyQuaternion(camera.quaternion)
    root.rotation.y = Math.atan2(-right.z, right.x)

    // Use the actual rail depth here, including the steep view at touchdown.
    view
      .subVectors(root.position, camera.position)
      .applyQuaternion(inverse.copy(camera.quaternion).invert())
    const span = -view.z * frustum * aspect + 2 * Math.abs(view.x)
    fit(span / (root.scale.x * rail.scale.x) + 0.17)
  }
  return { root, rail, pose }
}

// A repeated, open gallery with shell-inlaid panels between turned posts.
export function makeBalustrade({ inlay: kit, snow }: BlossomKit) {
  const instances: T.InstancedMesh[] = []
  const root = new T.Group(),
    panel = new T.Group(),
    post = new T.Group()
  const wood = urushi(),
    wire = kit.wire,
    edge = kit.edge,
    abalone = nacre(0.57, 5.9)
  const branch = (points: XYZ[], r: number) => {
    const path = new T.CatmullRomCurve3(points.map(vec))
    const samples = points.length * 5
    surface(panel, kit.vine, samples, 3, (u, v) => {
      const p = path.getPoint(u),
        t = path.getTangent(u)
      const width = (1.8 * v - 0.9) * r * (1.04 - u * 0.88)
      return [p.x - t.y * width, p.y + t.x * width, p.z + 0.006 * Math.sin(v * Math.PI)]
    })
  }
  // Mortised lower lintel, narrow open slot and moulded upper rail.
  block(panel, wood, [0, -0.124, -0.021], [spacing, 0.312, 0.151])
  block(panel, wood, [0, -0.493, -0.05], [spacing, 0.327, 0.158])
  block(panel, edge, [0, -0.394, 0.037], [spacing, 0.012, 0.026])
  for (const [y, z, h, depth, material] of [
    [0.287, 0, 0.071, 0.216, wood],
    [0.326, 0, 0.015, 0.243, edge],
    [0.337, 0, 0.011, 0.215, wood],
    [0.235, 0, 0.039, 0.158, wood],
    [0.207, 0, 0.014, 0.14, wire],
    [0.057, 0, 0.046, 0.166, wood],
    [0.082, 0, 0.009, 0.196, edge],
    [-0.317, 0, 0.072, 0.213, wood],
    [-0.276, 0, 0.009, 0.202, wire],
    [-0.359, 0, 0.014, 0.233, edge],
  ] as const)
    block(panel, material, [0, y, z], [spacing, h, depth])
  for (const y of [-0.251, 0.011]) block(panel, wire, [0, y, 0.061], [spacing, 0.005, 0.008])
  snowBank(
    panel,
    snow,
    [
      [-1.365, 0.34, -0.02],
      [-0.56, 0.347, -0.026],
      [-0.12, 0.34, -0.038],
      [0.348, 0.34, -0.042],
    ],
    0.09,
    0.047,
  )
  snowBank(
    panel,
    snow,
    [
      [0.51, 0.34, 0.016],
      [0.78, 0.344, 0.012],
      [1.32, 0.34, -0.021],
    ],
    0.085,
    0.037,
  )
  for (const x of [-0.8, 0.8]) {
    block(panel, wood, [x, 0.144, 0], [0.07, 0.156, 0.115])
    for (const y of [0.104, 0.181]) block(panel, edge, [x, y, 0.004], [0.089, 0.014, 0.14])
  }
  const relief = part(panel, new T.Group(), [0, -0.12, 0.064])
  relief.scale.z = 0.38
  for (const s of [-1, 1]) {
    const sprig = part(relief, new T.Group())
    sprig.scale.x = s
    // Keep a visible band of bare lacquer inside the wire rules. Each
    // blossom has its own space, including where a pair of bays meet.
    branch(
      [
        [s * 0.887, -0.161, 0.067],
        [s * 0.684, -0.141, 0.067],
        [s * 0.483, -0.088, 0.067],
        [s * 0.251, -0.15, 0.067],
        [s * 0.055, -0.125, 0.068],
      ],
      0.011,
    )
    branch(
      [
        [s * 0.334, -0.137, 0.067],
        [s * 0.25, -0.113, 0.068],
        [s * 0.193, -0.08, 0.068],
      ],
      0.006,
    )
    for (const [x, y, a, k] of [
      [0.096, -0.023, -0.42, 0.107],
      [0.29, 0.007, 0.39, 0.102],
      [0.361, -0.017, 3.78, 0.098],
      [0.563, 0.018, 0.29, 0.098],
      [0.677, -0.017, 3.39, 0.106],
      [0.779, -0.01, 0.44, 0.115],
    ])
      kit.set(sprig, kit.leaf, [x, y, 0.003], k, a, -0.12)
    kit.set(sprig, kit.white, [0.464, 0.012, 0.016], 0.068, 1.3, -0.14)
    kit.set(sprig, kit.rose, [0.739, -0.025, 0.02], 0.047, 1.19, 0.11)
    kit.set(sprig, kit.bud, [0.218, 0.017, 0.014], 0.069, 2.34, -0.21)
    // A traditional stepped corner key, proud of the lacquer.
    for (const y of [0.227, 0.013]) {
      const h = y > 0.1 ? 1 : -1
      const corner: XYZ[] = [
        [1.245 * s, -y, 0.069],
        [1.245 * s, -y + 0.058 * h, 0.069],
        [1.187 * s, -y + 0.058 * h, 0.069],
        [1.187 * s, -y + 0.03 * h, 0.069],
        [1.217 * s, -y + 0.03 * h, 0.069],
      ]
      for (let j = 1; j < corner.length; j++) strand(panel, wire, [corner[j - 1], corner[j]], 0.005)
    }
  }
  kit.set(relief, kit.white, [0, 0, 0.022], 0.082, 0.49, 0.02)
  // A turned cap, inlaid collar and a curved, segmented shell finial.
  block(post, wood, [0, -0.11, 0], [0.238, 1.002, 0.242])
  for (const [y, d, h, material] of [
    [-0.382, 0.276, 0.055, wood],
    [-0.345, 0.261, 0.022, wire],
    [0.295, 0.258, 0.014, edge],
    [0.347, 0.296, 0.066, wood],
    [0.388, 0.292, 0.017, wire],
    [0.419, 0.247, 0.046, wood],
  ] as const)
    block(post, material, [0, y, 0], [d, h, d])
  for (const side of [-1, 1]) block(post, edge, [side * 0.094, -0.031, 0.123], [0.007, 0.614, 0.007])
  const profile = [
    [0, 0.44],
    [0.103, 0.44],
    [0.132, 0.451],
    [0.144, 0.477],
    [0.141, 0.518],
    [0.121, 0.552],
    [0.071, 0.584],
    [0, 0.599],
  ]
  part(
    post,
    new T.Mesh(
      new T.LatheGeometry(
        profile.map(([r, h]) => new T.Vector2(r, h)),
        36,
      ),
      abalone,
    ),
  )
  for (const [y, r] of [
    [0.448, 0.127],
    [0.476, 0.144],
    [0.59, 0.053],
  ]) {
    part(post, new T.Mesh(new T.TorusGeometry(r, 0.008, 6, 32), wire), [0, y, 0]).rotation.x =
      Math.PI * 0.5
  }
  for (let i = 0; i < 10; i++) {
    const t = i * Math.PI * 0.2
    strand(
      post,
      edge,
      profile.slice(3).map(([r, y]) => [r * Math.cos(t), y, r * Math.sin(t)]),
      0.0034,
    )
  }
  kit.set(post, kit.white, [0, -0.059, 0.129], 0.054, 0.148, -0.035)
  for (const s of [-1, 1]) {
    kit.set(post, kit.leaf, [-s * 0.009, s * 0.062 - 0.059, 0.13], 0.087, (s * Math.PI) / 2 + 0.4, -0.07)
    kit.set(
      post,
      kit.bud,
      [s * 0.025, s * 0.105 - 0.059, 0.134],
      0.053,
      (s * Math.PI) / 2 - 0.32,
      -0.097,
    )
  }

  function repeat(model: T.Group, times: number) {
    batch(model)
    for (const piece of model.children) {
      if (!(piece instanceof T.Mesh)) continue
      const inst = part(root, new T.InstancedMesh(piece.geometry, piece.material, times))
      const slots = Array.from({ length: times }, (_, i) => i - (times - 1) * 0.5).sort(
        (a, b) => Math.abs(a) - Math.abs(b),
      )
      slots.forEach((x, i) => inst.setMatrixAt(i, new T.Matrix4().makeTranslation(x * spacing, 0, 0)))
      instances.push(inst)
      inst.receiveShadow = true
      inst.computeBoundingSphere()
    }
  }
  repeat(panel, 9)
  repeat(post, 10)
  function fit(span: number) {
    const half = (span * 0.54) / spacing
    for (const inst of instances) {
      const max = inst.instanceMatrix.count
      const pair = max % 2 === 0
      const count = pair ? Math.ceil(half - 0.42) * 2 : Math.ceil(half - 0.47) * 2 + 1
      inst.count = Math.min(max, Math.max(pair ? 2 : 1, count))
    }
  }
  return { root, fit }
}
