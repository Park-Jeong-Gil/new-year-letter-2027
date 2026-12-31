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

export function layoutMessage(message: string, width: number, height: number, measure: Measure) {
  const text = message.trim()
  const paragraphs = text.split('\n')
  // Keep the author's short lines intact if a small type adjustment suffices.
  for (let size = 60; size >= 48; size -= 2) {
    const leading = Math.ceil(size * 1.5)
    if (paragraphs.length * leading <= height && paragraphs.every((p) => measure(p, size) <= width)) {
      return { lines: paragraphs, leading, size, reflowed: false }
    }
  }
  // Even 240 characters can span 120 explicit lines. Reflow only if needed,
  // and surface that change next to the PNG before the user shares it.
  for (const body of new Set([text, text.replace(/\n{2,}/g, '\n'), text.replace(/\n+/g, ' ')])) {
    const rows = body.split('\n').length
    for (let size = 60; size >= 26; size -= 2) {
      const leading = Math.ceil(size * (size >= 46 ? 1.5 : 1.38))
      if (rows * leading > height) continue
      const lines = wrap(body, size, width, measure)
      if (lines.length * leading <= height) {
        return { lines, leading, size, reflowed: body !== text }
      }
    }
  }
  throw new Error('Letter exceeds printable area')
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
