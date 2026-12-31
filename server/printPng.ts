import { crc32, inflateSync } from 'node:zlib'
import { maxPngBytes } from '../src/download.js'

const magic = Buffer.from('89504e470d0a1a0a', 'hex')
const metadata = new Set(['sRGB', 'gAMA', 'cHRM', 'pHYs', 'iCCP', 'eXIf', 'sBIT', 'cICP'])

// Only accept the two non-interlaced 8-bit canvas exports. Check the chunks,
// dimensions and bounded pixel stream before admitting anything to storage.
export function isPrintPng(png: Buffer) {
  if (png.length < 57 || png.length > maxPngBytes || !png.subarray(0, 8).equals(magic)) return false
  const height = png.readUInt32BE(20)
  const channels = png[25] === 6 ? 4 : png[25] === 2 ? 3 : 0
  if (png.readUInt32BE(16) !== 1080 || (height !== 1350 && height !== 1440) ||
      !channels || png[24] !== 8 || png.readUIntBE(26, 3) !== 0) return false
  const pixels: Buffer[] = []
  let extra = 0
  for (let i = 8; i + 12 <= png.length;) {
    const length = png.readUInt32BE(i)
    const end = i + 8 + length
    if (end + 4 > png.length || crc32(png.subarray(i + 4, end)) !== png.readUInt32BE(end)) return false
    const tag = png.toString('latin1', i + 4, i + 8)
    if (i === 8) {
      if (tag !== 'IHDR' || length !== 13) return false
    } else if (tag === 'IDAT') {
      if (pixels.length >= 4096) return false
      pixels.push(png.subarray(i + 8, end))
    } else if (tag === 'IEND') {
      if (length || end + 4 !== png.length || !pixels.length) return false
      const stride = 1 + 1080 * channels
      try {
        const raw = inflateSync(Buffer.concat(pixels), { maxOutputLength: height * stride })
        if (raw.length !== height * stride) return false
        for (let row = 0; row < height; row++) if (raw[row * stride] > 4) return false
        return true
      } catch {
        return false
      }
    } else {
      extra += length + 12
      if (pixels.length || extra > 65536 || !metadata.has(tag)) return false
    }
    i = end + 4
  }
  return false
}
