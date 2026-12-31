export type Box = {
  left: number
  top: number
  width: number
  height: number
}

// In an iOS web view the keyboard can pan the entire canvas. DOM client
// rectangles already include that pan, while Three's viewport starts at (0, 0).
export function inCanvas(rect: Box, canvas: Box): Box {
  return {
    left: rect.left - canvas.left,
    top: rect.top - canvas.top,
    width: rect.width,
    height: rect.height,
  }
}

// iOS can report the provisional size of the web view before the first
// resize. Only hand off to WebGL once a matching layout has been painted.
export function firstFrame() {
  let previous: { phase: string; frame: number; sheet: Box; width: number; height: number } | undefined
  return (phase: string, frame: number, size: Pick<Box, 'width' | 'height'>, canvas: Box, rect: Box) => {
    const { width, height } = canvas
    if (
      !width ||
      !height ||
      !rect.width ||
      !rect.height ||
      Math.abs(width - size.width) > 1 ||
      Math.abs(height - size.height) > 1
    ) {
      previous = undefined
      return false
    }
    const sheet = inCanvas(rect, canvas)
    const last = previous
    previous = { phase, frame, sheet, width, height }
    return (
      !!last &&
      last.frame < frame &&
      last.phase === phase &&
      last.width === width &&
      last.height === height &&
      last.sheet.left === sheet.left &&
      last.sheet.top === sheet.top &&
      last.sheet.width === sheet.width &&
      last.sheet.height === sheet.height
    )
  }
}
