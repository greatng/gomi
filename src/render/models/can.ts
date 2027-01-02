import type { Design } from '../../collection/packaging'
import * as THREE from 'three'
import { lathe, toon, type Model } from '../model'

function sodaWrap(design: Design) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  const draw = () => {
    ctx.fillStyle = design.color
    ctx.fillRect(0, 0, 1024, 512)
    for (let x = 0; x < 1024; x += 256) {
      ctx.fillStyle = design.accent
      ctx.beginPath()
      ctx.moveTo(x, 380)
      ctx.quadraticCurveTo(x + 125, 283, x + 256, 385)
      ctx.lineTo(x + 256, 512)
      ctx.lineTo(x, 512)
      ctx.fill()
      ctx.fillStyle = '#fff0c5'
      ctx.beginPath()
      ctx.ellipse(x + 131, 229, 94, 146, 0.21, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#377c85'
      ctx.lineWidth = 4
      ctx.stroke()
      ctx.fillStyle = design.color
      ctx.font = '48px DotGothic, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(design.ja, x + 131, 218)
      ctx.font = 'bold 26px system-ui'
      ctx.fillText(design.label, x + 131, 264)
      ctx.font = '16px system-ui'
      ctx.fillText('JAPANESE SODA', x + 131, 295)
      ctx.fillStyle = '#468b91'
      ctx.beginPath()
      ctx.arc(x + 127, 146, 19, 0, Math.PI * 2)
      ctx.fill()
      for (const [dx, y, radius] of [
        [39, 81, 12],
        [207, 71, 18],
        [222, 121, 8],
        [47, 425, 18],
        [186, 421, 13],
        [216, 458, 9],
      ]) {
        ctx.strokeStyle = '#c2e3ca'
        ctx.beginPath()
        ctx.arc(x + dx, y, radius, 0, Math.PI * 2)
        ctx.stroke()
      }
    }
    return canvas
  }
  return { canvas: draw(), draw }
}

export function makeCan(redraw: () => void, design: Design): Model {
  const can = new THREE.Group()
  can.position.set(-0.24, -0.23, 0)
  can.rotation.set(0.1, -0.95, -0.15)
  const silver = toon('#afbcaf')
  const edge = toon('#e1e9d9')
  const wrap = sodaWrap(design)
  const texture = new THREE.CanvasTexture(wrap.canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  void document.fonts.load('48px DotGothic', design.ja).then(() => {
    wrap.draw()
    texture.needsUpdate = true
    redraw()
  })
  lathe(
    can,
    [
      [0, 0.12],
      [0.58, 0.12],
      [0.67, 0.18],
      [0.68, 0.36],
      [0.74, 0.47],
      [0.74, 2.88],
      [0.71, 3.02],
      [0.65, 3.12],
      [0.64, 3.23],
      [0, 3.23],
    ],
    silver,
  )
  lathe(
    can,
    [
      [0.749, 0.48],
      [0.749, 2.88],
    ],
    toon('#ffffff', texture),
  )
  lathe(
    can,
    [
      [0.59, 0.1],
      [0.665, 0.1],
      [0.685, 0.14],
      [0.68, 0.19],
      [0.61, 0.21],
    ],
    edge,
  )
  lathe(
    can,
    [
      [0.57, 3.17],
      [0.661, 3.17],
      [0.682, 3.22],
      [0.669, 3.28],
      [0.593, 3.28],
      [0.579, 3.23],
    ],
    edge,
  )
  const opening = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), toon('#364740'))
  opening.rotation.x = -Math.PI / 2
  opening.scale.x = 1.45
  opening.position.set(0, 3.24, -0.23)
  can.add(opening)
  const tab = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.037, 8, 26), edge)
  tab.rotation.x = -Math.PI / 2
  tab.scale.y = 1.35
  tab.position.set(0, 3.26, 0.12)
  can.add(tab)
  return {
    object: can,
    anchors: {
      can: () => can.localToWorld(new THREE.Vector3(0, 1.32, 0.65)),
      outlet: () => opening.getWorldPosition(new THREE.Vector3()),
    },
    sort() {
      can.visible = false
    },
    drain(_, progress) {
      const tilt = Math.sin(Math.PI * progress)
      can.rotation.z = -0.15 - 1.58 * tilt
      can.position.x = -0.24 - 1.27 * tilt
      can.position.y = -0.23 + 1.5 * tilt
    },
  }
}
