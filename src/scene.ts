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

  const celFrame = new THREE.WebGLRenderTarget(1, 1, { samples: 4 })
  const frame = new THREE.Scene()
  const compositing = new THREE.ShaderMaterial({
    uniforms: {
      image: { value: celFrame.texture },
      pixel: { value: new THREE.Vector2() },
    },
    depthTest: false,
    depthWrite: false,
    transparent: true,
    vertexShader: `
      varying vec2 texcoord;
      void main() {
        texcoord = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }
    `,
    fragmentShader: `
      uniform sampler2D image;
      uniform vec2 pixel;
      varying vec2 texcoord;
      void main() {
        vec4 source = texture2D(image, texcoord);
        float nearItem = 0.;
        for (int y = -1; y <= 1; y++) {
          for (int x = -1; x <= 1; x++) {
            nearItem = max(nearItem, texture2D(image, texcoord + vec2(float(x), float(y)) * pixel).a);
          }
        }
        float ink = smoothstep(.42, .94, nearItem) * (1. - smoothstep(.24, .96, source.a));
        vec3 base = source.a > .001 ? source.rgb / source.a : vec3(0.);
        float alpha = max(source.a, ink);
        vec3 inkColor = vec3(.015, .023, .04);
        gl_FragColor = vec4(mix(base, inkColor, ink), alpha);
        #include <colorspace_fragment>
      }
    `,
  })
  frame.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), compositing))
  const screen = new THREE.Camera()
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
    if (celFrame.width !== canvas.width || celFrame.height !== canvas.height)
      celFrame.setSize(canvas.width, canvas.height)
    compositing.uniforms.pixel.value.set(1.6 / width, 1.6 / height)
    renderer.setRenderTarget(celFrame)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(frame, screen)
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
    alignOpening(object: THREE.Group, opening: THREE.Vector3, sink: { x: number; y: number }, amount: number) {
      const rect = canvas.getBoundingClientRect()
      const projected = opening.clone().project(camera)
      const x = Math.min(sink.x - 32, rect.right - 18)
      const y = sink.y - 44
      const goal = new THREE.Vector3(
        ((x - rect.left) / rect.width) * 2 - 1,
        1 - ((y - rect.top) / rect.height) * 2,
        projected.z,
      ).unproject(camera)
      object.position.addScaledVector(goal.sub(opening), amount)
      object.updateMatrixWorld(true)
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
