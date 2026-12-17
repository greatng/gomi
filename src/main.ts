import * as THREE from 'three'
import './style.css'

const paper = '#fff6dc'
const ink = '#243749'

function drawCalendar() {
  const canvas = document.querySelector<HTMLCanvasElement>('#calendar')!
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = paper
  ctx.fillRect(4, 19, 412, 346)
  ctx.strokeStyle = ink
  ctx.lineWidth = 5
  ctx.strokeRect(4, 19, 412, 346)
  ctx.fillStyle = '#326442'
  ctx.fillRect(7, 22, 406, 67)
  ctx.fillStyle = paper
  ctx.font = '38px DotGothic, sans-serif'
  ctx.fillText('資源回収', 25, 67)
  ctx.font = 'bold 16px system-ui'
  ctx.fillText('COLLECTION DAY', 241, 63)
  ctx.fillStyle = '#89988b'
  for (const x of [84, 329]) {
    ctx.fillRect(x, 2, 13, 33)
    ctx.strokeRect(x, 2, 13, 33)
  }
  ctx.fillStyle = '#ad422c'
  ctx.font = '82px DotGothic, sans-serif'
  ctx.fillText('火曜日', 25, 195)
  ctx.font = 'bold 28px system-ui'
  ctx.fillText('TUESDAY', 27, 236)
  ctx.strokeStyle = '#a5a990'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(27, 256)
  ctx.lineTo(390, 256)
  ctx.stroke()
  ctx.fillStyle = '#326442'
  ctx.font = '32px DotGothic, sans-serif'
  ctx.fillText('ペットボトル', 26, 307)
  ctx.font = 'bold 17px system-ui'
  ctx.fillText('PET BOTTLES', 28, 337)
  ctx.strokeStyle = '#326442'
  ctx.lineWidth = 5
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(345, 277)
  ctx.lineTo(361, 277)
  ctx.lineTo(361, 292)
  ctx.lineTo(369, 306)
  ctx.lineTo(369, 336)
  ctx.lineTo(337, 336)
  ctx.lineTo(337, 306)
  ctx.lineTo(345, 292)
  ctx.closePath()
  ctx.stroke()
}

drawCalendar()
void document.fonts.load('38px DotGothic', '火曜日資源回収ペットボトル').then(drawCalendar)

function teaLabel() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#326442'
  ctx.fillRect(0, 0, 1024, 512)
  for (let x = 0; x < 1024; x += 256) {
    ctx.fillStyle = '#5a8255'
    ctx.beginPath()
    ctx.moveTo(x, 411)
    ctx.quadraticCurveTo(x + 112, 329, x + 256, 387)
    ctx.lineTo(x + 256, 512)
    ctx.lineTo(x, 512)
    ctx.fill()
    ctx.fillStyle = '#89a86c'
    ctx.beginPath()
    ctx.moveTo(x, 468)
    ctx.quadraticCurveTo(x + 130, 375, x + 256, 448)
    ctx.lineTo(x + 256, 512)
    ctx.lineTo(x, 512)
    ctx.fill()
    ctx.fillStyle = '#fff1c6'
    ctx.font = '96px DotGothic, sans-serif'
    ctx.fillText('緑', x + 93, 169)
    ctx.fillText('茶', x + 93, 275)
    ctx.font = 'bold 19px system-ui'
    ctx.fillText('GREEN TEA', x + 96, 316)
    ctx.font = '15px system-ui'
    ctx.fillText('500 mL', x + 111, 340)
    ctx.fillStyle = '#b4ce83'
    ctx.beginPath()
    ctx.moveTo(x + 31, 357)
    ctx.quadraticCurveTo(x + 13, 265, x + 76, 236)
    ctx.quadraticCurveTo(x + 84, 309, x + 31, 357)
    ctx.fill()
    ctx.strokeStyle = '#e2e7a4'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(x + 23, 391)
    ctx.quadraticCurveTo(x + 42, 323, x + 62, 269)
    ctx.stroke()
  }
  for (const y of [13, 29, 476, 492]) {
    ctx.fillStyle = y === 29 || y === 476 ? '#abc48a' : '#f2dda5'
    ctx.fillRect(0, y, 1024, 4)
  }
  return canvas
}

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.outputColorSpace = THREE.SRGBColorSpace
const scene = new THREE.Scene()
const camera = new THREE.OrthographicCamera(-3, 3, 3, -3, 0.1, 40)
camera.position.set(0, 4.1, 12)
camera.lookAt(0, 1.8, 0)

