import * as T from 'three'
import { ease, part, vec } from './shapes'
import { brush } from './brush'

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
    const t = 1 - (1 - i / sections) ** 1.55
    const width = 0.014 + 0.98 * Math.pow(Math.sin(Math.PI * Math.pow(t, 1.34)), 0.35)
    const notch = i === 15 || i === 20 ? 0.12 : i === 12 ? 0.06 : 0
    for (const [j, u] of lanes.entries()) {
      const y = u * width * (u < 0 ? 1.07 - 0.18 * t : 0.87) * (1 - (u < -0.61 ? notch : 0))
      vertices.push(
        t - 0.012 * y * y * t,
        y + 0.057 * t * t,
        (0.096 * (1 - u * u) + 0.025 * Math.exp(-Math.abs(u) * 46)) * width +
          0.33 * t * (1 - t) -
          0.155 * t * t,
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

function featherMaterial(paper: T.Texture, flight: T.IUniform<number>, tail = false) {
  return brush(
    paper,
    `
    uniform float spread;
    uniform bool tail;
    void main() {
      float t = mark.x, id = mark.z, w = mark.y;
      float d = abs(w);
      float a = t-.09*d-.048*d*d;
      // Stretch pigment along the shaft. Leave small pale streaks where
      // the brush lifts off the trailing edge, especially on the tail.
      vec2 p = vec2(a*173.,w*28.+12.*t*t) + vec2(id*113.,id*56.);
      vec4 g = grain(p);
      vec4 fibres = texture2D(paper,p*vec2(.003,.029)+g.rg*.011)-.5;
      float markInk = .61*fibres.r+.25*fibres.g+.5*g.r+.12*g.g;
      float weight = smoothstep(.0,.34,t)*(1.-smoothstep(.66,.99,t));
      float pigment = (tail ? .57 : .44) + .21*cos(4.3*t+id*.19)+2.7*dye.g;
      float wet = clamp(pigment*weight+.67*markInk,.0,1.);
      vec3 mineral = tail ? vec3(.356,.494,.454) : vec3(.293,.443,.555);
      vec3 wash = mix(vec3(.077,.083,.104),mineral,wet);
      wash += .226*markInk + .075*g.b;
      float white = smoothstep(.3,.7,dye.r);
      if(!tail) {
        float window = smoothstep(.16,.32,t)*(1.-smoothstep(.608,.711,t+.14*markInk));
        white *= 1.-.37*spread*smoothstep(.22,.99,t+.13*markInk);
        white = max(white,spread*(1.-smoothstep(9.,12.,id))*window);
      }
      float border = smoothstep(.74,.999,d+markInk*.2);
      float tip = smoothstep(.82,.988,t+.068*markInk);
      float scrape = smoothstep(.095,.38,markInk+.155*tip);
      float gap = smoothstep(.41,.64,abs(w-.24*g.r));
      float streak = smoothstep(.05,.3,fibres.r+.16*g.r+.45*fibres.g);
      float bristle = smoothstep(.84,.97,t+.09*markInk)*gap;
      float lift = d + streak*.27*bristle;
      float line = 1.-smoothstep(.006,.031+fwidth(w)*.45,d);
      wash = mix(wash,vec3(.79,.792,.761),scrape*(.28+.39*tip));
      wash = mix(wash,sizing,streak*(.15*gap+.37*bristle));
      vec3 chalk = mix(vec3(.692,.69,.632),sizing,clamp(.86+markInk-.22*border,0.,1.));
      wash = mix(wash,chalk,white);
      wash = mix(wash,soot,max(tip*.68,border)*(.81-.57*white));
      wash += (.174-.20*white)*line*(1.-.42*t);
      if (lift > 1.) discard;
      gl_FragColor=vec4(wash,1.);
    }
  `,
    { spread: flight, tail: { value: tail } },
  )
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

export function makePlumage(body: T.Group, paper: T.Texture) {
  const flight = { value: 0 }
  const geo = vane(),
    material = featherMaterial(paper, flight)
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
    { n: 11, inks: ['#0a1423', '#0d192c', '#13223b', '#0a1221'] },
    { n: 9, inks: ['#102b4d', '#102544', '#133b57', '#0e233e'] },
    { n: 12, inks: ['#0a253a', '#143650', '#103544', '#132e47'] },
    { n: 10, inks: ['#10192c', '#0b1724', '#122133', '#101826'] },
    { n: 8, inks: ['#fffef5', '#f5f6f4', '#f9faf8'] },
  ]
  function wing(s: number) {
    const feathers: Pinion[] = []
    const wing = part(body, new T.Group(), [-0.022, 0.219, s * 0.232])
    const side = (x: number, y: number, z: number) => vec([x, y, s * z]).sub(wing.position)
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
        // Folded pinions taper into one point above the tail. The dark
        // mantle frames a long white scapular wedge from neck to mid-back.
        const arch = sin(PI * t)
        let start: T.Vector3, end: T.Vector3
        if (primary) {
          start = side(-0.23 - 0.16 * t, 0.18 - 0.17 * t, 0.29 + 0.065 * arch)
          end = side(-1.405 + 0.49 * t ** 1.85, -0.17 - 0.066 * arch - 0.033 * t, 0.105 + 0.142 * t)
        } else if (secondary) {
          start = side(0.018 - 0.221 * t, 0.195 - 0.115 * t, 0.309 + 0.043 * arch)
          end = side(-1.168 + 0.632 * t ** 1.63, -0.071 - 0.102 * arch - 0.047 * t, 0.221 + 0.139 * t)
        } else if (layer === 2) {
          start = side(0.074 - 0.086 * t, 0.205 - 0.102 * t, 0.296 + 0.033 * arch)
          end = side(
            -0.86 + 0.56 * t ** 1.38,
            0.035 - 0.102 * arch - 0.081 * t,
            0.306 + 0.045 * arch + 0.026 * t,
          )
        } else if (layer === 3) {
          start = side(0.152 - 0.043 * t, 0.269 - 0.117 * t, 0.231 + 0.042 * arch + 0.041 * t)
          end = side(
            -0.72 + 0.586 * t ** 1.44,
            0.101 - 0.049 * t + 0.015 * arch,
            0.292 + 0.068 * arch + 0.058 * t,
          )
        } else {
          start = side(0.116 - 0.003 * t, 0.308 - 0.063 * t, 0.238 + 0.028 * arch + 0.03 * t)
          end = side(
            -0.515 + 0.42 * t ** 1.3,
            0.123 - 0.02 * arch + 0.05 * t,
            0.342 + 0.026 * arch + 0.021 * t,
          )
        }
        let open: T.Vector3, tip: T.Vector3
        if (primary) {
          open = vec([0.09 - 0.25 * t, 0.02, s * (0.79 + 0.1 * t)])
          tip = vec([
            0.34 - 1.54 * t,
            0.04 + 0.051 * arch,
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
            0.035 * layer + 0.04 * arch,
            s * (0.04 + span * t),
          ])
        }
        const ink = inks[(j * 7 + layer) % inks.length]
        mesh.setColorAt(feathers.length, new T.Color(ink))
        feathers.push({
          start,
          end,
          open,
          tip,
          width: [0.064, 0.071, 0.068, 0.068, 0.06][layer],
          girth: [0.199, 0.172, 0.181, 0.149, 0.115][layer],
          primary,
          t,
          layer,
        })
      }
    return (time: number, spread: number, flap: number, glide: number) => {
      const amount = ease(spread, 0, 1)
      const lift = (flap * 0.83 + 0.17) * amount
      wing.rotation.order = 'ZXY'
      wing.rotation.set(-s * lift, s * (0.008 * sin(time * 2.8) - 0.068 * amount), -0.21 * amount)
      // Wrist flex lags the upper arm. Every pinion has its own angle of
      // attack. Span and chord cover the joint throughout the upstroke.
      const bend = amount * (-0.24 * flap - 0.135 * glide + 0.07 * sin(time * 9))
      const flex = sin(bend),
        sweep = cos(bend) - 1
      for (const [i, f] of feathers.entries()) {
        const a = ease(amount, 0, 0.91 + 0.088 * f.t)
        dummy.position.lerpVectors(f.start, f.open, a)
        xAxis.lerpVectors(f.end, f.tip, a)
        // Bend every overlapping layer about the same wrist line.
        const outer = Math.max(0, Math.abs(xAxis.z) - 0.77)
        xAxis.y += outer * flex
        xAxis.z += s * outer * sweep
        if (f.primary) xAxis.x += 0.037 * glide * sin(time * 12 + f.t * 4)
        xAxis.sub(dummy.position)
        yAxis.set(mix(0.32 * s, s, a), mix(-s, s * 0.068, a), 0.11 * (1 - a) + 0.016 * f.layer)
        orient(mesh, i, mix(f.width, f.girth, a))
      }
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  const left = wing(-1),
    right = wing(1)
  const tail = part(
    body,
    new T.InstancedMesh(geo, featherMaterial(paper, flight, true), 10),
    [-0.815, -0.113, 0],
  )
  tail.name = 'magpie-tail'
  tail.frustumCulled = false
  tail.instanceMatrix.setUsage(T.DynamicDrawUsage)
  for (let i = 0; i < 10; i++)
    tail.setColorAt(
      i,
      new T.Color(['#080f19', '#0e1c2b', '#0c2733', '#102c3f', '#112438'][Math.min(i, 9 - i)]),
    )
  return (time: number, spread: number, flap: number, glide: number, tailLift: number) => {
    flight.value = ease(spread, 0.34, 0.98)
    left(time, spread, flap, glide)
    right(time, spread, flap, glide)
    // Clear the snow on the perch and raise the train before landing.
    const rake = 0.221 + 0.027 * sin(time * 1.9) + 0.048 * glide - 0.36 * tailLift * (1 - glide)
    tail.rotation.set(0, 0.198 * (1 - glide), rake)
    for (let i = 0; i < 10; i++) {
      const t = (i - 4.5) / 4.5,
        r = Math.abs(t)
      dummy.position.set(0, -0.034 * t, 0.056 * t)
      xAxis.set(
        -2.03 + 0.81 * r ** 1.68,
        -0.072 - 0.063 * t * (1 - spread) + 0.04 * glide + 0.011 * sin(i * 5),
        t * (0.102 + 0.54 * spread),
      )
      yAxis.set(0, -0.55 + 0.49 * spread, 0.86)
      orient(tail, i, 0.096)
    }
    tail.instanceMatrix.needsUpdate = true
  }
}
