import * as THREE from 'three'
import { lathe, toon, type Model } from '../model'

type Point = [number, number, number]
const ink = '#17172d'

function mesh(parent: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material, point: Point) {
  const object = new THREE.Mesh(geometry, material)
  object.position.set(...point)
  parent.add(object)
  return object
}

function box(parent: THREE.Group, dimensions: Point, position: Point, material: THREE.Material) {
  return mesh(parent, new THREE.BoxGeometry(...dimensions), material, position)
}

function band(
  parent: THREE.Group,
  radius: number,
  thickness: number,
  position: Point,
  material: THREE.Material,
) {
  const hoop = mesh(parent, new THREE.TorusGeometry(radius, thickness, 8, 42), material, position)
  hoop.rotation.x = -Math.PI / 2
  return hoop
}

function mark(
  parent: THREE.Group,
  position: Point,
  pointSize: [number, number],
  color: string,
  draw: (ctx: CanvasRenderingContext2D) => void,
  glyphs: string,
  redraw: () => void,
) {
  const artwork = document.createElement('canvas')
  artwork.width = 320
  artwork.height = 224
  const ctx = artwork.getContext('2d')!
  const paint = () => {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 320, 224)
    draw(ctx)
  }
  paint()
  const texture = new THREE.CanvasTexture(artwork)
  texture.colorSpace = THREE.SRGBColorSpace
  void document.fonts.load('69px DotGothic', glyphs).then(() => {
    paint()
    texture.needsUpdate = true
    redraw()
  })
  return mesh(
    parent,
    new THREE.PlaneGeometry(...pointSize),
    new THREE.MeshBasicMaterial({ map: texture }),
    position,
  )
}

function anchor(object: THREE.Object3D, ...position: Point) {
  return () => object.localToWorld(new THREE.Vector3(...position))
}

const luminous = (color: string) => new THREE.MeshBasicMaterial({ color })
const glass = (color: string, opacity: number) =>
  new THREE.MeshBasicMaterial({
    color,
    opacity,
    transparent: true,
    depthWrite: false,
  })

function drawLabel(ctx: CanvasRenderingContext2D, title: string, code: string, accent: string) {
  ctx.fillStyle = accent
  ctx.fillRect(0, 0, 320, 22)
  ctx.fillRect(0, 204, 320, 20)
  ctx.font = 'bold 24px system-ui'
  ctx.fillText(code, 24, 71)
  ctx.font = 'bold 69px DotGothic, sans-serif'
  ctx.fillText(title, 22, 157)
  for (let index = 0; index < 4; index++) {
    ctx.fillRect(235 + index * 15, 101, 4 + (index % 2) * 3, 52)
  }
}

