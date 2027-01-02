import type { Design } from '../../collection/packaging'
import * as THREE from 'three'
import { lathe, toon, type Model } from '../model'

type Point = [number, number, number]
type Material = THREE.Material

function mesh(group: THREE.Group, geometry: THREE.BufferGeometry, material: Material, point: Point) {
  const object = new THREE.Mesh(geometry, material)
  object.position.set(...point)
  group.add(object)
  return object
}

function box(group: THREE.Group, size: Point, point: Point, material: Material) {
  return mesh(group, new THREE.BoxGeometry(...size), material, point)
}

function ring(group: THREE.Group, radius: number, width: number, y: number, material: Material) {
  const object = mesh(group, new THREE.TorusGeometry(radius, width, 8, 48), material, [0, y, 0])
  object.rotation.x = -Math.PI / 2
  return object
}

function anchor(object: THREE.Object3D, ...position: Point) {
  return () => object.localToWorld(new THREE.Vector3(...position))
}

function setup(position: Point, rotation: Point) {
  const group = new THREE.Group()
  group.position.set(...position)
  group.rotation.set(...rotation)
  return group
}

interface Print {
  title: string
  subtitle: string
  paper: string
  ink: string
  motif: 'milk' | 'news' | 'box' | 'jam' | 'rice'
}

function printTexture(print: Print, redraw: () => void) {
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 432
  const ctx = canvas.getContext('2d')!
  const paint = () => {
    ctx.fillStyle = print.paper
    ctx.fillRect(0, 0, 384, 432)
    ctx.strokeStyle = ctx.fillStyle = print.ink
    ctx.lineWidth = 5
    ctx.strokeRect(13, 13, 358, 406)
    ctx.fillRect(23, 28, 338, 13)
    ctx.font = 'bold 66px DotGothic, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(print.title, 192, 117)
    ctx.font = 'bold 20px system-ui'
    ctx.fillText(print.subtitle, 192, 156)
    ctx.lineWidth = 3
    ctx.strokeRect(42, 180, 300, 165)
    if (print.motif === 'milk') {
      ctx.fillStyle = '#8dbac0'
      ctx.beginPath()
      ctx.moveTo(43, 300)
      ctx.lineTo(119, 209)
      ctx.lineTo(163, 261)
      ctx.lineTo(224, 202)
      ctx.lineTo(342, 313)
      ctx.lineTo(342, 344)
      ctx.lineTo(43, 344)
      ctx.fill()
      ctx.fillStyle = '#527e67'
      ctx.beginPath()
      ctx.moveTo(43, 320)
      ctx.quadraticCurveTo(154, 266, 342, 327)
      ctx.lineTo(342, 344)
      ctx.lineTo(43, 344)
      ctx.fill()
    } else if (print.motif === 'news') {
      ctx.fillStyle = '#768587'
      ctx.fillRect(52, 193, 115, 90)
      ctx.fillStyle = print.ink
      for (let index = 0; index < 8; index++) ctx.fillRect(181, 197 + index * 16, 134 - (index % 3) * 12, 4)
      for (let index = 0; index < 3; index++) ctx.fillRect(53, 297 + index * 12, 111, 3)
    } else if (print.motif === 'jam') {
      ctx.fillStyle = print.ink
      for (const [x, y, angle] of [
        [139, 263, -0.4],
        [222, 255, 0.35],
        [185, 297, 0.1],
      ]) {
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(angle)
        ctx.beginPath()
        ctx.moveTo(-28, -15)
        ctx.bezierCurveTo(-23, -42, 31, -41, 29, -15)
        ctx.quadraticCurveTo(22, 17, 0, 30)
        ctx.quadraticCurveTo(-21, 16, -28, -15)
        ctx.fill()
        ctx.restore()
      }
      ctx.fillStyle = '#628155'
      ctx.fillRect(120, 224, 42, 8)
      ctx.fillRect(205, 213, 41, 8)
    } else {
      ctx.fillStyle = print.ink
      if (print.motif === 'box') {
        ctx.strokeRect(114, 214, 155, 92)
        ctx.beginPath()
        ctx.moveTo(114, 215)
        ctx.lineTo(192, 267)
        ctx.lineTo(269, 215)
        ctx.stroke()
      } else {
        for (let index = 0; index < 7; index++) {
          ctx.beginPath()
          ctx.ellipse(
            146 + index * 14,
            299 - Math.sin((index / 6) * Math.PI) * 62,
            6,
            19,
            -0.36 + index * 0.11,
            0,
            Math.PI * 2,
          )
          ctx.fill()
        }
      }
    }
    ctx.fillStyle = print.ink
    for (let index = 0; index < 26; index++) ctx.fillRect(57 + index * 6, 369, 2 + (index % 3), 25)
    ctx.fillRect(246, 378, 76, 7)
  }
  paint()
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  void document.fonts.load('66px DotGothic', print.title).then(() => {
    paint()
    map.needsUpdate = true
    redraw()
  })
  return map
}

