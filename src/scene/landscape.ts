import * as T from 'three'
import { surface } from './inlay'
import { oval, part } from './shapes'
import { pavilion } from './pavilion'

import { cloudScroll, goldCloud } from './clouds'
import { mountains } from './ranges'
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

function morning(root: T.Group) {
  const solar = new T.Vector3()
  const time = { value: 0 }
  const uniforms = { sun: { value: solar }, time, tilt: { value: 0 } }
  const dome = new T.ShaderMaterial({
    uniforms,
    vertexShader: worldVertex,
    side: T.BackSide,
    depthWrite: false,
    fragmentShader: `
  uniform vec3 sun;
  uniform float tilt;
  varying vec3 at;
  void main(){
   vec3 ray=normalize(at-cameraPosition);
   float sunDistance=distance(ray,normalize(sun-cameraPosition));
   vec3 colour=mix(vec3(1.,.937,.842),vec3(1.,.866,.793),smoothstep(-.06,.155,ray.y+tilt));
   colour=mix(colour,vec3(.68,.817,.897),smoothstep(.115,.37,ray.y+tilt));
   colour=mix(colour,vec3(1.,.964,.809),.81*exp(-sunDistance*5.8));
   colour+=.014*fract(sin(dot(gl_FragCoord.xy,vec2(11.5,41.8)))*15731.);
   gl_FragColor=vec4(colour,1.);
  }`,
  })
  part(root, new T.Mesh(new T.SphereGeometry(85, 40, 28), dome))
  const disk = new T.ShaderMaterial({
    vertexShader: worldVertex,
    uniforms,
    fragmentShader: `
 uniform vec3 sun;
 varying vec3 at;
 void main(){
   vec3 n=normalize(at-sun);
   vec3 tint=mix(vec3(1.,.38,.21),vec3(1.,.82,.32),smoothstep(-.9,.96,-n.y));
   gl_FragColor=vec4(tint+vec3(.17,.24,.19)*pow(1.-max(0.,dot(normalize(cameraPosition-at),n)),2.),1.);
 }`,
  })
  const sun = part(root, new T.Group())
  oval(sun, disk, [0, 0, 0], [1, 1, 1], 0, 64)
  const glint = new T.MeshBasicMaterial({ color: '#fff4bc' })
  for (const r of [1.092, 1.152]) part(sun, new T.Mesh(new T.TorusGeometry(r, 0.006, 6, 120), glint))
  const longCloud = part(root, goldCloud(false))
  const shortCloud = part(root, goldCloud(true))
  // Scale both gold wisps and their offsets from the centre of the sun.
  let cloudRadius = 1
  function placeCloud(cloud: T.Group, z: number, x: number, y: number, scale: number) {
    const distance = (8.6 - z) / (8.6 - solar.z)
    const radius = cloudRadius * distance
    cloud.position.set(solar.x * distance + x * radius, solar.y * distance + y * radius, z)
    cloud.scale.setScalar(radius * scale)
  }
  const water = new T.ShaderMaterial({
    uniforms,
    vertexShader: worldVertex,
    fragmentShader: `
   varying vec3 at;
   uniform float time;
   uniform vec3 sun;
   void main(){
    vec2 p=at.xz;
    vec3 ray = normalize(at-cameraPosition);
    vec3 source = normalize(sun-cameraPosition);
    float t=time*.7;
    float wave = sin(p.y*22.+cos(p.x*3.+t)+t)+sin(p.y*38.+p.x*.8+t*2.)*.63+cos(p.x*5.8-t)*.48;
    float spec=abs(source.x-ray.x+wave*.036);

    float lit = exp(-spec*12.);
    float distanceMix = smoothstep(.042,.39,-ray.y+.014*wave);
    vec3 water=mix(vec3(.885,.913,.91),vec3(.329,.576,.674),distanceMix);
    float grain=sin(p.y*109.+sin(p.x*9.+time)*1.4+t*1.3)*.55+sin(p.y*153.+t*3.+sin(p.x*4.)*3.)*.38;
    water+=.014*wave+.023*grain+lit*vec3(.36,.165,.025);
    wave+=grain*.55;
    water=mix(water,vec3(1.,.95,.74),smoothstep(1.85,2.37,wave+lit*.67));
    gl_FragColor=vec4(water,1.);
   }`,
  })
  // The water ends below the veranda, clear of the posts and branch.
  surface(root, water, 2, 96, (u, v) => {
    const z = -46 + v * 54
    return [100 * u - 50, -1.56 - Math.max(z + 0.66, 0) * 3.18, z]
  })
  return (
    a: number,
    height: number,
    seconds: number,
    arrival: number,
    pitch: number,
    follow: number,
  ) => {
    uniforms.tilt.value = pitch
    time.value = seconds
    const slim = a < 0.97
    const width = a * height
    const mobile = width <= 600
    const radius = Math.min(1.8, a * 2.12) * (1 + 0.1 * arrival)
    // Size the sun independently of the gold clouds so the magpie stands out.
    sun.scale.setScalar(radius * (mobile ? 0.83 : 1))
    cloudRadius = radius * (mobile ? 0.81 : 1)
    // Allow for the rings around the disc when limiting lift near the toolbar.
    const discTop = 0.125 * height - 0.09 * width
    const liftSun = mobile ? 0.3 * T.MathUtils.smoothstep(discTop, 56, 80) : 0
    solar.set(
      Math.min(16, (slim ? 7.72 + arrival * 0.46 : 6.24) * a),
      slim ? 7.8 + liftSun - 2.37 * arrival - 32 * pitch - 2.92 * follow : 4.59,
      -25,
    )
    sun.position.copy(solar)
    sun.rotation.y = -Math.atan2(solar.x, 33.6)
    sun.rotation.x = Math.atan2(solar.y, 33.6)
    const wind = 0.085 * Math.sin(seconds * 0.22)
    if (slim) {
      // Leave room between the year ornament and the gold wire on phones.
      const room = Math.max(arrival, T.MathUtils.smoothstep(width, 350, 480))
      // On delivery the announcement sits higher than the title. Frame the
      // sun from below on the left so the last line of text stays clear.
      const drop = 1.04 + 0.26 * (1 - T.MathUtils.smoothstep(height, 630, 740))
      placeCloud(
        longCloud,
        -19,
        -0.61 - 0.47 * room + wind,
        0.58 - drop * arrival,
        0.0057 + 0.0019 * room,
      )
      const right = mobile ? 0.72 : 0.87
      placeCloud(shortCloud, -22, right - wind, -0.3 + 1.11 * arrival, 0.0072)
    } else {
      // Lift the lower wisp clear of the sheet until the camera pulls away.
      const lift = 1 - Math.max(arrival, T.MathUtils.smoothstep(width, 1000, 1780))
      const tight = lift * (1 - T.MathUtils.smoothstep(a, 1, 1.3))
      placeCloud(
        longCloud,
        -19,
        -1.13 + 0.34 * tight + wind,
        -0.43 + 0.93 * lift + 0.74 * tight,
        0.0086 - 0.002 * tight,
      )
      placeCloud(shortCloud, -22, 1.26 - wind, 0.97 - 0.46 * tight, 0.009)
    }
  }
}

