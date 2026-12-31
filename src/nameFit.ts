import { longName } from './letters'

// Measure in the selected stationery font. A space, a syllable and a seal
// take very different amounts of room in each of the three hands.
let context: CanvasRenderingContext2D | null | undefined
function measure(field: HTMLElement, text: string) {
  context ??= document.createElement('canvas').getContext('2d')
  if (!context) return Array.from(text).length
  context.font = '400 100px ' + getComputedStyle(field).fontFamily
  return context.measureText(text).width / 100
}

function fit(field: HTMLElement, em: number, room: number) {
  const size = parseFloat(getComputedStyle(field).fontSize)
  if (em * size > room && em > 0) {
    field.style.fontSize = Math.max(16, Math.floor((4 * room) / em) / 4) + 'px'
  }
}

function observe(box: HTMLElement, update: () => void, reset: () => void) {
  let width = -1
  let height = -1
  const resize = () => {
    if (width === box.clientWidth && height === box.clientHeight) return
    reset()
    update()
    width = box.clientWidth
    height = box.clientHeight
  }
  resize()
  let frame = 0
  const observer = new ResizeObserver(() => {
    // Writing a new font size directly inside the observer can resize the
    // paper again while WebKit is still delivering this frame's callbacks.
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(resize)
  })
  observer.observe(box, { box: 'border-box' })
  window.addEventListener('resize', resize)
  return () => {
    observer.disconnect()
    cancelAnimationFrame(frame)
    window.removeEventListener('resize', resize)
    reset()
  }
}

function inputRoom(input: HTMLInputElement) {
  const css = getComputedStyle(input)
  // Leave space for the caret, including while composing Korean text.
  return input.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight) - 3
}

export function fitNameInputs(row: HTMLElement) {
  const editor = row.closest<HTMLElement>('.editor')!
  const form = row.closest('form')!
  const fields = [...row.querySelectorAll<HTMLInputElement>('.name-field > input')]
  const em = fields.map((field) => measure(field, field.value))
  const long = fields.map((field) => longName(field.value))
  const reset = () => {
    row.removeAttribute('data-layout')
    row.style.removeProperty('--sender-width')
    form.style.removeProperty('--rows')
    form.removeAttribute('data-compact')
    for (const field of fields) field.style.removeProperty('font-size')
  }
  return observe(editor, () => {
    const keyboard = editor.closest('[data-keyboard]')
    const tight = fields.some((field, i) => long[i] && em[i] * 16 > inputRoom(field))
    // In very short landscape keyboards, keep a single native, scrollable
    // input row so both actions and at least one body line stay within reach.
    if (tight && (!keyboard || editor.clientHeight >= 218)) {
      if (fields.length === 1) row.dataset.layout = 'solo'
      else {
        const needs = fields.map((field, i) => {
          const size = long[i] ? 16 : parseFloat(getComputedStyle(field).fontSize)
          return Math.max(72, Math.ceil(em[i] * size) + 13)
        })
        const spare = row.clientWidth - 14 - needs[0] - needs[1]
        if (spare >= 0) {
          row.dataset.layout = 'columns'
          row.style.setProperty('--sender-width', needs[0] + spare / 2 + 'px')
        } else {
          row.dataset.layout = Math.max(...needs) > row.clientWidth - 78 ? 'stack' : 'rows'
        }
      }
    }
    fields.forEach((field, i) => {
      if (long[i]) fit(field, em[i], inputRoom(field))
    })
    if (!keyboard) return
    // Budget complete lines after measuring the names, controls and validation
    // message. The textured 3D rules use this same textarea line height.
    const css = getComputedStyle(editor)
    const available = editor.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom)
    const excess = form.offsetHeight - available
    if (excess > 0) {
      const line = parseFloat(getComputedStyle(form.querySelector('textarea')!).lineHeight)
      const rows = Number(getComputedStyle(form).getPropertyValue('--rows'))
      form.style.setProperty('--rows', String(Math.max(1, rows - Math.ceil(excess / line))))
      if (form.offsetHeight > available) form.setAttribute('data-compact', '')
    }
  }, reset)
}

export function fitLetterNames(card: HTMLElement) {
  const fields = [...card.querySelectorAll<HTMLElement>('[data-long-name]')]
  const em = fields.map((field) => measure(field, field.textContent ?? ''))
  return observe(card, () => {
    const css = getComputedStyle(card)
    const room = card.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight)
    fields.forEach((field, i) => {
      const seal = field.querySelector<HTMLElement>('.seal')
      fit(field, em[i], room - (seal ? seal.offsetWidth + 10 : 2))
    })
  }, () => {
    for (const field of fields) field.style.removeProperty('font-size')
  })
}
