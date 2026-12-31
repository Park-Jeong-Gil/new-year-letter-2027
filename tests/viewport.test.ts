import assert from 'node:assert/strict'
import test from 'node:test'
import { firstFrame, inCanvas } from '../src/scene/layout.ts'
import { canScroll, fitEditor, lockPageScroll } from '../src/viewport.ts'
import { loadPaperArt } from '../src/scene/artwork.ts'

test('the paper waits for the slowest image decode and rejects damaged artwork', async (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'Image')
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'Image', original)
    else Reflect.deleteProperty(globalThis, 'Image')
  })
  let finish: () => void
  const last = new Promise<void>((resolve) => {
    finish = resolve
  })
  let damaged = false
  class TestImage {
    src = ''
    async decode() {
      if (this.src.endsWith('hanji.webp') && damaged) throw new Error('invalid hanji')
      if (this.src.endsWith('morning-glory.webp')) await last
    }
  }
  Object.defineProperty(globalThis, 'Image', { value: TestImage, configurable: true })
  let ready = false
  const paper = loadPaperArt().then((art) => {
    ready = true
    return art
  })
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(ready, false)
  finish!()
  const art = await paper
  assert.match(art.fibre.src, /hanji\.webp$/)
  assert.match(art.flowers.src, /morning-glory\.webp$/)
  assert.match(art.children.src, /new-year-print\.svg$/)
  damaged = true
  await assert.rejects(loadPaperArt(), /invalid hanji/)
})

test('a provisional viewport or an unpainted sheet cannot finish loading', () => {
  const painted = firstFrame()
  const canvas = { left: 0, top: 0, width: 402, height: 680 }
  const paper = { left: 16, top: 163, width: 370, height: 355 }
  assert.equal(painted('intro', 0, canvas, canvas, { ...paper, height: 0 }), false)
  assert.equal(painted('intro', 1, { width: 300, height: 150 }, canvas, paper), false)
  assert.equal(painted('intro', 2, canvas, canvas, paper), false)
  assert.equal(painted('intro', 2, canvas, canvas, paper), false)
  assert.equal(painted('intro', 3, canvas, canvas, { ...paper, top: 155 }), false)
  assert.equal(painted('intro', 4, canvas, canvas, paper), false)
  assert.equal(painted('intro', 5, canvas, canvas, paper), true)
})

test('a different initial view must render its own frame, even with reduced motion', () => {
  const painted = firstFrame()
  const canvas = { left: 0, top: 0, width: 390, height: 844 }
  const paper = { left: 16, top: 198, width: 358, height: 448 }
  assert.equal(painted('write', 1, canvas, canvas, paper), false)
  assert.equal(painted('read', 2, canvas, canvas, paper), false)
  assert.equal(painted('read', 3, canvas, { ...canvas, top: -80 }, { ...paper, top: 118 }), true)
})

test('iOS keyboard pan and elastic drag do not move text relative to the WebGL sheet', () => {
  const viewport = { width: 402, height: 680 }
  for (const [left, top] of [
    [0, -135],
    [0, -75],
    [0, 68],
    [-5.5, -34.66],
  ]) {
    const canvas = { ...viewport, left, top }
    for (const box of [
      { left: 16, top: 163, width: 370, height: 355 },
      { left: 47, top: 255, width: 309, height: 117 },
      { left: 184, top: 432, width: 172, height: 50 },
      { left: 179, top: 510, width: 207, height: 50 },
    ]) {
      const client = { ...box, left: box.left + left, top: box.top + top }
      assert.deepEqual(inCanvas(client, canvas), box)
    }
  }
})

test('long messages scroll within their bounds without pulling the page at either edge', () => {
  for (const delta of [-20, 20]) {
    assert.equal(canScroll(0, 356, 356, delta), false)
    assert.equal(canScroll(120, 140, 390, delta), true)
  }
  assert.equal(canScroll(-1, 140, 390, 20), false)
  assert.equal(canScroll(0, 140, 390, -20), true)
  assert.equal(canScroll(250, 140, 390, 20), true)
  assert.equal(canScroll(249.9, 140, 390, -20), false)
})

