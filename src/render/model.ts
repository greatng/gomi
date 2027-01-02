import * as THREE from 'three'

export interface Model {
  object: THREE.Group
  anchors: Record<string, () => THREE.Vector3>
  sort(piece: string): void
  detach?(piece: string, progress: number): void
  pour?(progress: number): void
  drain?(pouring: boolean, progress: number): void
}

const gradient = new THREE.DataTexture(new Uint8Array([111, 184, 255]), 3, 1, THREE.RedFormat)
gradient.minFilter = gradient.magFilter = THREE.NearestFilter
gradient.needsUpdate = true

export function toon(color: string, map?: THREE.Texture) {
  const material = new THREE.MeshToonMaterial({ color, map: map ?? null, gradientMap: gradient })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float key = dot(normalize(normal), normalize(vec3(-0.7, 0.42, 0.63)));
      vec3 shade = key >= 0.33 ? vec3(1.02, 1.0, 0.94) : vec3(0.44, 0.49, 0.63);
      outgoingLight = diffuseColor.rgb * shade;
      #include <opaque_fragment>
    `)
  }
  return material
}

export function lathe(parent: THREE.Group, profile: [number, number][], material: THREE.Material) {
  const geometry = new THREE.LatheGeometry(
    profile.map(([radius, height]) => new THREE.Vector2(radius, height)),
    72,
  )
  const mesh = new THREE.Mesh(geometry, material)
  parent.add(mesh)
  return mesh
}
