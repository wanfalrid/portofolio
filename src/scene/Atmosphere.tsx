import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Points,
  PointsMaterial,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { STATIONS } from '../lib/stations'
import { prefersReducedMotion } from '../lib/scroll'
import { mulberry } from '../lib/random'
import { skyAt } from '../lib/timeOfDay'
import { rig } from './CameraRig'

const REDUCED = prefersReducedMotion()
const WHITE = new Color('#ffffff')
const dummy = new Object3D()

function softDot(stops: [number, string][]) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [at, col] of stops) grad.addColorStop(at, col)
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  return new CanvasTexture(c)
}

/* ------------------------------------------------------------------ clouds */

/** Low-poly cumulus: a few squashed icosahedra per cloud, all merged into one mesh. */
function Clouds() {
  const ref = useRef<Mesh>(null)
  const { geometry, material } = useMemo(() => {
    const rand = mulberry(9)
    const parts: BufferGeometry[] = []
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + rand() * 0.2
      const r = 520 + rand() * 650
      const cx = Math.cos(a) * r
      const cz = Math.sin(a) * r
      const cy = 290 + rand() * 170
      const puffs = 4 + Math.floor(rand() * 4)
      const len = 40 + rand() * 60
      for (let k = 0; k < puffs; k++) {
        const s = 14 + rand() * 22 * (1 - Math.abs(k / puffs - 0.5))
        const g = new IcosahedronGeometry(s, 1)
        g.scale(1.25, 0.62, 1)
        g.rotateY(rand() * Math.PI)
        g.translate(cx + (k / puffs - 0.5) * len, cy + rand() * 8, cz + (rand() - 0.5) * 24)
        g.deleteAttribute('normal')
        g.deleteAttribute('uv')
        parts.push(g)
      }
    }
    const geometry = mergeGeometries(parts)!
    const material = new MeshStandardMaterial({ flatShading: true, roughness: 1, fog: false })
    return { geometry, material }
  }, [])

  useFrame((_, dt) => {
    const sky = skyAt(rig.t)
    // Lit side of a cloud is the light colour; the night turns them to slate.
    material.color.copy(WHITE).lerp(sky.light, 0.35).lerp(sky.horizon, 0.25 + sky.night * 0.5)
    material.emissive.copy(sky.horizon).multiplyScalar(0.25 + sky.night * 0.1)
    if (ref.current && !REDUCED) ref.current.rotation.y += dt * 0.004
  })

  return <mesh ref={ref} geometry={geometry} material={material} />
}

/* ------------------------------------------------------------------ birds */

