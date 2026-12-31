// Allow a vertical drag only when a scrollable part of the page can consume
// it. Some in-app web views still bounce their root scroll view at the edge.
export function canScroll(top: number, height: number, content: number, fingerDelta: number) {
  if (content <= height || !fingerDelta) return false
  return fingerDelta > 0 ? top > 0.5 : top + height < content - 0.5
}

type Tap = { x: number; y: number; time: number }

export function lockPageScroll() {
  const touch = window.matchMedia('(any-pointer: coarse)')
  let last: Touch | undefined
  let multi = false
  let dragged = false
  let press: Tap | undefined
  let previousTap: Tap | undefined
  const zoomed = () => (window.visualViewport?.scale ?? 1) > 1

  function start(event: TouchEvent) {
    multi = event.touches.length > 1
    last = multi ? undefined : event.touches[0]
    const target = event.target
    // Track only controls. Never delay the first click or intercept the
    // browser's text handles, clipboard menu or image-saving gesture.
    // The suggestion and tone controls support deliberate rapid taps.
    const control =
      target instanceof Element && !target.closest('.assist') &&
      (target.closest('button') || target.matches('dialog'))
    dragged = false
    press = last && control ? { x: last.clientX, y: last.clientY, time: event.timeStamp } : undefined
    if (!press) previousTap = undefined
  }
  // Some iOS web views send gesture events even with touch-action set.
  // Leave an already magnified viewport free to pan and return to scale 1.
  function gesture(event: Event) {
    if (!touch.matches || zoomed()) return
    if (last) multi = true
    if (event.cancelable) event.preventDefault()
  }
  function move(event: TouchEvent) {
    if (multi || event.touches.length > 1) {
      multi = true
      if (!zoomed() && event.cancelable) event.preventDefault()
      return
    }
    const previous = last
    last = event.touches[0]
    if (!last || !previous || zoomed()) return
    if (press && Math.hypot(press.x - last.clientX, press.y - last.clientY) > 12) dragged = true
    if (!event.cancelable) return
    const dy = last.clientY - previous.clientY
    if (Math.abs(dy) <= Math.abs(last.clientX - previous.clientX)) return
    for (const el of event.composedPath()) {
      if (!(el instanceof HTMLElement)) continue
      if (!el.matches('textarea, .message, .view, .rack-slots, dialog')) continue
      if (canScroll(el.scrollTop, el.clientHeight, el.scrollHeight, dy)) return
    }
    event.preventDefault()
  }
  function end(event: TouchEvent) {
    if (event.type === 'touchcancel' || zoomed()) {
      previousTap = undefined
    } else if (multi) {
      if (event.cancelable) event.preventDefault()
    } else if (press) {
      // A second tap can land on a different button after a scene change.
      const repeat =
        previousTap && press.time - previousTap.time < 300 &&
        Math.hypot(press.x - previousTap.x, press.y - previousTap.y) < 24
      if (repeat || dragged || event.timeStamp - press.time > 600) {
        if (event.cancelable) event.preventDefault()
      } else {
        previousTap = { ...press, time: event.timeStamp }
      }
    }
    press = undefined
    last = undefined
    if (!event.touches.length) multi = false
  }
  const passive = { capture: true, passive: true }
  const active = { capture: true, passive: false }
  document.addEventListener('touchstart', start, passive)
  document.addEventListener('touchmove', move, active)
  document.addEventListener('touchend', end, active)
  document.addEventListener('touchcancel', end, passive)
  document.addEventListener('gesturestart', gesture, active)
  document.addEventListener('gesturechange', gesture, active)
  return () => {
    document.removeEventListener('touchstart', start, passive)
    document.removeEventListener('touchmove', move, active)
    document.removeEventListener('touchend', end, active)
    document.removeEventListener('touchcancel', end, passive)
    document.removeEventListener('gesturestart', gesture, active)
    document.removeEventListener('gesturechange', gesture, active)
  }
}

// Restrict just the editor to the visible portion of the canvas. Resizing
// the entire scene here would change the camera and the delivery animation.
export function fitEditor(studio: HTMLElement) {
  const viewport = window.visualViewport
  if (!viewport) return
  const touch = window.matchMedia('(any-pointer: coarse)')
  let fullWidth = studio.clientWidth
  let fullHeight = studio.clientHeight
  const clear = () => {
    studio.removeAttribute('data-keyboard')
    studio.style.removeProperty('--editor-y')
    studio.style.removeProperty('--editor-height')
  }
  const update = () => {
    const { height, offsetTop, scale } = viewport
    const editing = document.activeElement?.matches('#writing-paper input:not([type=checkbox]), #body')
    const active = editing || studio.hasAttribute('data-keyboard')
    // Some in-app browsers shrink the layout viewport with the keyboard.
    // Keep the pre-focus height in that case, but reset it on rotation.
    if (!active || fullWidth !== studio.clientWidth) {
      fullWidth = studio.clientWidth
      fullHeight = studio.clientHeight
    }
    const available = Math.max(0, studio.clientHeight - height)
    const covered = touch.matches ? Math.max(available, fullHeight - height) : available
    if (scale !== 1 || covered < 90 || !active) {
      clear()
      return
    }
    studio.setAttribute('data-keyboard', '')
    studio.style.setProperty('--editor-y', Math.max(0, Math.min(available, offsetTop)) + 'px')
    studio.style.setProperty('--editor-height', height + 'px')
  }
  viewport.addEventListener('resize', update)
  viewport.addEventListener('scroll', update)
  window.addEventListener('resize', update)
  studio.addEventListener('focusin', update)
  update()
  return () => {
    viewport.removeEventListener('resize', update)
    viewport.removeEventListener('scroll', update)
    window.removeEventListener('resize', update)
    studio.removeEventListener('focusin', update)
    clear()
  }
}
