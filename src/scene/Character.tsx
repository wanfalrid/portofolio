import { useEffect, useMemo, useRef } from 'react'
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import { CanvasTexture, Group, MathUtils, Mesh, Object3D, Vector3 } from 'three'
import { TrailPath } from '../lib/curves'
import { prefersReducedMotion } from '../lib/scroll'
import { skyAt } from '../lib/timeOfDay'
import { useStore } from '../store/useStore'
import { rig } from './CameraRig'
import { preparePalette } from './materials'
import { useModel } from './useModel'

const TRAIL_LEN = TrailPath.getLength()
const STRIDE = 1.35 // metres per full walk cycle
const MAX_GAIT = 3.2 // m/s: faster scrolling slides, the legs never blur
const REDUCED = prefersReducedMotion()
const WAVE_S = 2.4

const p = new Vector3()
const tan = new Vector3()
const side = new Vector3()
const head = new Vector3()

function lerpAngle(a: number, b: number, k: number) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a))
  return a + d * k
}

let blob: CanvasTexture | null = null
function blobTexture() {
  if (blob) return blob
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, 'rgba(31,28,25,0.55)')
  grad.addColorStop(0.6, 'rgba(31,28,25,0.22)')
  grad.addColorStop(1, 'rgba(31,28,25,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 64, 64)
  blob = new CanvasTexture(c)
  return blob
}

export interface CharacterProps {
  url: string
  /** Node name prefix in the glb: Hiker_Hips, Companion_Hips, ... */
  prefix: string
  /** Metres behind the hiker along the trail (0 = the hiker). */
  behind?: number
  /** Metres to the side of the trail (+ = left of walking direction). */
  aside?: number
  /** Matches the speech bubble's `who`. */
  who: 'hiker' | 'companion'
  onClick: () => void
  onHover?: (over: boolean) => void
}

/**
 * A walker on the trail. Walk and idle are procedural: the gait advances with
 * the distance actually covered, so the legs stop when the camera rests at a
 * stop; then the character breathes, looks around and turns toward the camera.
 * Clicking waves (and whatever the owner does in onClick).
 */
export function Character({ url, prefix, behind = 0, aside = 0, who, onClick, onHover }: CharacterProps) {
  const { scene } = useModel(url)
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const root = useRef<Group>(null)
  const shadow = useRef<Mesh>(null)
  const state = useRef({ prevT: rig.t, speed: 0, walk: 0, phase: 0, yaw: 0, time: 0, wave: -1 })
  const behindT = behind / TRAIL_LEN

  const parts = useMemo(() => {
    const get = (n: string) => scene.getObjectByName(`${prefix}_${n}`) as Object3D
    return {
      hips: get('Hips'),
      torso: get('Torso'),
      head: get('Head'),
      armL: get('Arm_L'),
      armR: get('Arm_R'),
      legL: get('Leg_L'),
      legR: get('Leg_R'),
    }
  }, [scene, prefix])
  const hipY = useMemo(() => parts.hips.position.y, [parts])

  useEffect(() => preparePalette(scene), [scene])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const s = state.current
    s.time += dt
    const t = MathUtils.clamp(rig.t - behindT, 0, 1)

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
    side.set(-tan.z, 0, tan.x).normalize()
    g.position.copy(p).addScaledVector(side, aside)

    const trailYaw = Math.atan2(tan.x, tan.z)
    const camYaw = Math.atan2(camera.position.x - g.position.x, camera.position.z - g.position.z)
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
    parts.armR.rotation.z = 0
    parts.hips.position.y = hipY + Math.abs(Math.cos(s.phase)) * 0.045 * w
    parts.torso.rotation.x = 0.14 * w + Math.sin(s.time * 1.6) * 0.015 * idle
    parts.head.rotation.y = Math.sin(s.time * 0.35 + behind) * 0.45 * idle
    parts.head.rotation.x = -0.08 * w

    // Wave: right arm up, hand swinging, for a couple of seconds after a click.
    if (s.wave >= 0) {
      s.wave += dt
      const k = Math.min(1, s.wave / 0.25) * Math.min(1, (WAVE_S - s.wave) / 0.3)
      parts.armR.rotation.x = MathUtils.lerp(parts.armR.rotation.x, Math.PI * 0.95, k)
      parts.armR.rotation.z = Math.sin(s.wave * 12) * 0.35 * k
      parts.head.rotation.y *= 1 - k
      if (s.wave > WAVE_S) s.wave = -1
    }

    if (shadow.current) {
      ;(shadow.current.material as { opacity: number }).opacity = 0.9 - skyAt(t).night * 0.5
    }

    // Keep the speech bubble pinned above this character's head.
    const bubble = useStore.getState().bubble
    if (bubble?.who === who) {
      const el = document.getElementById('speech')
      if (el) {
        parts.head.getWorldPosition(head)
        head.y += 0.55
        head.project(camera)
        el.style.setProperty('--x', `${((head.x + 1) / 2) * size.width}px`)
        el.style.setProperty('--y', `${((1 - head.y) / 2) * size.height}px`)
        el.dataset.offscreen = String(head.z > 1)
      }
    }
  })

  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    document.body.style.cursor = 'pointer'
    onHover?.(true)
  }
  const out = () => {
    document.body.style.cursor = ''
    onHover?.(false)
  }
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (!REDUCED) state.current.wave = 0
    onClick()
  }

  return (
    <group ref={root} name={`${prefix}Rig`}>
      <primitive object={scene} onPointerOver={over} onPointerOut={out} onClick={click} />
      <mesh ref={shadow} rotation-x={-Math.PI / 2} position-y={0.03} renderOrder={1} raycast={() => null}>
        <planeGeometry args={[1.3, 1.3]} />
        <meshBasicMaterial map={blobTexture()} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
    </group>
  )
}
