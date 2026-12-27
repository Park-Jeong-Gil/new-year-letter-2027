import * as T from 'three'
import { surface } from './inlay'
import type { XYZ } from './shapes'

// Units on the cut sheets are thousandths of the original view height.
// Shell growth is irregular across the grain and very fine along it.
// Keep that grain fixed to each cut, shifting the colours with the eye.
const vertexShader = `
  varying vec2 grain;
  varying vec3 viewRay;
  void main(){
    grain = position.xy;
    vec4 p = modelMatrix * vec4(position, 1.);
    viewRay = cameraPosition - p.xyz;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`

const fragmentShader = `
  uniform vec3 base;
  uniform float lustre;
  uniform float orientation;
  varying vec2 grain;
  varying vec3 viewRay;

  float noiseAt(vec2 p) {
    vec2 u = fract(p);
    u = u*u*(3.-2.*u);
    vec2 b = mod(floor(p), 173.);
    vec4 h = vec4(b.x, b.x+1., b.x, b.x+1.) * .1031
           + vec4(b.y, b.y, b.y+1., b.y+1.) * .11369;
    h = fract(h);
    h *= h + 33.33;
    h = fract(h * (h + h));
    return mix(mix(h.x,h.y,u.x),mix(h.z,h.w,u.x),u.y);
  }

  void main() {
    vec3 eye = normalize(viewRay);
    float s = sin(orientation), c = cos(orientation);
    vec2 q = mat2(c,s,-s,c)*grain*.019 + orientation*91.;
    float fold = noiseAt(q*.62);
    q.y += .58*fold + .16*noiseAt(q*2.6) + .043*noiseAt(q*9.3);
    float broad = noiseAt(q*vec2(1.4,3.7));
    float vein = noiseAt(q*vec2(3.6,13.5));
    float flake = noiseAt(q*vec2(16.,24.));
    float phase = 9.*fold + 4.6*broad + 1.4*vein + .6*flake
                + 4.7*eye.x - 3.8*eye.y;
    vec3 iridescence = cos(phase + vec3(.2, 2.56, 3.91));
    float band = (broad-.5)*.32 + (vein-.5)*.18 + (flake-.5)*.09;
    float flash = smoothstep(.62,.89,vein*.54+broad*.28+flake*.18);
    float shine = pow(.5+.5*cos(phase*.72-1.14),4.);
    float light = .39 + .49*smoothstep(.14,.72,broad) + .38*shine;
    vec3 hue = iridescence*vec3(.215,.169,.15)*light;
    vec3 shell = base + lustre * (hue + band + flash*vec3(.29,.32,.26)
                    + shine * vec3(.08,.084,.11));
    gl_FragColor = vec4(shell,1.);
  }
`

export function motherOfPearl(tint: string, lustre: number, angle: number) {
  return new T.ShaderMaterial({
    uniforms: {
      base: { value: new T.Color(tint).convertLinearToSRGB() },
      lustre: { value: lustre },
      orientation: { value: angle },
    },
    vertexShader,
    fragmentShader,
    side: T.DoubleSide,
  })
}

export const enamel = (color: string) => new T.MeshBasicMaterial({ color, side: T.DoubleSide })

// Ribbon of inlay cut along a path. Ribbons have a continuous mitre and
// can narrow to a hairline at either end without hundreds of tiny tubes.
export function ribbon(
  parent: T.Group,
  material: T.Material,
  path: T.Vector2[],
  z: number,
  width: number | ((t: number) => number),
) {
  const n = path.length - 1
  const dir = new T.Vector2()
  surface(parent, material, n, 1, (u, v): XYZ => {
    const i = Math.round(n * u)
    const p = path[i]
    dir.subVectors(path[Math.min(i + 1, n)], path[Math.max(i - 1, 0)]).normalize()
    const w = (v - 0.5) * (typeof width === 'number' ? width : width(u))
    return [p.x - dir.y * w, p.y + dir.x * w, z]
  })
}
