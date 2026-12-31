import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as T from 'three'
import type { Phase } from '../Composer'
import type { Letter } from '../letters'
import { footCenterX, makeBird } from './bird'
import { folded, hangLetter, makeDeck, makeEnvelope } from './props'
import { ease, release } from './shapes'
import { blossomKit, floweringBranch } from './blossom'
import { studioLight } from './finish'
import { makeLandscape } from './landscape'
import { deckZ, leftPostX, makeVeranda, railZ } from './veranda'
import { makeMasthead } from './lettering'
import { makeStationery } from './paper'
import type { PaperArt } from './artwork'
import { firstFrame } from './layout'
import { giftFlight, makeGifts } from './pouches'

export interface SceneProps {
  art: PaperArt
  fontsReady: boolean
  phase: Phase
  letter: Letter
  reduced: boolean
  onFail: () => void
  onReady: () => void
  onComplete: (phase: Phase) => void
}
const mix = T.MathUtils.lerp
const dropX = -0.77
const railBirdScale = 0.54
const aside = dropX - (leftPostX - footCenterX * railBirdScale)
const durations: Partial<Record<Phase, number>> = {
  intro: 1.86,
  sealing: 2.25,
  flying: 3.15,
  opening: 2.1,
  returning: 0.93,
  replay: 1.46,
  dispatch: 1.45,
  carrying: 4.45,
}
function makeWorld(art: PaperArt) {
  const kit = blossomKit()
  const bird = makeBird(kit.paper),
    envelope = makeEnvelope(art.fibre, kit.paper),
    deck = makeDeck(kit),
    branch = floweringBranch(kit, true)
  const land = makeLandscape(kit)
  const veranda = makeVeranda(kit, deck.root)
  const paper = makeStationery(art)
  const masthead = makeMasthead()
  const root = new T.Group()
  // Stitch the three silk motifs only for the sender's optional fortune scene.
  let gifts: ReturnType<typeof makeGifts> | undefined
  root.add(branch, bird.root, envelope.root, veranda.root, land.root, paper.root, masthead.root)
  for (const model of [bird.root, branch, envelope.root, land.root, veranda.root]) {
    model.traverse((child) => {
      if (!(child instanceof T.Mesh) || child.material.transparent) return
      // Replace the stencil of anything the envelope or bird occludes.
      // Otherwise the lacquer underneath shows through the reading veil.
      const m = child.material
      if (model === bird.root || (model === envelope.root && !m.stencilWrite)) {
        m.stencilWrite = true
        m.stencilRef = model === bird.root ? 1 : 0
        m.stencilZPass = T.ReplaceStencilOp
      }
      if (m.isShaderMaterial && model !== bird.root) return
      child.receiveShadow = true
      child.castShadow = model === bird.root || model === envelope.root
    })
  }
  const path = new T.CatmullRomCurve3([
    new T.Vector3(0.25, -0.05, 0),
    new T.Vector3(0.65, 0.47, 0.21),
    new T.Vector3(0.03, 0.89, 0.94),
    new T.Vector3(-0.48, 0.28, 1.65),
    new T.Vector3(dropX, -0.675, deckZ),
  ])
  return {
    bird,
    envelope,
    deck,
    veranda,
    branch,
    land,
    paper,
    root,
    path,
    masthead,
    get gifts() {
      return gifts
    },
    prepareGifts() {
      if (gifts) return
      gifts = makeGifts(deck.desk, kit.paper, deck.shadeAt)
      gifts.root.visible = false
      root.add(gifts.root)
    },
    grip: new T.Vector3(),
    destination: new T.Vector3(),
  }
}

