import * as T from 'three'

export type XYZ = [number, number, number]
export const vec = (p: XYZ) => new T.Vector3(...p)
export const satin = (color: string, metalness = 0.08, roughness = 0.46) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide })
export const ease = (n: number, a: number, b: number) => T.MathUtils.smootherstep(n, a, b)

export function part<TObj extends T.Object3D>(parent: T.Object3D, obj: TObj, pos: XYZ = [0, 0, 0]) {
  obj.position.set(...pos)
  parent.add(obj)
  return obj
}
export function oval(parent: T.Object3D, mat: T.Material, pos: XYZ, scale: XYZ, z = 0, segments = 22) {
  const obj = part(
    parent,
    new T.Mesh(new T.SphereGeometry(1, segments, Math.floor(segments * 0.7)), mat),
    pos,
  )
  obj.scale.set(...scale)
  obj.rotation.z = z
  return obj
}

export function strand(
  parent: T.Object3D,
  mat: T.Material,
  coords: XYZ[],
  radius: number,
  closed = false,
) {
  const path = new T.CatmullRomCurve3(coords.map(vec), closed)
  return part(
    parent,
    new T.Mesh(
      new T.TubeGeometry(
        path,
        coords.length === 2 ? 1 : Math.max(7, coords.length * (coords.length > 25 ? 1 : 3)),
        radius,
        radius < 0.012 ? 5 : 7,
        closed,
      ),
      mat,
    ),
  )
}

export function release(root: T.Object3D) {
  const resources = new Set<T.Material | T.Texture | T.BufferGeometry>()
  const skeletons = new Set<T.Skeleton>()
  root.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    resources.add(obj.geometry)
    if (obj instanceof T.InstancedMesh) obj.dispose()
    if (obj instanceof T.SkinnedMesh) skeletons.add(obj.skeleton)
    for (const m of [obj.material].flat()) {
      resources.add(m)
      if (m.map) resources.add(m.map)
      if (m instanceof T.ShaderMaterial) {
        for (const { value } of Object.values(m.uniforms)) {
          if (value instanceof T.Texture) resources.add(value)
        }
      }
    }
  })
  skeletons.forEach((s) => s.dispose())
  resources.forEach((r) => r.dispose())
}
