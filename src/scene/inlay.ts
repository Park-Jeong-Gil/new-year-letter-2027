import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { part, type XYZ } from './shapes'

export { nacre } from './finish'

// Build static groups once. Repeated tiles, gold wires and woodwork share
// a draw call per material, while moving parts stay separate in the scene.
export function batch(group: T.Group) {
  group.updateWorldMatrix(true, true)
  const inverse = group.matrixWorld.clone().invert()
  const buckets = new Map<T.Material, T.BufferGeometry[]>()
  const originals = new Set<T.BufferGeometry>()
  group.traverse((child) => {
    if (!(child instanceof T.Mesh)) return
    const g = child.geometry.clone() as T.BufferGeometry
    if (!g.getAttribute('uv'))
      g.setAttribute(
        'uv',
        new T.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2),
      )
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, child.matrixWorld))
    originals.add(child.geometry)
    if (!buckets.has(child.material)) buckets.set(child.material, [])
    buckets.get(child.material)!.push(g)
  })
  group.clear()
  for (const [material, items] of buckets) {
    const geometry = mergeGeometries(items)
    group.add(new T.Mesh(geometry, material))
    items.forEach((g) => g.dispose())
  }
  originals.forEach((g) => g.dispose())
  return group
}

export function block(parent: T.Object3D, mat: T.Material, center: XYZ, dimensions: XYZ) {
  return part(parent, new T.Mesh(new T.BoxGeometry(...dimensions), mat), center)
}

export function surface(
  parent: T.Object3D,
  material: T.Material,
  cols: number,
  rows: number,
  point: (u: number, v: number) => XYZ,
) {
  const geometry = new T.PlaneGeometry(1, 1, cols, rows)
  const pos = geometry.getAttribute('position')
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) pos.setXYZ(j * (cols + 1) + i, ...point(i / cols, j / rows))
  geometry.computeVertexNormals()
  return part(parent, new T.Mesh(geometry, material))
}

export function samples(count: number, fn: (t: number) => XYZ) {
  return Array.from({ length: count + 1 }, (_, i) => fn(i / count))
}
