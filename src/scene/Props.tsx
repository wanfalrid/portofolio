import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, InstancedMesh, Object3D, PointLight, Vector3 } from 'three'
import { TrailPath } from '../lib/curves'
import { STATIONS } from '../lib/stations'
import { PEAK_HEIGHT, heightAt, mulberry32 } from '../lib/terrain'
import { skyAt } from '../lib/timeOfDay'
import { rig } from './CameraRig'

/**
 * Phase 1 placeholders built from primitives. Names follow the Blender
 * convention (POS_0..POS_4) so Phase 2 can swap them one for one.
 */

const ACCENT = '#C4502E'
const MARKER = '#D9432F'
const WOOD = '#8A6A4C'
const WOOD_DARK = '#5E4634'
const STONE = '#8C7D6E'

/** Position beside the trail at t, plus a yaw that faces along the trail. */
function anchor(t: number, side: number) {
  const p = TrailPath.getPointAt(t)
  const tan = TrailPath.getTangentAt(t)
  const right = new Vector3(-tan.z, 0, tan.x).normalize()
  const pos = p.clone().addScaledVector(right, side)
  pos.y = heightAt(pos.x, pos.z)
  const yaw = Math.atan2(tan.x, tan.z)
  return { pos, yaw }
}

function Marker({ height = 2.2 }: { height?: number }) {
  return (
    <group>
      <mesh position={[0, height / 2, 0]}>
        <cylinderGeometry args={[0.09, 0.11, height, 5]} />
        <meshStandardMaterial color={WOOD_DARK} flatShading />
      </mesh>
      <mesh position={[0.32, height - 0.25, 0]}>
        <boxGeometry args={[0.6, 0.36, 0.04]} />
        <meshStandardMaterial color={MARKER} flatShading />
      </mesh>
    </group>
  )
}

function Basecamp() {
  return (
    <group>
      {/* Gapura */}
      {[-2.2, 2.2].map((x) => (
        <mesh key={x} position={[x, 1.8, 0]}>
          <boxGeometry args={[0.35, 3.6, 0.35]} />
          <meshStandardMaterial color={WOOD} flatShading />
        </mesh>
      ))}
      <mesh position={[0, 3.75, 0]}>
        <boxGeometry args={[5.4, 0.4, 0.5]} />
        <meshStandardMaterial color={WOOD_DARK} flatShading />
      </mesh>
      <mesh position={[0, 3.15, 0.05]}>
        <boxGeometry args={[3, 0.7, 0.08]} />
        <meshStandardMaterial color="#E6E0CC" flatShading />
      </mesh>
      {/* Warung */}
      <group position={[6, 0, 3]} rotation={[0, -0.5, 0]}>
        <mesh position={[0, 1.1, 0]}>
          <boxGeometry args={[3.2, 2.2, 2.4]} />
          <meshStandardMaterial color="#B08A63" flatShading />
        </mesh>
        <mesh position={[0, 2.75, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[2.6, 1.3, 4]} />
          <meshStandardMaterial color={ACCENT} flatShading />
        </mesh>
        <mesh position={[0, 1.3, 1.22]}>
          <planeGeometry args={[1.4, 0.7]} />
          <meshStandardMaterial color="#FFD9A0" emissive="#FFB774" emissiveIntensity={0.6} />
        </mesh>
      </group>
    </group>
  )
}

function GearStop() {
  const gear: [number, number, string][] = [
    [-1.6, 0.6, '#46663F'],
    [-0.4, 1.4, '#E6E0CC'],
    [0.9, 1.2, '#D9432F'],
    [1.9, 0.3, '#3E4C6E'],
    [0.3, -0.2, '#A3A86A'],
  ]
  return (
    <group>
      <mesh position={[0, 0.75, -1.2]} rotation={[0.15, 0.3, 0]}>
        <boxGeometry args={[0.9, 1.5, 0.6]} />
        <meshStandardMaterial color={ACCENT} flatShading />
      </mesh>
      <mesh position={[0.3, 0.05, 0.6]}>
        <boxGeometry args={[5, 0.06, 2.6]} />
        <meshStandardMaterial color="#6B5E54" flatShading />
      </mesh>
      {gear.map(([x, z, c], i) => (
        <mesh key={i} position={[x, 0.25, z]} rotation={[0, i * 0.7, 0]}>
          <boxGeometry args={[0.7, 0.35, 0.5]} />
          <meshStandardMaterial color={c} flatShading />
        </mesh>
      ))}
    </group>
  )
}

function SignStop() {
  const planks = [0.4, -0.3, 0.9, -0.8, 0.2, -0.5]
  return (
    <group>
      <mesh position={[0, 1.7, 0]}>
        <cylinderGeometry args={[0.14, 0.16, 3.4, 6]} />
        <meshStandardMaterial color={WOOD_DARK} flatShading />
      </mesh>
      {planks.map((yaw, i) => (
        <mesh key={i} position={[0, 3.0 - i * 0.42, 0]} rotation={[0, yaw, 0]}>
          <boxGeometry args={[2.1, 0.32, 0.06]} />
          <meshStandardMaterial color={i === 0 ? MARKER : WOOD} flatShading />
        </mesh>
      ))}
    </group>
  )
}

function ShelterStop() {
  return (
    <group>
      <mesh position={[0, 1.2, 0]} rotation={[0, 0, 0]}>
        <cylinderGeometry args={[0.01, 2.2, 2.4, 3, 1, false]} />
        <meshStandardMaterial color="#6B5E54" flatShading />
      </mesh>
      <mesh position={[2.6, 2, 0.6]}>
        <cylinderGeometry args={[0.05, 0.06, 4, 5]} />
        <meshStandardMaterial color="#E6E0CC" flatShading />
      </mesh>
      <mesh position={[3.2, 3.6, 0.6]}>
        <boxGeometry args={[1.2, 0.7, 0.03]} />
        <meshStandardMaterial color={MARKER} flatShading />
      </mesh>
    </group>
  )
}

function Fire() {
  const light = useRef<PointLight>(null)
  useFrame(() => {
    if (light.current) light.current.intensity = skyAt(rig.t).fire * 40
  })
  return (
    <group position={[2.4, 0, 1.6]}>
      <mesh position={[0, 0.45, 0]}>
        <coneGeometry args={[0.4, 0.9, 5]} />
        <meshStandardMaterial color="#FF8A3D" emissive="#FF8A3D" emissiveIntensity={2} />
      </mesh>
      {[0, 1.2, 2.4, 3.6, 4.8].map((a) => (
        <mesh key={a} position={[Math.cos(a) * 0.65, 0.12, Math.sin(a) * 0.65]}>
          <dodecahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial color={STONE} flatShading />
        </mesh>
      ))}
      <pointLight ref={light} color="#FF8A3D" distance={18} decay={1.6} position={[0, 1, 0]} />
    </group>
  )
}

function SummitStop() {
  return (
    <group>
      {/* Tent */}
      <mesh position={[-2, 0.9, 1.5]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.6, 1.8, 4]} />
        <meshStandardMaterial color={ACCENT} flatShading />
      </mesh>
      <Fire />
      {/* Tugu puncak */}
      <mesh position={[0, 1.3, -1.5]}>
        <boxGeometry args={[0.8, 2.6, 0.8]} />
        <meshStandardMaterial color="#E6E0CC" flatShading />
      </mesh>
      <mesh position={[0, 2.75, -1.5]}>
        <coneGeometry args={[0.55, 0.4, 4]} />
        <meshStandardMaterial color="#E6E0CC" flatShading />
      </mesh>
    </group>
  )
}

