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

export function gilding() {
  return new T.MeshStandardMaterial({
    color: '#efba69',
    metalness: 0.77,
    roughness: 0.263,
    emissive: '#4b260d',
    side: T.DoubleSide,
  })
}

export function urushi() {
  return new T.MeshPhysicalMaterial({
    color: '#241917',
    roughness: 0.281,
    metalness: 0.25,
    clearcoat: 0.79,
    clearcoatRoughness: 0.215,
    side: T.DoubleSide,
  })
}

// Angular flakes, curved interference bands, fine growth striations and
// different optical axes for adjoining chips. Analytic filtering avoids
// sparkling noise when a piece occupies just a few pixels.
export function nacre(base: string, strength = 0.65, scale = 1) {
  const mat = new T.MeshStandardMaterial({
    color: base,
    metalness: 0.24,
    roughness: 0.28,
    side: T.DoubleSide,
  })
  mat.customProgramCacheKey = () => 'abalone'
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.shellMix = { value: strength }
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
    uniform float shellMix;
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
    tile.x+=.47*floor(tile.y);
    float fine=1.-smoothstep(.33,1.27,length(fwidth(tile)));
    vec2 fracCell=fract(tile);
    float fragmentID=shellHash(floor(tile)+step(fracCell.x+fracCell.y,1.)*.37);
    float cut=mix(.5,fragmentID,fine);
    float phase=band*2.8+4.9*cut+3.6*facing+1.5*V.x+.36*sin(band*9.);
    vec3 sheen=.54+.43*cos(phase+vec3(1.2,-.84,-1.64));
    vec3 iris=mix(vec3(.077,.28,.35),vec3(.91,.88,.84),sheen);
    iris=mix(iris,vec3(.75,.39,.55),.46*pow(.5+.5*cos(.71*phase+1.),4.));
    float glint=pow(max(0.,sin(phase+cut*4.6+facing*3.1)),14.)*fine;
    float hair=.095*cos(54.*band)*fine*(1.-smoothstep(.018,.07,fwidth(band)));
    float line=min(min(fracCell.x,1.-fracCell.x),min(fracCell.y,1.-fracCell.y));
    float seam=(1.-smoothstep(.0,.045,line))*.27*fine;
    float luma=dot(diffuseColor.rgb,vec3(.25,.57,.18));
    float value=mix(.39,1.06,sqrt(luma))*(.56+.49*cut+hair-seam);
    vec3 shell=iris*value+vec3(.63,.55,.37)*glint+.19*pow(1.-facing,4.);
    diffuseColor.rgb=mix(diffuseColor.rgb,shell,shellMix);
   `,
      )
  }
  return mat
}