const gradient = new THREE.DataTexture(new Uint8Array([111, 184, 255]), 3, 1, THREE.RedFormat)
gradient.minFilter = gradient.magFilter = THREE.NearestFilter
gradient.needsUpdate = true
const toon = (color: string) => new THREE.MeshToonMaterial({ color, gradientMap: gradient })
scene.add(new THREE.HemisphereLight('#fff3cc', '#59717a', 2.0))
const sun = new THREE.DirectionalLight('#fff3d1', 2.3)
sun.position.set(-4, 7, 3)
scene.add(sun)

const bottle = new THREE.Group()
bottle.rotation.set(0.045, -1.02, -0.15)
bottle.position.set(-.28, -.26, 0)
scene.add(bottle)

function turned(profile: [number, number][], material: THREE.Material) {
  const geometry = new THREE.LatheGeometry(profile.map(([radius, height]) => new THREE.Vector2(radius, height)), 72)
  const mesh = new THREE.Mesh(geometry, material)
  bottle.add(mesh)
  return mesh
}

const plastic = toon('#9cbbb0')
const tea = toon('#b47032')
const pale = toon('#ded3a4')
const dark = toon('#526e66')
turned([[0, .04], [.45, .04], [.57, .11], [.62, .22], [.63, .42], [.59, .48], [.63, .56], [.63, .72], [.59, .79], [.63, .85], [.63, 2.56], [.60, 2.75], [.57, 2.82], [.59, 2.87], [.54, 2.95], [.51, 2.99], [.53, 3.04], [.47, 3.12], [.39, 3.2], [.34, 3.25], [.29, 3.31], [.27, 3.41], [.28, 3.62], [0, 3.62]], plastic)
const liquid = turned([[0, .14], [.44, .14], [.594, .18], [.630, .25], [.641, .41], [.60, .48], [.636, .56], [.637, .72], [.60, .79], [.639, .85], [.639, 1.52], [0, 1.52]], tea)
turned([[0, .07], [.47, .07], [.57, .12], [.6, .2]], dark)

const texture = new THREE.CanvasTexture(teaLabel())
texture.colorSpace = THREE.SRGBColorSpace
texture.anisotropy = renderer.capabilities.getMaxAnisotropy()
void document.fonts.load('96px DotGothic', '緑茶').then(() => {
  texture.image = teaLabel()
  texture.needsUpdate = true
  render()
})
const sleeve = turned([[.644, 1.08], [.649, 1.13], [.649, 2.47], [.644, 2.52]], new THREE.MeshToonMaterial({ map: texture, gradientMap: gradient }))
turned([[.26, 3.44], [.333, 3.44], [.339, 3.51], [.275, 3.54]], pale)
const capTop = turned([[.27, 3.56], [.338, 3.56], [.357, 3.61], [.357, 3.9], [.325, 3.95], [.285, 3.965], [0, 3.965]], pale)
const cap = new THREE.Group()
bottle.add(cap)
cap.add(capTop)
const ribGeometry = new THREE.BoxGeometry(.025, .23, .045)
const capRib = toon('#b7ad83')
for (let index = 0; index < 36; index++) {
  const angle = index * Math.PI / 18
  const rib = new THREE.Mesh(ribGeometry, capRib)
  rib.position.set(Math.sin(angle) * .347, 3.755, Math.cos(angle) * .347)
  rib.rotation.y = angle
  cap.add(rib)
}

const shine = new THREE.MeshBasicMaterial({ color: '#fff5ca', opacity: .52, transparent: true })
for (const [height, length, radius] of [[2.66, .20, .60], [3.11, .22, .39], [.68, .52, .62]]) {
  const stroke = new THREE.Mesh(new THREE.PlaneGeometry(.065, length), shine)
  stroke.position.set(-radius * .42, height, radius * .93)
  stroke.rotation.set(height > 2.9 ? -.39 : 0, -.46, -.1)
  bottle.add(stroke)
}

