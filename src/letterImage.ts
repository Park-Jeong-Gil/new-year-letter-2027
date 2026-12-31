import { layoutMessage, type printableLetter } from './letterPrint'
import { printQR } from './printAddress'
import fibre from './hanji.webp'
import flowers from './morning-glory.webp'
import woodblock from './new-year-print.svg'
import ram from './ram.svg'

type Print = ReturnType<typeof printableLetter>
const width = 1080
const height = 1350
const center = width / 2
const margin = 100

async function load(src: string) {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

export async function letterImage(copy: Print, sheet: HTMLElement) {
  const { tone, message, recipient, signature } = copy
  const style = getComputedStyle(sheet)
  const color = (name: string) => style.getPropertyValue(name).trim()
  const script = color('--letter') || 'serif'
  const heading = tone === 'formal' ? script : (tone === 'casual' ? 'Leeoksun, ' : '') + color('--brush')
  const paper = color('--hanji')
  const ink = color('--press')
  const [scene, grain, seal, ornament] = await Promise.all([
    load('/art/post.jpg'), load(fibre), load(ram),
    tone === 'formal' ? null : load(tone === 'warm' ? flowers : woodblock),
  ])
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  try {
    // Let the river wash into the stationery before the lacquer railing.
    ctx.save()
    const scale = width / scene.naturalWidth
    ctx.scale(scale, scale)
    ctx.drawImage(scene, 0, 0)
    // Cover the sample signature baked into the envelope in post.jpg with
    // blank paper from the opposite side of that same envelope.
    ctx.drawImage(scene, 708, 366, 29, 13, 776, 364, 29, 13)
    ctx.restore()
    ctx.save()
    const wash = ctx.createLinearGradient(0, 355, 0, 448)
    wash.addColorStop(0, paper + '00')
    wash.addColorStop(1, paper)
    ctx.fillStyle = wash
    ctx.fillRect(0, 0, width, height)
    ctx.globalCompositeOperation = 'multiply'
    ctx.globalAlpha = 0.66
    ctx.drawImage(grain, 0, 0, width, height)
    ctx.restore()

    ctx.strokeStyle = ink
    ctx.lineWidth = 3
    ctx.strokeRect(27, 27, width - 54, height - 54)
    if (tone !== 'warm') {
      ctx.lineWidth = 1.5
      ctx.strokeRect(36, 36, width - 72, height - 72)
    }
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.fillStyle = ink
    for (const x of [404, 606]) {
      ctx.fillRect(x, 71, 70, 2)
      ctx.fillRect(x, 77, 70, 2)
    }
    ctx.fillStyle = tone === 'formal' ? ink : '#934025'
    ctx.font = '700 34px Plum, serif'
    ctx.fillText('2 0 2 7', center, 75)
    ctx.fillStyle = '#182c25'
    ctx.font = (tone === 'casual' ? 50 : 56) + 'px ' + heading
    ctx.fillText('새해 복 많이 받으세요', center, 140, 426)

    const textWidth = width - margin * 2
    const nameSpace = recipient ? 85 : 0
    const start = 462
    const end = 1116
    const available = end - start - nameSpace - (signature ? 92 : 0)
    let currentSize = 0
    const layout = layoutMessage(message, textWidth, available, (line, size) => {
      if (currentSize !== size) {
        ctx.font = size + 'px ' + script
        currentSize = size
      }
      return ctx.measureText(line).width
    })
    const { lines, size, leading } = layout
    const space = available - lines.length * leading
    let y = start + space * 0.4
    if (recipient) {
      ctx.textAlign = 'left'
      ctx.fillStyle = tone === 'formal' ? '#254b41' : '#88341f'
      ctx.font = '52px ' + script
      ctx.fillText(recipient, margin, y + 30, textWidth)
      y += nameSpace
    }

    const centered = !recipient && lines.length <= 5
    ctx.textAlign = centered ? 'center' : 'left'
    ctx.fillStyle = '#1d2823'
    ctx.font = size + 'px ' + script
    for (const line of lines) {
      ctx.fillText(line, centered ? center : margin, y + leading / 2, textWidth)
      y += leading
    }

    const stampX = signature ? width - margin - 34 : center
    const stampY = signature ? y + 54 + space * 0.22 : Math.min(y + 80, end + 6)
    if (signature) {
      ctx.textAlign = 'right'
      ctx.font = '49px ' + script
      ctx.fillText(signature, stampX - 54, stampY, textWidth - 92)
    }
    ctx.save()
    ctx.translate(stampX, stampY)
    ctx.rotate(0.08)
    ctx.drawImage(seal, -32, -32, 64, 64)
    ctx.restore()

    if (ornament) {
      const w = tone === 'warm' ? 460 : 356
      const h = w * ornament.naturalHeight / ornament.naturalWidth
      ctx.globalCompositeOperation = 'multiply'
      ctx.drawImage(ornament, 70, 1290 - h, w, h)
      ctx.globalCompositeOperation = 'source-over'
    }
    printQR(ctx, 1014, 1286)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!blob) throw new Error('PNG unavailable')
    return { blob, reflowed: layout.reflowed }
  } finally {
    // Release the backing store promptly on phones when names are toggled.
    canvas.width = 0
    canvas.height = 0
  }
}
