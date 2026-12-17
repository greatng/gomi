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
turned([[0, .14], [.44, .14], [.594, .18], [.630, .25], [.641, .41], [.60, .48], [.636, .56], [.637, .72], [.60, .79], [.639, .85], [.639, 1.52], [0, 1.52]], tea)
turned([[0, .07], [.47, .07], [.57, .12], [.6, .2]], dark)

const texture = new THREE.CanvasTexture(teaLabel())
texture.colorSpace = THREE.SRGBColorSpace
texture.anisotropy = renderer.capabilities.getMaxAnisotropy()
void document.fonts.load('96px DotGothic', '緑茶').then(() => {
  texture.image = teaLabel()
  texture.needsUpdate = true
  render()
})
turned([[.644, 1.08], [.649, 1.13], [.649, 2.47], [.644, 2.52]], new THREE.MeshToonMaterial({ map: texture, gradientMap: gradient }))
turned([[.26, 3.44], [.333, 3.44], [.339, 3.51], [.275, 3.54]], pale)
turned([[.27, 3.56], [.338, 3.56], [.357, 3.61], [.357, 3.9], [.325, 3.95], [.285, 3.965], [0, 3.965]], pale)
const ribGeometry = new THREE.BoxGeometry(.025, .23, .045)
const capRib = toon('#b7ad83')
for (let index = 0; index < 36; index++) {
  const angle = index * Math.PI / 18
  const rib = new THREE.Mesh(ribGeometry, capRib)
  rib.position.set(Math.sin(angle) * .347, 3.755, Math.cos(angle) * .347)
  rib.rotation.y = angle
  bottle.add(rib)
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
  const halfHeight = 2.78
  camera.left = -halfHeight * aspect
  camera.right = halfHeight * aspect
  camera.top = halfHeight
  camera.bottom = -halfHeight
  camera.updateProjectionMatrix()
  renderer.setSize(width, height, false)
  renderer.render(scene, camera)
}

new ResizeObserver(render).observe(canvas)
render()
