import { characters, greetings, messageOf, salutation, type Letter } from './letters'

// The renderer never needs the letter link, inbox key or hidden names.
export function printableLetter(letter: Letter, hideNames: boolean) {
  const tone = greetings[letter.id][0]
  return {
    tone,
    recipient: hideNames ? '' : salutation(letter),
    message: messageOf(letter),
    signature: hideNames ? '' : letter.from + (tone === 'casual' ? '' : ' 드림'),
  }
}

type Measure = (line: string, size: number) => number

// Prefer word boundaries. An unbroken word can still wrap between graphemes.
function wrap(text: string, size: number, width: number, measure: Measure) {
  const lines: string[] = []
  for (const paragraph of text.split('\n')) {
    let line = ''
    for (const part of characters(paragraph)) {
      if (line && measure(line + part, size) > width) {
        const space = line.lastIndexOf(' ')
        const cut = space >= line.length * 0.6 && part !== ' ' ? space : line.length
        lines.push(line.slice(0, cut).trimEnd())
        line = line.slice(cut).trimStart()
      }
      if (line || part !== ' ') line += part
    }
    lines.push(line)
  }
  return lines
}

export function layoutMessage(
  message: string,
  width: number,
  height: number,
  measure: Measure,
  lineHeight = 1.5,
) {
  const text = message.trim()
  const paragraphs = text.split('\n')
  // Keep the author's short lines intact if a small type adjustment suffices.
  for (let size = 60; size >= 48; size -= 2) {
    const leading = Math.ceil(size * lineHeight)
    if (paragraphs.length * leading <= height && paragraphs.every((p) => measure(p, size) <= width)) {
      return { lines: paragraphs, leading, size, reflowed: false }
    }
  }
  // Even 240 characters can span 120 explicit lines. Reflow only if needed,
  // and surface that change next to the PNG before the user shares it.
  for (const body of new Set([text, text.replace(/\n{2,}/g, '\n'), text.replace(/\n+/g, ' ')])) {
    const rows = body.split('\n').length
    for (let size = 60; size >= 26; size -= 2) {
      const leading = Math.ceil(size * (size >= 46 ? lineHeight : 1.38))
      if (rows * leading > height) continue
      const lines = wrap(body, size, width, measure)
      if (lines.length * leading <= height) {
        return { lines, leading, size, reflowed: body !== text }
      }
    }
  }
  throw new Error('Letter exceeds printable area')
}

// All layout coordinates inside the 4:5 print are relative to the sheet.
export const printSheet = { x: 42, y: 42, width: 996, height: 1266, inset: 80 }

export function layoutLetter(
  copy: ReturnType<typeof printableLetter>,
  measure: Measure,
  lineHeight: number,
) {
  const { width, height, inset } = printSheet
  const { tone, recipient, signature } = copy
  const casual = tone === 'casual'
  const warm = tone === 'warm'
  const textWidth = width - 2 * inset
  // When seven lines at a readable size won't suffice, reduce the artwork
  // and heading together to make more space for the actual message.
  const scale = wrap(copy.message.trim(), 44, textWidth, measure).length > 7 ? 0.76 : 1
  const seal = Math.round(80 * scale)
  const signatureWidth = textWidth - seal - 30 * scale
  const fit = (text: string, size: number, room: number) => {
    const measured = measure(text, size)
    return measured > room ? Math.floor(size * room / measured) : size
  }

  // Like .letter in stationery.css, short signatures sit in the clear space
  // beside the morning glories. Give longer ones a full row above the vine.
  const stacked = warm && measure(signature, 52) + seal + 30 > textWidth * 0.51
  const vineRatio = 400 / 1194
  const vineWidth = Math.round(textWidth * (stacked ? 0.64 : 1) * scale)
  const vineHeight = Math.round(vineWidth * vineRatio)
  const printWidth = 650 * scale
  const printHeight = Math.round(printWidth * 114 / 300)
  const header = casual ? printHeight + 110 * scale : 180 * scale
  const closing = warm ? vineHeight + (stacked ? seal + 14 : 0) : seal
  const nameRow = recipient ? 84 * scale : 0
  const padding = 58
  const gap = 30 * scale
  // A 37-cell code including the quiet zone needs four pixels per cell
  // to keep two whole pixels per cell when shared at half resolution.
  const qrSize = 148
  const footerInset = 68
  const footer = height - footerInset
  const contentHeight = footer - qrSize + padding - 10
  const room = contentHeight - 2 * padding - header - nameRow - closing - 2 * gap
  const body = layoutMessage(copy.message, textWidth, room, measure, lineHeight)

  // Preserve the screen's generous gaps on short cards. As the message
  // grows, give the lines that space before reducing the type size.
  const spare = room - body.lines.length * body.leading
  const top = padding + spare * (warm ? 0.32 : casual ? 0.13 : 0.22)
  const start = top + header + gap + spare * 0.23
  const bottom = contentHeight - padding - spare * (warm ? 0.14 : 0.22)
  const closingTop = bottom - closing

  // Keep the writing and seal anchored. The vine can share the QR row
  // because the entire flower print lies to the right of its quiet zone.
  const corner = warm ? 36 : footerInset
  const qr = { right: corner + qrSize, bottom: height - corner, size: qrSize }
  let ornament = null
  if (warm) {
    const x = qr.right + 8
    const w = Math.min(vineWidth, width - x - 40)
    const h = Math.round(w * vineRatio)
    ornament = { x, y: bottom + qrSize - h, width: w, height: h }
  } else if (casual) {
    ornament = { x: (width - printWidth) / 2, y: top, width: printWidth, height: printHeight }
  }
  return {
    body,
    textWidth,
    scale,
    qr,
    yearY: casual ? null : top + 30 * scale,
    titleY: top + header - (casual ? 40 : 50) * scale,
    recipientY: start + 28 * scale,
    recipientSize: fit(recipient, Math.min(56, body.size + 2), textWidth),
    bodyTop: start + nameRow + (recipient ? spare * 0.08 : 0),
    signatureY: closingTop + (warm && !stacked ? vineHeight * 0.31 : seal / 2),
    signatureSize: fit(signature, Math.min(52, body.size), signatureWidth),
    signatureWidth,
    seal,
    ornament,
  }
}

// Keep download available if the browser supports only URL sharing.
export function imageShare(file: Blob, browser: Navigator): ShareData | undefined {
  try {
    if (!browser.share || !browser.canShare) return
    const files = [new File([file], imageName, { type: 'image/png' })]
    if (browser.canShare({ files })) return { files }
  } catch {
    // Some embedded browsers expose the API but reject file probes.
  }
}

export const imageName = '2027-새해연하장.png'
