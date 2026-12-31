import { encode } from 'uqr'

// Both public keepsakes point to the editor. Never print the current URL,
// which contains the private letter in its fragment.
export const editorUrl = 'https://new-year-letter-2027.vercel.app/'

export function printQR(
  ctx: CanvasRenderingContext2D,
  right: number,
  bottom: number,
  letter?: { maxSize: number; ink: string },
) {
  // Keep the four-module quiet zone even on top of a painted landscape.
  const { size, data } = encode(editorUrl, { ecc: 'M', border: 4 })
  const unit = Math.floor((letter?.maxSize ?? 156) / size)
  const width = size * unit
  ctx.save()
  ctx.translate(right - width, bottom - width)
  if (!letter) {
    ctx.fillStyle = '#fffaf0'
    ctx.fillRect(0, 0, width, width)
  }
  ctx.fillStyle = letter?.ink ?? '#182e2c'
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!data[y][x]) continue
      if (!letter || !ctx.roundRect) {
        ctx.fillRect(x * unit, y * unit, unit, unit)
        continue
      }
      // Round just the exposed tips, keeping adjacent modules joined.
      const r = unit / 2
      const top = data[y - 1][x]
      const bottom = data[y + 1][x]
      const left = data[y][x - 1]
      const right = data[y][x + 1]
      ctx.beginPath()
      ctx.roundRect(x * unit, y * unit, unit, unit, [
        top || left ? 0 : r, top || right ? 0 : r,
        bottom || right ? 0 : r, bottom || left ? 0 : r,
      ])
      ctx.fill()
    }
  }
  ctx.restore()
}
