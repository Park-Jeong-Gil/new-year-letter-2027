import * as T from 'three'
import { batch } from './inlay'
import { gilding, nacre } from './finish'
import { oval, part, satin, vec, type XYZ } from './shapes'

// Wrapped silk follows the arc length of the centreline. Fine diagonal
// ridges run all the way round each turn, including the undersides.
function silk(colour: string) {
  const mat = satin(colour, 0.105, 0.39)
  mat.customProgramCacheKey = () => 'braided-silk'
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 silkUV;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n silkUV=uv;')
    shader.fragmentShader =
      'varying vec2 silkUV;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
   #include <color_fragment>
   float coil=6.2831853*(silkUV.x*2.6+silkUV.y*4.);
   float stripe=(1.-smoothstep(1.6,3.3,fwidth(coil)))*cos(coil);
   diffuseColor.rgb*=1.+.23*stripe;
   diffuseColor.rgb+=vec3(.042,.028,.021)*max(0.,stripe);
   `,
      )
  }
  return mat
}
function cord(parent: T.Object3D, material: T.Material, points: XYZ[], r: number, closed = false) {
  const spline = new T.CatmullRomCurve3(points.map(vec), closed)
  const length = spline.getLength()
  const geo = new T.TubeGeometry(spline, Math.max(8, Math.ceil(length / (r * 0.61))), r, 9, closed)
  const uv = geo.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) * length) / (r * 6))
  part(parent, new T.Mesh(geo, material))
}
export function maedeup(root: T.Group, h: number) {
  const vermilion = silk('#c21d12'),
    wine = silk('#920e09')
  const gold = gilding(),
    pearl = nacre('#ffe1ad', 0.47, 24)
  const loop = part(root, new T.Group(), [0, h, 0.032])
  cord(
    loop,
    wine,
    [
      [0, 0, 0],
      [-0.028, 0.156, 0.002],
      [-0.009, 0.318, -0.005],
      [0, 0.359, 0],
      [0.009, 0.321, 0.002],
      [0.029, 0.156, -0.005],
      [0, 0, 0.001],
    ],
    0.007,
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
  oval(bow, gold, [0, 0, 0.041], [0.046, 0.046, 0.013], 0, 24)
  oval(bow, pearl, [0, 0, 0.051], [0.026, 0.026, 0.015], 0, 20)
  batch(bow)
  return { bow, belt, loop }
}
const PI4 = Math.PI / 4
