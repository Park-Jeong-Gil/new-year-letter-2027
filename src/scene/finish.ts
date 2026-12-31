import * as T from 'three'

// A small linear radiance map lights the polished surfaces. This is never
// drawn behind the scene. Warm sun, tall paper windows and a cool overhead
// opening create separate highlights which travel over the inlay and lacquer.
export function studioLight() {
  const w = 192,
    h = 96
  const data = new Uint16Array(w * h * 4)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const u = i / w,
        v = j / h
      const sky = 0.08 + 0.69 * T.MathUtils.smoothstep(v, 0.41, 0.91)
      const beam = (x: number, y: number, a: number, b: number) =>
        Math.exp(-(((u - x) / a) ** 2 + ((v - y) / b) ** 2))
      const warm = beam(0.228, 0.679, 0.023, 0.032) * 14 + beam(0.942, 0.54, 0.013, 0.14) * 3.3
      const fill = beam(0.58, 0.81, 0.119, 0.064) * 2.56 + beam(0.678, 0.55, 0.038, 0.19) * 2.6
      const sill = beam(0.152, 0.48, 0.17, 0.012) * 1.6
      const k = (j * w + i) * 4
      const f = T.DataUtils.toHalfFloat
      data[k] = f(0.84 * sky + warm + 0.71 * fill + sill)
      data[k + 1] = f(0.9 * sky + 0.77 * warm + 0.86 * fill + 0.64 * sill)
      data[k + 2] = f(sky + 0.48 * warm + fill + 0.27 * sill)
      data[k + 3] = f(1)
    }
  const map = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType)
  map.mapping = T.EquirectangularReflectionMapping
  map.needsUpdate = true
  return map
}

// Keep the warm scene lights and the writing backdrop out of the lacquer.
// This stencil bit is independent of the magpie and the hinged paper.
export const inlayMask = 4

function polished<M extends T.MeshStandardMaterial>(material: M, finish: 'urushi' | 'nacre') {
  material.name = finish
  material.stencilWrite = true
  material.stencilRef = inlayMask
  material.stencilZPass = T.ReplaceStencilOp
  const shade = material.onBeforeCompile
  material.customProgramCacheKey = () => finish
  material.onBeforeCompile = (shader, renderer) => {
    shade.call(material, shader, renderer)
    // Neutralise the final light, including reflections from the wooden room.
    // On black lacquer only a narrow, soft reflection should remain.
    const response =
      finish === 'urushi'
        ? 'vec3(.004 + .078 * lightness / (.48 + lightness))'
        : 'lightness * interference'
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float lightness = dot(outgoingLight, vec3(.2126, .7152, .0722));
      outgoingLight = ${response};
      #include <opaque_fragment>
      `,
    )
  }
  return material
}

export function urushi() {
  return polished(
    new T.MeshPhysicalMaterial({
      color: '#101010',
      roughness: 0.29,
      metalness: 0.23,
      clearcoat: 0.78,
      clearcoatRoughness: 0.22,
      side: T.DoubleSide,
    }),
    'urushi',
  )
}

// Different shell cuts share the same unpigmented material. The amount
// of reflected light changes across the growth bands as the camera moves.
export function nacre(lustre = 1, scale = 6.5) {
  const mat = new T.MeshStandardMaterial({
    color: new T.Color().setScalar(lustre),
    metalness: 0.22,
    roughness: 0.29,
    side: T.DoubleSide,
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.flakeScale = { value: scale }
    shader.vertexShader =
      'varying vec3 pointInShell;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n pointInShell=position;',
      )
    shader.fragmentShader =
      `
    varying vec3 pointInShell;
    uniform float flakeScale;
    float shellHash(vec2 p){
     vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
     q+=dot(q,q.yzx+33.33);
     return fract((q.x+q.y)*q.z);
    }
    float strata(vec2 p){
     vec2 a=floor(p), b=fract(p);
     b=b*b*(3.-2.*b);
     return mix(mix(shellHash(a),shellHash(a+vec2(1.,0.)),b.x),
               mix(shellHash(a+vec2(0.,1.)),shellHash(a+1.),b.x),b.y);
    }
   ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    vec3 posShell=pointInShell*flakeScale;
    vec2 p=vec2(posShell.x+.31*posShell.y-.27*posShell.z,posShell.y+.57*posShell.z);
    vec3 V=normalize(vViewPosition);
    vec3 N=normalize(vNormal);
    float facing=abs(dot(V,N));
    float warp=strata(p*2.7)+.36*strata(p*6.8);
    float band=p.y*6.+warp*2.+sin(p.x*4.+p.y)*.48;
    vec2 tile=vec2(p.x*9.+2.3*p.y,band*1.9);
    float fine=1.-smoothstep(.33,1.27,length(fwidth(tile)));
    tile.x+=.47*floor(tile.y);
    vec2 fracCell=fract(tile);
    float fragmentID=shellHash(floor(tile)+step(fracCell.x+fracCell.y,1.)*.37);
    float cut=mix(.5,fragmentID,fine);
    float phase=band*2.8+4.9*cut+3.6*facing+1.5*V.x+.36*sin(band*9.);
    // The same blue-green interference runs through every cut. Apply it
    // after lighting so that even the low sun cannot turn a chip orange.
    float drift=2.5*V.x+3.6*facing+1.7*N.y;
    float pool=.5+.5*sin(band*1.32+cut*2.1+drift);
    float wave=.5+.5*cos(phase);
    vec3 sheen=mix(vec3(.37,1.08,1.0),vec3(.61,.72,1.26),pool);
    vec3 interference=mix(sheen,vec3(1.),.08+.72*wave);
    float glint=pow(max(0.,sin(phase+cut*4.6+facing*3.1)),12.)*fine;
    float hair=.095*cos(54.*band)*fine*(1.-smoothstep(.018,.07,fwidth(band)));
    float line=min(min(fracCell.x,1.-fracCell.x),min(fracCell.y,1.-fracCell.y));
    float seam=(1.-smoothstep(.0,.045,line))*.27*fine;
    float layers=.3+.38*cut+.46*wave+hair-seam;
    float rim=pow(1.-facing,3.);
    diffuseColor.rgb*=max(.08,layers);
    diffuseColor.rgb+=.34*glint+.14*rim;
   `,
      )
  }
  return polished(mat, 'nacre')
}