const shadowCanvas = document.createElement('canvas')
shadowCanvas.width = shadowCanvas.height = 128
const shadowContext = shadowCanvas.getContext('2d')!
const shadowGradient = shadowContext.createRadialGradient(64, 64, 1, 64, 64, 63)
shadowGradient.addColorStop(0, '#2437499c')
shadowGradient.addColorStop(1, '#24374900')
shadowContext.fillStyle = shadowGradient
shadowContext.fillRect(0, 0, 128, 128)
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 1.7), new THREE.MeshBasicMaterial({
  map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false
}))
shadow.rotation.x = -Math.PI / 2
shadow.position.set(-.14, -.34, 0)
scene.add(shadow)

function render() {
  const { clientWidth: width, clientHeight: height } = canvas
  if (!width || !height) return
  const aspect = width / height
  const halfHeight = Math.max(2.78, 2.36 / aspect)
  camera.left = -halfHeight * aspect
  camera.right = halfHeight * aspect
  camera.top = halfHeight
  camera.bottom = -halfHeight
  camera.updateProjectionMatrix()
  renderer.setSize(width, height, false)
  renderer.render(scene, camera)
  positionControls()
}



type Piece = 'cap' | 'label' | 'bottle'
type Destination = 'pet' | 'plastic' | 'drain'
type PartStatus = 'attached' | 'loose' | 'sorted'
const control = (id: string) => document.querySelector<HTMLButtonElement>(id)!
const controls = {
  cap: control('#cap-control'),
  label: control('#label-control'),
  bottle: control('#bottle-control'),
}
const targets = {
  pet: control('#pet-target'),
  plastic: control('#plastic-target'),
  drain: control('#drain-target'),
}
const feedback = document.querySelector<HTMLParagraphElement>('#feedback')!
const stamp = document.querySelector<HTMLElement>('#completion-stamp')!
const replay = control('#replay')
const sceneRoot = document.querySelector('main')!
const stationDrain = document.querySelector<HTMLElement>('.station .drain')!
const stream = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
stream.classList.add('liquid-stream')
stream.setAttribute('aria-hidden', 'true')
const streamPath = document.createElementNS('http://www.w3.org/2000/svg', 'path')
stream.append(streamPath)
sceneRoot.append(stream)
const initialRotation = bottle.rotation.z
const initialPosition = bottle.position.clone()
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const localSide = new THREE.Vector3(1, 0, 0).applyQuaternion(bottle.quaternion.clone().invert())
let parts: Record<'cap' | 'label', PartStatus> = { cap: 'attached', label: 'attached' }
let selected: Piece | null = null
let bottleStatus: 'full' | 'empty' | 'rinsed' | 'sorted' = 'full'
let busy = false
let audio: AudioContext | undefined

function screenPoint(object: THREE.Object3D, y: number) {
  const canvasRect = canvas.getBoundingClientRect()
  const rootRect = sceneRoot.getBoundingClientRect()
  const projected = object.localToWorld(new THREE.Vector3(0, y, .24)).project(camera)
  const x = canvasRect.x - rootRect.x + (projected.x + 1) * canvasRect.width / 2
  const screenY = canvasRect.y - rootRect.y + (1 - projected.y) * canvasRect.height / 2
  return { x, y: screenY }
}

function placeControl(element: HTMLButtonElement, object: THREE.Object3D, y: number) {
  const point = screenPoint(object, y)
  element.style.left = point.x + 'px'
  element.style.top = point.y + 'px'
}

function positionControls() {
  placeControl(controls.cap, cap, 3.76)
  placeControl(controls.label, sleeve, 1.91)
  placeControl(controls.bottle, bottle, parts.label === 'attached' ? .65 : 1.55)
}

function tell(message: string, tone = 'normal') {
  feedback.textContent = message
  feedback.dataset.tone = tone
}

