import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { CanvasTexture, Group, MathUtils, Mesh, Object3D, Vector3 } from 'three'
import { TrailPath } from '../lib/curves'
import { prefersReducedMotion } from '../lib/scroll'
import { skyAt } from '../lib/timeOfDay'
import { rig } from './CameraRig'
import { preparePalette } from './materials'
import { preloadModel, useModel } from './useModel'

const URL = '/models/hiker.glb'
const TRAIL_LEN = TrailPath.getLength()
const STRIDE = 1.35 // metres per full walk cycle
const MAX_GAIT = 3.2 // m/s: faster scrolling slides, the legs never blur
const REDUCED = prefersReducedMotion()

const p = new Vector3()
const tan = new Vector3()

/** Shortest-path angle lerp. */
function lerpAngle(a: number, b: number, k: number) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a))
  return a + d * k
}

function blobTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, 'rgba(31,28,25,0.55)')
  grad.addColorStop(0.6, 'rgba(31,28,25,0.22)')
  grad.addColorStop(1, 'rgba(31,28,25,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 64, 64)
  return new CanvasTexture(c)
}

/**
 * The hiker walks the trail with the scroll. Walk and idle are procedural:
 * the gait advances with the distance actually covered, so the legs stop
 * when the camera rests at a stop and the hiker breathes and looks around.
 */
export function Hiker() {
  const { scene } = useModel(URL)
  const camera = useThree((s) => s.camera)
  const root = useRef<Group>(null)
  const shadow = useRef<Mesh>(null)
  const state = useRef({ prevT: rig.t, speed: 0, walk: 0, phase: 0, yaw: 0, time: 0 })
  const texture = useMemo(blobTexture, [])

  const parts = useMemo(() => {
    const get = (n: string) => scene.getObjectByName(n) as Object3D
    return {
      hips: get('Hiker_Hips'),
      torso: get('Hiker_Torso'),
      head: get('Hiker_Head'),
      armL: get('Hiker_Arm_L'),
      armR: get('Hiker_Arm_R'),
      legL: get('Hiker_Leg_L'),
      legR: get('Hiker_Leg_R'),
    }
  }, [scene])
  const hipY = useMemo(() => parts.hips.position.y, [parts])

  useEffect(() => preparePalette(scene), [scene])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const s = state.current
    s.time += dt
    const t = MathUtils.clamp(rig.t, 0, 1)

    // Distance covered this frame, as a smoothed walking speed.
    const dist = Math.abs(t - s.prevT) * TRAIL_LEN
    s.prevT = t
    s.speed = MathUtils.damp(s.speed, dist / Math.max(dt, 1e-3), 6, dt)
    const walking = REDUCED ? 0 : MathUtils.clamp(s.speed / 1.2, 0, 1)
    s.walk = MathUtils.damp(s.walk, walking, 5, dt)
    s.phase += (Math.min(s.speed, MAX_GAIT) * dt * Math.PI * 2) / STRIDE

    TrailPath.getPointAt(t, p)
    TrailPath.getTangentAt(t, tan)
    const g = root.current
    if (!g) return
    g.position.copy(p)

    // Face along the trail; at rest, turn halfway toward the camera.
    const trailYaw = Math.atan2(tan.x, tan.z)
    const camYaw = Math.atan2(camera.position.x - p.x, camera.position.z - p.z)
    const targetYaw = lerpAngle(trailYaw, camYaw, 0.5 * (1 - s.walk))
    s.yaw = lerpAngle(s.yaw, targetYaw, 1 - Math.exp(-6 * dt))
    g.rotation.y = s.yaw

    const w = s.walk
    const sw = Math.sin(s.phase)
    const idle = 1 - w
    parts.legL.rotation.x = sw * 0.55 * w
    parts.legR.rotation.x = -sw * 0.55 * w
    parts.armL.rotation.x = -sw * 0.45 * w + Math.sin(s.time * 1.3) * 0.03 * idle
    parts.armR.rotation.x = sw * 0.45 * w - Math.sin(s.time * 1.3) * 0.03 * idle
    parts.hips.position.y = hipY + Math.abs(Math.cos(s.phase)) * 0.045 * w
    // Lean into the climb while walking; breathe while standing.
    parts.torso.rotation.x = 0.14 * w + Math.sin(s.time * 1.6) * 0.015 * idle
    parts.head.rotation.y = Math.sin(s.time * 0.35) * 0.45 * idle
    parts.head.rotation.x = -0.08 * w

    if (shadow.current) {
      const mat = shadow.current.material as { opacity: number }
      mat.opacity = 0.9 - skyAt(t).night * 0.5
    }
  })

  return (
    <group ref={root} name="HikerRig">
      <primitive object={scene} />
      <mesh ref={shadow} rotation-x={-Math.PI / 2} position-y={0.03} renderOrder={1}>
        <planeGeometry args={[1.3, 1.3]} />
        <meshBasicMaterial map={texture} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
    </group>
  )
}

// Tiny (9 KB): start it alongside the mountain instead of after it.
preloadModel(URL)
