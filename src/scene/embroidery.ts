import * as T from 'three'
import type { Bag } from '../fortunes'

// Stitch a square swatch once per motif. The mesh provides the colour,
// folds and shading of the silk beneath these threads.
export function embroidery(bag: Bag) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 800
  const c = canvas.getContext('2d')!
  c.scale(2, 2)
  c.lineCap = c.lineJoin = 'round'
  const ivory = '#fff5d9',
    gold = '#eac881',
    deep = '#84613d'
  function path(d: string, colour: string, width = 0) {
    const shape = new Path2D(d)
    if (width) {
      c.strokeStyle = colour
      c.lineWidth = width
      c.stroke(shape)
    } else {
      c.fillStyle = colour
      c.fill(shape)
    }
  }
  function bead(x: number, y: number, r: number, colour: string) {
    c.fillStyle = colour
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  function at(x: number, y: number, k: number, angle: number, draw: () => void) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(k, k)
    draw()
    c.restore()
  }
  function blossom(x: number, y: number, k: number, a: number, colour: string) {
    at(x, y, k, a, () => {
      for (let i = 0; i < 5; i++) {
        at(0, 0, 1, i * Math.PI * 0.4, () => {
          const d = 'M0 0 C-34 -17 -18 -40 -1 -34 C17 -42 29 -16 0 0'
          path(d, colour)
          path(d, gold, 1.65)
          for (let p = -2; p <= 2; p++)
            path('M0 -2 Q' + p * 2 + ' -14 ' + p * 4 + ' -26', '#bf8f584d', 1.3)
        })
      }
      bead(0, 0, 6, deep)
      for (let i = 0; i < 11; i++)
        at(0, 0, 1, 2.4 * i, () => {
          const y = -11 - (i % 3) * 2
          path('M0 0L0 ' + y, '#b87036', 1.4)
          bead(0, y, 2, deep)
          bead(0, y - 1, 1.2, gold)
        })
    })
  }
  const stitch = 'M37 217 C65 366 335 366 363 217'
  path(stitch, '#e9c995bb', 1.65)
  c.setLineDash([3.1, 5.7])
  path('M38 198 C67 357 333 357 362 198', gold, 1.7)
  c.setLineDash([])
  if (bag.name === '매화') {
    // An asymmetric branch of white winter plum, with unopened buds.
    path(
      'M15 293 Q79 289 126 245 L166 212 196 211 257 167 287 106 266 172 201 217 167 222 95 281Z',
      deep,
    )
    path('M18 288 Q82 287 125 242 L164 213 199 211 260 167 288 106', gold, 6)
    path(
      'M165 216 Q134 196 144 157 L119 139 M143 182 L176 131 M208 205 Q262 211 299 180 L346 162 M259 168 L291 159 326 119 M115 253 Q171 286 228 251 L249 256',
      gold,
      3.6,
    )
    path('M72 270 Q105 263 143 229 M168 215 L202 212 247 181', ivory, 1.7)
    for (const [x, y, r] of [
      [138, 162, -0.6],
      [166, 146, 0.4],
      [247, 255, 1.9],
      [287, 115, 0.25],
      [324, 124, 0.78],
      [283, 190, 1.4],
    ]) {
      at(x, y, 1, r, () => {
        path('M0 0 Q-17 -17 0 -24 Q17 -17 0 0', ivory)
        path('M-2 -2 L-6 -10 0 -6 6 -10 2 0', gold)
      })
    }
    blossom(146, 205, 1.17, 0.18, ivory)
    blossom(110, 154, 0.64, -0.3, '#f1bf9c')
    blossom(193, 147, 0.68, 0.38, ivory)
    blossom(246, 172, 1.05, -0.12, ivory)
    blossom(297, 211, 0.68, 0.64, '#ffe5c8')
    blossom(205, 258, 0.76, -0.18, ivory)
  } else if (bag.name === '솔잎') {
    bead(260, 147, 34, '#d98158')
    bead(260, 147, 30, '#efa16f')
    path(
      'M41 280 C86 245 153 302 177 223 C197 171 144 183 187 137 L202 134 C170 178 213 169 192 230 Q173 285 295 241 L333 272 C210 258 144 321 41 280',
      deep,
    )
    path(
      'M68 279 Q154 277 175 229 Q189 192 188 172 M172 245 Q219 204 260 216 L290 187 M182 223 L124 208 93 178 M186 195 L221 156',
      gold,
      7,
    )
    path('M120 278 Q206 253 300 252 Q257 260 199 267 Q173 265 146 279', ivory)
    for (const [x, y, k, r] of [
      [186, 159, 1.15, 0.05],
      [123, 184, 0.9, -0.18],
      [90, 213, 0.69, -0.36],
      [229, 191, 0.78, 0.23],
      [280, 219, 1.15, -0.06],
      [148, 230, 0.94, 0.14],
      [314, 187, 0.61, 0.31],
    ]) {
      at(x, y, k, r, () => {
        path('M-56 0 Q-60 -23 -32 -27 C-23 -51 8 -50 20 -32 Q48 -34 55 -4 Q54 6 38 5 L-47 7 Z', ivory)
        for (let i = -9; i <= 9; i++) {
          const h = 29 - Math.abs(i) * 2 + 3 * Math.cos(i * 4)
          path('M0 6 Q' + i * 1.7 + ' -15 ' + i * 5 + ' ' + -h, '#557665', 2.4)
        }
        path('M-55 4 Q-5 0 47 4', gold, 2)
      })
    }
    path('M57 280 Q143 265 177 268 L284 277 Q152 278 124 284', ivory)
  } else {
    // Openwork cloud scrolls, a pale core with a fine double couched edge.
    function cloud(x: number, y: number, k: number, mirror: number) {
      at(x, y, k, -0.07, () => {
        c.scale(mirror, 1)
        const d =
          'M-119 22 Q-83 21 -66 3 Q-62 -25 -38 -18 C-34 -62 31 -66 38 -25 Q65 -38 73 -11 C110 -11 105 32 79 27 C68 26 72 13 79 16 C69 8 59 29 34 23 Q-4 17 -20 27 Q-43 35 -70 26 Q-90 20 -119 22Z'
        path(d, ivory)
        path(d, gold, 3)
        path(
          'M-65 2 C-25 23 -21 -17 -38 -11 Q-45 -8 -39 -5 M-36 -23 C-18 8 -2 -41 21 -25 C35 -12 12 6 7 -7 M-77 13 C-42 12 -26 32 -1 6 Q10 -3 29 5 C72 29 82 -16 60 -13 C47 -11 51 4 60 -2',
          '#607388',
          3.1,
        )
        path(
          'M-114 36 Q-84 29 -58 38 C-27 48 -21 27 2 33 Q30 38 44 33 Q19 49 1 41 C-23 33 -37 54 -62 44 Q-83 35 -114 36',
          gold,
        )
      })
    }
    cloud(162, 159, 0.83, 1)
    cloud(231, 215, 1, -1)
    cloud(147, 259, 0.54, 1)
  }
  for (const [x, y, r] of [
    [88, 132, 3.5],
    [110, 114, 2.3],
    [253, 266, 3],
    [305, 143, 3.8],
    [86, 238, 2.5],
  ])
    bead(x, y, r, gold)
  const texture = new T.CanvasTexture(canvas)
  texture.anisotropy = 4
  return texture
}
