import { CanvasTexture, SRGBColorSpace } from 'three'

function paint(width: number, height: number, render: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  render(canvas.getContext('2d')!)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

// A local seed keeps the grain still when the scene is replayed.
function grain() {
  let seed = 184
  return () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
}

export function lacquer() {
  return paint(1536, 768, (ctx) => {
    const random = grain()
    ctx.fillStyle = '#39201a'
    ctx.fillRect(0, 0, 1536, 768)
    for (let i = 0; i < 5200; i++) {
      const x = random() * 1600 - 210
      const y = random() * 768
      ctx.strokeStyle = i % 2 ? '#170f0f58' : '#d3966721'
      ctx.lineWidth = 0.35 + random() * 1.35
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.bezierCurveTo(x + 90, y + random() * 6, x + 180, y - 2, x + 200 + random() * 330, y)
      ctx.stroke()
    }
    for (let y = 0; y < 770; y += 128) {
      ctx.fillStyle = '#311a12'
      ctx.fillRect(0, y, 1536, 3.1)
      ctx.fillStyle = '#a2744c'
      ctx.fillRect(0, y + 2, 1536, 1.1)
    }
    ctx.fillStyle = '#e0b467'
    for (const y of [6, 10, 752, 756]) ctx.fillRect(0, y, 1536, 1)
  })
}

export function hanji(frame = true) {
  return paint(768, 480, (ctx) => {
    const random = grain()
    ctx.fillStyle = frame ? '#fff7e8' : '#fffaf0'
    ctx.fillRect(0, 0, 768, 480)
    for (let i = 0; i < (frame ? 29000 : 15500); i++) {
      const x = random() * 768,
        y = random() * 480
      ctx.fillStyle = frame ? (i % 37 ? '#734c2420' : '#d09d44a8') : i % 38 ? '#734c2411' : '#d09d4470'
      ctx.fillRect(x, y, 1 + random() * 2, 0.4 + random() * 1.4)
    }
    // Interlaced mulberry fibres, fixed in the paper as it folds.
    for (let i = 0; i < 4300; i++) {
      const x = random() * 768,
        y = random() * 480
      const theta = random() * Math.PI * 2
      const r = 1.2 + random() * 7.8
      ctx.lineWidth = 0.21 + random() * 0.68
      ctx.strokeStyle = i % 3 === 0 ? '#8a55292a' : '#ffffffac'
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(
        x + 0.46 * r * Math.cos(theta),
        y + 0.5 * r * Math.sin(theta) - random(),
        x + r * Math.cos(theta),
        y + r * Math.sin(theta),
      )
      ctx.stroke()
    }
    if (!frame) return
    ctx.strokeStyle = '#b47a36'
    ctx.lineWidth = 1.5
    ctx.strokeRect(12, 12, 744, 456)
    ctx.lineWidth = 0.85
    ctx.strokeRect(18, 18, 732, 444)
    // Wave inlay printed along the bottom of the flap.
    for (let row = 0; row < 4; row++)
      for (let k = 0; k < 17; k++) {
        for (let j = 0; j < 4; j++) {
          ctx.beginPath()
          ctx.arc(k * 48 + 24 * (row % 2), 480 - row * 14, 24 - j * 4, -Math.PI * 0.78, -Math.PI * 0.22)
          ctx.strokeStyle = '#bd8a466e'
          ctx.stroke()
        }
      }
  })
}
