import { Suspense } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { Arunika } from './Arunika'
import { Hiker } from './Hiker'
import { Sky } from './Sky'
import { CameraRig } from './CameraRig'

/** Dev only: lets the screenshot/interaction scripts project 3D points. */
function DevHandle() {
  const get = useThree((s) => s.get)
  if (import.meta.env.DEV) (window as unknown as { __r3f: unknown }).__r3f = get
  return null
}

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
        <Hiker />
      </Suspense>
      <CameraRig />
      {import.meta.env.DEV && <DevHandle />}
    </Canvas>
  )
}
