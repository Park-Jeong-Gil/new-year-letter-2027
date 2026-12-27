import * as T from 'three'
import { ease, part, vec } from './shapes'

// A single asymmetric vane shared by the two wings and the graduated tail.
// The shallow midrib is modelled in section. The serrations are confined to
// the trailing edge, leaving an unbroken leading edge on each primary.
function vane() {
  const sections = 23,
    lanes = [-1, -0.9, -0.56, -0.14, -0.022, 0, 0.022, 0.14, 0.56, 0.9, 1]
  const vertices: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  for (let i = 0; i <= sections; i++) {
    const t = i / sections
    const width = 0.014 + 0.98 * Math.pow(Math.sin(Math.PI * Math.pow(t, 1.26)), 0.43)
    const notch = i === 14 || i === 19 ? 0.27 : i === 12 ? 0.09 : 0
    for (const [j, u] of lanes.entries()) {
      const y = u * width * (u < 0 ? 1.07 - 0.18 * t : 0.87) * (1 - (u < -0.61 ? notch : 0))
      vertices.push(
        t - 0.061 * y * y * t,
        y + 0.14 * t * t,
        (0.145 * (1 - u * u) + 0.062 * Math.exp(-Math.abs(u) * 46)) * width +
          0.42 * t * (1 - t) -
          0.29 * t * t,
      )
      uv.push(t, u)
      if (!i || !j) continue
      const b = i * lanes.length + j,
        a = b - lanes.length
      indices.push(a - 1, b - 1, b, b, a, a - 1)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  return geometry
}

function featherMaterial(flight: { value: number }) {
  const mat = new T.MeshStandardMaterial({ roughness: 0.39, metalness: 0.23, side: T.DoubleSide })
  mat.customProgramCacheKey = () => 'vane-satin'
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.openWing = flight
    shader.vertexShader =
      'varying vec3 vaneData;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vaneData=vec3(uv,float(gl_InstanceID));',
      )
    shader.fragmentShader =
      'uniform float openWing; varying vec3 vaneData;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    float t=vaneData.x, d=abs(vaneData.y);
    float grain=t-.086*d-.049*d*d+.003*sin(t*18.+vaneData.z);
    float barbs=grain*468.;
    float aa=1.-smoothstep(1.,3.,fwidth(barbs));
    float fibre=aa*(.092*sin(barbs)+.075*sin(barbs*1.79));
    float alpha=abs(dot(normalize(vNormal),normalize(vViewPosition)));
    float hue=vaneData.z*3.83+alpha*4.6+t*4.3+.2*sin(grain*45.);
    float pearl=smoothstep(.35,.8,diffuseColor.r);
    vec3 shift=mix(vec3(.019,.36,.34),vec3(.151,.104,.37),.5+.5*cos(hue));
    float band=smoothstep(.08,.65,t)*(1.-smoothstep(.79,.99,t));
    float windowLight=.5+.5*sin(t*7.6+alpha*5.+sin(d*3.)*.4);
    vec3 colour=mix(diffuseColor.rgb,shift,band*(.16+.4*windowLight)*(1.-pearl));
    colour+=vec3(.064,.071,.083)*band*windowLight*(.55+fibre);
    // The inner webs carry a pale speculum that is concealed at rest.
    float shafts = smoothstep(.46,.83,t+.08*sin(vaneData.z*.6));
    float aperture = openWing*(1.-smoothstep(10.,18.,vaneData.z))*shafts;
    vec3 porcelain=mix(vec3(.41,.68,.78),vec3(1.,.84,.68),.5+.49*sin(hue));
    porcelain+=.105*vec3(.87,.52,.34)*cos(78.*grain+vaneData.z)*aa;
    colour=mix(colour,porcelain,aperture*.88);
    colour*=.48+.52*smoothstep(.0,.54,t);
    colour*=1.+fibre-.32*smoothstep(.69,.99,d);
    float rachis=(1.-smoothstep(.008,.044+fwidth(d)*.56,d))*(1.-t*.72);
    colour=mix(colour,mix(vec3(.40,.55,.55),vec3(1.,.85,.56),pearl),rachis*.66);
    float tip=smoothstep(.951,.999,t)+smoothstep(.959,1.,d);
    diffuseColor.rgb=mix(colour,vec3(.012,.019,.033),tip*.56);
   `,
      )
  }
  return mat
}

type Pinion = {
  start: T.Vector3
  end: T.Vector3
  open: T.Vector3
  tip: T.Vector3
  girth: number
  width: number
  primary: boolean
  t: number
  layer: number
}
const mix = T.MathUtils.lerp
const { sin, cos, PI } = Math

export function makePlumage(body: T.Group) {
  const flight = { value: 0 }
  const geo = vane(),
    material = featherMaterial(flight)
  const dummy = new T.Object3D(),
    xAxis = new T.Vector3(),
    yAxis = new T.Vector3(),
    zAxis = new T.Vector3()
  const basis = new T.Matrix4()
  function orient(mesh: T.InstancedMesh, id: number, width: number) {
    const length = xAxis.length()
    xAxis.normalize()
    zAxis.crossVectors(xAxis, yAxis).normalize()
    yAxis.crossVectors(zAxis, xAxis)
    dummy.quaternion.setFromRotationMatrix(basis.makeBasis(xAxis, yAxis, zAxis))
    dummy.scale.set(length, width, width)
    dummy.updateMatrix()
    mesh.setMatrixAt(id, dummy.matrix)
  }
  const layers = [
    { n: 11, inks: ['#1a3657', '#234267', '#233763', '#142637', '#153955'] },
    { n: 9, inks: ['#114454', '#155562', '#1f4863', '#1b365c'] },
    { n: 12, inks: ['#164769', '#125372', '#20686e', '#185867', '#273960'] },
    { n: 10, inks: ['#e1e1d5', '#edece2', '#fff7ea', '#dbdeda'] },
    { n: 8, inks: ['#fffcf2', '#fff7eb', '#eee9dd'] },
  ]
  function wing(s: number) {
    const feathers: Pinion[] = []
    const wing = part(body, new T.Group(), [-0.103, 0.247, s * 0.248])
    const mesh = part(
      wing,
      new T.InstancedMesh(
        geo,
        material,
        layers.reduce((n, l) => l.n + n, 0),
      ),
    )
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    for (const [layer, { n, inks }] of layers.entries())
      for (let j = 0; j < n; j++) {
        const t = j / (n - 1)
        const primary = layer === 0,
          secondary = layer === 1
        // The outer flight feathers attach to the hand, the rest follow the ulna.
        const center = primary ? 0.31 : secondary ? 0.25 : 0.088
        const arch = sin(PI * t)
        const start = vec([
          -center - 0.122 * t,
          0.047 - t * 0.128,
          s * (0.094 + 0.024 * layer + 0.026 * arch + j * 0.001),
        ])
        const chord = [1.29, 1.01, 0.805, 0.595, 0.401][layer]
        const dy = [0.525, 0.458, 0.331, 0.239, 0.161][layer]
        const end = vec([
          -chord + 0.32 * t ** 1.65 * (1 - layer * 0.103),
          -dy + 0.103 - 0.34 * t + 0.065 * arch,
          s * (0.068 + layer * 0.037 + 0.08 * arch + 0.006 * t),
        ])
        if (layer >= 3) {
          // A scalloped white scapular patch from the nape across the mantle.
          start.set(-0.064 - 0.052 * t, 0.025 - 0.073 * t, s * (0.133 + 0.019 * layer + 0.026 * arch))
          end.y += 0.089 + 0.092 * t
          end.x += 0.048 * t
        }
        let open: T.Vector3, tip: T.Vector3
        if (primary) {
          open = vec([0.09 - 0.25 * t, 0.02, s * (0.79 + 0.1 * t)])
          tip = vec([
            0.34 - 1.54 * t,
            0.073 + 0.115 * arch,
            s * (1.89 + 0.34 * sin((t + 0.12) * PI) - 0.57 * t * t),
          ])
        } else if (secondary) {
          open = vec([-0.19 * t, 0.012, s * (0.08 + 0.72 * t)])
          tip = vec([-0.79 - 0.44 * t, 0.02, s * (0.04 + 1.34 * t)])
        } else {
          const span = [0, 0, 1.58, 1.15, 0.78][layer]
          open = vec([0.07 + 0.036 * arch, 0.023 * layer, s * (0.015 + t * span * 0.44)])
          tip = vec([
            -0.98 + layer * 0.136 + 0.66 * t ** 2,
            0.052 * layer + 0.067 * arch,
            s * (0.04 + span * t),
          ])
        }
        const ink = layer === 3 && j > 7 ? '#1a304c' : inks[(j * 7 + layer) % inks.length]
        mesh.setColorAt(feathers.length, new T.Color(ink))
        feathers.push({
          start,
          end,
          open,
          tip,
          width: [0.075, 0.082, 0.076, 0.069, 0.053][layer],
          girth: [0.199, 0.172, 0.181, 0.149, 0.115][layer],
          primary,
          t,
          layer,
        })
      }
    return (time: number, spread: number, flap: number, glide: number) => {
      const amount = ease(spread, 0, 1)
      const pitch = -0.77 * amount
      const lift = (flap * 0.83 + 0.17) * amount
      wing.rotation.order = 'ZXY'
      wing.rotation.set(-s * lift, pitch + 0.012 * sin(time * 2.8) * (1 - amount), 0)
      // Wrist flex lags the upper arm. Every pinion has its own angle of
      // attack. Span and chord cover the joint throughout the upstroke.
      const bend = amount * (-0.28 * flap - 0.21 * glide + 0.086 * sin(time * 9))
      for (const [i, f] of feathers.entries()) {
        const a = ease(amount, 0, 0.91 + 0.088 * f.t)
        dummy.position.lerpVectors(f.start, f.open, a)
        xAxis.lerpVectors(f.end, f.tip, a)
        if (f.primary) {
          const outer = Math.abs(xAxis.z) - 0.77
          xAxis.y += outer * sin(bend)
          xAxis.z += s * outer * (cos(bend) - 1)
          xAxis.x += 0.037 * glide * sin(time * 12 + f.t * 4)
        }
        xAxis.sub(dummy.position)
        yAxis.set(mix(0.32 * s, s, a), mix(-s, 0.068, a), 0.11 * (1 - a) + 0.016 * f.layer)
        orient(mesh, i, mix(f.width, f.girth, a))
      }
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  const left = wing(-1),
    right = wing(1)
  const tail = part(body, new T.InstancedMesh(geo, material, 10), [-0.736, -0.185, 0])
  tail.frustumCulled = false
  for (let i = 0; i < 10; i++)
    tail.setColorAt(i, new T.Color(['#152b4c', '#174563', '#123d47', '#222746', '#143449'][i % 5]))
  return (time: number, spread: number, flap: number, glide: number, tailLift: number) => {
    flight.value = ease(spread, 0.34, 0.98)
    left(time, spread, flap, glide)
    right(time, spread, flap, glide)
    tail.rotation.z = 0.524 + 0.02 * sin(time * 2.1) - 0.6 * glide - 0.51 * tailLift * (1 - glide)
    for (let i = 0; i < 10; i++) {
      const t = (i - 4.5) / 4.5,
        r = Math.abs(t)
      dummy.position.set(0, -0.038 * t, 0.063 * t)
      xAxis.set(
        -1.65 + 0.61 * r ** 1.75,
        -0.14 + 0.097 * t + 0.078 * glide,
        r * 0.02 + t * (0.147 + 0.51 * spread),
      )
      yAxis.set(0, -0.69 + 0.58 * spread, 0.83)
      orient(tail, i, 0.113)
    }
    tail.instanceMatrix.needsUpdate = true
  }
}
