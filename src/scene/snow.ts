import * as T from 'three'
import { surface } from './inlay'
import { vec, type XYZ } from './shapes'

// Soft skylight in the shaded blue edges and a warm rim facing sunrise.
export function snow() {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 n;
      varying vec3 local;
      void main() {
        n = (vec4(normalMatrix*normal,0.)*viewMatrix).xyz;
        local=position;
        vec4 point=vec4(position,1.);
        #ifdef USE_INSTANCING
          point = instanceMatrix*point;
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*point;
      }
    `,
    fragmentShader: `
      varying vec3 n;
      varying vec3 local;
      void main() {
        vec3 dir = normalize(n)*(gl_FrontFacing?1.:-1.);
        vec3 blue = vec3(.715,.761,.766);
        vec3 light = mix(blue,vec3(.99,.98,.953),smoothstep(-.36,.36,dir.y-.22*dir.z));
        light += vec3(.019,.01,-.012)*max(0.,dot(dir,normalize(vec3(.7,1.,-.65))));
        float speck = fract(sin(dot(floor(local.xy*260.),vec2(16.3,71.8)))*3157.);
        gl_FragColor=vec4(light+.045*(speck-.5),1.);
      }
    `,
  })
}

// Domed snow banks follow the supporting branch or roof ridge, tapering
// into the wood at both ends. The ridge need not be axis-aligned.
export function snowBank(
  parent: T.Group,
  material: T.Material,
  path: XYZ[],
  width: number,
  height: number,
) {
  const track = new T.CatmullRomCurve3(path.map(vec))
  const normal = new T.Vector3()
  surface(parent, material, Math.max(12, path.length * 4), 9, (u, v) => {
    const center = track.getPointAt(u)
    const tangent = track.getTangentAt(u)
    normal.set(-tangent.z, 0, tangent.x).normalize()
    const angle = (v - 0.5) * Math.PI * 1.32 + Math.PI * 0.5
    const taper = Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.43)
    const puff = taper * (0.94 + 0.12 * Math.sin(19 * u) + 0.074 * Math.cos(35 * u))
    center.addScaledVector(normal, width * puff * Math.cos(angle))
    center.y += height * puff * Math.sin(angle)
    return center.toArray()
  })
}
