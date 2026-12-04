import { useMemo } from 'react'
import { TubeGeometry } from 'three'
import { TrailPath } from '../lib/curves'

export function Trail() {
  const geometry = useMemo(() => new TubeGeometry(TrailPath, 900, 0.45, 6, false), [])
  return (
    <mesh geometry={geometry} name="TrailPath">
      <meshStandardMaterial color="#B08A63" flatShading roughness={1} />
    </mesh>
  )
}
