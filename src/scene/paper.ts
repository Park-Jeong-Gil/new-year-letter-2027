import * as T from 'three'
import { batch, block } from './inlay'
import { inlayMask } from './finish'
import { ease, part, satin } from './shapes'
import { inCanvas, type Box } from './layout'
import type { PaperArt } from './artwork'

// The bird uses bit 0. Bit 1 follows the whole sheet even as it passes
// through the depth of the translucent background during the unfold.
const sheetMask = 2

// Signed distance to an inked rectangle, in CSS pixels. A square outer cut
// and round inner cuts leave a little more pigment in the four corners.
function printedFace(fibre: T.Texture, flowers: T.Texture, children: T.Texture) {
  return new T.ShaderMaterial({
    uniforms: {
      fibre: { value: fibre },
      flowers: { value: flowers },
      children: { value: children },
      printBox: { value: new T.Vector4() },
      strength: { value: 0 },
      ink: { value: new T.Color() },
      tint: { value: new T.Color() },
      frame: { value: 0 },
      size: { value: new T.Vector2() },
    },
    vertexShader: `
      varying vec2 point;
      void main() {
        point = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec2 point;
      uniform vec2 size;
      uniform vec3 ink, tint;
      uniform int frame;
      uniform sampler2D fibre, flowers, children;
      uniform vec4 printBox;
      uniform float strength;
      float box(vec2 p, float r) {
        vec2 q = p + r;
        return length(max(q,0.)) + min(max(q.x,q.y),0.) - r;
      }
      void main() {
        // Match background-size: cover on a saved letter without stretching fibres.
        vec2 paperUV = .5+(point-.5)*size/max(size.x,size.y);
        vec4 grain = texture2D(fibre,paperUV);
        vec3 paper = mix(vec3(1.), grain.rgb, grain.a);
        float k = clamp(min(size.x,size.y)/425.,.72,1.3);
        vec2 p = (abs(point-.5)-.5) * size/k + 10.;
        float line = abs(box(p,0.))-.47;
        if (frame == 1) {
          float outer = max(box(p,1.),-box(p+2.4,11.));
          float inner = abs(box(p+6.3,9.))-.68;
          line = min(outer,inner);
        } else if (frame == 2) {
          // Fine inner rule with a stepped return at each corner.
          float key = max(box(p+4.,0.),min(p.x,p.y)+17.);
          line = min(line-.22,abs(key)-.43);
        }
        float feather = max(.36, fwidth(p.x)*.57);
        float coverage = 1.-smoothstep(-feather,feather,line+(.916-paper.r)*1.15);
        vec3 printed = mix(paper*tint,ink,.94*coverage);
        // Pigment follows the paper UVs across the hinge, including while closing.
        if (strength > 0.) {
          vec2 uv = (point-printBox.xy)/printBox.zw;
          // Evaluate derivatives across the print boundary, then soften the last pixel.
          vec4 mark = frame == 1 ? texture2D(children,uv) : texture2D(flowers,uv);
          vec2 inset = min(uv,1.-uv)*printBox.zw*size;
          float alpha = mark.a*strength*smoothstep(0.,1.4,min(inset.x,inset.y));
          printed *= mix(vec3(1.),mark.rgb,alpha);
        }
        gl_FragColor = vec4(printed,1.);
        #include <colorspace_fragment>
      }
    `,
  })
}