export function makeCell(redraw: () => void): Model {
  const cell = new THREE.Group()
  cell.position.set(-0.22, -0.22, 0)
  cell.rotation.set(0.07, -0.19, -0.13)
  const dark = toon('#26283a')
  const alloy = toon('#596278')
  const amber = toon('#cca83d')
  const bright = luminous('#ffec72')
  const core = toon('#f2ae32')
  const shell = glass('#f8d566', 0.3)

  lathe(
    cell,
    [
      [0, 0.07],
      [0.69, 0.07],
      [0.78, 0.17],
      [0.78, 0.3],
      [0.65, 0.47],
      [0.65, 2.82],
      [0.76, 2.95],
      [0.76, 3.13],
      [0.63, 3.24],
      [0, 3.24],
    ],
    dark,
  )
  lathe(
    cell,
    [
      [0.72, 0.16],
      [0.787, 0.17],
      [0.787, 0.29],
      [0.72, 0.36],
    ],
    alloy,
  )
  lathe(
    cell,
    [
      [0.65, 2.84],
      [0.775, 2.95],
      [0.775, 3.12],
      [0.71, 3.18],
    ],
    amber,
  )
  lathe(
    cell,
    [
      [0, 3.24],
      [0.31, 3.24],
      [0.3, 3.38],
      [0.22, 3.48],
      [0, 3.48],
    ],
    alloy,
  )
  band(cell, 0.34, 0.04, [0, 3.24, 0], bright)

  // The illuminated core sits in front of a dark heat sink.
  const power = new THREE.Group()
  cell.add(power)
  const window = box(power, [0.81, 1.91, 0.05], [0, 1.69, 0.664], shell)
  window.renderOrder = 2
  box(power, [0.94, 2.04, 0.08], [0, 1.69, 0.56], alloy)
  box(power, [0.73, 1.82, 0.1], [0, 1.69, 0.614], core)
  const geometry = new THREE.BoxGeometry(0.023, 1.68, 0.027)
  for (let index = -3; index <= 3; index++) {
    mesh(power, geometry, bright, [index * 0.09, 1.69, 0.676])
  }
  for (const x of [-0.49, 0.49]) {
    box(cell, [0.12, 2.32, 0.2], [x, 1.68, 0.53], dark)
    box(cell, [0.047, 1.74, 0.033], [x, 1.65, 0.646], amber)
  }

  const plaque = new THREE.Group()
  plaque.position.set(0, 1.96, 0.73)
  cell.add(plaque)
  const badge = mark(
    plaque,
    [0, 0, 0],
    [0.92, 0.65],
    '#eab940',
    (ctx) => {
      ctx.fillStyle = ink
      ctx.fillRect(12, 12, 296, 200)
      ctx.fillStyle = '#f3cf50'
      ctx.beginPath()
      ctx.moveTo(59, 41)
      ctx.lineTo(116, 148)
      ctx.lineTo(18, 148)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = ink
      ctx.font = 'bold 66px system-ui'
      ctx.fillText('!', 50, 134)
      ctx.fillStyle = '#f3cf50'
      ctx.font = 'bold 57px DotGothic, sans-serif'
      ctx.fillText('電池', 132, 113)
      ctx.font = 'bold 22px system-ui'
      ctx.fillText('D13 / ENERGY CELL', 28, 184)
    },
    '電池',
    redraw,
  )
  badge.renderOrder = 3

  for (const angle of [-0.8, 0.8, 2.4, 3.9]) {
    const fin = box(cell, [0.17, 0.39, 0.33], [Math.sin(angle) * 0.65, 0.36, Math.cos(angle) * 0.65], alloy)
    fin.rotation.y = angle
  }
  const collar = new THREE.Group()
  collar.position.y = 2.95
  cell.add(collar)
  band(collar, 0.78, 0.038, [0, 0, 0], bright)
  for (let index = 0; index < 8; index++) {
    const angle = (index * Math.PI) / 4
    const lock = box(collar, [0.12, 0.16, 0.14], [Math.sin(angle) * 0.79, 0, Math.cos(angle) * 0.79], amber)
    lock.rotation.y = angle
  }
  return {
    object: cell,
    anchors: { can: anchor(cell, 0, 1.38, 0.73), outlet: anchor(cell, 0, 3.37, 0.12) },
    sort() {
      cell.visible = false
    },
    drain(_, progress) {
      const arc = Math.sin(progress * Math.PI)
      cell.rotation.z = -0.13 - 1.22 * arc
      cell.position.x = -0.22 - 0.22 * arc
      collar.position.y = 2.95 - 0.26 * progress
      collar.rotation.y = (progress * Math.PI) / 3
      if (progress === 1) {
        power.scale.z = 0.91
        bright.color.set('#bbf6a1')
      }
    },
  }
}

