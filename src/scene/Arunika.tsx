import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import {
  Mesh,
  MeshStandardMaterial,
  NearestFilter,
  Object3D,
  PointLight,
  Vector3,
} from 'three'
import { skyAt } from '../lib/timeOfDay'
import { rig } from './CameraRig'

const URL = '/models/arunika.glb'

/**
 * Gunung Arunika from Blender (blender/*.py -> public/models/arunika.glb).
 * One palette material for nearly everything; the campfire flame and the
 * warung window are emissive. Hotspot_* meshes stay separate for Phase 3.
 */
export function Arunika() {
  // Meshopt on, Draco off (the file uses EXT_meshopt_compression only).
  const { scene } = useGLTF(URL, false, true)
  const light = useRef<PointLight>(null)

  const firePos = useMemo(() => {
    const p = new Vector3()
    scene.getObjectByName('Fire_Flame')?.getWorldPosition(p)
    return p.add(new Vector3(0, 1, 0))
  }, [scene])

  useEffect(() => {
    scene.traverse((o: Object3D) => {
      const mesh = o as Mesh
      if (!mesh.isMesh) return
      const mat = mesh.material as MeshStandardMaterial
      // No normals in the file: flat shading derives face normals in the shader.
      mat.flatShading = true
      mat.roughness = 1
      mat.metalness = 0
      if (mat.map) {
        // 8 px swatches: sample them crisp, never blend neighbours.
        mat.map.magFilter = NearestFilter
        mat.map.minFilter = NearestFilter
        mat.map.generateMipmaps = false
        mat.map.needsUpdate = true
      }
      mat.needsUpdate = true
    })
  }, [scene])

  useFrame(() => {
    if (light.current) light.current.intensity = skyAt(rig.t).fire * 60
  })

  return (
    <>
      <primitive object={scene} />
      <pointLight ref={light} position={firePos} color="#FF8A3D" distance={22} decay={1.6} />
    </>
  )
}

useGLTF.preload(URL, false, true)
