import * as THREE from 'three'
import { lathe, toon, type Model } from '../model'

import type { Design } from '../../collection/packaging'

type Point = [number, number, number]

function part(group: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material, position: Point) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(...position)
  group.add(mesh)
  return mesh
}

function anchor(group: THREE.Group, position: Point) {
  return () => group.localToWorld(new THREE.Vector3(...position))
}

function artwork(design: Design, redraw: () => void) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 320
  const ctx = canvas.getContext('2d')!
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const paint = () => {
    ctx.fillStyle = design.color
    ctx.fillRect(0, 0, 512, 320)
    ctx.fillStyle = design.accent
    ctx.fillRect(0, 0, 512, 30)
    ctx.fillRect(0, 288, 512, 32)
    ctx.fillStyle = '#fff5dc'
    ctx.beginPath()
    ctx.ellipse(256, 160, 211, 112, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#293745'
    ctx.textAlign = 'center'
    ctx.font = 'bold 61px DotGothic, system-ui, sans-serif'
    ctx.fillText(design.ja, 256, 157, 358)
    ctx.font = 'bold 26px system-ui, sans-serif'
    ctx.fillText(design.label.toUpperCase(), 256, 204, 330)
    texture.needsUpdate = true
  }
  paint()
  void document.fonts.load('61px DotGothic', design.ja).then(() => {
    paint()
    redraw()
  })
  return new THREE.MeshBasicMaterial({ map: texture })
}

function cupModel(redraw: () => void, design: Design, pudding: boolean): Model {
  const root = new THREE.Group()
  const cup = new THREE.Group()
  const lid = new THREE.Group()
  root.add(cup)
  cup.add(lid)
  cup.position.set(-0.19, 0.28, 0)
  cup.rotation.set(0.12, -0.16, -0.12)
  const width = pudding ? 0.95 : 0.82
  const height = pudding ? 1.5 : 2.08
  const base = pudding ? 0.51 : 0.61
  const cupName = pudding ? 'pot' : 'cup'
  const lidName = pudding ? 'seal' : 'foil'
  const rim = toon('#faf0d2')
  const tint = toon(design.color)
  const inside = toon(pudding ? '#c4884e' : '#e4ddbc')
  lathe(
    cup,
    [
      [0, 0],
      [base, 0],
      [base + 0.06, 0.08],
      [width - 0.02, height - 0.16],
      [width, height],
      [width - 0.055, height + 0.025],
      [width - 0.11, height - 0.04],
      [base - 0.04, 0.14],
      [0, 0.14],
    ],
    tint,
  )
  lathe(
    cup,
    [
      [width - 0.09, height - 0.1],
      [width + 0.05, height - 0.05],
      [width + 0.07, height + 0.04],
      [width - 0.11, height + 0.06],
    ],
    rim,
  )
  const residue = lathe(
    cup,
    [
      [0, 0.14],
      [base - 0.055, 0.14],
      [base - 0.062, 0.25],
      [0, 0.28],
    ],
    inside,
  )
  const labelHeight = pudding ? 0.55 : 0.69
  const printedRadius = (y: number) => base + 0.07 + ((width - base - 0.08) * (y - 0.08)) / (height - 0.24)
  const lowerRadius = printedRadius(height * 0.54 - labelHeight / 2)
  const upperRadius = printedRadius(height * 0.54 + labelHeight / 2)
  part(
    cup,
    new THREE.CylinderGeometry(upperRadius, lowerRadius, labelHeight, 30, 1, true, -0.97, 1.94),
    artwork(design, redraw),
    [0, height * 0.54, 0],
  )
  if (pudding) {
    const rib = new THREE.BoxGeometry(0.035, 0.58, 0.048)
    for (let index = 0; index < 18; index++) {
      const angle = (index * Math.PI) / 9
      const ridge = part(cup, rib, rim, [Math.sin(angle) * 0.644, 0.39, Math.cos(angle) * 0.644])
      ridge.rotation.set(0.12, angle, 0, 'YXZ')
    }
  }
  const foil = toon(pudding ? design.accent : '#c6cfca')
  lathe(
    lid,
    [
      [0, height + 0.08],
      [width + 0.07, height + 0.08],
      [width + 0.09, height + 0.031],
      [width - 0.025, height + 0.015],
    ],
    foil,
  )
  const top = part(lid, new THREE.CircleGeometry(width - 0.11, 50), artwork(design, redraw), [
    0,
    height + 0.086,
    0,
  ])
  top.rotation.x = -Math.PI / 2
  const tab = part(lid, new THREE.BoxGeometry(0.29, 0.045, 0.27), foil, [-0.37, height + 0.035, width * 0.89])
  tab.rotation.y = -0.36
  return {
    object: root,
    anchors: {
      [cupName]: anchor(cup, [0.14, height * 0.43, 0.68]),
      [lidName]: anchor(lid, [-0.19, height + 0.04, 0.31]),
      outlet: anchor(cup, [0.52, height, 0.21]),
    },
    detach(piece, progress) {
      if (piece !== lidName) return
      const ease = 1 - (1 - progress) ** 3
      lid.position.set(-1.27 * ease, 0.36 * Math.sin(Math.PI * progress) - 0.27 * ease, 0.22 * ease)
      lid.rotation.set(0.25 * ease, 0, 0.36 * ease)
      if (progress === 1) root.attach(lid)
    },
    drain(_, progress) {
      const tilt = Math.sin(Math.PI * progress)
      cup.rotation.z = -0.12 - 1.48 * tilt
      cup.position.x = -0.19 - 0.3 * tilt
      cup.position.y = 0.28 + 0.35 * tilt
      residue.visible = progress < 0.6
    },
    sort(piece) {
      if (piece === lidName) lid.visible = false
      if (piece === cupName) cup.visible = false
    },
  }
}