function Diorama({ art, fontsReady, phase, letter, reduced, onReady, onFail, onComplete }: SceneProps) {
  const invalidate = useThree((s) => s.invalidate)
  const hasBody = Boolean(letter.body)
  const model = useMemo(() => makeWorld(art), [art])
  const { bird, envelope, deck, veranda, branch, root, grip, destination, path, land, paper, masthead } =
    model
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    const light = studioLight()
    scene.environment = light
    scene.environmentIntensity = 0.56
    invalidate()
    return () => {
      scene.environment = null
      light.dispose()
    }
  }, [scene, invalidate])
  useEffect(() => {
    // A frame on demand for layout changes, and a lower idle rate while writing.
    const redraw = () => invalidate()
    const observer = new ResizeObserver(redraw)
    document.querySelectorAll('.sheet,header,.page').forEach((el) => observer.observe(el))
    window.addEventListener('scroll', redraw, true)
    const viewport = window.visualViewport
    viewport?.addEventListener('resize', redraw)
    viewport?.addEventListener('scroll', redraw)
    // Let the last wingbeat, camera dampening and controls fade finish
    // together. After settling the reading view renders only on changes.
    const cadence =
      phase === 'read'
        ? 50
        : phase === 'write' || phase === 'perched' || phase === 'landed' || phase === 'choosing'
          ? 33
          : 16
    const timer = reduced || !fontsReady ? undefined : window.setInterval(redraw, cadence)
    const settle =
      phase === 'read'
        ? window.setTimeout(() => {
            window.clearInterval(timer)
            redraw()
          }, 1450)
        : undefined
    document.addEventListener('visibilitychange', redraw)
    window.addEventListener('pageshow', redraw)
    redraw()
    return () => {
      document.removeEventListener('visibilitychange', redraw)
      window.removeEventListener('pageshow', redraw)
      window.clearTimeout(settle)
      observer.disconnect()
      window.removeEventListener('scroll', redraw, true)
      viewport?.removeEventListener('resize', redraw)
      viewport?.removeEventListener('scroll', redraw)
      window.clearInterval(timer)
    }
  }, [invalidate, phase, reduced, letter.id, hasBody, fontsReady])
  const progress = useRef({
    phase,
    elapsed: 0,
    ready: false,
    openingFrame: firstFrame(),
    x: 0,
    y: 0,
    time: 0,
    previousCamera: new T.Vector3(),
    previousRotation: new T.Quaternion(),
    previousBird: new T.Vector3(),
    previousBirdRotation: new T.Quaternion(),
    previousScale: 1,
    previousEnvelopeScale: 1,
    previousEnvelopeRotation: new T.Quaternion(),
    previousBranch: new T.Vector3(),
    previousEnvelope: new T.Vector3(),
    fromRead: false,
    fromDesk: false,
  })
  const aim = useRef({ x: 0, y: 0 })
  useEffect(() => {
    const canvas = gl.domElement
    const pointer = (e: PointerEvent) => {
      aim.current.x = (e.clientX / window.innerWidth - 0.5) * 2
      aim.current.y = (e.clientY / window.innerHeight - 0.5) * 2
    }
    const reset = () => {
      aim.current.x = aim.current.y = 0
    }
    canvas.addEventListener('webglcontextlost', onFail)
    window.addEventListener('pointermove', pointer, { passive: true })
    window.addEventListener('blur', reset)
    return () => {
      canvas.removeEventListener('webglcontextlost', onFail)
      window.removeEventListener('pointermove', pointer)
      window.removeEventListener('blur', reset)
    }
  }, [gl, onFail])
  useEffect(() => () => release(root), [root])
  useEffect(() => {
    if (phase === 'dispatch' || phase === 'carrying' || phase === 'choosing') model.prepareGifts()
  }, [phase, model])
  useEffect(() => {
    if (!fontsReady || phase === 'intro' || phase === 'write' || phase === 'returning') return
    const signature = document.querySelector('#reading-paper .signature')
    if (!signature) return
    envelope.sign(letter.from, getComputedStyle(signature).fontFamily)
    invalidate()
  }, [envelope, letter.from, letter.id, phase, invalidate, fontsReady])

  useFrame(({ camera, size }, dt) => {
    const p = progress.current
    const canvas = gl.domElement.getBoundingClientRect()
    if (!canvas.width || !canvas.height || !size.width || !size.height) return
    if (p.phase !== phase) {
      p.previousCamera.copy(camera.position)
      p.previousRotation.copy(camera.quaternion)
      p.previousBird.copy(bird.root.position)
      p.previousScale = bird.root.scale.x
      p.previousBirdRotation.copy(bird.root.quaternion)
      p.previousEnvelopeScale = envelope.root.scale.x
      p.previousEnvelopeRotation.copy(envelope.root.quaternion)
      p.previousBranch.copy(branch.position)
      p.previousEnvelope.copy(envelope.root.position)
      p.fromRead = p.phase === 'read'
      p.fromDesk = p.phase === 'choosing'
      p.phase = phase
      p.elapsed = 0
    }
    const starting = phase === 'intro'
    const delta = p.ready ? Math.min(dt, 0.115) : 0
    p.elapsed += delta
    const rest = phase === 'read' ? 1 - ease(p.elapsed, 0.35, 1.36) : 1
    p.time += reduced ? 0 : delta * rest
    const time = p.time
    const duration = durations[phase]
    const u = reduced || !duration ? 1 : Math.min(1, p.elapsed / duration)
    const intro = starting ? u : 1
    const returning = phase === 'returning'
    const reset = returning ? ease(u, 0, 1) : 1
    const editing = starting || phase === 'write' || returning
    const sealing = phase === 'sealing' || phase === 'replay' || phase === 'dispatch'
    const reading = phase === 'opening' || phase === 'read'
    const seal = editing ? 0 : sealing ? u : 1
    const approach = ease(seal, 0.43, 0.99)
    const aspect = size.width / size.height
    const wide = 8.43 / Math.min(1, aspect * 1.13)
    const journey = phase === 'carrying' ? u : phase === 'choosing' ? 1 : 0
    const gift = journey > 0 ? giftFlight(journey, aspect, wide) : undefined
    const flight = gift?.flight ?? (phase === 'flying' ? u : phase === 'landed' || reading ? 1 : 0)
    const open = phase === 'opening' ? u : phase === 'read' ? 1 : 0
    const follow = ease(flight, 0.34, 1)
    const reveal = ease(open, 0.33, 1)
    const perch = approach * (1 - reveal)
    const slim = aspect < 1.03
    const present = ease(journey, 0.65, 1)
    const close = (4.04 - mix(0.34, 0.1, ease(aspect, 0.6, 1.1)) * present) / Math.min(1, aspect * 1.19)
    const response = 1 - Math.exp(-delta * 4.7)
    p.x = mix(p.x, reduced ? 0 : aim.current.x, response)
    p.y = mix(p.y, reduced ? 0 : aim.current.y, response)
    // Frame the ridges along the paper edge, leaving more sky on tall phones.
    const narrow = 1 - T.MathUtils.smoothstep(aspect, 0.53, 0.85)
    const portrait = T.MathUtils.smoothstep(size.height, 643, 760) * narrow
    const pitch = narrow * (1 - perch) * mix(0.178, 0.16, T.MathUtils.smoothstep(size.height, 780, 1000))
    const drift = (1 - follow + reveal) * 0.18
    const parallax = (p.x + 0.32 * Math.sin(time * 0.46)) * drift
    const elevation = (-p.y + 0.28 * Math.sin(time * 0.43)) * drift * 0.55
    const push = Math.sin(flight * Math.PI)
    const distance =
      mix(mix(8.6, wide, approach), deckZ + close, follow) +
      (1.63 + 1.48 * (1 - ease(aspect, 0.57, 1.0))) * push +
      reveal * (8.6 - deckZ - close)
    camera.position.set(
      parallax + 0.27 * Math.sin(flight * Math.PI * 2),
      1.05 * (follow - reveal) + elevation + (0.237 + 0.28 * portrait) * present,
      distance,
    )
    camera.lookAt(
      parallax * 0.22,
      0.28 * push * (1 - follow) -
        mix(0.707 - 0.39 * portrait, 0.312, present) * (follow - reveal) +
        elevation * 0.2 -
        pitch * 8.6,
      (follow - reveal) * deckZ,
    )
    if (returning) {
      camera.position.lerp(p.previousCamera, 1 - reset)
      camera.quaternion.slerp(p.previousRotation, 1 - reset)
    }
    // Move the bird and its branch together until its feet leave the wood.
    const compact = slim || (size.width < 960 && aspect < 1.4)
    const unit = (2 * 8.6 * Math.tan(Math.PI / 10)) / size.height
    const room = compact
      ? size.width * 0.3
      : (size.width - (document.getElementById('writing-paper')?.offsetWidth ?? 0)) / 2
    // The folded tail extends about 2.8 units behind the origin, the
    // beak 0.8 ahead. Fit the entire silhouette beside the sheet or title.
    const k = Math.min(compact ? 0.445 : 0.918, room * unit * 0.241)
    const originX = Math.max(-4.46, (room * 0.754 - size.width * 0.5) * unit)
    const originY = compact ? 1.91 + 0.139 * narrow - pitch * 8.6 : 0.24
    const birdScale = mix(k, 1, perch)
    const x0 = mix(originX, 0.25 + 0.25 * (1 - ease(flight, 0, 0.32)), perch)
    const y0 = mix(originY, -0.05, perch)
    const landStep = ease(flight, 0.79, 1)
    const unhook = ease(flight, 0.79, 0.9)
    const soaring = gift?.flying ?? 0
    const spread = Math.max(soaring, ease(flight, 0, 0.14)) - ease(flight, 0.68, 0.84)
    const airborne = Math.max(soaring, ease(flight, 0, 0.21)) - ease(flight, 0.53, 0.82)
    const angle = (flight * 11 + (gift?.wingbeats ?? 0) * 2) * Math.PI
    path.getPoint(ease(flight, 0.015, 0.806), bird.root.position)
    // Step off to the left as the loop slips free. Only the bird follows
    // this part of the trajectory, leaving the fold over the desk groove.
    const withdraw = aside * unhook
    bird.root.position.x += x0 - 0.25 - withdraw
    // Leave room for both wingtips on the head-on pass, then rejoin the
    // normal path before the cord comes loose above the desk.
    const headOn = ease(flight, 0.18, 0.34) * (1 - ease(flight, 0.5, 0.74))
    bird.root.position.x *= 1 - 0.9 * narrow * headOn
    bird.root.position.z -= (deckZ - railZ) * landStep
    bird.root.position.y += 0.348 * landStep + 0.51 * ease(flight, 0.45, 0.765) * (1 - landStep)
    bird.root.position.y +=
      y0 + 0.05 + 0.052 * airborne * Math.sin(angle - 0.9) + 0.262 * Math.sin(landStep * Math.PI)
    if (gift) {
      bird.root.position.x += gift.x
      bird.root.position.y += gift.y
      bird.root.position.z += gift.z
    }
    // The camera leaves the desk with the unfolding note. The courier
    // hops back to the branch in the same shot, behind the paper.
    const hop = Math.sin(reveal * Math.PI)
    bird.root.position.x += reveal * (0.25 - dropX + aside)
    bird.root.position.y += reveal * 0.278 + hop * (0.71 - 0.48 * narrow)
    bird.root.position.z -= reveal * railZ
    // Let the branch come into view before the bird folds its wings.
    branch.position.set(x0 - 7 * ease(flight, 0.24, 0.72) * (1 - ease(reveal, 0.08, 0.77)), y0, 0)
    // The perch arrives first. Feather the last wingbeat, then let the wood
    // and the bird dip together as the feet take the weight.
    const incoming = 1 - ease(intro, 0.115, 0.646)
    const braking = 1 - ease(intro, 0.438, 0.683)
    if (starting) {
      const wood = 1 - ease(intro, 0.06, 0.465)
      const bend = 0.056 * k * Math.sin(Math.PI * ease(intro, 0.61, 0.814))
      branch.position.x -= wood * k * 4.25
      branch.position.y -= wood * k * 0.74 + bend
      bird.root.position.x -= incoming * k * 4.64
      bird.root.position.y += k * (1.43 * incoming + 0.24 * Math.sin(Math.PI * incoming)) - bend
      bird.root.position.z -= incoming * 0.51
    }
    if (returning) {
      bird.root.position.lerp(p.previousBird, 1 - reset)
      bird.root.position.y += 0.57 * Math.sin(reset * Math.PI)
      branch.position.lerp(p.previousBranch, 1 - reset)
    }
    const currentSize = mix(
      p.previousScale,
      birdScale * mix(1, railBirdScale, landStep * (1 - reveal)),
      reset,
    )
    bird.root.scale.setScalar(currentSize * (gift?.scale ?? 1))
    branch.scale.setScalar(returning ? currentSize : birdScale)
    bird.root.rotation.set(
      -0.12 * airborne - 0.105 * braking,
      -0.055 - 0.105 * perch - 1.53 * ease(flight, 0.11, 0.42) + 1.69 * ease(flight, 0.5, 0.78),
      -0.33 * airborne + 0.1 * Math.sin(flight * Math.PI * 2) * airborne - 0.27 * incoming,
    )
    if (returning) bird.root.quaternion.slerp(p.previousBirdRotation, 1 - reset)
    bird.pose(
      time,
      0.86 * braking +
        spread +
        0.39 * Math.sin(landStep * Math.PI) +
        0.74 * hop +
        0.71 * Math.sin(Math.PI * reset),
      Math.sin(angle + (reset + reveal) * 4 * Math.PI + Math.min(0, intro - 0.68) * 10 * Math.PI) *
        0.82 +
        0.23,
      airborne + 0.78 * (1 - ease(intro, 0.4, 0.592)),
      // Leave the long central pair slightly raised above the snowy rail.
      ease(flight, 0.57, 0.73) * mix(1, 0.25 * (1 - reveal), landStep),
    )
    const leavingDesk = returning && p.fromDesk ? 1 - reset : 0
    land.pose(
      aspect,
      size.height,
      time,
      follow * (1 - reveal) + leavingDesk,
      perch + leavingDesk,
      camera,
      pitch,
      intro,
    )
    const landing = ease(flight, 0.46, 0.8) * (1 - reveal) + leavingDesk
    veranda.pose(camera, aspect, landing)
    if (starting) veranda.root.position.y -= 1.11 * (1 - ease(intro, 0.17, 0.586))
    // Keep the desk in the near foreground, below the rail in the wide shot.
    // It enters frame as the camera follows the courier down to the veranda.
    const deskView = ease(flight, 0.38, 0.735) * (1 - ease(reveal, 0.64, 1)) + leavingDesk
    deck.desk.visible = deskView > 0
    deck.desk.position.z = 3.35 * (1 - deskView)

    bird.tip.getWorldPosition(grip)
    const swing =
      (0.032 * Math.sin(time * 2.5) + (0.098 + 0.096 * headOn) * airborne * Math.sin(angle * 0.5)) *
      (1 - unhook)
    const settle = ease(reveal, 0.58, 0.96)
    const clearance = envelope.pose(
      sealing ? 1 - approach : unhook,
      sealing ? 1 - ease(seal, 0.53, 0.81) : open,
      settle,
    )
    hangLetter(envelope.root, grip, swing * approach, (1 - headOn) * approach, unhook)
    if (unhook > 0) {
      // Once released, the envelope stays on the moving deck as the note lifts out.
      deck.restingPoint(destination, clearance.height, clearance.slide)
      envelope.root.position.x += withdraw
      envelope.root.position.lerp(destination, unhook)
    }
    if (sealing) {
      const scale = Math.min(1, aspect * 1.21)
      const dock = ease(u, 0.63, 1)
      envelope.root.position.lerp(
        destination.set(0, -1.05 - 1.95 * (1 - ease(u, 0.025, 0.32)), 2.7),
        1 - dock,
      )
      envelope.root.scale.setScalar(mix(scale, folded.scale, dock))
    }
    if (returning) {
      envelope.root.position.lerp(p.previousEnvelope, 1 - reset)
      envelope.root.quaternion.slerp(p.previousEnvelopeRotation, 1 - reset)
      envelope.root.scale.setScalar(p.previousEnvelopeScale * (1 - reset))
    }
    envelope.root.visible =
      (seal > 0 && settle < 1 && (!gift || gift.outbound)) || (returning && !p.fromRead && !p.fromDesk)
    deck.contact(gift ? 0 : unhook * (1 - settle))
    model.gifts?.pose(
      camera,
      grip,
      swing,
      leavingDesk ? 1 : journey,
      leavingDesk ? 1 : unhook,
      delta,
      leavingDesk ? leavingDesk : 1,
    )
    const paperT = sealing ? 1 - ease(seal, 0, 0.61) : reading ? ease(open, 0.32, 1) : editing ? 1 : 0
    const morph = returning && p.fromRead
    const hide = returning && !morph ? 1 - ease(u, 0.17, 0.99) : 0
    // Use the same live origin for every layer, even when the device pans
    // without resizing the layout viewport or the canvas.
    paper.pose(
      camera,
      canvas,
      envelope.root,
      paperT,
      reading || phase === 'replay' || (phase === 'dispatch' && p.fromRead),
      hide,
      starting || phase === 'write' || phase === 'read',
      morph ? reset : 1,
      intro,
    )
    const titleAmount =
      starting || phase === 'write'
        ? 1
        : phase === 'sealing'
          ? 1 - ease(u, 0, 0.18)
          : phase === 'returning'
            ? ease(u, 0.45, 1)
            : 0
    masthead.pose(camera, canvas, titleAmount, p.x, intro)
    if (!p.ready) {
      // Warm up WebGL during the downloads, then measure with the final type.
      if (!fontsReady) return
      // useFrame runs before Three draws. Keep the stamp in place until
      // the renderer has finished a frame at the current sheet dimensions.
      const sheet = document.getElementById(phase === 'read' ? 'reading-paper' : 'writing-paper')
      if (
        !sheet ||
        !p.openingFrame(phase, gl.info.render.frame, size, canvas, sheet.getBoundingClientRect())
      ) {
        invalidate()
        return
      }
      p.ready = true
      onReady()
    }
    if (duration && u === 1) onComplete(phase)
  })

  return (
    <>
      <hemisphereLight args={['#fff6e6', '#c39d85', 1.04]} />
      <directionalLight
        position={[3.8, 6, 3.19]}
        color="#ffead0"
        intensity={2.03}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-4.3}
        shadow-camera-right={4.3}
        shadow-camera-bottom={-4}
        shadow-camera-top={4}
        shadow-camera-near={0.5}
        shadow-camera-far={16}
        shadow-bias={-0.00044}
        shadow-normalBias={0.012}
      />
      <directionalLight position={[-3, 2, 4]} color="#c8dfff" intensity={0.82} />
      <directionalLight position={[2, 3, -4]} color="#ffcb7e" intensity={3.25} />
      <primitive object={root} dispose={null} />
    </>
  )
}

export default function Scene(props: SceneProps) {
  return (
    <Canvas
      frameloop="demand"
      shadows="soft"
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 8.6], fov: 36, far: 120, near: 0.32 }}
      gl={{ antialias: true, alpha: false, stencil: true }}
    >
      <Diorama {...props} />
    </Canvas>
  )
}