export function makeVial(redraw: () => void): Model {
  const root = new THREE.Group()
  const vial = new THREE.Group()
  root.add(vial)
  vial.position.set(-0.25, -0.23, 0)
  vial.rotation.set(0.07, -0.27, -0.14)
  const violet = toon('#684085')
  const chrome = toon('#a786af')
  const dark = toon('#392347')
  const cyan = luminous('#b5fcdf')
  const fluid = new THREE.Group()
  const cap = new THREE.Group()
  const sleeve = new THREE.Group()
  vial.add(fluid, cap, sleeve)

  lathe(
    vial,
    [
      [0, 0.1],
      [0.43, 0.1],
      [0.55, 0.24],
      [0.56, 2.74],
      [0.44, 3.07],
      [0.3, 3.29],
      [0.3, 3.56],
      [0, 3.56],
    ],
    glass('#af80d6', 0.39),
  )
  lathe(
    fluid,
    [
      [0, 0.22],
      [0.43, 0.22],
      [0.49, 0.33],
      [0.49, 1.58],
      [0, 1.58],
    ],
    violet,
  )
  const bubble = new THREE.IcosahedronGeometry(0.073, 1)
  for (const [x, y, z, scale] of [
    [-0.27, 0.62, 0.42, 1],
    [0.21, 1.06, 0.43, 0.65],
    [0.06, 1.1, 0.46, 0.75],
    [0.24, 0.49, 0.43, 0.78],
    [-0.11, 1.34, 0.45, 0.57],
  ]) {
    mesh(fluid, bubble, luminous('#f490ef'), [x, y, z]).scale.setScalar(scale)
  }
  lathe(
    vial,
    [
      [0.27, 3.28],
      [0.36, 3.34],
      [0.35, 3.51],
      [0.27, 3.53],
    ],
    chrome,
  )
  lathe(
    vial,
    [
      [0, 0.08],
      [0.49, 0.08],
      [0.58, 0.16],
      [0.59, 0.31],
      [0.53, 0.43],
    ],
    dark,
  )
  for (const y of [0.27, 2.73]) band(vial, 0.565, 0.048, [0, y, 0], chrome)
  for (const x of [-0.36, 0.36]) {
    box(vial, [0.055, 2.05, 0.078], [x, 1.56, 0.43], dark)
    box(vial, [0.013, 1.78, 0.015], [x, 1.58, 0.474], cyan)
  }

  lathe(
    cap,
    [
      [0.29, 3.56],
      [0.44, 3.57],
      [0.48, 3.7],
      [0.43, 3.84],
      [0.34, 3.92],
      [0, 3.92],
    ],
    dark,
  )
  band(cap, 0.449, 0.033, [0, 3.69, 0], cyan)
  const nodes = new THREE.BoxGeometry(0.067, 0.13, 0.087)
  for (let index = 0; index < 12; index++) {
    const angle = (index * Math.PI) / 6
    const pin = mesh(cap, nodes, chrome, [Math.sin(angle) * 0.45, 3.76, Math.cos(angle) * 0.45])
    pin.rotation.y = angle
  }

  const satin = toon('#d27dbc')
  lathe(
    sleeve,
    [
      [0.568, 1.46],
      [0.58, 1.51],
      [0.58, 2.45],
      [0.568, 2.5],
    ],
    satin,
  )
  band(sleeve, 0.581, 0.023, [0, 1.51, 0], dark)
  band(sleeve, 0.581, 0.023, [0, 2.43, 0], dark)
  mark(
    sleeve,
    [0, 1.98, 0.595],
    [0.94, 0.67],
    '#382544',
    (ctx) => drawLabel(ctx, '検体', 'D13 / EXOSODA', '#ffb6e4'),
    '検体',
    redraw,
  )

  return {
    object: root,
    anchors: {
      cap: anchor(cap, 0, 3.75, 0.37),
      label: anchor(sleeve, 0, 1.97, 0.6),
      bottle: anchor(vial, 0, 0.63, 0.44),
      outlet: anchor(vial, 0, 3.5, 0.16),
    },
    detach(piece, progress) {
      const eased = 1 - (1 - progress) ** 3
      if (piece === 'cap') {
        cap.position.set(-1.26 * eased, -0.78 * eased + 0.43 * Math.sin(progress * Math.PI), 0.12 * eased)
        cap.rotation.y = 4.4 * eased
      }
      if (piece === 'label') {
        sleeve.position.set(1.4 * eased, -0.26 * eased, 0.37 * eased)
        sleeve.scale.x = 1 - 0.43 * eased
        sleeve.scale.z = 1 - 0.43 * eased
        sleeve.rotation.y = eased * 0.45
      }
      if (progress === 1) root.attach(piece === 'cap' ? cap : sleeve)
    },
    drain(pouring, progress) {
      const arc = Math.sin(Math.PI * progress)
      vial.rotation.z = -0.14 - 1.67 * arc
      vial.position.x = -0.25 - 1.35 * arc
      vial.position.y = -0.23 + 1.62 * arc
      if (pouring) fluid.visible = progress < 0.48
    },
    sort(piece) {
      if (piece === 'cap') cap.visible = false
      if (piece === 'label') sleeve.visible = false
      if (piece === 'bottle') vial.visible = false
    },
  }
}