/** A small flock circling the mountain in daylight. Wings flap by scaling. */
function Birds() {
  const COUNT = 9
  const ref = useRef<InstancedMesh>(null)
  const geometry = useMemo(() => {
    // Two thin triangles: a "V" seen from anywhere.
    const g = new BufferGeometry()
    g.setAttribute(
      'position',
      new BufferAttribute(new Float32Array([0, 0, 0.35, -1.1, 0.25, -0.1, 0, 0, -0.35, 0, 0, 0.35, 1.1, 0.25, -0.1, 0, 0, -0.35]), 3),
    )
    return g
  }, [])
  const seeds = useMemo(() => {
    const rand = mulberry(3)
    return Array.from({ length: COUNT }, (_, i) => ({ off: (i % 3) * 4 + rand() * 3, lane: rand() * 6, phase: rand() * 6 }))
  }, [])

  useFrame(({ clock }) => {
    const m = ref.current
    if (!m) return
    const day = 1 - MathUtils.smoothstep(rig.t, STATIONS[2].t, STATIONS[3].t)
    m.visible = day > 0.05
    if (!m.visible) return
    const time = REDUCED ? 0 : clock.elapsedTime
    for (let i = 0; i < COUNT; i++) {
      const s = seeds[i]
      const a = time * 0.05 + s.off * 0.012
      const r = 210 + s.lane * 6
      dummy.position.set(Math.cos(a) * r, 150 + s.lane * 3 + Math.sin(time * 0.6 + s.phase) * 2, Math.sin(a) * r)
      dummy.lookAt(Math.cos(a + 0.05) * r, dummy.position.y, Math.sin(a + 0.05) * r)
      const flap = 0.45 + Math.abs(Math.sin(time * 7 + s.phase)) * 0.75
      dummy.scale.set(1.6, flap * 1.6, 1.6)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={ref} args={[geometry, undefined, COUNT]} frustumCulled={false}>
      <meshBasicMaterial color="#2B2622" side={DoubleSide} />
    </instancedMesh>
  )
}

/* ------------------------------------------------------------------ fireflies */

/** Fireflies around the summit camp once night falls. */
function Fireflies({ center }: { center: Vector3 }) {
  const COUNT = 60
  const ref = useRef<Points>(null)
  const { geometry, seeds } = useMemo(() => {
    const rand = mulberry(17)
    const seeds = Array.from({ length: COUNT }, () => ({
      a: rand() * Math.PI * 2,
      r: 3 + rand() * 26,
      h: 0.4 + rand() * 2.6,
      sp: 0.2 + rand() * 0.5,
      ph: rand() * 10,
    }))
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(COUNT * 3), 3))
    return { geometry: g, seeds }
  }, [])
  const tex = useMemo(() => softDot([[0, 'rgba(255,240,170,1)'], [0.25, 'rgba(230,240,140,0.6)'], [1, 'rgba(0,0,0,0)']]), [])

  useFrame(({ clock }) => {
    const p = ref.current
    if (!p) return
    const night = skyAt(rig.t).night
    p.visible = night > 0.2
    if (!p.visible) return
    const time = REDUCED ? 0 : clock.elapsedTime
    const pos = geometry.attributes.position as BufferAttribute
    for (let i = 0; i < COUNT; i++) {
      const s = seeds[i]
      const a = s.a + time * s.sp * 0.2
      pos.setXYZ(
        i,
        center.x + Math.cos(a) * s.r + Math.sin(time * s.sp + s.ph) * 0.8,
        center.y + s.h + Math.sin(time * s.sp * 2 + s.ph) * 0.4,
        center.z + Math.sin(a) * s.r,
      )
    }
    pos.needsUpdate = true
    // Blink as a group: each fly would need its own attribute; this reads fine.
    ;(p.material as PointsMaterial).opacity = (night - 0.2) * (0.75 + Math.sin(time * 3) * 0.25)
  })

  return (
    <points ref={ref} geometry={geometry} frustumCulled={false}>
      <pointsMaterial map={tex} size={0.55} transparent depthWrite={false} blending={AdditiveBlending} color="#F4F0A0" />
    </points>
  )
}

/* ------------------------------------------------------------------ morning mist */

/** Soft banks of mist on the plain and the lower slopes; they burn off by Post 1. */
function Mist() {
  const group = useRef<Group>(null)
  const tex = useMemo(() => softDot([[0, 'rgba(255,255,255,0.9)'], [0.5, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]), [])
  const sprites = useMemo(() => {
    const rand = mulberry(23)
    // Few and wide: every sprite is a draw call.
    return Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2 + rand() * 0.4
      const r = 270 + rand() * 230
      return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 6 + rand() * 28, s: 200 + rand() * 160 }
    })
  }, [])
  const material = useMemo(
    () => new SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: 0.5 }),
    [tex],
  )

  useFrame(({ clock }) => {
    const sky = skyAt(rig.t)
    const k = 1 - MathUtils.smoothstep(rig.t, 0.02, STATIONS[1].t)
    material.opacity = 0.42 * k
    material.color.copy(sky.horizon).lerp(WHITE, 0.4)
    if (group.current) {
      group.current.visible = k > 0.01
      if (!REDUCED) group.current.rotation.y = Math.sin(clock.elapsedTime * 0.02) * 0.03
    }
  })

  return (
    <group ref={group}>
      {sprites.map((m, i) => (
        <sprite
          key={i}
          material={material}
          position={[m.x, m.y, m.z]}
          scale={[m.s, m.s * 0.32, 1]}
          renderOrder={2}
        />
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ glow */

/** Soft additive halo, for the campfire: reads as bloom without a post pass. */
export function Glow({ position, color, size, strength }: { position: Vector3; color: string; size: number; strength: () => number }) {
  const ref = useRef<Sprite>(null)
  const material = useMemo(
    () =>
      new SpriteMaterial({
        map: softDot([[0, 'rgba(255,255,255,0.85)'], [0.3, 'rgba(255,255,255,0.3)'], [1, 'rgba(255,255,255,0)']]),
        color: new Color(color),
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        fog: false,
      }),
    [color],
  )
  useFrame(({ clock }) => {
    const s = strength()
    material.opacity = s * (REDUCED ? 1 : 0.85 + Math.sin(clock.elapsedTime * 11) * 0.08)
    if (ref.current) ref.current.visible = s > 0.02
  })
  return <sprite ref={ref} material={material} position={position} scale={[size, size, 1]} />
}

export function Atmosphere({ summit }: { summit: Vector3 }) {
  return (
    <>
      <Clouds />
      <Birds />
      <Mist />
      <Fireflies center={summit} />
    </>
  )
}

