import * as T from 'three'
import { paperGLSL, pigment } from './wash'

// Brush marks follow the unposed mesh and the UV direction of each stroke.
// Only the edge of the wash depends on the deformed, camera-facing normal.
const marks = `
  varying vec3 rest, mark, faceNormal, sight, dye;
`
export function brush(
  paper: T.Texture,
  fragmentShader: string,
  uniforms: Record<string, T.IUniform> = {},
  vertexColors = false,
) {
  return new T.ShaderMaterial({
    uniforms: { paper: { value: paper }, ...uniforms },
    side: T.DoubleSide,
    vertexColors,
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      ${marks}
      void main() {
        rest = position;
        mark = vec3(uv, 0.);
        dye = vec3(1.);
        #ifdef USE_COLOR
          dye = color.rgb;
        #endif
        #ifdef USE_INSTANCING_COLOR
          dye = instanceColor.rgb;
          mark.z = float(gl_InstanceID);
        #endif
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <defaultnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        #include <project_vertex>
        faceNormal = normalize(transformedNormal);
        sight = -mvPosition.xyz;
      }
    `,
    fragmentShader: `
      ${marks}
      ${paperGLSL}
      const vec3 soot = vec3(.09,.093,.102);
      const vec3 sizing = vec3(.98,.969,.934);
      // Vary the width of a single ink line with brush pressure. Filter it
      // at a distance so a tiny twig cannot flash as the camera moves.
      float contour(float pressure) {
        float f = abs(dot(normalize(faceNormal), normalize(sight)));
        float px = clamp(fwidth(f),.018,.215);
        float width = clamp(.115 + px*.8 + pressure,.015,.6);
        return 1.-smoothstep(width-.62*px,width+.62*px,f);
      }
      ${fragmentShader}
    `,
  })
}

// Two loads of the brush pick out the bill, feet and braided silk. The
// outline follows the actual profile instead of adding a second copy of it.
export function inkStroke(paper: T.Texture, dark: string, light: string, silk = false) {
  return brush(
    paper,
    `
    uniform vec3 deep, dilute;
    uniform bool braided;
    void main() {
      vec4 g = grain(rest.xy*321.+rest.z*117.);
      float edge = contour(.29*g.r+.16*g.g);
      float light = dot(normalize(faceNormal),normalize(vec3(-.39,.875,.275)));
      float wet = light + .46*g.r + .24*g.g;
      float shade = .64*smoothstep(-.51,.05,wet)+.36*smoothstep(.38,.8,wet);
      vec3 c = mix(deep,dilute,shade);
      if(braided) {
        float coil = 6.2831853*(mark.x*2.6+mark.y*4.);
        float stripe = (1.-smoothstep(1.6,3.3,fwidth(coil)))*cos(coil);
        c += .061*stripe;
      }
      c = mix(c,deep*.68,edge*.92);
      gl_FragColor = vec4(c+.082*g.b+.061*g.g,1.);
    }
  `,
    { deep: { value: pigment(dark) }, dilute: { value: pigment(light) }, braided: { value: silk } },
  )
}

// Buds, branches, down and flight feathers share a sheet but take up ink
// differently. A wet brush spreads at the base of a petal and runs dry at the tip.
export function blossomPaint(paper: T.Texture) {
  const bark = brush(
    paper,
    `
    void main() {
      vec4 g = grain((rest.xy + rest.z*.28)*208.);
      vec2 path = mark.xy*vec2(1.65,.95) + vec2(.002,.035)*g.rg;
      vec4 split = texture2D(paper,path*vec2(.86,3.42))-.5;
      float pressure = .26*g.r+.14*g.g+.26*split.r;
      float line = contour(pressure+.06);
      float shade = dot(normalize(faceNormal),normalize(vec3(-.25,.94,.28)));
      float dry = smoothstep(-.14,.19,split.r+.46*g.r+shade*.19);
      vec3 c = mix(vec3(.17,.155,.151),vec3(.55,.49,.435),dry);
      float drag = smoothstep(.15,.38,split.r+.65*split.g+.22*g.g);
      c = mix(c, sizing, drag*.84);
      c = mix(c,soot,line*(.90-.31*drag));
      float crack = 1.-smoothstep(.012,.034,abs(split.r+.28*g.r+.09));
      c = mix(c,soot,crack*dry*.47);
      gl_FragColor=vec4(c+.126*g.g+.103*g.b+.12*split.g,1.);
    }
  `,
  )
  const petal = (shade: string, white: boolean) =>
    brush(
      paper,
      `
      uniform vec3 blush;
      uniform float pale;
      void main() {
        vec4 g = grain(rest.xy*517.+rest.z*78.);
        float t = mark.x;
        float tip = smoothstep(.05,.97,t+.15*g.r);
        float rim = abs(2.*mark.y-1.);
        float fold = 1.-smoothstep(.5,.97,rim);
        float stroke = contour(.23*g.r+.12*g.g);
        vec3 flower = mix(vec3(.61,.118,.195),blush,.27+.7*tip);
        flower = mix(flower,sizing,clamp(.24*tip+.2*fold+.43*g.r+.17*g.g+pale,0.,1.));
        flower = mix(flower,vec3(.52,.137,.178),stroke*.4+smoothstep(.76,1.,rim)*.12);
        gl_FragColor=vec4(flower+.086*g.b,1.);
      }
    `,
      { blush: { value: pigment(shade) }, pale: { value: white ? 0.29 : 0.05 } },
    )
  const bud = brush(
    paper,
    `
    void main() {
      vec4 g = grain(rest.xy*364.+rest.z*96.);
      vec3 n = normalize(faceNormal);
      float ink = .68 - n.y*.27 - n.x*.14 + .57*g.r + .17*g.g;
      float line = contour(.23*g.r);
      vec3 rouge = mix(vec3(1.,.686,.68),vec3(.64,.096,.193),smoothstep(.13,1.,ink));
      gl_FragColor = vec4(mix(rouge,vec3(.38,.11,.14),.41*line)+g.b*.072,1.);
    }
  `,
  )
  const filament = brush(
    paper,
    `
    void main() {
      vec4 g = grain(rest.xy*210.);
      gl_FragColor = vec4(mix(vec3(.21,.12,.12),vec3(.69,.372,.203),.54+g.r)+g.g*.26,1.);
    }
  `,
  )
  return { bark, bud, filament, white: petal('#ffe9df', true), rose: petal('#ee8592', false) }
}