export function makePod(redraw: () => void = () => {}): Model {
  const pod = new THREE.Group()
  pod.position.set(-0.18, 0.5, 0)
  pod.rotation.set(0.27, -0.19, -0.1)
  const tray = new THREE.Group()
  const lid = new THREE.Group()
  const egg = new THREE.Group()
  pod.add(tray, lid, egg)
  const casing = toon('#235c59')
  const steel = toon('#416b68')
  const edge = toon('#2f3e53')
  const mint = luminous('#b5fed1')
  const coral = luminous('#ff8b77')
  const seal = glass('#82efcd', 0.22)

  lathe(
    tray,
    [
      [0, 0.04],
      [1.1, 0.04],
      [1.3, 0.17],
      [1.4, 0.29],
      [1.41, 0.45],
      [1.34, 0.59],
      [1.24, 0.62],
      [0, 0.62],
    ],
    casing,
  )
  band(tray, 1.38, 0.038, [0, 0.47, 0], steel)
  band(tray, 1.23, 0.028, [0, 0.64, 0], mint)
  const dish = mesh(tray, new THREE.CylinderGeometry(0.87, 0.72, 0.12, 36), edge, [0, 0.65, 0])
  dish.rotation.y = Math.PI / 8
  band(tray, 0.81, 0.027, [0, 0.73, 0], mint)
  for (const x of [-1.07, 1.07]) {
    const handle = mesh(tray, new THREE.TorusGeometry(0.24, 0.059, 8, 18), edge, [x, 0.35, 0.58])
    handle.scale.x = 1.3
    handle.rotation.y = x < 0 ? -0.4 : 0.4
    box(tray, [0.21, 0.16, 0.08], [x, 0.41, 0.8], coral)
  }
  const serial = mark(
    tray,
    [0, 0.36, 1.41],
    [1.04, 0.33],
    '#20333f',
    (ctx) => {
      ctx.fillStyle = '#c1f5cf'
      ctx.font = 'bold 38px system-ui'
      ctx.fillText('D13 / INCUBATOR', 26, 73)
      ctx.font = 'bold 73px DotGothic, sans-serif'
      ctx.fillText('卵', 129, 170)
    },
    '卵',
    redraw,
  )
  serial.rotation.x = -0.12

  const dome = lathe(
    lid,
    [
      [1.28, 0.65],
      [1.29, 0.8],
      [1.21, 1.26],
      [1.03, 1.72],
      [0.81, 2.0],
      [0.52, 2.22],
      [0.27, 2.29],
      [0, 2.32],
    ],
    seal,
  )
  dome.renderOrder = 2
  band(lid, 1.3, 0.058, [0, 0.72, 0], steel)
  band(lid, 1.32, 0.018, [0, 0.78, 0], mint)
  band(lid, 0.46, 0.046, [0, 2.25, 0], steel)
  for (const side of [-1, 1]) {
    const bracket = box(lid, [0.13, 0.36, 0.11], [side * 0.82, 1.49, 0.84], mint)
    bracket.rotation.z = side * 0.29
  }
  const crown = mesh(lid, new THREE.CylinderGeometry(0.24, 0.35, 0.12, 7), edge, [0, 2.33, 0])
  crown.rotation.y = 0.25
  band(lid, 0.2, 0.028, [0, 2.4, 0], coral)

  const shell = mesh(egg, new THREE.IcosahedronGeometry(0.63, 3), toon('#ffd9a0'), [0, 1.43, 0])
  shell.scale.set(0.77, 1.21, 0.84)
  shell.rotation.z = -0.15
  egg.add(shell)
  for (const [x, y, z, radius] of [
    [-0.17, 1.8, 0.37, 0.082],
    [0.14, 1.62, 0.45, 0.053],
    [0.25, 1.56, 0.46, 0.07],
    [-0.21, 1.25, 0.43, 0.06],
    [0.09, 1.21, 0.51, 0.09],
    [-0.27, 1.44, 0.42, 0.054],
    [-0.08, 1.51, 0.51, 0.066],
  ]) {
    const spot = mesh(egg, new THREE.IcosahedronGeometry(radius, 1), coral, [x, y, z])
    spot.scale.z = 0.27
  }
  const field = band(egg, 0.7, 0.023, [0, 1.18, 0], mint)
  field.rotation.z = 0.3
  const secondField = band(egg, 0.74, 0.014, [0, 1.78, 0], glass('#aaffcf', 0.7))
  secondField.rotation.z = -0.2
  for (const [x, y, z] of [
    [-0.58, 1.38, 0.36],
    [0.36, 1.98, 0.31],
    [0.61, 1.63, 0.2],
    [-0.22, 0.88, 0.45],
  ]) {
    mesh(egg, new THREE.OctahedronGeometry(0.045), mint, [x, y, z])
  }

  return {
    object: pod,
    anchors: {
      lid: anchor(lid, 0.7, 1.99, 0.49),
      rice: anchor(egg, -0.38, 1.43, 0.47),
      tray: anchor(tray, 0.12, 0.47, 1.05),
      outlet: anchor(tray, 1.36, 0.5, 0.34),
    },
    detach(piece, progress) {
      const eased = 1 - (1 - progress) ** 3
      const lift = Math.sin(Math.PI * progress)
      if (piece === 'lid') {
        lid.position.set(1.59 * eased, 0.36 * lift - 0.32 * eased, -0.21 * eased)
        lid.rotation.z = -0.33 * eased
        lid.scale.setScalar(1 - 0.38 * eased)
      }
      if (piece === 'rice') {
        egg.position.set(-1.05 * eased, 0.44 * lift - 0.3 * eased, 0.23 * eased)
        egg.rotation.z = 0.32 * eased
      }
    },
    drain(_, progress) {
      tray.rotation.z = Math.sin(Math.PI * progress) * -0.55
    },
    sort(piece) {
      if (piece === 'lid') lid.visible = false
      if (piece === 'rice') egg.visible = false
      if (piece === 'tray') tray.visible = false
      if (!lid.visible && !egg.visible && !tray.visible) pod.visible = false
    },
  }
}

