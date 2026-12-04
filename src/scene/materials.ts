import { Mesh, MeshStandardMaterial, NearestFilter, Object3D } from 'three'

/**
 * Shared setup for meshes exported from Blender with the palette material:
 * no normals in the file (flat shading derives them), crisp 8 px swatches.
 */
export function preparePalette(root: Object3D) {
  root.traverse((o) => {
    const mesh = o as Mesh
    if (!mesh.isMesh) return
    const mat = mesh.material as MeshStandardMaterial
    mat.flatShading = true
    mat.roughness = 1
    mat.metalness = 0
    if (mat.map) {
      mat.map.magFilter = NearestFilter
      mat.map.minFilter = NearestFilter
      mat.map.generateMipmaps = false
      mat.map.needsUpdate = true
    }
    mat.needsUpdate = true
  })
}
