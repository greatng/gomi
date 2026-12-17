import * as THREE from 'three'

export interface Model {
  object: THREE.Group
  anchors: Record<string, () => THREE.Vector3>
  sort(piece: string): void
  detach?(piece: string, progress: number): void
  drain?(pouring: boolean, progress: number): void
}

const gradient = new THREE.DataTexture(new Uint8Array([111, 184, 255]), 3, 1, THREE.RedFormat)
gradient.minFilter = gradient.magFilter = THREE.NearestFilter
gradient.needsUpdate = true

export function toon(color: string, map?: THREE.Texture) {
  return new THREE.MeshToonMaterial({ color, map: map ?? null, gradientMap: gradient })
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