test('scene touches filter accidental activations and preserve native content gestures', (t) => {
  class Target extends EventTarget {
    selector = 'button'
    scrollTop = 0
    clientHeight = 100
    scrollHeight = 200
    matches(selectors: string) {
      return selectors.split(', ').includes(this.selector)
    }
    closest(selector: string) {
      return this.matches(selector) ? this : null
    }
  }
  const doc = new Target()
  const viewport = { scale: 1 }
  const pointer = { matches: true }
  const browser = { visualViewport: viewport, matchMedia: () => pointer }
  const globals = { window: browser, document: doc, Element: Target, HTMLElement: Target }
  for (const [name, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { value, configurable: true })
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, name, previous)
      else Reflect.deleteProperty(globalThis, name)
    })
  }
  const stop = lockPageScroll()
  function send(type: string, time: number, y = 100, fingers = 1) {
    const event = new Event(type, { cancelable: true })
    const touches = Array.from({ length: fingers }, () => ({ clientX: 50, clientY: y }))
    Object.defineProperties(event, { timeStamp: { value: time }, touches: { value: touches } })
    doc.dispatchEvent(event)
    return event.defaultPrevented
  }
  function tap(start: number, duration = 50, y = 100) {
    assert.equal(send('touchstart', start, y), false)
    return send('touchend', start + duration, y, 0)
  }
  assert.equal(tap(0), false)
  assert.equal(tap(110), true)
  assert.equal(tap(210, 50, 230), false)
  assert.equal(tap(1000, 900), true)
  send('touchstart', 2000)
  assert.equal(send('touchmove', 2040, 60), true)
  send('touchmove', 2090, 100)
  assert.equal(send('touchend', 2150, 100, 0), true)
  send('touchstart', 2400)
  send('touchstart', 2410, 100, 2)
  assert.equal(send('touchmove', 2440, 120, 2), true)
  assert.equal(send('touchend', 2450), true)
  assert.equal(send('touchend', 2470, 100, 0), true)
  send('touchstart', 2600)
  assert.equal(send('gesturestart', 2620), true)
  assert.equal(send('gesturechange', 2660), true)
  send('touchcancel', 2670, 100, 0)
  assert.equal(tap(2700), false)
  for (const selector of ['input', 'textarea', '.message', '.fortune-png', '.assist']) {
    doc.selector = selector
    assert.equal(tap(3000, 900), false, selector)
    assert.equal(tap(4000), false, selector)
    assert.equal(tap(4100), false, selector)
  }
  for (const selector of ['textarea', '.message', '.view', '.rack-slots', 'dialog']) {
    doc.selector = selector
    send('touchstart', 5000)
    assert.equal(send('touchmove', 5030, 125), true, selector)
    assert.equal(send('touchmove', 5060, 80), false, selector)
    send('touchcancel', 5080, 80, 0)
  }
  viewport.scale = 2
  assert.equal(send('gesturestart', 6000), false)
  viewport.scale = 1
  pointer.matches = false
  assert.equal(send('gesturestart', 6100), false)
  pointer.matches = true
  stop()
  assert.equal(send('gesturestart', 6200), false)
})

test('editor follows the keyboard through field changes, viewport panning, close and rotation', (t) => {
  const viewport = Object.assign(new EventTarget(), { height: 844, offsetTop: 0, scale: 1 })
  const browser = Object.assign(new EventTarget(), {
    visualViewport: viewport,
    matchMedia: () => ({ matches: true }),
  })
  let editing = false
  const doc = { activeElement: { matches: () => editing } }
  for (const [name, value] of Object.entries({ window: browser, document: doc })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { value, configurable: true })
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, name, previous)
      else Reflect.deleteProperty(globalThis, name)
    })
  }
  const layout = new Map<string, string>()
  const studio = Object.assign(new EventTarget(), {
    clientWidth: 390, clientHeight: 844,
    style: { setProperty: layout.set.bind(layout), removeProperty: layout.delete.bind(layout) },
    hasAttribute: layout.has.bind(layout), setAttribute: layout.set.bind(layout),
    removeAttribute: layout.delete.bind(layout),
  })
  const stop = fitEditor(studio as unknown as HTMLElement)
  assert.ok(stop)
  assert.equal(layout.size, 0)
  editing = true
  studio.dispatchEvent(new Event('focusin'))
  viewport.height = 390
  viewport.offsetTop = 45
  viewport.dispatchEvent(new Event('resize'))
  assert.equal(layout.has('data-keyboard'), true)
  assert.equal(layout.get('--editor-y'), '45px')
  assert.equal(layout.get('--editor-height'), '390px')
  editing = false
  viewport.offsetTop = 510
  viewport.dispatchEvent(new Event('scroll'))
  assert.equal(layout.get('--editor-y'), '454px')
  viewport.height = 844
  viewport.offsetTop = 0
  viewport.dispatchEvent(new Event('resize'))
  assert.equal(layout.size, 0)
  editing = true
  studio.clientHeight = viewport.height = 300
  browser.dispatchEvent(new Event('resize'))
  assert.equal(layout.get('--editor-height'), '300px')
  assert.equal(layout.get('--editor-y'), '0px')
  studio.clientWidth = 844
  studio.clientHeight = viewport.height = 390
  browser.dispatchEvent(new Event('resize'))
  assert.equal(layout.size, 0)
  stop()
  viewport.height = 150
  viewport.dispatchEvent(new Event('resize'))
  assert.equal(layout.size, 0)
})
