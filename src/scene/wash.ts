import * as T from 'three'

// One small, repeatable sheet for the entire landscape. The channels store
// broad washes, smaller pigment blooms, paper fibres and individual grains.
// All four get filtered together as the camera moves away from a painting.
export function makePaperGrain() {
  const size = 256
  const pixels = new Uint8ClampedArray(size * size * 4)
  const index = (x: number, y: number) => 4 * ((x & 255) + size * (y & 255))
  let state = 2027
  function next() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
  for (let i = 3; i < pixels.length; i += 4) pixels[i] = next() * 255
  function field(x: number, y: number, step: number) {
    const col = x - (x % step)
    const row = y - (y % step)
    const u = T.MathUtils.smoothstep(x - col, 0, step)
    const v = T.MathUtils.smoothstep(y - row, 0, step)
    const across = (j: number) =>
      T.MathUtils.lerp(pixels[index(col, j) + 3], pixels[index(col + step, j) + 3], u)
    return T.MathUtils.lerp(across(row), across(row + step), v) - 127.5
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = index(x, y)
      const fine = field(x, y, 2)
      const mid = field(x, y, 8)
      pixels[i] = 128 + field(x, y, 32) * 0.63 + mid * 0.36 + fine * 0.16
      pixels[i + 1] = 128 + field(x + 31, y + 25, 4) * 0.66 + (pixels[i + 3] - 128) * 0.3
      pixels[i + 2] = 128 + fine * 0.48 + (next() - 0.5) * 90
    }
  }
  // Short broken mulberry fibres, wrapping at the edge of the tile.
  for (let n = 0; n < 2250; n++) {
    let x = next() * size
    let y = next() * size
    const a = next() * Math.PI
    const strength = (next() - 0.54) * 178
    const length = 3 + next() * 10
    for (let i = 0; i < length; i++) {
      pixels[index(Math.floor(x), Math.floor(y)) + 2] += strength * Math.sin((i * Math.PI) / length)
      x += Math.cos(a)
      y += Math.sin(a) + next() * 0.6 - 0.3
    }
  }
  const texture = new T.DataTexture(new Uint8Array(pixels.buffer), size, size)
  texture.name = 'hanji-grain'
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

export const pigment = (hex: string) => new T.Color(hex).convertLinearToSRGB()

// Sample in the local coordinates of each relief, never in screen space.
// Overlap two scales at different angles to break up the paper's repeat.
export const paperGLSL = `
  uniform sampler2D paper;
  vec4 grain(vec2 p) {
    vec4 a = texture2D(paper,p/256.);
    vec4 b = texture2D(paper,mat2(.71,.39,-.39,.71)*p/256.+.47);
    return a + .68*b - .84;
  }
`

export const reliefVertex = `
  varying vec3 sheet;
  varying vec2 coord;
  void main() {
    sheet = position;
    coord = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`

export function watercolour(paper: T.Texture) {
  return (dark: string, light: string, scale = 1) =>
    new T.ShaderMaterial({
      uniforms: {
        paper: { value: paper },
        dark: { value: pigment(dark) },
        light: { value: pigment(light) },
        scale: { value: scale },
      },
      vertexShader: reliefVertex,
      fragmentShader: `
        ${paperGLSL}
        uniform vec3 dark, light;
        uniform float scale;
        varying vec3 sheet;
        void main() {
          vec4 g = grain(sheet.xy * scale + sheet.z * 1.7);
          float water = .5 + 1.35*g.r + .64*g.g + .31*g.b;
          vec3 colour = mix(dark, light, smoothstep(-.12,1.12,water));
          // Dry breaks in the thin ribs of roof tiles, boughs and cloud tails.
          float split = smoothstep(.206,.412,g.r+.42*g.g+.32*g.b);
          float charge = smoothstep(-.3,.13,g.g+.54*g.r);
          colour = mix(colour,dark,(1.-charge)*.37);
          colour = mix(colour,vec3(.971,.962,.924),split*.77);
          gl_FragColor = vec4(colour + .079*g.b + .024*g.a,1.);
        }
      `,
      side: T.DoubleSide,
    })
}