function label(
  group: THREE.Group,
  size: [number, number],
  position: Point,
  print: Print,
  redraw: () => void,
) {
  return mesh(
    group,
    new THREE.PlaneGeometry(...size),
    new THREE.MeshBasicMaterial({ map: printTexture(print, redraw) }),
    position,
  )
}

function rinse(group: THREE.Group, x: number, z: number, progress: number) {
  const lift = Math.sin(progress * Math.PI)
  group.rotation.z = z - 1.49 * lift
  group.position.x = x - 0.28 * lift
}

export function makeCarton(redraw: () => void, design: Design): Model {
  const carton = setup([-0.19, -0.21, 0], [0.06, -0.37, -0.1])
  const cream = toon('#e9eee0')
  const blue = toon(design.accent)
  const shape = new THREE.Shape()
  shape.moveTo(-0.7, 0.12)
  shape.lineTo(0.7, 0.12)
  shape.lineTo(0.7, 2.5)
  shape.lineTo(0.06, 3.13)
  shape.lineTo(-0.06, 3.13)
  shape.lineTo(-0.7, 2.5)
  shape.closePath()
  mesh(
    carton,
    new THREE.ExtrudeGeometry(shape, {
      depth: 1.07,
      bevelEnabled: true,
      bevelSegments: 1,
      bevelSize: 0.022,
      bevelThickness: 0.024,
    }),
    cream,
    [0, 0, -0.54],
  )
  const roof = box(carton, [0.87, 0.067, 1.12], [0.37, 2.83, 0], blue)
  roof.rotation.z = -0.78
  const other = box(carton, [0.87, 0.067, 1.12], [-0.37, 2.83, 0], blue)
  other.rotation.z = 0.78
  box(carton, [0.14, 0.18, 1.12], [0, 3.18, 0], cream)
  box(carton, [1.4, 0.25, 1.12], [0, 0.22, 0], blue)
  label(
    carton,
    [1.17, 1.82],
    [0, 1.45, 0.568],
    { title: design.ja, subtitle: design.label, paper: '#e9f0df', ink: design.color, motif: 'milk' },
    redraw,
  )
  const side = label(
    carton,
    [0.78, 1.35],
    [0.729, 1.3, 0],
    { title: design.ja, subtitle: 'FOLD FLAT', paper: '#c7dce0', ink: design.color, motif: 'news' },
    redraw,
  )
  side.rotation.y = Math.PI / 2
  return {
    object: carton,
    anchors: { carton: anchor(carton, 0, 1.12, 0.57), outlet: anchor(carton, 0.04, 3.17, 0.23) },
    drain(_, progress) {
      rinse(carton, -0.19, -0.1, progress)
    },
    detach(piece, progress) {
      if (piece === 'cut') {
        roof.rotation.z = -0.78 + 0.78 * progress
        other.rotation.z = 0.78 - 0.78 * progress
        roof.position.x = 0.37 + 0.53 * progress
        other.position.x = -0.37 - 0.53 * progress
        return
      }
      carton.scale.z = 1 - 0.89 * progress
      carton.scale.x = 1 + 0.27 * progress
    },
    sort() {
      carton.visible = false
    },
  }
}

export function makeNews(redraw: () => void, design: Design): Model {
  const stack = setup([-0.18, 1.01, 0], [0.52, -0.36, -0.17])
  const paper = ['#dbd4aa', '#b9b08f', '#ede3bf'].map((color) => toon(color))
  const cord = toon(design.accent)
  for (let index = 0; index < 12; index++) {
    const page = box(
      stack,
      [2.5 - (index % 3) * 0.04, 0.038, 1.79],
      [Math.sin(index * 3) * 0.069, index * 0.046, Math.cos(index * 3) * 0.044],
      paper[index % 3],
    )
    page.rotation.y = Math.sin(index) * 0.036
  }
  const front = label(
    stack,
    [2.35, 1.67],
    [0, 0.55, 0],
    { title: design.ja, subtitle: design.label, paper: '#eadfbc', ink: design.color, motif: 'news' },
    redraw,
  )
  front.rotation.x = -Math.PI / 2
  for (const x of [-0.75, 0.74]) {
    box(stack, [0.033, 0.031, 1.9], [x, 0.57, 0], cord)
    for (const z of [-0.93, 0.93]) box(stack, [0.032, 0.61, 0.03], [x, 0.27, z], cord)
  }
  box(stack, [2.62, 0.031, 0.037], [0, 0.58, 0.09], cord)
  for (const x of [-1.3, 1.3]) box(stack, [0.03, 0.6, 0.035], [x, 0.27, 0.09], cord)
  const knot = mesh(stack, new THREE.TorusGeometry(0.13, 0.023, 6, 18), cord, [0.03, 0.61, 0.09])
  knot.rotation.x = -0.9
  knot.scale.x = 1.42
  return {
    object: stack,
    anchors: { news: anchor(stack, 0, 0.53, 0.29), outlet: anchor(stack, 0, 0.53, 0.6) },
    sort() {
      stack.visible = false
    },
  }
}