// The handheld has a removable dry cell in a side cradle.
export function makeHandheld(redraw: () => void, design: import('../../collection/packaging').Design): Model {
  const root = new THREE.Group(),
    pad = new THREE.Group(),
    cell = new THREE.Group()
  root.add(pad, cell)
  root.position.set(-0.22, 0.14, 0)
  root.rotation.set(0.12, -0.26, -0.09)
  const dark = toon('#233541'),
    trim = toon(design.accent)
  box(pad, [2.08, 2.92, 0.52], [0, 1.53, 0], toon(design.color))
  box(pad, [1.8, 1.47, 0.1], [0, 2.1, 0.27], dark)
  mark(
    pad,
    [0, 2.1, 0.33],
    [1.54, 1.16],
    '#b8cf89',
    (ctx) => {
      ctx.fillStyle = '#344737'
      ctx.font = 'bold 62px DotGothic'
      ctx.textAlign = 'center'
      ctx.fillText(design.ja, 160, 92)
      ctx.font = 'bold 30px monospace'
      ctx.fillText('GAME OVER', 160, 158)
    },
    design.ja,
    redraw,
  )
  box(pad, [0.67, 0.21, 0.12], [-0.52, 0.88, 0.29], dark)
  box(pad, [0.21, 0.67, 0.13], [-0.52, 0.88, 0.29], dark)
  for (let i = 0; i < 2; i++) {
    const b = mesh(pad, new THREE.CylinderGeometry(0.155, 0.155, 0.12, 16), trim, [
      0.35 + i * 0.38,
      0.8 + i * 0.14,
      0.31,
    ])
    b.rotation.x = Math.PI / 2
  }
  box(pad, [0.36, 0.08, 0.08], [0, 0.39, 0.3], dark)
  cell.position.set(1.06, 1.5, 0)
  lathe(
    cell,
    [
      [0, 0],
      [0.23, 0],
      [0.23, 1.16],
      [0, 1.16],
    ],
    toon('#e49732'),
  )
  lathe(
    cell,
    [
      [0.24, 0.8],
      [0.24, 1.21],
      [0.11, 1.21],
      [0.11, 1.3],
      [0, 1.3],
    ],
    dark,
  )
  box(cell, [0.2, 0.05, 0.02], [0, 1, 0.24], trim)
  box(cell, [0.05, 0.2, 0.02], [0, 1, 0.24], trim)
  return {
    object: root,
    anchors: { battery: anchor(cell, 0, 0.7, 0.2), device: anchor(pad, -0.5, 0.8, 0.3) },
    detach(_, p) {
      cell.position.x = 1.06 + 0.78 * p
      cell.rotation.z = -0.23 * p
    },
    sort(piece) {
      if (piece === 'battery') cell.visible = false
      else pad.visible = false
    },
  }
}