const STOP_SCENES = [Basecamp, GearStop, SignStop, ShelterStop, SummitStop]
const SIDES = [0, -5, -4.5, -5, -4]

export function Stops() {
  const anchors = useMemo(() => STATIONS.map((s, i) => anchor(s.t, SIDES[i])), [])
  return (
    <>
      {STATIONS.map((s, i) => {
        const Stop = STOP_SCENES[i]
        const { pos, yaw } = anchors[i]
        return (
          <group key={s.id} name={`POS_${i}`} position={pos} rotation={[0, yaw, 0]}>
            <Stop />
            {i > 0 && (
              <group position={[2.2, 0, 0]}>
                <Marker />
              </group>
            )}
          </group>
        )
      })}
    </>
  )
}

/** Instanced placeholder forest, kept off the trail. */
export function Trees({ count = 520 }: { count?: number }) {
  const ref = useRef<InstancedMesh>(null)
  const trailPts = useMemo(() => TrailPath.getSpacedPoints(160), [])

  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const rand = mulberry32(7)
    const dummy = new Object3D()
    const colors = [new Color('#2E4A35'), new Color('#46663F'), new Color('#3A5A3B')]
    let placed = 0
    let tries = 0
    while (placed < count && tries < count * 20) {
      tries++
      const r = 20 + rand() * 140
      const a = rand() * Math.PI * 2
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      const h = heightAt(x, z)
      if (h / PEAK_HEIGHT > 0.5) continue
      let near = false
      for (const p of trailPts) {
        if ((p.x - x) ** 2 + (p.z - z) ** 2 < 16) {
          near = true
          break
        }
      }
      if (near) continue
      const s = 0.9 + rand() * 1.1
      dummy.position.set(x, h + 1.4 * s, z)
      dummy.rotation.set(0, rand() * Math.PI, 0)
      dummy.scale.set(s, s * (0.9 + rand() * 0.5), s)
      dummy.updateMatrix()
      mesh.setMatrixAt(placed, dummy.matrix)
      mesh.setColorAt(placed, colors[Math.floor(rand() * colors.length)])
      placed++
    }
    mesh.count = placed
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [count, trailPts])

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} name="Trees">
      <coneGeometry args={[1.1, 3.2, 6]} />
      <meshStandardMaterial flatShading roughness={1} />
    </instancedMesh>
  )
}

const walker = new Vector3()

/** Stand-in for the hiker (Phase 3): a capsule that walks with the scroll. */
export function HikerMarker() {
  const ref = useRef<Object3D>(null)
  useFrame(() => {
    TrailPath.getPointAt(rig.t, walker)
    ref.current?.position.set(walker.x, walker.y + 0.9, walker.z)
  })
  return (
    <mesh ref={ref} name="HikerPlaceholder">
      <capsuleGeometry args={[0.35, 0.9, 3, 6]} />
      <meshStandardMaterial color={ACCENT} flatShading />
    </mesh>
  )
}