export function makeBox(redraw: () => void, design: Design): Model {
  const parcel = setup([-0.17, 0.48, 0], [0.27, -0.42, -0.11])
  const kraft = toon('#ab784f')
  const crease = toon('#77583c')
  const tape = toon(design.accent)
  box(parcel, [2.26, 1.59, 1.65], [0, 0.78, 0], kraft)
  for (const x of [-0.56, 0.56]) {
    box(parcel, [1.08, 0.065, 1.69], [x, 1.6, 0], kraft)
    box(parcel, [0.032, 1.43, 0.022], [x * 1.91, 0.81, 0.835], crease)
  }
  box(parcel, [0.28, 0.029, 1.69], [0, 1.65, 0], tape)
  box(parcel, [0.28, 0.25, 0.031], [0, 1.48, 0.83], tape)
  for (let i = 0; i < 12; i++) {
    box(parcel, [0.075, 0.04, 0.026], [-0.99 + i * 0.176, 0.23, 0.837], crease)
  }
  label(
    parcel,
    [1.21, 0.84],
    [0.25, 0.88, 0.844],
    { title: design.ja, subtitle: design.label, paper: '#eedfba', ink: design.color, motif: 'box' },
    redraw,
  )
  for (const x of [-0.92, -0.77]) {
    box(parcel, [0.023, 0.26, 0.025], [x, 0.76, 0.838], crease)
    const bar = box(parcel, [0.1, 0.023, 0.025], [x + 0.03, 0.858, 0.839], crease)
    bar.rotation.z = -0.67
  }
  return {
    object: parcel,
    anchors: { box: anchor(parcel, 0, 0.76, 0.85), outlet: anchor(parcel, 0, 1.65, 0.6) },
    detach(_, p) {
      parcel.scale.z = 1 - 0.92 * p
      parcel.scale.x = 1 + 0.21 * p
      parcel.rotation.y = -0.42 + 0.36 * p
    },
    sort() {
      parcel.visible = false
    },
  }
}

export function makeJar(redraw: () => void, design: Design): Model {
  const root = new THREE.Group()
  const jar = setup([-0.19, 0.17, 0], [0.08, -0.13, -0.13])
  const lid = new THREE.Group()
  const glass = new THREE.MeshBasicMaterial({
    color: '#b7dec7',
    transparent: true,
    opacity: 0.29,
    depthWrite: false,
  })
  const strawberry = toon(design.color)
  const enamel = toon(design.accent)
  const gold = toon('#dcc68f')
  root.add(jar)
  jar.add(lid)
  const shell = lathe(
    jar,
    [
      [0, 0.1],
      [0.65, 0.1],
      [0.74, 0.2],
      [0.75, 1.48],
      [0.67, 1.66],
      [0.54, 1.75],
      [0.54, 1.91],
    ],
    glass,
  )
  shell.renderOrder = 1
  lathe(
    jar,
    [
      [0, 0.13],
      [0.59, 0.13],
      [0.7, 0.24],
      [0.7, 0.34],
      [0.65, 0.39],
    ],
    toon('#7f9d85'),
  )
  const residue = lathe(
    jar,
    [
      [0, 0.23],
      [0.61, 0.23],
      [0.677, 0.32],
      [0.677, 0.52],
      [0.6, 0.55],
      [0, 0.53],
    ],
    strawberry,
  )
  ring(jar, 0.545, 0.045, 1.81, gold)
  ring(jar, 0.546, 0.031, 1.9, gold)
  lathe(
    lid,
    [
      [0.52, 1.86],
      [0.63, 1.86],
      [0.66, 1.9],
      [0.66, 2.08],
      [0.63, 2.12],
      [0, 2.12],
    ],
    enamel,
  )
  ring(lid, 0.65, 0.024, 1.91, gold)
  const ridges = new THREE.BoxGeometry(0.04, 0.15, 0.034)
  for (let i = 0; i < 32; i++) {
    const angle = (i * Math.PI) / 16
    const tooth = mesh(lid, ridges, gold, [Math.sin(angle) * 0.655, 2.01, Math.cos(angle) * 0.655])
    tooth.rotation.y = angle
  }
  const front = label(
    jar,
    [1.07, 0.96],
    [0, 0.99, 0.756],
    { title: design.ja, subtitle: design.label, paper: '#f8dfbd', ink: design.color, motif: 'jam' },
    redraw,
  )
  front.renderOrder = 2
  const glint = new THREE.MeshBasicMaterial({
    color: '#f7ffe0',
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  })
  for (const x of [-0.57, 0.58]) {
    const stroke = box(jar, [0.027, 0.7, 0.015], [x, 1.03, 0.475], glint)
    stroke.renderOrder = 2
  }
  return {
    object: root,
    anchors: {
      jar: anchor(jar, 0, 0.81, 0.75),
      jarLid: anchor(lid, 0, 1.99, 0.55),
      outlet: anchor(jar, 0, 1.9, 0.24),
    },
    detach(piece, p) {
      if (piece !== 'jarLid') return
      lid.position.set(-1.29 * p, 0.31 * Math.sin(p * Math.PI) - 0.41 * p, 0.16 * p)
      lid.rotation.y = p * 4.8
      if (p === 1) root.attach(lid)
    },
    drain(_, p) {
      rinse(jar, -0.19, -0.13, p)
      residue.visible = p < 0.54
    },
    sort(piece) {
      if (piece === 'jarLid') lid.visible = false
      if (piece === 'jar') jar.visible = false
    },
  }
}

