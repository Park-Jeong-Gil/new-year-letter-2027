import * as T from 'three'
import { batch, surface } from './inlay'
import { makePaperGrain, paperGLSL, pigment, reliefVertex } from './wash'
import { part } from './shapes'

type Peak = [x: number, summit: number, left: number, right: number]
type Range = { depth: number; tone: string; stroke: string; peaks: Peak[] }

// Read from the far bank towards the viewer. Each overlaid piece has
// its own shoulder widths and grain. Leave a valley below the lettering.
const ranges: Range[] = [
  {
    depth: -21,
    tone: '#b6ada0',
    stroke: '#726f6b',
    peaks: [
      [-1180, 153, 580, 370],
      [-836, 123, 362, 374],
      [-584, 207, 308, 355],
      [-348, 130, 332, 301],
      [-189, 57, 254, 240],
      [71, 12, 245, 221],
      [250, 89, 291, 266],
      [464, 69, 199, 225],
      [691, 164, 258, 320],
      [928, 116, 296, 570],
      [1274, 183, 339, 555],
    ],
  },
  {
    depth: -15.1,
    tone: '#94a09f',
    stroke: '#545f63',
    peaks: [
      [-1190, 110, 545, 322],
      [-932, 81, 304, 212],
      [-759, 146, 273, 334],
      [-458, 130, 358, 285],
      [-258, 61, 246, 286],
      [-71, -12, 196, 216],
      [178, 22, 269, 323],
      [364, 53, 220, 219],
      [630, 97, 307, 243],
      [809, 132, 261, 401],
      [1097, 98, 314, 522],
    ],
  },
  {
    depth: -10.3,
    tone: '#637d7b',
    stroke: '#343c3d',
    peaks: [
      [-1324, 106, 405, 511],
      [-916, 95, 493, 275],
      [-549, 54, 353, 274],
      [-302, -14, 237, 242],
      [-79, -44, 183, 193],
      [115, -68, 195, 209],
      [336, 6, 321, 244],
      [560, -9, 199, 291],
      [766, 68, 319, 267],
      [1028, 41, 255, 548],
      [1390, 107, 290, 430],
    ],
  },
  {
    depth: -6.3,
    tone: '#415657',
    stroke: '#202425',
    peaks: [
      [-1270, 67, 444, 421],
      [-837, 9, 403, 352],
      [-663, -34, 297, 296],
      [-463, -69, 232, 310],
      [-175, -79, 361, 250],
      [25, -80, 278, 269],
      [192, -85, 241, 254],
      [389, -70, 251, 283],
      [609, -62, 207, 275],
      [827, 12, 275, 379],
      [1144, 53, 359, 404],
      [1432, 6, 334, 452],
    ],
  },
]

export const lakeEdge = ranges[ranges.length - 1].depth
const samples = 160
const { sin, cos, PI, pow, abs } = Math

