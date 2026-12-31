import { encode } from 'uqr'

// Both public keepsakes point to the editor. Never print the current URL,
// which contains the private letter in its fragment.
export const editorUrl = 'https://new-year-letter-2027.vercel.app/'

export function printQR(ctx: CanvasRenderingContext2D, right: number, bottom: number) {
  // Keep the four-module quiet zone even on top of a painted landscape.
  const { size, data } = encode(editorUrl, { ecc: 'M', border: 4 })
  const unit = Math.floor(156 / size)
  const width = size * unit
  ctx.save()
  ctx.translate(right - width, bottom - width)
  ctx.fillStyle = '#fffaf0'
  ctx.fillRect(0, 0, width, width)
  ctx.fillStyle = '#182e2c'
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (data[y][x]) ctx.fillRect(x * unit, y * unit, unit, unit)
    }
  }
  ctx.restore()
}