export function makeIssho(redraw: () => void, design: Design): Model {
  const root = new THREE.Group()
  const bottle = setup([-0.22, -0.25, 0], [0.04, -0.18, -0.15])
  const stopper = new THREE.Group()
  root.add(bottle)
  bottle.add(stopper)
  const amber = toon(design.color)
  const brown = toon('#553a29')
  const straw = toon('#bea26d')
  const seal = toon(design.accent)
  lathe(
    bottle,
    [
      [0, 0.09],
      [0.55, 0.09],
      [0.68, 0.17],
      [0.7, 0.28],
      [0.7, 2.18],
      [0.69, 2.4],
      [0.63, 2.56],
      [0.51, 2.72],
      [0.38, 2.84],
      [0.27, 2.98],
      [0.23, 3.12],
      [0.23, 3.54],
      [0.255, 3.59],
      [0.255, 3.67],
    ],
    amber,
  )
  ring(bottle, 0.68, 0.043, 0.25, brown)
  ring(bottle, 0.246, 0.03, 3.58, brown)
  ring(bottle, 0.246, 0.027, 3.66, straw)
  lathe(
    stopper,
    [
      [0.22, 3.62],
      [0.29, 3.62],
      [0.32, 3.68],
      [0.32, 3.84],
      [0.25, 3.9],
      [0, 3.9],
    ],
    seal,
  )
  ring(stopper, 0.303, 0.025, 3.71, straw)
  const paper = printTexture(
    {
      title: design.ja,
      subtitle: design.label + ' / 1.8 L',
      paper: '#efe2b5',
      ink: design.color,
      motif: 'rice',
    },
    redraw,
  )
  const wrap = mesh(
    bottle,
    new THREE.CylinderGeometry(0.704, 0.704, 1.45, 44, 1, true, -0.91, 1.82),
    new THREE.MeshBasicMaterial({ map: paper }),
    [0, 1.31, 0],
  )
  wrap.renderOrder = 1
  const shine = new THREE.MeshBasicMaterial({
    color: '#f7c582',
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  })
  const shoulder = box(bottle, [0.05, 0.48, 0.025], [-0.29, 2.72, 0.37], shine)
  shoulder.rotation.z = -0.53
  box(bottle, [0.028, 0.29, 0.02], [-0.13, 3.29, 0.2], shine)
  box(bottle, [0.054, 0.39, 0.024], [-0.58, 0.52, 0.37], shine)
  return {
    object: root,
    anchors: {
      issho: anchor(bottle, 0, 1.2, 0.67),
      stopper: anchor(stopper, 0, 3.76, 0.24),
      outlet: anchor(bottle, 0, 3.64, 0.16),
    },
    detach(piece, p) {
      if (piece !== 'stopper') return
      stopper.position.set(-1.19 * p, 0.38 * Math.sin(p * Math.PI) - 0.78 * p, 0.15 * p)
      stopper.rotation.y = 4.3 * p
      if (p === 1) root.attach(stopper)
    },
    drain(_, p) {
      rinse(bottle, -0.22, -0.15, p)
    },
    sort(piece) {
      if (piece === 'stopper') stopper.visible = false
      if (piece === 'issho') bottle.visible = false
    },
  }
}
