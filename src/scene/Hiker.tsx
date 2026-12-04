import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Object3D, Vector3 } from 'three'
import { TrailPath } from '../lib/curves'
import { rig } from './CameraRig'

const p = new Vector3()

/** Stand-in for the hiker (Phase 3): a 1.7 m capsule that walks with the scroll. */
export function HikerMarker() {
  const ref = useRef<Object3D>(null)
  useFrame(() => {
    TrailPath.getPointAt(rig.t, p)
    ref.current?.position.set(p.x, p.y + 0.85, p.z)
  })
  return (
    <mesh ref={ref} name="HikerPlaceholder">
      <capsuleGeometry args={[0.28, 1.1, 3, 6]} />
      <meshStandardMaterial color="#C4502E" flatShading />
    </mesh>
  )
}
