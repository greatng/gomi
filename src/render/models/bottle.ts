import type { Design } from '../../collection/packaging'
import * as THREE from 'three'
import { lathe, toon, type Model } from '../model'

export function makeBottle(redraw: () => void, design: Design): Model {
  const root = new THREE.Group()
  const bottle = new THREE.Group()
  root.add(bottle)
  bottle.rotation.set(0.045, -1.02, -0.15)
  bottle.position.set(-0.28, -0.26, 0)
  const turn = (profile: [number, number][], material: THREE.Material) => lathe(bottle, profile, material)
  const plastic = toon('#9cbbb0')
  const tea = toon('#b47032')
  const pale = toon('#ded3a4')
  const dark = toon('#526e66')
  turn(
    [
      [0, 0.04],
      [0.45, 0.04],
      [0.57, 0.11],
      [0.62, 0.22],
      [0.63, 0.42],
      [0.59, 0.48],
      [0.63, 0.56],
      [0.63, 0.72],
      [0.59, 0.79],
      [0.63, 0.85],
      [0.63, 2.56],
      [0.6, 2.75],
      [0.57, 2.82],
      [0.59, 2.87],
      [0.54, 2.95],
      [0.51, 2.99],
      [0.53, 3.04],
      [0.47, 3.12],
      [0.39, 3.2],
      [0.34, 3.25],
      [0.29, 3.31],
      [0.27, 3.41],
      [0.28, 3.62],
      [0, 3.62],
    ],
    plastic,
  )
  const liquid = turn(
    [
      [0, 0.14],
      [0.44, 0.14],
      [0.594, 0.18],
      [0.63, 0.25],
      [0.641, 0.41],
      [0.6, 0.48],
      [0.636, 0.56],
      [0.637, 0.72],
      [0.6, 0.79],
      [0.639, 0.85],
      [0.639, 1.52],
      [0, 1.52],
    ],
    tea,
  )
  turn(
    [
      [0, 0.07],
      [0.47, 0.07],
      [0.57, 0.12],
      [0.6, 0.2],
    ],
    dark,
  )

  const texture = new THREE.CanvasTexture(teaLabel(design))
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  void document.fonts.load('96px DotGothic', design.ja).then(() => {
    texture.image = teaLabel(design)
    texture.needsUpdate = true
    redraw()
  })
  const sleeve = turn(
    [
      [0.644, 1.08],
      [0.649, 1.13],
      [0.649, 2.47],
      [0.644, 2.52],
    ],
    toon('#ffffff', texture),
  )
  turn(
    [
      [0.26, 3.44],
      [0.333, 3.44],
      [0.339, 3.51],
      [0.275, 3.54],
    ],
    pale,
  )
  const capTop = turn(
    [
      [0.27, 3.56],
      [0.338, 3.56],
      [0.357, 3.61],
      [0.357, 3.9],
      [0.325, 3.95],
      [0.285, 3.965],
      [0, 3.965],
    ],
    pale,
  )
  const cap = new THREE.Group()
  bottle.add(cap)
  cap.add(capTop)
  const ribGeometry = new THREE.BoxGeometry(0.025, 0.23, 0.045)
  const capRib = toon('#b7ad83')
  for (let index = 0; index < 36; index++) {
    const angle = (index * Math.PI) / 18
    const rib = new THREE.Mesh(ribGeometry, capRib)
    rib.position.set(Math.sin(angle) * 0.347, 3.755, Math.cos(angle) * 0.347)
    rib.rotation.y = angle
    cap.add(rib)
  }

  const shine = new THREE.MeshBasicMaterial({ color: '#fff5ca', opacity: 0.52, transparent: true })
  for (const [height, length, radius] of [
    [2.66, 0.2, 0.6],
    [3.11, 0.22, 0.39],
    [0.68, 0.52, 0.62],
  ]) {
    const stroke = new THREE.Mesh(new THREE.PlaneGeometry(0.065, length), shine)
    stroke.position.set(-radius * 0.42, height, radius * 0.93)
    stroke.rotation.set(height > 2.9 ? -0.39 : 0, -0.46, -0.1)
    bottle.add(stroke)
  }

  const side = new THREE.Vector3(1, 0, 0).applyQuaternion(bottle.quaternion.clone().invert())
  const tilt = bottle.rotation.z
  return {
    object: root,
    anchors: {
      cap: () => cap.localToWorld(new THREE.Vector3(0, 3.76, 0.24)),
      label: () => sleeve.localToWorld(new THREE.Vector3(0, 1.91, 0.24)),
      bottle: () => bottle.localToWorld(new THREE.Vector3(0, sleeve.parent === bottle ? 0.65 : 1.55, 0.24)),
      outlet: () => bottle.localToWorld(new THREE.Vector3(0, 3.56, 0)),
    },
    detach(piece, progress) {
      const eased = 1 - (1 - progress) ** 3
      if (piece === 'cap') {
        cap.rotation.y = eased * 4.8
        cap.position.copy(side).multiplyScalar(-1.36 * eased)
        cap.position.y += 0.38 * Math.sin(progress * Math.PI) - 0.71 * eased
      }
      if (piece === 'label') {
        sleeve.position.copy(side).multiplyScalar(1.5 * eased)
        sleeve.scale.set(1 - 0.47 * eased, 1, 1 - 0.47 * eased)
        sleeve.rotation.y = eased * 0.85
      }
      // Loose pieces stay on the bench while the bottle moves or leaves.
      if (progress === 1) root.attach(piece === 'cap' ? cap : sleeve)
    },
    pour(progress) {
      const move = THREE.MathUtils.smoothstep(progress, 0, 0.24) *
        (1 - THREE.MathUtils.smoothstep(progress, 0.74, 1))
      bottle.rotation.z = tilt - move * 1.78
      const fill = 1 - THREE.MathUtils.smoothstep(progress, 0.28, 0.72)
      liquid.visible = fill > 0
      liquid.scale.y = fill
    },
    drain(pouring, progress) {
      if (pouring && progress === 1) liquid.visible = false
    },
    sort(piece) {
      if (piece === 'cap') cap.visible = false
      if (piece === 'label') sleeve.visible = false
      if (piece === 'bottle') bottle.visible = false
    },
  }
}

function teaLabel(design: Design) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = design.color
  ctx.fillRect(0, 0, 1024, 512)
  for (let x = 0; x < 1024; x += 256) {
    ctx.fillStyle = design.color
    ctx.beginPath()
    ctx.moveTo(x, 411)
    ctx.quadraticCurveTo(x + 112, 329, x + 256, 387)
    ctx.lineTo(x + 256, 512)
    ctx.lineTo(x, 512)
    ctx.fill()
    ctx.fillStyle = design.accent
    ctx.beginPath()
    ctx.moveTo(x, 468)
    ctx.quadraticCurveTo(x + 130, 375, x + 256, 448)
    ctx.lineTo(x + 256, 512)
    ctx.lineTo(x, 512)
    ctx.fill()
    ctx.fillStyle = '#fff1c6'
    ctx.font = '96px DotGothic, sans-serif'
    ctx.fillText(design.ja[0], x + 93, 169)
    ctx.fillText(design.ja[1], x + 93, 275)
    ctx.font = 'bold 19px system-ui'
    ctx.fillText(design.label, x + 96, 316)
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
