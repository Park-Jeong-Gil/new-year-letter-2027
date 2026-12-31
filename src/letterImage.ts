import { layoutLetter, printSheet, type printableLetter } from './letterPrint'
import { printQR } from './printAddress'
import fibre from './hanji.webp'
import flowers from './morning-glory.webp'
import woodblock from './new-year-print.svg'
import ram from './ram.svg'

type Print = ReturnType<typeof printableLetter>
type Ink = CanvasRenderingContext2D
const { width, height, inset } = printSheet
const center = width / 2

async function load(src: string) {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

// Match the pigment, inset and corner cuts of printedFace in scene/paper.ts.
function frame(ctx: Ink, tone: Print['tone'], ink: string) {
  ctx.save()
  const k = width / 425
  const w = width / k - 20
  const h = height / k - 20
  ctx.scale(k, k)
  ctx.translate(10, 10)
  ctx.globalAlpha = 0.94
  ctx.strokeStyle = ctx.fillStyle = ink
  if (tone === 'casual') {
    const ring = (d: number, radius: number) => {
      if (ctx.roundRect) ctx.roundRect(d, d, w - 2 * d, h - 2 * d, radius)
      else ctx.rect(d, d, w - 2 * d, h - 2 * d)
    }
    ctx.beginPath()
    ring(0, 1)
    ring(2.4, 11)
    ctx.fill('evenodd')
    ctx.beginPath()
    ring(6.3, 9)
    ctx.lineWidth = 1.36
    ctx.stroke()
  } else {
    ctx.lineWidth = tone === 'formal' ? 1.38 : 0.94
    ctx.strokeRect(0, 0, w, h)
    if (tone === 'formal') {
      ctx.beginPath()
      ctx.moveTo(17, 4)
      ctx.lineTo(w - 17, 4)
      ctx.lineTo(w - 17, 17)
      ctx.lineTo(w - 4, 17)
      ctx.lineTo(w - 4, h - 17)
      ctx.lineTo(w - 17, h - 17)
      ctx.lineTo(w - 17, h - 4)
      ctx.lineTo(17, h - 4)
      ctx.lineTo(17, h - 17)
      ctx.lineTo(4, h - 17)
      ctx.lineTo(4, 17)
      ctx.lineTo(17, 17)
      ctx.closePath()
      ctx.lineWidth = 0.86
      ctx.stroke()
    }
  }
  ctx.restore()
}

function stationery(ctx: Ink, grain: HTMLImageElement, paper: string, ink: string) {
  // A light backing and a narrow paper edge.
  const { x, y } = printSheet
  ctx.save()
  ctx.fillStyle = '#f5f0e6'
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.globalAlpha = 0.22
  ctx.globalCompositeOperation = 'multiply'
  ctx.drawImage(grain, 0, 0, ctx.canvas.height, ctx.canvas.height)
  ctx.restore()

  ctx.translate(x, y)
  ctx.save()
  ctx.shadowColor = '#4b351e42'
  ctx.shadowOffsetY = 12
  ctx.shadowBlur = 26
  ctx.fillStyle = ink
  ctx.fillRect(1, 7, width - 2, height)
  ctx.restore()
  ctx.fillStyle = paper
  ctx.fillRect(1, 5, width - 2, height)
  ctx.fillRect(0, 0, width, height)
  ctx.save()
  ctx.globalCompositeOperation = 'multiply'
  // The same centered cover crop as the live sheet, with square paper fibres.
  ctx.beginPath()
  ctx.rect(0, 0, width, height)
  ctx.clip()
  ctx.drawImage(grain, (width - height) / 2, 0, height, height)
  ctx.restore()
  ctx.strokeStyle = ink
  ctx.lineWidth = 1.5
  ctx.strokeRect(0, 0, width, height)
}

function year(ctx: Ink, y: number, formal: boolean, family: string) {
  ctx.font = (formal ? '60px ' : '700 45px ') + family
  ctx.fillStyle = formal ? '#497168' : '#8b4326'
  const spacing = (formal ? 60 : 45) * 0.3
  const digits = [...'2027']
  const span = digits.reduce((sum, digit) => sum + ctx.measureText(digit).width, 3 * spacing)
  let x = center - span / 2
  ctx.textAlign = 'left'
  for (const digit of digits) {
    ctx.fillText(digit, x, y)
    x += ctx.measureText(digit).width + spacing
  }
  for (const left of [center - span / 2 - 112, center + span / 2 + 28]) {
    ctx.fillStyle = formal ? '#73998b' : '#a56e38'
    ctx.fillRect(left, y - 6, 84, 2.5)
    ctx.fillStyle = formal ? '#73998b' : '#c59458'
    ctx.fillRect(left, y + 4, 84, 2.5)
  }
}

export async function letterImage(copy: Print, sheet: HTMLElement) {
  const { tone, recipient, signature } = copy
  const style = getComputedStyle(sheet)
  const css = (name: string) => style.getPropertyValue(name).trim()
  const script = css('--letter') || 'serif'
  const formal = tone === 'formal'
  const casual = tone === 'casual'
  const heading = formal ? script : (casual ? 'Leeoksun, ' : '') + css('--brush')
  const [grain, seal, ornament] = await Promise.all([
    load(fibre), load(ram), formal ? null : load(casual ? woodblock : flowers),
  ])
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  try {
    let currentSize = 0
    const layout = layoutLetter(copy, (line, size) => {
      if (currentSize !== size) {
        ctx.font = size + 'px ' + script
        currentSize = size
      }
      return ctx.measureText(line).width
    }, Number(css('--leading')) || 1.5)
    const { body, textWidth, ornament: art, signatureY, seal: side, scale } = layout

    ctx.save()
    stationery(ctx, grain, css('--hanji'), css('--press'))
    frame(ctx, tone, css('--press'))
    if (ornament && art) {
      ctx.save()
      // Canvas blends in sRGB. Soften the red print to match the shader's linear-light tint.
      ctx.globalAlpha = casual ? 0.78 : 1
      ctx.globalCompositeOperation = 'multiply'
      ctx.drawImage(ornament, art.x, art.y, art.width, art.height)
      ctx.restore()
    }

    ctx.textBaseline = 'middle'
    ctx.save()
    ctx.translate(center * (1 - scale), layout.titleY)
    ctx.scale(scale, scale)
    if (layout.yearY !== null) {
      year(ctx, (layout.yearY - layout.titleY) / scale, formal, formal ? script : css('--serif'))
    }
    ctx.textAlign = 'center'
    ctx.fillStyle = casual ? '#41251c' : formal ? '#1e413a' : css('--ink')
    const titleSize = casual ? 74 : formal ? 88 : 94
    ctx.font = titleSize + 'px ' + heading
    if (!casual) ctx.letterSpacing = -0.026 * titleSize + 'px'
    ctx.fillText('새해 복 많이 받으세요', center, 0, textWidth)
    ctx.restore()

    ctx.textAlign = 'left'
    if (recipient) {
      ctx.fillStyle = formal ? '#254b41' : '#8a321d'
      ctx.font = layout.recipientSize + 'px ' + script
      ctx.fillText(recipient, inset, layout.recipientY, textWidth)
    }
    ctx.fillStyle = '#17231e'
    ctx.font = body.size + 'px ' + script
    for (const [i, line] of body.lines.entries()) {
      ctx.fillText(line, inset, layout.bodyTop + (i + 0.5) * body.leading, textWidth)
    }

    if (signature) {
      ctx.textAlign = 'right'
      ctx.fillStyle = css('--ink')
      ctx.font = layout.signatureSize + 'px ' + script
      ctx.fillText(signature, inset + layout.signatureWidth, signatureY, layout.signatureWidth)
    }
    const { qr } = layout
    printQR(ctx, qr.right, qr.bottom, {
      maxSize: qr.size,
      ink: casual ? '#ad7367' : formal ? '#728b81' : '#9e845d',
    })
    ctx.translate(width - inset - side / 2, signatureY)
    ctx.rotate(Math.PI / 30)
    ctx.drawImage(seal, -side / 2, -side / 2, side, side)
    ctx.restore()

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!blob) throw new Error('PNG unavailable')
    return { blob, reflowed: body.reflowed }
  } finally {
    // Release the backing store promptly on phones when names are toggled.
    canvas.width = 0
    canvas.height = 0
  }
}
