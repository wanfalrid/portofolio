import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Arunika } from './Arunika'
import { HikerMarker } from './Hiker'
import { Sky } from './Sky'
import { CameraRig } from './CameraRig'

export default function Scene() {
  const mobile = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  return (
    <Canvas
      className="scene"
      aria-hidden="true"
      dpr={[1, mobile ? 1.5 : 2]}
      camera={{ fov: 45, near: 0.3, far: 2500, position: [0, 60, 400] }}
      gl={{ antialias: !mobile, powerPreference: 'high-performance' }}
    >
      <Sky />
      <Suspense fallback={null}>
        <Arunika />
      </Suspense>
      <HikerMarker />
      <CameraRig />
    </Canvas>
  )
}