export function makeLandscape(kit: BlossomKit) {
  const root = new T.Group()
  const sky = morning(root)
  const ridges = part(root, mountains())
  root.add(winterBank())
  const house = part(root, pavilion())
  const long = cloudScroll(false)
  const short = cloudScroll(true)
  const cloudlets = [long, long.clone(), short, short.clone()]
  const drift = [
    { distance: 18.5, x: -0.293, y: 0.267 },
    { distance: 16, x: 0.394, y: 0.154 },
    { distance: 22, x: -0.197, y: 0.376 },
    { distance: 19, x: 0.209, y: 0.385 },
  ]
  root.add(...cloudlets)
  const spray = floweringBranch(kit, false)
  const flowers = [part(root, spray), part(root, spray.clone())]
  const snow = new T.MeshBasicMaterial({
    color: '#fffcf0',
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
  })
  const falling = part(root, new T.InstancedMesh(new T.IcosahedronGeometry(0.022, 0), snow, 110))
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
  ) {
    sky(a, height, t, arrival, pitch, follow)
    // Compress the wide view toward the shore without lifting the feet of the hills.
    const lower = 0.1 * T.MathUtils.smoothstep(a, 0.9, 1.35) * (1 - arrival)
    ridges.scale.y = 1 - lower
    ridges.position.y = -1.56 * lower
    const portrait = a < 0.95
    const scale = T.MathUtils.clamp(0.368 * a, 0.326, 0.795)
    house.scale.setScalar(scale / 100)
    house.position.set(Math.min(8, 2.46 * a), -1.56, -1.9)
    // Reserve space for the masthead on shorter phones and portrait tablets.
    const inset =
      0.061 * (1 - T.MathUtils.smoothstep(height, 655, 815)) +
      0.045 * T.MathUtils.smoothstep(a, 0.57, 0.8)
    const belowSun = 0.19 - 0.061 * T.MathUtils.smoothstep(a, 0.46, 0.75)
    for (const [i, c] of cloudlets.entries()) {
      c.visible = !(portrait && i >= 2)
      if (!c.visible) continue
      const { distance: dist, x, y } = drift[i]
      const xs = portrait ? (i ? 0.31 : -0.289) : x
      const ys = portrait
        ? T.MathUtils.lerp((i ? 0.27 : 0.26) - inset, i ? belowSun : 0.217, arrival)
        : y
      const unit = (dist * 0.64984) / 1000
      c.position.set(
        (xs + 0.011 * Math.sin(t * 0.21 + 3 * i)) * a * 1000 * unit,
        ys * 1000 * unit - pitch * dist,
        8.6 - dist,
      )
      const k =
        unit * (portrait ? Math.min(0.58, a * 0.94) : Math.min(1.13, 0.71 * a)) * (i > 1 ? 0.68 : 0.93)
      const flip = i % 2 ? -1 : 1
      c.scale.set(k * flip, k * 0.89, k)
    }
    for (const [i, f] of flowers.entries()) {
      const sign = i ? -1 : 1
      // Anchor the bases just outside the camera frustum, including when the
      // camera pulls back to fit the full wingspan in portrait orientation.
      const d = camera.position.z - 2.15
      const k = Math.min(d * 0.114, d * a * 0.085) * (1 - follow * 0.77)
      const y = portrait && i ? 0.069 + 0.267 * arrival : 0.323
      f.position.set(-sign * 0.34 * d * a, d * (y + 0.15 * follow) + Math.cos(t * 0.7 + i) * 0.03, -d)
      f.position.applyQuaternion(camera.quaternion).add(camera.position)
      f.rotation.z = 0.065 * Math.sin(t * 0.5 + i) + i * 0.18
      f.scale.set(sign * k, k, k)
    }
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