export const makeYogurt = (redraw: () => void, design: Design) => cupModel(redraw, design, false)
export const makePudding = (redraw: () => void, design: Design) => cupModel(redraw, design, true)

function triangle(width: number, height: number, depth: number) {
  const shape = new THREE.Shape()
  shape.moveTo(-width / 2, 0.14)
  shape.quadraticCurveTo(-width * 0.56, 0.32, -width * 0.42, 0.54)
  shape.lineTo(-0.2, height - 0.2)
  shape.quadraticCurveTo(0, height + 0.05, 0.2, height - 0.2)
  shape.lineTo(width * 0.43, 0.53)
  shape.quadraticCurveTo(width * 0.57, 0.14, width * 0.42, 0.12)
  shape.closePath()
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.065,
    bevelThickness: 0.064,
    bevelSegments: 2,
  })
}

export function makeOnigiri(redraw: () => void, design: Design): Model {
  const root = new THREE.Group()
  const rice = new THREE.Group()
  const wrapper = new THREE.Group()
  const grains = new THREE.Group()
  root.add(rice, wrapper, grains)
  for (const group of [rice, wrapper, grains]) {
    group.position.set(-0.22, 0.31, 0)
    group.rotation.set(0.11, -0.18, -0.11)
  }
  part(rice, triangle(1.83, 2.3, 0.61), toon('#f4e8c7'), [0, 0, -0.35])
  const seaweed = part(rice, new THREE.BoxGeometry(0.95, 0.75, 0.72), toon('#344a3b'), [0.04, 0.5, -0.02])
  seaweed.rotation.z = -0.07
  const kernel = new THREE.SphereGeometry(0.07, 7, 5)
  const riceColor = toon('#ffedc4')
  for (let i = 0; i < 29; i++) {
    const y = 0.44 + (i % 7) * 0.22
    const halfWidth = 0.64 * (1 - (y - 0.4) / 2.13)
    const x = Math.sin(i * 2.4) * halfWidth
    if (y < 0.88 && Math.abs(x) < 0.46) continue
    const grain = part(rice, kernel, riceColor, [x, y, 0.3])
    grain.scale.set(1, 0.7, 0.42)
    grain.rotation.z = i * 1.8
  }
  for (let i = 0; i < 9; i++) {
    const grain = part(grains, kernel, riceColor, [
      Math.cos(i * 2.4) * 0.31,
      0.3 + (i % 3) * 0.068,
      0.48 + (i % 2) * 0.13,
    ])
    grain.scale.set(1.38, 0.8, 0.98)
  }
  grains.visible = false
  const sleeve = new THREE.MeshBasicMaterial({
    color: '#ebf3cc',
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  })
  part(wrapper, triangle(2.02, 2.43, 0.73), sleeve, [0, 0, -0.44]).renderOrder = 1
  const label = part(wrapper, new THREE.PlaneGeometry(1.11, 0.65), artwork(design, redraw), [0, 1.01, 0.387])
  label.renderOrder = 2
  const seam = part(wrapper, new THREE.BoxGeometry(0.058, 2.24, 0.025), toon(design.accent), [0, 1.27, -0.49])
  seam.rotation.z = 0.034
  return {
    object: root,
    anchors: {
      wrapper: anchor(wrapper, [0.2, 1.54, 0.37]),
      crumbs: anchor(rice, [-0.16, 0.5, 0.34]),
      outlet: anchor(rice, [0.4, 0.6, 0.35]),
    },
    detach(piece, progress) {
      if (piece !== 'wrapper') return
      const ease = 1 - (1 - progress) ** 3
      wrapper.position.set(-0.22 + 1.17 * ease, 0.31 + 0.32 * Math.sin(progress * Math.PI), 0.21 * ease)
      wrapper.rotation.z = -0.11 - 0.35 * ease
      wrapper.scale.setScalar(1 - 0.25 * ease)
      grains.visible = progress > 0.6
    },
    sort(piece) {
      if (piece === 'wrapper') wrapper.visible = false
      if (piece === 'crumbs') {
        rice.visible = false
        grains.visible = false
      }
    },
  }
}
