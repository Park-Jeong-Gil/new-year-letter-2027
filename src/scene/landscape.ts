import * as T from 'three'
import { surface } from './inlay'
import { ease, oval, part } from './shapes'
import { pavilion } from './pavilion'
import { paperGLSL } from './wash'
import { cloudScroll } from './clouds'
import { lakeEdge, mountains } from './ranges'
import { winterBank } from './bank'
import { floweringBranch, type BlossomKit } from './blossom'

const worldVertex = `
varying vec3 at;
void main() {
  vec4 world = modelMatrix * vec4(position,1.);
  at = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

export function morningSun(paper: T.Texture, solar = new T.Vector3()) {
  const disk = new T.ShaderMaterial({
    vertexShader: worldVertex,
    uniforms: { paper: { value: paper }, sun: { value: solar } },
    fragmentShader: `
      ${paperGLSL}
      uniform vec3 sun;
      varying vec3 at;
      void main() {
        vec3 view = normalize(at-cameraPosition);
        vec3 centre = sun-cameraPosition;
        float radius = length(cross(view,centre))/length(at-sun);
        vec4 g = grain((at-sun).xy*87.);
        vec3 n = normalize(at-sun);
        float y = .5 - .5*n.y + g.r*.112 + g.g*.06;
        // Two washes of vermilion, with pigment collecting at the wet edge.
        float rim = radius + .015*g.r + .013*g.g + .019*g.b;
        vec3 tint = mix(vec3(.802,.24,.155),vec3(.956,.509,.307),smoothstep(.03,.85,y));
        tint = mix(tint,vec3(.995,.794,.546),smoothstep(.48,1.14,y));
        tint += .081*g.r + .047*g.g + .07*g.b + .026*g.a;
        tint -= .048*exp(-abs(rim-.936)*35.);
        tint = mix(tint,vec3(1.,.937,.858),smoothstep(.933,.984,rim));
        gl_FragColor = vec4(tint,1.);
      }`,
  })
  const sun = new T.Group()
  oval(sun, disk, [0, 0, 0], [1, 1, 1], 0, 64)
  return sun
}

function morning(root: T.Group, paper: T.Texture, house: T.Group) {
  const solar = new T.Vector3()
  const time = { value: 0 }
  const uniforms = {
    paper: { value: paper },
    sun: { value: solar },
    time,
    tilt: { value: 0 },
    pavilion: { value: house.position },
    windowWidth: { value: 1 },
  }
  const dome = new T.ShaderMaterial({
    uniforms,
    vertexShader: worldVertex,
    side: T.BackSide,
    depthWrite: false,
    fragmentShader: `
      ${paperGLSL}
      uniform vec3 sun;
      uniform float tilt;
      varying vec3 at;
      void main(){
        vec3 ray = normalize(at-cameraPosition);
        float sunDistance = distance(ray,normalize(sun-cameraPosition));
        vec2 p = ray.xy*1990.;
        vec4 g = grain(p);
        float broad = texture2D(paper,p/841.+g.rg*.023).r-.5;
        float h = ray.y+tilt+.04*broad+.012*g.r;
        // Size the sheet sparingly. Leave the upper sky almost untouched.
        vec3 sky = mix(vec3(.992,.967,.918),vec3(.961,.951,.926),smoothstep(-.04,.33,h));
        float blush = exp(-sunDistance*7.) * (.69+.27*broad);
        sky = mix(sky,vec3(1.,.906,.797),blush);
        sky += .029*broad + .014*g.r + .006*g.g + .035*g.b + .008*g.a;
        gl_FragColor = vec4(sky,1.);
      }`,
  })
  part(root, new T.Mesh(new T.SphereGeometry(85, 40, 28), dome))
  const sun = part(root, morningSun(paper, solar))
  const water = new T.ShaderMaterial({
    uniforms,
    vertexShader: worldVertex,
    fragmentShader: `
      ${paperGLSL}
      varying vec3 at;
      uniform float time;
      uniform vec3 sun, pavilion;
      uniform float windowWidth;
      vec2 projected(vec3 point) {
        return (point.xy-cameraPosition.xy)/(cameraPosition.z-point.z);
      }
      void main(){
        vec2 ray = projected(at);
        // Horizontal broken strokes run down the lake and continue across
        // the curved part of the surface just below the veranda.
        vec2 p = at.xy * (1660./(12.-at.z));
        vec4 g = grain(p);
        vec2 wind = vec2(time*.017,.007*sin(time*.62));
        vec4 bands = texture2D(paper,p*vec2(.0022,.029)+wind+g.rg*.006)-.5;
        vec4 ripple = texture2D(paper,p*vec2(.0011,.008)-wind*.41)-.5;
        float stroke = .74*bands.r + .52*ripple.r + .23*ripple.g + .12*bands.g;
        float reach = smoothstep(.09,.32,-ray.y-.05*stroke);
        vec3 blank = vec3(.974,.96,.924);
        vec3 lake = mix(blank,vec3(.825,.861,.851),reach);
        float offset = ray.x-projected(sun).x + .075*stroke;
        float sunlit = exp(-abs(offset)*20.);
        // Reserve blank paper between a few long sweeps of soft, diluted ink.
        float strokes = smoothstep(.09,.38,stroke+.021*g.g);
        float gap = smoothstep(.08,.27,-stroke);
        lake = mix(lake,vec3(.47,.56,.569),strokes*(.15+.31*reach));
        lake = mix(lake,vec3(.99,.979,.947),gap*.8);
        lake = mix(lake,vec3(.99,.82,.674),sunlit*(.18+gap*.46));
        vec2 dist = (ray-projected(pavilion))*(cameraPosition.z-pavilion.z)/windowWidth;
        float x = dist.x + stroke*.37;
        float reflection = (1.-smoothstep(.37,1.27,abs(x))) *
                           (1.-smoothstep(.02,1.0,-dist.y+stroke*.4));
        float lamp = .5+.5*cos(16.*x+g.r*1.71);
        vec3 flicker = mix(vec3(.415,.46,.461),vec3(.973,.838,.665),lamp);
        lake = mix(lake,flicker,reflection*(.26+strokes*.5));
        lake += g.r*.016 + g.b*.035 + g.a*.008;
        float fog = smoothstep(-6.3,-3.27,at.z);
        gl_FragColor = vec4(mix(blank+g.b*.044,lake,fog),1.);
      }`,
  })
  // End the lake at the first ridge. Extending it beyond the far peaks
  // would expose a straight horizon between them during the descent.
  surface(root, water, 2, 96, (u, v) => {
    const z = T.MathUtils.lerp(lakeEdge, 8, v)
    return [100 * u - 50, -1.56 - Math.max(z + 0.66, 0) * 3.18, z]
  })
  return (
    a: number,
    height: number,
    seconds: number,
    arrival: number,
    pitch: number,
    follow: number,
    compact: number,
    intro: number,
  ) => {
    uniforms.tilt.value = pitch
    uniforms.windowWidth.value = 134 * house.scale.x
    time.value = seconds
    const slim = a < 0.95
    const width = a * height
    const mobile = width <= 600
    // Leave a strip of sky between the stamp, disc and curls at tablet widths.
    const margin = mobile ? 1 : 0.74 + 0.26 * T.MathUtils.smoothstep(a, 1, 1.67)
    const radius = Math.min(1.8, a * 2.12) * (1 + 0.1 * arrival) * margin * (1 - 0.22 * compact)
    const rise = ease(intro, 0, 0.46)
    sun.scale.setScalar(radius * (mobile ? 0.86 : 1.02) * (0.8 + 0.2 * rise))
    // Keep the sunrise below the toolbar on short screens.
    const discTop = 0.125 * height - 0.09 * width
    const liftSun = mobile
      ? 0.3 * T.MathUtils.smoothstep(discTop, 56, 80) -
        0.41 * (1 - arrival) * (1 - T.MathUtils.smoothstep(discTop, 43, 60))
      : 0
    solar.set(
      Math.min(16, (slim ? 7.72 + arrival * 0.46 - 1.1 * follow - 5.2 * compact : 6.24) * a),
      slim ? 7.8 + liftSun - 2.37 * arrival - 32 * pitch - 2.92 * follow - 1.8 * compact : 4.59,
      -25,
    )
    solar.y -= (1 - rise) * (slim ? 3.65 : 5.23)
    sun.position.copy(solar)
  }
}

export function makeLandscape(kit: BlossomKit) {
  const root = new T.Group()
  const paper = kit.paper
  const house = part(root, pavilion(paper))
  const sky = morning(root, paper, house)
  const dawn = { value: 1 }
  const ridges = part(root, mountains(paper, dawn))
  const bank = winterBank(paper)
  root.add(bank)
  const long = cloudScroll(false, paper)
  const short = cloudScroll(true, paper)
  const cloudlets = [long, short]
  const drift = [
    { distance: 18.5, x: -0.293, y: 0.267, size: 0.93 },
    { distance: 16, x: 0.397, y: 0.181, size: 0.68 },
  ]
  root.add(...cloudlets)
  const spray = floweringBranch(kit, false)
  const flowers = [part(root, spray), part(root, spray.clone())]
  const snow = new T.MeshBasicMaterial({
    color: '#fffcf0',
    transparent: true,
    opacity: 0.73,
    depthWrite: false,
  })
  const falling = part(root, new T.InstancedMesh(new T.IcosahedronGeometry(0.022, 0), snow, 70))
  falling.frustumCulled = false
  const dummy = new T.Object3D()

  function pose(
    a: number,
    height: number,
    t: number,
    follow: number,
    arrival: number,
    camera: T.Camera,
    pitch: number,
    intro: number,
  ) {
    // Compress the wide view toward the shore without lifting the feet of the hills.
    const lower = (0.04 + 0.17 * T.MathUtils.smoothstep(a, 0.9, 1.35)) * (1 - arrival)
    ridges.scale.y = 1 - lower
    dawn.value = intro
    ridges.position.y = -1.56 * lower - 0.27 * (1 - ease(intro, 0, 0.55))
    bank.position.y = -1.56 - 0.32 * (1 - ease(intro, 0.11, 0.44))
    const portrait = a < 0.95
    const scale = T.MathUtils.clamp(0.253 * a, 0.27 - 0.04 * arrival, 0.61)
    house.scale.setScalar(scale / 100)
    house.position.set(Math.min(8, a * (2.46 + (portrait ? 0.63 * arrival : 0))), -1.56, -1.9)
    const compact = portrait ? follow * T.MathUtils.smoothstep(-camera.rotation.x, 0.206, 0.282) : 0
    const landing = 1 - ease(intro, 0.09, 0.48)
    house.position.x += landing * (portrait ? 0.42 : 0.93)
    house.position.y -= 0.68 * landing
    sky(a, height, t, arrival, pitch, follow, compact, intro)
    // Reserve space for the masthead on shorter phones and portrait tablets.
    const inset =
      0.016 * (1 - T.MathUtils.smoothstep(height, 695, 810)) +
      0.038 * T.MathUtils.smoothstep(a, 0.6, 0.8)
    const belowSun = 0.19 - 0.061 * T.MathUtils.smoothstep(a, 0.46, 0.75)
    for (const [i, c] of cloudlets.entries()) {
      const { distance: dist, x, y, size } = drift[i]
      // As the camera descends, the right curl drifts into the opening
      // between the magpie and the sun.
      const xs = portrait ? (i ? 0.31 - 0.28 * follow - 0.25 * compact : -0.289 + 0.03 * follow) : x
      const ys = portrait
        ? T.MathUtils.lerp((i ? 0.28 : 0.271) - inset, i ? belowSun - 0.072 * follow : 0.217, arrival)
        : y
      const unit = (dist * 0.64984) / 1000
      c.position.set(
        (xs + 0.011 * Math.sin(t * 0.21 + 3 * i)) * a * 1000 * unit,
        ys * 1000 * unit - pitch * dist,
        8.6 - dist,
      )
      const span = portrait
        ? Math.min(0.65, a * (0.82 + 0.24 * arrival))
        : Math.min(1.06, 0.61 * a) * size
      const k = unit * span
      const flip = i % 2 ? -1 : 1
      c.position.x -= flip * 0.18 * a * dist * (1 - ease(intro, i * 0.083, 0.55 + i * 0.072))
      c.scale.set(k * flip, k * 0.7, k)
    }
    for (const [i, f] of flowers.entries()) {
      const sign = i ? -1 : 1
      // Anchor the bases just outside the camera frustum, including when the
      // camera pulls back to fit the full wingspan in portrait orientation.
      const d = camera.position.z - 2.15
      const k = Math.min(d * 0.114, d * a * 0.085) * (1 - follow * 0.77)
      const y = portrait && i ? 0.069 + 0.267 * arrival : 0.323
      f.position.set(-sign * 0.34 * d * a, d * (y + 0.15 * follow) + Math.cos(t * 0.7 + i) * 0.03, -d)
      const unfurl = 1 - ease(intro, 0.09 + i * 0.12, 0.47 + i * 0.11)
      f.position.x -= sign * unfurl * k * 2.35
      f.position.y += unfurl * k * 0.46
      f.position.applyQuaternion(camera.quaternion).add(camera.position)
      f.rotation.z = 0.065 * Math.sin(t * 0.5 + i) + i * 0.18 + sign * unfurl * 0.22
      const size = i ? k * 0.81 : k
      f.scale.set(sign * size, size, size)
    }
    snow.opacity = 0.73 * ease(intro, 0.18, 0.59)
    // Three depths of snowfall with a gentle crosswind. Keep the paper clear.
    for (let i = 0; i < falling.count; i++) {
      const drift = ((i % 3) + 1) * 0.048
      const d = (i * 1.807) % 7.1
      const wind = t * 0.26 + i * 2.22
      const x = (((i * 0.618034 + t * drift * 0.03) % 1) - 0.5) * a * 9
      dummy.position.set(
        x + 0.21 * Math.sin(wind),
        4.1 - ((i * 5.3 + t * (0.24 + drift * 2) + 0.07 * Math.sin(wind)) % 8.6),
        d - 4.25,
      )
      dummy.rotation.set(t * 0.66 + i, t + i, t * 0.1 + i)
      dummy.scale.setScalar(0.44 + ((i * 0.1751) % 1) * 0.75)
      dummy.updateMatrix()
      falling.setMatrixAt(i, dummy.matrix)
    }
    falling.instanceMatrix.needsUpdate = true
  }
  return { root, pose }
}
