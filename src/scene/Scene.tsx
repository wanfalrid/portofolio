import { Suspense, useEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { useStore } from '../store/useStore'
import { Arunika } from './Arunika'
import { Hikers } from './Hiker'
import { Sky } from './Sky'
import { CameraRig } from './CameraRig'
import { Atmosphere } from './Atmosphere'
import { SUMMIT } from '../lib/curves'

/**
 * Mounted once the models are in (inside the Suspense boundary): compile every
 * shader off the main thread where the browser allows it, then reveal the
 * canvas over the poster.
 */
function Ready() {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    let alive = true
    gl.compileAsync(scene, camera)
      .catch(() => undefined)
      .then(() => {
        // One more frame so the reveal never shows an empty canvas.
        requestAnimationFrame(() => alive && useStore.getState().setSceneReady())
      })
    return () => {
      alive = false
    }
  }, [gl, scene, camera])
  return null
}

/** Dev only: lets the screenshot/interaction scripts project 3D points. */
function DevHandle() {
  const get = useThree((s) => s.get)
  if (import.meta.env.DEV) (window as unknown as { __r3f: unknown }).__r3f = get
  return null
}

export default function Scene() {
  const ready = useStore((s) => s.sceneReady)
  const mobile = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  return (
    <Canvas
      className={`scene${ready ? ' is-ready' : ''}`}
      aria-hidden="true"
      dpr={[1, mobile ? 1.5 : 2]}
      camera={{ fov: 45, near: 0.3, far: 2500, position: [0, 60, 400] }}
      gl={{ antialias: !mobile, powerPreference: 'high-performance' }}
    >
      <Sky />
      <Atmosphere summit={SUMMIT} />
      <Suspense fallback={null}>
        <Arunika />
        <Hikers />
        <Ready />
      </Suspense>
      <CameraRig />
      {import.meta.env.DEV && <DevHandle />}
    </Canvas>
  )
}
