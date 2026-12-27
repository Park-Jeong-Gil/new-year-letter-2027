import type { Draw } from './fortunes'
import frame from './fortune-frame.svg'
import plum from './plum-inlay.svg'
import ram from './ram.svg'

type Ink = CanvasRenderingContext2D
const center = 540

function loadArt(src: string) {
  const image = new Image()
  image.src = src
  return image.decode().then(() => image)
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

function paragraph(ctx: Ink, text: string, y: number, size: number, maxLines: number) {
  let lines: string[]
  do {
    ctx.font = size + 'px MaruBuri, Plum, serif'
    lines = wrap(ctx, text, 832)
    if (lines.length <= maxLines) break
    size--
  } while (size > 32)
  for (const [i, line] of lines.entries()) {
    ctx.fillText(line, center, y + (i - (lines.length - 1) / 2) * size * 1.54, 832)
  }
}

// Only these two inputs belong on the keepsake. The message, addressee
// and share URL never enter this canvas.
export async function fortuneImage(sender: string, { bag, reading }: Draw): Promise<Blob> {
  const [category, title, forecast, tip] = reading
  const heading = '400 104px ' + getComputedStyle(document.documentElement).getPropertyValue('--brush')
  const fonts = Promise.allSettled([
    document.fonts.load(heading, title),
    document.fonts.load('700 46px Plum', '2027 ' + category),
    document.fonts.load('400 46px MaruBuri', forecast),
  ])
  const [paper, flower, pouch, seal] = await Promise.all([
    loadArt(frame),
    loadArt(plum),
    loadArt(bag.image),
    loadArt(ram),
    Promise.race([fonts, new Promise((resolve) => setTimeout(resolve, 2400))]),
  ])
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1440
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  ctx.drawImage(paper, 0, 0)
  ctx.drawImage(flower, 381, 74, 318, 53)
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#8b4326'
  ctx.font = '700 43px Plum, serif'
  ctx.fillText('2 0 2 7', center, 172)
  ctx.save()
  ctx.shadowColor = '#732d1460'
  ctx.shadowOffsetY = 14
  ctx.shadowBlur = 21
  ctx.drawImage(pouch, 384, 194, 312, 347)
  ctx.restore()
  ctx.font = '400 42px MaruBuri, Plum, serif'
  ctx.fillStyle = '#874220'
  ctx.fillText('\u2068' + sender + '\u2069 님의 ' + category, center, 566, 835)
  ctx.fillStyle = '#182f2b'
  ctx.font = heading
  ctx.fillText(title, center, 677, 868)
  ctx.fillStyle = '#31261e'
  paragraph(ctx, forecast, 884, 46, 4)

  ctx.fillStyle = '#c59859'
  ctx.fillRect(153, 1070, 234, 2)
  ctx.fillRect(693, 1070, 234, 2)
  ctx.font = '700 36px Plum, serif'
  ctx.fillStyle = '#8e3c21'
  ctx.fillText('까치의 귀띔', center, 1073)
  ctx.fillStyle = '#403224'
  paragraph(ctx, tip, 1171, 40, 2)
  ctx.translate(898, 1245)
  ctx.rotate(0.09)
  ctx.drawImage(seal, -37, -37, 74, 74)
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG export failed'))), 'image/png')
  })
}
