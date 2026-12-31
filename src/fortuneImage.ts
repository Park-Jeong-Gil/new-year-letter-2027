import type { Draw } from './fortunes'
import { longName } from './letters'
import frame from './fortune-wash.webp'
import { encode } from 'uqr'

type Ink = CanvasRenderingContext2D
const center = 540
// A saved fortune is public. Never derive either mark from the current letter URL.
const home = new URL('https://new-year-letter-2027.vercel.app/')

function printAddress(ctx: Ink) {
  ctx.save()
  ctx.font = '500 29px MaruBuri, serif'
  ctx.lineWidth = 6
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#fff9ebde'
  ctx.strokeText(home.host, center, 1345)
  ctx.fillStyle = '#304441'
  ctx.fillText(home.host, center, 1345)

  // Leave four unprinted modules on all sides, even over the darker mountains.
  const { size, data } = encode(home.href, { ecc: 'M', border: 4 })
  const unit = Math.floor(156 / size)
  const width = size * unit
  ctx.translate(1014 - width, 1376 - width)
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

function loadArt(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => resolve(null)
    image.src = src
  })
}

// Start the wash while the magpie flies and reuse that exact request when
// the pouch opens. A failed request can be tried again on the next visit.
let wash: Promise<HTMLImageElement | null> | undefined
export function loadFortunePaper() {
  wash ??= loadArt(frame).then((image) => {
    if (!image) wash = undefined
    return image
  })
  return wash
}

async function within<T>(task: Promise<T>, ms: number) {
  let timer: number | undefined
  const timeout = new Promise<null>((resolve) => {
    timer = window.setTimeout(() => resolve(null), ms)
  })
  try {
    return await Promise.race([task, timeout])
  } finally {
    clearTimeout(timer)
  }
}

// Find the smallest number of lines first, then bring their widths closer
// together so the last line of the printed card isn't a single short word.
function wrap(ctx: Ink, text: string, width: number) {
  const words = text.split(' ')
  const measured = words.map((word) => ctx.measureText(word).width)
  const space = ctx.measureText(' ').width
  function lines(limit: number) {
    const output: string[] = []
    let used = 0
    for (const [i, word] of words.entries()) {
      if (!i || used + space + measured[i] > limit) {
        output.push(word)
        used = measured[i]
      } else {
        output[output.length - 1] += ' ' + word
        used += space + measured[i]
      }
    }
    return output
  }
  const max = lines(width).length
  let low = 0,
    high = width
  while (high - low > 1) {
    const mid = (low + high) / 2
    if (lines(mid).length > max) low = mid
    else high = mid
  }
  return lines(high)
}

function paragraph(ctx: Ink, text: string, y: number, size: number, maxLines: number, family: string) {
  let lines: string[]
  do {
    ctx.font = size + 'px ' + family
    lines = wrap(ctx, text, 858)
    if (lines.length <= maxLines) break
    size--
  } while (size > 32)
  for (const [i, line] of lines.entries()) {
    ctx.fillText(line, center, y + (i - (lines.length - 1) / 2) * size * 1.26, 858)
  }
}

// Keep the first print downloadable even on a slow connection. If the artwork
// arrives later, replace both the preview and download for the same reading.
export async function* fortuneImages(sender: string, card: Draw) {
  const style = getComputedStyle(document.documentElement)
  const heading = '400 113px ' + (style.getPropertyValue('--brush').trim() || 'serif')
  const hand = style.getPropertyValue('--hand').trim() || 'serif'
  const background = loadFortunePaper()
  const embroidery = loadArt(card.bag.image)
  const [paper, pouch] = await Promise.all([within(background, 2400), within(embroidery, 2400)])
  yield printCard(sender, card, heading, hand, paper, pouch)
  if (paper && pouch) return
  const [fullPaper, fullPouch] = await Promise.all([background, embroidery])
  if (fullPaper !== paper || fullPouch !== pouch) {
    yield printCard(sender, card, heading, hand, fullPaper, fullPouch)
  }
}

async function printCard(
  sender: string,
  { bag, reading }: Draw,
  heading: string,
  hand: string,
  paper: HTMLImageElement | null,
  pouch: HTMLImageElement | null,
): Promise<Blob | string> {
  const [category, title, forecast, tip] = reading
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1440
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  if (paper) ctx.drawImage(paper, 0, 0)
  else {
    ctx.fillStyle = '#fffbf1'
    ctx.fillRect(0, 0, 1080, 1440)
    ctx.lineWidth = 3
    ctx.strokeStyle = '#ad754e'
    ctx.strokeRect(28, 28, 1024, 1384)
  }
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#a97542'
  for (const dy of [-4, 4]) {
    ctx.fillRect(333, 111 + dy, 88, 2)
    ctx.fillRect(659, 111 + dy, 88, 2)
  }
  ctx.fillStyle = '#944126'
  ctx.font = '700 44px Plum, serif'
  ctx.fillText('2 0 2 7', center, 113)
  if (pouch) {
    ctx.save()
    ctx.shadowColor = '#3e211e21'
    ctx.shadowOffsetY = 10
    ctx.shadowBlur = 16
    ctx.drawImage(pouch, 391, 154, 298, 298)
    ctx.restore()
  } else {
    ctx.fillStyle = bag.silk
    ctx.font = '78px ' + hand
    ctx.fillText(bag.name + ' 복주머니', center, 308)
  }
  ctx.font = '400 45px MaruBuri, Plum, serif'
  ctx.fillStyle = bag.silk
  const owner = '\u2068' + sender + '\u2069님의 ' + category
  if (longName(sender)) {
    const size = Math.min(45, Math.floor((45 * 850) / ctx.measureText(owner).width))
    ctx.font = `400 ${size}px MaruBuri, Plum, serif`
  }
  ctx.fillText(owner, center, 513, 850)
  ctx.fillStyle = '#192e2a'
  ctx.font = heading
  ctx.fillText(title, center, 629, 874)
  ctx.fillStyle = '#292925'
  paragraph(ctx, forecast, 840, 61, 4, hand)
  ctx.fillStyle = '#b59062'
  ctx.fillRect(253, 1021, 145, 2)
  ctx.fillRect(682, 1021, 145, 2)
  ctx.font = '700 38px Plum, serif'
  ctx.fillStyle = '#964325'
  ctx.fillText('까치의 귀띔', center, 1024)
  ctx.fillStyle = '#38332e'
  ctx.font = '51px ' + hand
  const tipWidth = ctx.measureText(tip).width
  // Keep a short final word with the rest of the tip when it just fits.
  const tipSize = Math.min(51, Math.floor((51 * 856) / tipWidth))
  if (tipSize >= 46) {
    ctx.font = tipSize + 'px ' + hand
    ctx.fillText(tip, center, 1114, 858)
  } else paragraph(ctx, tip, 1135, 47, 2, hand)
  printAddress(ctx)

  const blob = await new Promise<Blob | null>((resolve) => {
    if (!canvas.toBlob) resolve(null)
    else canvas.toBlob(resolve, 'image/png')
  }).catch(() => null)
  if (blob) return blob
  const url = canvas.toDataURL('image/png')
  if (!url.startsWith('data:image/png')) throw new Error('PNG export failed')
  return url
}