function hingedPaper(art: PaperArt) {
  const root = new T.Group()
  const edge = new T.MeshBasicMaterial({ color: '#b57056', toneMapped: false })
  const [fibre, flowers, children] = [art.fibre, art.flowers, art.children].map((image) => {
    const texture = new T.Texture(image)
    texture.colorSpace = T.SRGBColorSpace
    texture.anisotropy = 4
    texture.needsUpdate = true
    return texture
  })
  const paper = new T.MeshBasicMaterial({ map: fibre, toneMapped: false })
  const face = printedFace(fibre, flowers, children)
  for (const material of [face, edge, paper]) {
    material.stencilWrite = true
    material.stencilRef = sheetMask
    material.stencilZPass = T.ReplaceStencilOp
  }
  const halves = [-1, 1].map((side) => {
    const hinge = part(root, new T.Group())
    const leaf = part(hinge, new T.Group())
    block(leaf, edge, [0, 0.25 * side, -0.005], [1, 0.5, 0.005])
    block(leaf, paper, [0, 0.25 * side, -0.008], [0.995, 0.499, 0.0015])
    block(leaf, paper, [0, 0.25 * side, 0], [0.997, 0.5001, 0.006])
    // Both halves sample one uninterrupted frame across the fold.
    const panel = new T.PlaneGeometry(0.997, 0.5001)
    const uv = panel.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) + (side > 0 ? 1 : 0)) / 2)
    part(leaf, new T.Mesh(panel, face), [0, 0.25 * side, 0.00325])
    batch(leaf)
    return hinge
  })
  let previous: string | undefined
  const readingBox = new T.Vector4()
  function positionPrint(el: HTMLElement, box: T.Vector4) {
    const slot = el.querySelector<HTMLElement>('.impression')!
    const { offsetWidth: w, offsetHeight: h, offsetLeft: x, offsetTop: y } = slot
    const { offsetWidth: width, offsetHeight: height } = el
    if (!w || !h || !width || !height) return 0
    box.set(x / width, 1 - (y + h) / height, w / width, h / height)
    return Number(getComputedStyle(slot).opacity)
  }
  function fit(width: number, height: number, el: HTMLElement, rule: T.Color, toReading: number) {
    const tone = el.dataset.tone
    const { uniforms } = face
    if (tone !== previous) {
      // The browser's saved card and the moving 3D leaf use one palette.
      const css = getComputedStyle(el)
      uniforms.ink.value.setStyle(css.getPropertyValue('--press').trim())
      uniforms.tint.value.setStyle(css.getPropertyValue('--hanji').trim())
      uniforms.frame.value = tone === 'casual' ? 1 : tone === 'formal' ? 2 : 0
      rule.setStyle(css.getPropertyValue('--rule').trim())
      paper.color.copy(uniforms.tint.value)
      edge.color.copy(uniforms.ink.value)
      previous = tone
    }
    uniforms.size.value.set(width, height)
    uniforms.strength.value = 0
    if (tone === 'formal' || !width || !height) return
    const box = uniforms.printBox.value
    const opacity = positionPrint(el, box)
    uniforms.strength.value = opacity
    if (toReading > 0) {
      // While sealing and editing, the illustration follows the matching text layout.
      const card = document.querySelector<HTMLElement>('#reading-paper > .sheet')!
      const targetOpacity = positionPrint(card, readingBox)
      if (targetOpacity) box.lerp(readingBox, opacity ? toReading : 1)
      uniforms.strength.value = T.MathUtils.lerp(opacity, targetOpacity, toReading)
    }
  }
  return { root, top: halves[1], bottom: halves[0], fit }
}

// Map the browser's top-left text coordinates into the hinged paper's
// unit square, then project back to CSS pixels relative to the read card.
export function makeInkProjection() {
  const local = new T.Matrix4()
  const css = new T.Matrix4()
  return (
    camera: T.Camera,
    face: T.Object3D,
    rect: Box,
    w: number,
    h: number,
  ) => {
    local.makeScale(1 / rect.width, -1 / rect.height, 1).setPosition(-0.5, 0.5, 0)
    return css
      .makeScale(w / 2, -h / 2, -1)
      .setPosition(w / 2 - rect.left, h / 2 - rect.top, 0)
      .multiply(camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse)
      .multiply(face.matrixWorld)
      .multiply(local)
  }
}

function plaque(root: T.Group, primary: boolean) {
  const button = part(root, new T.Group())
  const face = primary ? satin('#174a45', 0.24, 0.28) : satin('#fff5dc')
  if (!primary) face.emissive.set('#6e6148')
  else face.emissive.set('#002a24')
  // The front is exactly on the measured plane. The native button draws
  // the one-pixel gold rim, independent of camera parallax and pixel ratio.
  block(button, face, [0, 0, -0.004], [1, 1, 0.008])
  return { button, face }
}

