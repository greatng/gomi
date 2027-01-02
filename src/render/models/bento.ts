import type { Design } from '../../collection/packaging'
import * as THREE from 'three'
import { toon, type Model } from '../model'

function trayShape(width: number, depth: number, radius: number) {
  radius = Math.min(radius, width / 2, depth / 2)
  const w = width / 2
  const d = depth / 2
  const shape = new THREE.Shape()
  shape.moveTo(-w + radius, -d)
  shape.lineTo(w - radius, -d)
  shape.quadraticCurveTo(w, -d, w, -d + radius)
  shape.lineTo(w, d - radius)
  shape.quadraticCurveTo(w, d, w - radius, d)
  shape.lineTo(-w + radius, d)
  shape.quadraticCurveTo(-w, d, -w, d - radius)
  shape.lineTo(-w, -d + radius)
  shape.quadraticCurveTo(-w, -d, -w + radius, -d)
  return shape
}

function plate(
  parent: THREE.Group,
  width: number,
  depth: number,
  height: number,
  y: number,
  material: THREE.Material,
) {
  const mesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(trayShape(width, depth, 0.24), {
      depth: height,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.06,
      bevelThickness: 0.05,
    }),
    material,
  )
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = y
  parent.add(mesh)
  return mesh
}

export function makeBento(redraw: () => void, design: Design): Model {
  const bento = new THREE.Group()
  bento.position.set(-0.18, 0.98, 0)
  bento.rotation.set(0.57, -0.21, -0.13)
  const tray = new THREE.Group()
  const rice = new THREE.Group()
  const lid = new THREE.Group()
  bento.add(tray, rice, lid)

  plate(tray, 2.62, 1.83, 0.31, 0.02, toon('#343c31'))
  plate(tray, 2.81, 1.98, 0.1, 0.28, toon(design.color))
  const inset = plate(tray, 2.64, 1.8, 0.02, 0.4, toon('#423e31'))
  inset.position.z = 0.012
  const divider = plate(tray, 0.13, 1.66, 0.04, 0.43, toon(design.accent))
  divider.position.x = 0.4
  const leaf = plate(rice, 1.6, 1.41, 0.03, 0.43, toon('#507348'))
  leaf.position.x = -0.44
  const grainColors = ['#fff0c9', '#ddcda4', '#f2e0b7'].map((color) => toon(color))
  const grain = new THREE.SphereGeometry(1, 7, 5)
  for (let index = 0; index < 89; index++) {
    const angle = index * 2.39996
    const radius = Math.sqrt((index + 1) / 89)
    const mesh = new THREE.Mesh(grain, grainColors[index % grainColors.length])
    mesh.position.set(
      -0.44 + Math.cos(angle) * radius * 0.76,
      0.49 + (1 - radius) * 0.23,
      Math.sin(angle) * radius * 0.67,
    )
    mesh.scale.set(0.12 + (index % 3) * 0.01, 0.061, 0.078)
    mesh.rotation.y = angle
    rice.add(mesh)
  }
  const umeboshi = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 1), toon('#a44838'))
  umeboshi.position.set(-0.45, 0.72, -0.02)
  umeboshi.scale.y = 0.52
  rice.add(umeboshi)
  for (let index = 0; index < 3; index++) {
    const pickle = plate(
      rice,
      0.52,
      0.29,
      0.055,
      0.45 + index * 0.02,
      toon(index === 1 ? '#d5a75c' : '#a88448'),
    )
    pickle.position.set(0.83, 0.45 + index * 0.02, -0.39 + index * 0.19)
    pickle.rotation.z = 0.2 - index * 0.12
  }
  const glass = new THREE.MeshBasicMaterial({
    color: '#f4ffe8',
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  })
  plate(lid, 2.76, 1.92, 0.12, 0.74, glass).renderOrder = 2
  const rim = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(
      trayShape(2.77, 1.94, 0.22)
        .getPoints(12)
        .map((p) => new THREE.Vector3(p.x, 0.86, -p.y)),
    ),
    new THREE.LineBasicMaterial({ color: '#e3ebe1', opacity: 0.84, transparent: true }),
  )
  rim.renderOrder = 3
  lid.add(rim)
  const highlight = new THREE.Mesh(
    new THREE.PlaneGeometry(1.62, 0.17),
    new THREE.MeshBasicMaterial({
      color: '#fff7cf',
      transparent: true,
      opacity: 0.33,
      depthWrite: false,
    }),
  )
  highlight.rotation.set(-Math.PI / 2, 0, 0.28)
  highlight.position.set(0.09, 0.87, -0.49)
  highlight.renderOrder = 3
  lid.add(highlight)
  const tag = document.createElement('canvas')
  tag.width = 256
  tag.height = 128
  const ctx = tag.getContext('2d')!
  const texture = new THREE.CanvasTexture(tag)
  function print() {
    ctx.fillStyle = design.color
    ctx.fillRect(0, 0, 256, 128)
    ctx.strokeStyle = design.accent
    ctx.lineWidth = 6
    ctx.strokeRect(7, 7, 242, 114)
    ctx.fillStyle = '#fff9db'
    ctx.font = 'bold 68px DotGothic,sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(design.ja, 128, 90, 224)
    texture.needsUpdate = true
  }
  print()
  void document.fonts.load('68px DotGothic', design.ja).then(() => {
    print()
    redraw()
  })
  const sticker = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.43), toon('#ffffff', texture))
  sticker.rotation.x = -Math.PI / 2
  sticker.position.set(0.77, 0.9, -0.58)
  lid.add(sticker)

  return {
    object: bento,
    anchors: {
      lid: () => lid.localToWorld(new THREE.Vector3(0.94, 0.86, -0.49)),
      rice: () => rice.localToWorld(new THREE.Vector3(-0.48, 0.7, 0.03)),
      tray: () => tray.localToWorld(new THREE.Vector3(0.56, 0.33, 0.8)),
      outlet: () => tray.localToWorld(new THREE.Vector3(1.5, 0.4, 0.58)),
    },
    detach(piece, p) {
      const eased = 1 - (1 - p) ** 3
      if (piece === 'lid') {
        lid.position.set(1.14 * eased, -0.1 * eased + Math.sin(p * Math.PI) * 0.45, -0.98 * eased)
        lid.scale.setScalar(1 - eased * 0.32)
        lid.rotation.z = eased * -0.17
      }
      if (piece === 'rice') {
        rice.scale.setScalar(1 - eased * 0.38)
        rice.position.set(-0.83 * eased, -0.18 * eased + Math.sin(p * Math.PI) * 0.36, 0.44 * eased)
      }
    },
    drain(_, p) {
      tray.rotation.z = Math.sin(Math.PI * p) * -0.47
    },
    sort(piece) {
      if (piece === 'tray') tray.visible = false
      if (piece === 'rice') rice.visible = false
      if (piece === 'lid') lid.visible = false
      if (!tray.visible && !rice.visible && !lid.visible) bento.visible = false
    },
  }
}