export function makeIce(redraw: () => void, design: import('../../collection/packaging').Design): Model {
  const root = new THREE.Group(),
    cup = new THREE.Group(),
    spoon = new THREE.Group()
  root.add(cup, spoon)
  root.position.set(-0.18, 0.1, 0)
  root.rotation.set(0.2, -0.12, -0.09)
  const trim = toon(design.accent)
  lathe(
    cup,
    [
      [0, 0],
      [0.66, 0],
      [1.03, 1.95],
      [0.97, 1.95],
      [0.62, 0.14],
      [0, 0.14],
    ],
    toon('#ffedca'),
  )
  band(cup, 1.02, 0.06, [0, 1.95, 0], trim)
  band(cup, 0.68, 0.05, [0, 0.16, 0], trim)
  const syrup = mesh(cup, new THREE.CylinderGeometry(0.93, 0.66, 1.54, 32), trim, [0, 0.94, 0])
  mark(
    cup,
    [0, 1.03, 0.88],
    [1.18, 1.1],
    design.color,
    (ctx) => {
      ctx.fillStyle = '#fffada'
      ctx.font = 'bold 110px DotGothic'
      ctx.textAlign = 'center'
      ctx.fillText('氷', 160, 126)
      ctx.font = 'bold 44px DotGothic'
      ctx.fillText(design.ja, 160, 190)
    },
    '氷' + design.ja,
    redraw,
  ).rotation.x = -0.18
  spoon.position.set(0.3, 1.57, 0)
  spoon.rotation.z = -0.38
  const wood = toon('#b5844a')
  box(spoon, [0.17, 1.63, 0.08], [0, 0.81, 0], wood)
  mesh(spoon, new THREE.SphereGeometry(0.23, 12, 8), wood, [0, 1.62, 0]).scale.set(1, 1.35, 0.36)
  return {
    object: root,
    anchors: {
      spoon: anchor(spoon, 0, 1.42, 0),
      ice: anchor(cup, 0, 0.82, 0.8),
      outlet: anchor(cup, 0.92, 1.98, 0),
    },
    detach(_, p) {
      spoon.position.x = 0.3 + 1.11 * p
      spoon.position.y = 1.57 - 0.28 * p
    },
    drain(_, p) {
      syrup.scale.y = 1 - p
      cup.rotation.z = -1.4 * Math.sin(p * Math.PI)
    },
    sort(piece) {
      if (piece === 'spoon') spoon.visible = false
      else cup.visible = false
    },
  }
}