// A translucent layer just behind the sheet and title keeps the enamel
// visible, but softens the darkest strokes as the reader unfolds the letter.
function paperBackdrop() {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    stencilWrite: true,
    stencilFunc: T.EqualStencilFunc,
    stencilWriteMask: 0,
    uniforms: { strength: { value: 0 }, reading: { value: 0 } },
    vertexShader: `
      varying vec2 at;
      void main(){
        at=position.xy;
        gl_Position=vec4(at,0.704,1.);
      }
    `,
    fragmentShader: `
      varying vec2 at;
      uniform float strength;
      uniform float reading;
      void main(){
        float edge=smoothstep(.1,1.5,length(at*vec2(1.,.84)));
        vec3 veil = mix(vec3(.995,.937,.838), vec3(.80,.812,.773),edge);
        veil = mix(veil,vec3(.295,.362,.35),.74*reading);
        float opacity = mix(.21-.145*edge, .50+.047*edge,reading);
        gl_FragColor=vec4(veil,opacity*strength);
      }
    `,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  mesh.frustumCulled = false
  mesh.renderOrder = 6
  return mesh
}

export function makeStationery(art: PaperArt) {
  const sheet = hingedPaper(art)
  const projectInk = makeInkProjection()
  const root = new T.Group()
  const backdrop = paperBackdrop()
  root.add(sheet.root, backdrop)
  const buttons = [plaque(root, false), plaque(root, true)]
  const rule = new T.MeshBasicMaterial({ toneMapped: false })
  const lines = Array.from({ length: 5 }, () => block(root, rule, [0, 0, 0], [1, 1, 0.001]))
  const target = new T.Vector3(),
    dimensions = new T.Vector3()
  const point = new T.Vector3()
  const viewport = (camera: T.Camera, bounds: Box, w: number, h: number, d: number, inset = 0) => {
    const unit = (2 * d * Math.tan(Math.PI / 10)) / h
    target.set(
      (bounds.left + (bounds.width - w) / 2) * unit,
      ((h - bounds.height) / 2 - bounds.top) * unit,
      -d,
    )
    target.applyQuaternion(camera.quaternion).add(camera.position)
    dimensions.set((bounds.width - inset * 2) * unit, (bounds.height - inset * 2) * unit, 0.73)
  }
  // t runs from a sealed envelope (0) to the screen-aligned sheet (1).
  function pose(
    camera: T.Camera,
    canvas: Box,
    env: T.Group,
    t: number,
    reader: boolean,
    hide: number,
    settled: boolean,
    morph: number,
    intro: number,
  ) {
    const entrance = 1 - ease(intro, 0.345, 0.856)
    const sheetEl = document.getElementById(reader ? 'reading-paper' : 'writing-paper')
    root.visible = t > 0 && hide < 1 && !!sheetEl
    if (!root.visible || !sheetEl) return
    const { width: w, height: h } = canvas
    // As soon as the sheet is still, reveal its native text and the two
    // 3D button faces together. The controls remain inert until the handoff.
    if (intro < 1) sheetEl.toggleAttribute('data-arrived', entrance === 0)
    else if (!settled && sheetEl.hasAttribute('data-arrived')) sheetEl.removeAttribute('data-arrived')
    const r = inCanvas(sheetEl.getBoundingClientRect(), canvas)
    if (morph < 1) {
      const start = inCanvas(document.getElementById('reading-paper')!.getBoundingClientRect(), canvas)
      for (const key of ['left', 'top', 'width', 'height'] as const)
        r[key] = T.MathUtils.lerp(start[key], r[key], morph)
    }
    const leaf = reader ? sheetEl.querySelector<HTMLElement>('.sheet')! : sheetEl
    const ink = !settled && document.getElementById('fold-ink')
    const inkStrength = reader ? 1 : 1 - ease(t, 0.91, 1)
    sheet.fit(r.width, r.height, leaf, rule.color, !reader && ink ? inkStrength : 1 - morph)
    const out = ease(t, 0.23, 1)
    const open = ease(t, 0.39, 0.91)
    backdrop.material.uniforms.strength.value = ease(t, 0.54, 1) * (1 - hide) * (1 - entrance)
    backdrop.material.uniforms.reading.value = reader ? 1 : 1 - morph
    backdrop.material.stencilFuncMask = reader ? sheetMask | inlayMask : 0xff
    viewport(camera, r, w, h, 1.72)
    target.y -= hide * 1.37
    const note = sheet.root
    point.set(0, 0.315 + 0.798 * ease(t, 0.015, 0.33), 0.03 + 0.116 * ease(t, 0.26, 0.41))
    point.multiply(env.scale).applyQuaternion(env.quaternion).add(env.position)
    note.position.lerpVectors(point, target, out)
    note.quaternion.slerpQuaternions(env.quaternion, camera.quaternion, out)
    note.rotateY(0.24 * Math.sin(Math.PI * out))
    note.rotateX(-hide * 0.84 - 0.17 * Math.sin(morph * Math.PI))
    note.scale.set(1.175, 1.32, 0.58).multiply(env.scale).lerp(dimensions, out)
    // During the first reveal the sheet, rules and lacquer buttons travel
    // as a single object, pivoting around the center of the paper.
    root.position.set(0, 0, 0)
    root.quaternion.identity()
    if (entrance > 0) {
      const axis = point.set(1, 0, 0).applyQuaternion(camera.quaternion)
      root.quaternion.setFromAxisAngle(axis, -0.36 * entrance)
      root.position.copy(note.position).applyQuaternion(root.quaternion).negate().add(note.position)
      root.position.add(
        point.set(0, -1.04, -0.24).applyQuaternion(camera.quaternion).multiplyScalar(entrance),
      )
    }
    sheet.top.rotation.x = Math.PI * (1 - open)
    if (ink) {
      // The inside faces are hidden until the upper flap passes vertical.
      const opacity = ease(open, 0.5, 0.8) * inkStrength
      ink.style.opacity = String(opacity)
      if (opacity > 0) {
        const bounds = reader ? r : inCanvas(ink.getBoundingClientRect(), canvas)
        camera.updateMatrixWorld()
        note.updateWorldMatrix(true, true)
        ink.toggleAttribute('data-flat', open === 1)
        const top = ink.firstElementChild as HTMLElement
        const bottom = ink.lastElementChild as HTMLElement
        top.style.transform = `matrix3d(${projectInk(camera, sheet.top, bounds, w, h).elements})`
        if (open < 1)
          bottom.style.transform = `matrix3d(${projectInk(camera, sheet.bottom, bounds, w, h).elements})`
      }
    }
    const area = document.getElementById('body')
    if (settled && !reader && area) {
      const bounds = inCanvas(area.getBoundingClientRect(), canvas)
      const step = Number.parseFloat(getComputedStyle(area).lineHeight)
      for (const [i, line] of lines.entries()) {
        line.visible = (i + 1) * step <= bounds.height + 0.5
        if (!line.visible) continue
        const rect = new DOMRect(bounds.left, bounds.top + step * (i + 1) - 1, bounds.width, 1)
        viewport(camera, rect, w, h, 1.712)
        line.position.copy(target)
        line.quaternion.copy(camera.quaternion)
        line.scale.copy(dimensions)
        if (intro < 1) {
          line.scale.x *= ease(intro, 0.55 + i * 0.022, 0.767 + i * 0.022)
          line.position.x -= (dimensions.x - line.scale.x) * 0.5
        }
      }
    } else
      lines.forEach((line) => {
        line.visible = false
      })
    for (let i = 0; i < 2; i++) {
      const el = reader
        ? document.querySelector(i ? '.after .primary' : '.after .secondary')
        : document.getElementById(i ? 'send-letter' : 'preview-letter')
      const { button, face } = buttons[i]
      button.visible = settled && !!el && hide === 0 && entrance === 0
      if (!button.visible || !el) continue
      if (face.transparent !== intro < 1) {
        face.transparent = intro < 1
        face.needsUpdate = true
      }
      face.opacity = ease(intro, 0.856, 1)
      // Stop the textured face halfway under the CSS rim to hide subpixel seams.
      viewport(camera, inCanvas(el.getBoundingClientRect(), canvas), w, h, 1.701, 0.5)
      button.position.copy(target)
      button.quaternion.copy(camera.quaternion)
      button.scale.copy(dimensions)
    }
  }
  return { root, pose }
}
