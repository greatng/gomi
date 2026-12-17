import * as THREE from 'three'
import type { Model } from './model'

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

export function createScene(canvas: HTMLCanvasElement, onRender: () => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const world = new THREE.Group()
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-3, 3, 3, -3, 0.1, 40)
  camera.position.set(0, 4.1, 12)
  camera.lookAt(0, 1.8, 0)

  scene.add(new THREE.HemisphereLight('#fff3cc', '#59717a', 2.0))
  const sun = new THREE.DirectionalLight('#fff3d1', 2.3)
  sun.position.set(-4, 7, 3)
  scene.add(sun)

  scene.add(world)
  const shadowCanvas = document.createElement('canvas')
  shadowCanvas.width = shadowCanvas.height = 128
  const shadowContext = shadowCanvas.getContext('2d')!
  const shadowGradient = shadowContext.createRadialGradient(64, 64, 1, 64, 64, 63)
  shadowGradient.addColorStop(0, '#2437499c')
  shadowGradient.addColorStop(1, '#24374900')
  shadowContext.fillStyle = shadowGradient
  shadowContext.fillRect(0, 0, 128, 128)
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.75, 1.7),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(shadowCanvas),
      transparent: true,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(-0.14, -0.34, 0)
  world.add(shadow)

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
    if (
      canvas.width !== Math.floor(width * renderer.getPixelRatio()) ||
      canvas.height !== Math.floor(height * renderer.getPixelRatio())
    )
      renderer.setSize(width, height, false)
    renderer.render(scene, camera)
    onRender()
  }

  new ResizeObserver(render).observe(canvas)
  let model: Model | undefined
  return {
    render,
    setModel(next: Model) {
      if (model && model !== next) {
        world.remove(model.object)
        disposeModel(model.object)
      }
      model = next
      world.add(next.object)
      render()
    },
    point(vector: THREE.Vector3) {
      const projected = vector.project(camera)
      const rect = canvas.getBoundingClientRect()
      return {
        x: rect.x + ((projected.x + 1) * rect.width) / 2,
        y: rect.y + ((1 - projected.y) * rect.height) / 2,
      }
    },
    animate(duration: number, frame: (progress: number) => void) {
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
    },
  }
}

// Geometry, material and label maps belong to a model. The toon gradient is shared.
function disposeModel(root: THREE.Group) {
  const materials = new Set<THREE.Material>()
  const geometries = new Set<THREE.BufferGeometry>()
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh || node instanceof THREE.Line)) return
    geometries.add(node.geometry)
    for (const m of [node.material].flat()) materials.add(m)
  })
  geometries.forEach((g) => g.dispose())
  materials.forEach((m) => {
    if ('map' in m && m.map instanceof THREE.Texture) m.map.dispose()
    m.dispose()
  })
}