function ridgeWash(
  paper: T.Texture,
  range: Range,
  distance: number,
  shore: number,
  dawn: T.IUniform<number>,
) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      paper: { value: paper },
      mineral: { value: pigment(range.tone) },
      ink: { value: pigment(range.stroke) },
      haze: { value: distance },
      dawn,
      shore: { value: shore },
    },
    vertexShader: reliefVertex,
    fragmentShader: `
      ${paperGLSL}
      uniform vec3 mineral, ink;
      uniform float haze, shore, dawn;
      varying vec3 sheet;
      varying vec2 coord;
      void main() {
        // The two interpolated measurements follow the actual silhouette.
        // Keep the accent at the crest narrow even on a very tall peak.
        float drift = coord.x;
        float depth = coord.y;
        float px = max(fwidth(depth),.7);
        vec2 p = sheet.xy + sheet.z*vec2(7.8,13.);
        vec4 g = grain(p);
        // Tilt the brush on the way downhill. Pigment pools against a
        // wavering snow bank, then trails off as the water runs out.
        vec4 pool = texture2D(paper,vec2(.87*p.x-.32*p.y,.42*p.y-.85*depth)/194.+g.rg*.013)-.5;
        vec2 fibre = vec2(p.x*.86+p.y*.29+pool.r*18.+g.r*4.,p.y*.24);
        vec4 cuts = texture2D(paper,fibre/90.)-.5;
        float stain = g.r*.47 + pool.r*.93 + g.g*.16 + cuts.r*.32;
        float shoulder = depth - drift*.82 + 12.*stain + 4.*g.b;
        float dry = smoothstep(-.04,.25,cuts.r+.38*cuts.g+g.g*.36);
        float front = 1.-haze;
        vec3 paperWhite = vec3(.975,.962,.929);
        vec3 snow = mix(paperWhite,vec3(.824,.852,.86),clamp(.1+stain*.64,0.,.58));
        float slope = smoothstep(-2.,85.+20.*haze,shoulder+stain*42.);
        float wet = (.80-.63*slope)*(.96-.51*haze);
        wet *= .92 + .52*stain - dry*.46;
        vec3 body = mix(paperWhite,mineral,clamp(wet,0.,1.));
        float run = smoothstep(-.22,.37,pool.r+.28*g.r+.15*cuts.g);
        float rock = (1.-smoothstep(0.,28.+19.*run,shoulder))*run;
        body = mix(body,ink,rock*front*(.6-.25*dry));
        // Broken, pressure-sensitive contours. Keep the snow white in gaps.
        float margin = .56*px+.4+1.65*haze;
        vec3 hill = mix(snow,body,smoothstep(-margin,margin,shoulder));
        float crest = depth - 1.4 - 2.7*stain - 2.1*g.b;
        float edge = 1.-smoothstep(-.5*px,.7*px,crest);
        float charge = smoothstep(-.25,.15,pool.r+g.r*.5+cuts.g*.3);
        float bank = 1.-smoothstep(0.,3.3+2.*g.g+px,abs(shoulder-1.3));
        float stroke = max(edge*(.16+.83*charge),bank*run*.75);
        hill = mix(hill,ink,stroke*(.9-.65*haze));
        // Alternating long wet bands and dry gaps separate the four ridges.
        float veil = smoothstep(28.,103.,depth+pool.r*49.+g.r*25.);
        hill = mix(hill,paperWhite,veil*.83);
        float mist = smoothstep(-3.,35.,sheet.y-shore + 22.*pool.r + 6.*g.g);
        hill = mix(paperWhite,hill,mist);
        hill += (.061*g.b+.018*g.a+.016*g.g) * (1.-.39*haze);
        if(dawn < .62) {
          float amount = dawn - front*.19 + stain*.07 - .085*smoothstep(0.,136.,depth);
          hill = mix(paperWhite,hill,smoothstep(-.03,.285,amount));
        }
        gl_FragColor = vec4(hill,1.);
      }
    `,
  })
}

export function mountains(paper = makePaperGrain(), dawn = { value: 1 }) {
  const root = new T.Group()
  ranges.forEach((range, layer) => {
    const { depth, peaks } = range
    const panel = part(root, new T.Group(), [0, 0, depth])
    const scale = ((8.6 - depth) * 0.64984) / 1000
    panel.scale.setScalar(scale)
    const shore = -1.56 / scale
    const paint = ridgeWash(paper, range, 1 - layer / 3, shore, dawn)
    // Extend the wash below the lake so the nearer peaks always overlap it.
    const floor = -4.2 / scale
    peaks.forEach(([x, top, left, right], index) => {
      const z = (index % 2) * 8 + (index % 3) * 2
      const seed = 7 * layer + 4.37 * index
      const lean = 0.158 * sin(seed)
      const curve = Array.from({ length: samples + 1 }, (_, i) => {
        const s = (2 * i) / samples - 1
        const t = abs(s)
        const drop = pow(0.5 - 0.5 * cos(t * PI), 0.68 + 0.2 * sin(seed + 1))
        const shoulder = t * (1 - t) * (0.28 * sin(seed + 11 * s) + 0.18 * cos(seed * 2 + 17 * s))
        const crags = 1.9 * sin(41 * s + seed) + 1.2 * cos(73 * s - seed) + 0.74 * sin(181 * s + seed)
        const y = top - (drop + shoulder) * (top - shore + 8) + crags * (1 - t)
        // Vary the snowline independently of the rock contour. Some of the
        // exposed outcrops break all the way through the snow.
        const lip = 0.66 + 0.34 * sin(22 * s + seed) + 0.21 * cos(39 * s - seed) + 0.13 * sin(74 * s)
        const snow = (2 + lip * Math.min(29, (top - shore + 8) * 0.15) * (1 - t)) * (layer ? 1 : 0.53)
        return { x: x + (s < 0 ? left : right) * (s + lean * sin(PI * t)), y, snow }
      })
      const face = surface(panel, paint, samples, 1, (u, v) => {
        const p = curve[Math.round(u * samples)]
        return [p.x, T.MathUtils.lerp(floor, p.y, v), z]
      })
      const uv = face.geometry.getAttribute('uv')
      curve.forEach((point, i) => {
        uv.setXY(i, point.snow, point.y - floor)
        uv.setXY(i + curve.length, point.snow, 0)
      })
    })
    batch(panel)
  })
  return root
}