function updateControls() {
  controls.cap.hidden = parts.cap === 'sorted'
  controls.label.hidden = parts.label === 'sorted'
  controls.bottle.hidden = bottleStatus === 'sorted'
  controls.cap.setAttribute('aria-label', parts.cap === 'attached' ? 'Twist off the cap' : 'Select the removed cap')
  controls.label.setAttribute('aria-label', parts.label === 'attached' ? 'Peel off the label' : 'Select the removed label')
  for (const piece of ['cap', 'label', 'bottle'] as const) {
    controls[piece].setAttribute('aria-pressed', String(piece === selected))
  }
  controls.cap.dataset.loose = String(parts.cap === 'loose')
  controls.label.dataset.loose = String(parts.label === 'loose')
  const destination = selected === 'bottle' ? (bottleStatus === 'rinsed' ? 'pet' : 'drain') : selected ? 'plastic' : null
  for (const target of ['pet', 'plastic', 'drain'] as const) {
    targets[target].classList.toggle('suggested', destination === target)
  }
  stationDrain.classList.toggle('suggested', destination === 'drain')
}

function sound(kind: 'click' | 'peel' | 'water' | 'drop' | 'done') {
  const Context = window.AudioContext
  if (!Context) return
  audio ??= new Context()
  if (audio.state === 'suspended') void audio.resume().catch(() => {})
  const context = audio
  const now = context.currentTime
  if (kind === 'peel' || kind === 'water') {
    const duration = kind === 'water' ? .55 : .18
    const buffer = context.createBuffer(1, Math.floor(context.sampleRate * duration), context.sampleRate)
    const samples = buffer.getChannelData(0)
    for (let index = 0; index < samples.length; index++) {
      samples[index] = (Math.random() * 2 - 1) * Math.sin(Math.PI * index / samples.length)
    }
    const source = context.createBufferSource()
    source.buffer = buffer
    const filter = context.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = kind === 'water' ? 1150 : 2100
    const gain = context.createGain()
    gain.gain.value = .18
    source.connect(filter).connect(gain).connect(context.destination)
    source.start(now)
    return
  }
  const frequencies = kind === 'done' ? [523.25, 783.99] : kind === 'click' ? [450] : [190]
  frequencies.forEach((frequency, index) => {
    const start = now + index * .14
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = kind === 'click' ? 'triangle' : 'sine'
    oscillator.frequency.setValueAtTime(frequency, start)
    gain.gain.setValueAtTime(.0001, start)
    gain.gain.exponentialRampToValueAtTime(.19, start + .015)
    gain.gain.exponentialRampToValueAtTime(.0001, start + .19)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(start)
    oscillator.stop(start + .2)
  })
}

function animate(duration: number, frame: (progress: number) => void) {
  return new Promise<void>((resolve) => {
    if (reducedMotion.matches) {
      frame(1)
      render()
      resolve()
      return
    }
    const start = performance.now()
    const tick = (time: number) => {
      const progress = Math.min(1, (time - start) / duration)
      frame(progress)
      render()
      if (progress < 1) requestAnimationFrame(tick)
      else resolve()
    }
    requestAnimationFrame(tick)
  })
}

async function selectPiece(piece: Piece) {
  if (busy) return
  if (piece !== 'bottle' && parts[piece] === 'attached') {
    busy = true
    sound(piece === 'cap' ? 'click' : 'peel')
    await animate(300, (progress) => {
      const eased = 1 - (1 - progress) ** 3
      if (piece === 'cap') {
        cap.rotation.y = eased * 4.8
        cap.position.copy(localSide).multiplyScalar(-1.36 * eased)
        cap.position.y += .38 * Math.sin(progress * Math.PI) - .71 * eased
      } else {
        sleeve.position.copy(localSide).multiplyScalar(1.5 * eased)
        sleeve.scale.set(1 - .47 * eased, 1, 1 - .47 * eased)
        sleeve.rotation.y = eased * .85
      }
    })
    // Keep loose pieces on the bench when the bottle tilts or leaves.
    scene.attach(piece === 'cap' ? cap : sleeve)
    parts[piece] = 'loose'
    busy = false
  }
  selected = piece
  positionControls()
  updateControls()
  if (piece === 'cap') tell('Take the removed cap to Plastic Packaging.')
  if (piece === 'label') tell('Take the peeled label to Plastic Packaging.')
  if (piece === 'bottle') {
    if (parts.cap === 'attached') tell('Twist off the cap before pouring.')
    else if (bottleStatus === 'full') tell('Take the bottle to the drain to pour out the tea.')
    else if (bottleStatus === 'empty') tell('Use the drain again to rinse the empty bottle.')
    else if (parts.label === 'attached') tell('Peel off the label before recycling the bottle.')
    else tell('Take the rinsed bottle to PET Bottles.')
  }
}

