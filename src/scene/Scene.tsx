import { Canvas } from '@react-three/fiber'
import { Terrain } from './Terrain'
import { Trail } from './Trail'
import { HikerMarker, Stops, Trees } from './Props'
import { Sky } from './Sky'
import { CameraRig } from './CameraRig'

export default function Scene() {
  const mobile = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  return (
    <Canvas
      className="scene"
      aria-hidden="true"
      dpr={[1, mobile ? 1.5 : 2]}
      camera={{ fov: 45, near: 0.5, far: 1400, position: [0, 40, 160] }}
      gl={{ antialias: !mobile, powerPreference: 'high-performance' }}
    >
      <Sky />
      <Terrain />
      <Trail />
      <Trees />
      <Stops />
      <HikerMarker />
      <CameraRig />
    </Canvas>
  )
}