function wrong(target: Destination, message: string) {
  tell(message, 'wrong')
  targets[target].animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], reducedMotion.matches ? 0 : 220)
}

function nextHint() {
  if (parts.cap === 'attached') return 'Twist off the cap before pouring.'
  if (bottleStatus === 'full') return 'Next, pour the tea out at the drain.'
  if (bottleStatus === 'empty') return 'Next, rinse the bottle at the drain.'
  if (parts.label === 'attached') return 'Peel off the label before recycling the bottle.'
  if (bottleStatus === 'rinsed') return 'The bottle is ready for PET Bottles.'
  return 'Take any pieces still on the bench to Plastic Packaging.'
}

function flyTo(piece: Piece, target: Destination) {
  const source = controls[piece].getBoundingClientRect()
  const end = targets[target].querySelector('.mouth')!.getBoundingClientRect()
  const root = sceneRoot.getBoundingClientRect()
  const token = document.createElement('span')
  token.className = 'flight ' + piece
  token.setAttribute('aria-hidden', 'true')
  token.style.left = source.x + source.width / 2 - root.x + 'px'
  token.style.top = source.y + source.height / 2 - root.y + 'px'
  sceneRoot.append(token)
  const x = end.x + end.width / 2 - source.x - source.width / 2
  const y = end.y + end.height / 2 - source.y - source.height / 2
  void token.animate([
    { transform: 'translate(-50%,-50%)' },
    { transform: `translate(calc(-50% + ${x / 2}px), calc(-50% + ${y / 2 - 24}px)) rotate(24deg)` },
    { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) rotate(62deg) scale(.15)`, opacity: 0 },
  ], { duration: reducedMotion.matches ? 0 : 430, easing: 'ease-in' }).finished.then(() => token.remove())
}

async function useDestination(target: Destination) {
  if (busy) return
  if (!selected) {
    tell('Tap a piece first, or drag it to a destination.')
    return
  }
  const piece = selected
  if (piece !== 'bottle') {
    if (target !== 'plastic') return wrong(target, 'The cap and label go in Plastic Packaging.')
    flyTo(piece, target)
    parts[piece] = 'sorted'
    const removed = piece === 'cap' ? cap : sleeve
    removed.visible = false
  } else if (target === 'drain') {
    if (parts.cap === 'attached') return wrong(target, 'Twist off the cap before using the drain.')
    if (bottleStatus === 'rinsed') return wrong(target, 'The bottle is already rinsed. Take it to PET Bottles after peeling off the label.')
    const pouring = bottleStatus === 'full'
    busy = true
    sound('water')
    stationDrain.dataset.water = pouring ? 'tea' : 'rinse'
    stream.dataset.water = stationDrain.dataset.water
    await animate(670, (progress) => {
      const tilt = Math.sin(Math.PI * progress)
      bottle.rotation.z = initialRotation - tilt * 1.62
      bottle.position.x = initialPosition.x - tilt * 1.35
      bottle.position.y = initialPosition.y + tilt * 1.62
      if (pouring) liquid.visible = progress < .48
      const opening = screenPoint(bottle, 3.61)
      const drain = stationDrain.getBoundingClientRect()
      const root = sceneRoot.getBoundingClientRect()
      const endX = drain.x + drain.width / 2 - root.x
      const endY = drain.y + drain.height / 2 - root.y
      streamPath.setAttribute('d', `M ${opening.x} ${opening.y} Q ${endX} ${opening.y + 12} ${endX} ${endY}`)
      stream.style.opacity = String(Math.max(0, (tilt - .66) * 3))
    })
    delete stationDrain.dataset.water
    delete stream.dataset.water
    busy = false
    bottleStatus = pouring ? 'empty' : 'rinsed'
    tell(pouring ? 'Tea poured out. Use the drain again to rinse.' : nextHint(), 'good')
    updateControls()
    return
  } else {
    if (target !== 'pet') return wrong(target, 'The bottle goes in PET Bottles after it is emptied and rinsed.')
    if (parts.cap === 'attached') return wrong(target, 'Twist off the cap before recycling the bottle.')
    if (bottleStatus === 'full') return wrong(target, 'Pour out the tea at the drain first.')
    if (bottleStatus === 'empty') return wrong(target, 'Rinse the empty bottle at the drain first.')
    if (parts.label === 'attached') return wrong(target, 'Peel off the label before recycling the bottle.')
    flyTo(piece, target)
    bottleStatus = 'sorted'
    bottle.visible = false
    shadow.visible = false
  }
  selected = null
  sound('drop')
  updateControls()
  render()
  if (bottleStatus === 'sorted' && parts.cap === 'sorted' && parts.label === 'sorted') {
    sound('done')
    stamp.hidden = false
    replay.hidden = false
    tell('Sorting complete!', 'good')
    if (document.activeElement instanceof HTMLButtonElement) replay.focus()
  } else {
    tell(nextHint(), 'good')
    const nextPiece = (['cap', 'label', 'bottle'] as const).find((candidate) => !controls[candidate].hidden)
    if (nextPiece && document.activeElement === targets[target]) controls[nextPiece].focus()
  }
}

for (const target of ['pet', 'plastic', 'drain'] as const) {
  targets[target].addEventListener('click', () => { void useDestination(target) })
}
stationDrain.addEventListener('click', () => { void useDestination('drain') })

let gesture: { piece: Piece, pointer: number, x: number, y: number, ghost?: HTMLElement } | undefined
let suppressClick = false

for (const piece of ['cap', 'label', 'bottle'] as const) {
  const button = controls[piece]
  button.addEventListener('click', () => {
    if (!suppressClick) void selectPiece(piece)
  })
  button.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || busy || gesture) return
    gesture = { piece, pointer: event.pointerId, x: event.clientX, y: event.clientY }
    button.setPointerCapture(event.pointerId)
  })
  button.addEventListener('pointermove', (event) => {
    if (!gesture || gesture.pointer !== event.pointerId) return
    if (!gesture.ghost && Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) < 8) return
    if (!gesture.ghost) {
      const ghost = document.createElement('span')
      ghost.className = 'flight drag-ghost ' + piece
      ghost.setAttribute('aria-hidden', 'true')
      sceneRoot.append(ghost)
      gesture.ghost = ghost
    }
    gesture.ghost.style.left = event.clientX + 'px'
    gesture.ghost.style.top = event.clientY + 'px'
  })
  button.addEventListener('pointercancel', () => {
    gesture?.ghost?.remove()
    gesture = undefined
  })
  button.addEventListener('pointerup', (event) => {
    if (!gesture || gesture.pointer !== event.pointerId) return
    const dragged = gesture.ghost
    gesture = undefined
    if (!dragged) return
    dragged.remove()
    suppressClick = true
    setTimeout(() => { suppressClick = false }, 0)
    const element = document.elementFromPoint(event.clientX, event.clientY)
    const target = element?.closest<HTMLButtonElement>('[data-target]')?.dataset.target as Destination | undefined
    const destination = target ?? (element?.closest('.station .drain') ? 'drain' : undefined)
    if (!destination) {
      tell('Drop the piece over a destination.')
      return
    }
    if (piece !== 'bottle' && parts[piece] === 'attached' && destination !== 'plastic') {
      wrong(destination, 'The cap and label go in Plastic Packaging.')
      return
    }
    void selectPiece(piece).then(() => useDestination(destination))
  })
}

replay.addEventListener('click', () => {
  parts = { cap: 'attached', label: 'attached' }
  bottleStatus = 'full'
  selected = null
  bottle.add(cap, sleeve)
  cap.scale.setScalar(1)
  cap.position.set(0, 0, 0)
  cap.rotation.set(0, 0, 0)
  sleeve.position.set(0, 0, 0)
  sleeve.rotation.set(0, 0, 0)
  sleeve.scale.set(1, 1, 1)
  for (const object of [cap, sleeve, liquid, shadow, bottle]) object.visible = true
  replay.hidden = true
  stamp.hidden = true
  updateControls()
  render()
  tell('Twist off the cap, then take the bottle to the drain.')
  controls.cap.focus()
})

new ResizeObserver(render).observe(canvas)
updateControls()
render()
