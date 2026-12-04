import { useEffect, useMemo, useRef } from 'react'
import { type ThreeEvent, useFrame } from '@react-three/fiber'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PointLight,
  Points,
  PointsMaterial,
  Vector3,
} from 'three'
import { HOTSPOTS, activateHotspot } from '../lib/hotspots'
import { prefersReducedMotion } from '../lib/scroll'
import { skyAt } from '../lib/timeOfDay'
import { useStore } from '../store/useStore'
import { rig } from './CameraRig'
import { preparePalette } from './materials'
import { WIND_TIME, windMaterial } from './wind'
import { Glow } from './Atmosphere'
import { useModel } from './useModel'

const URL = '/models/arunika.glb'
const HIGHLIGHT = new Color('#C4502E')
const MAX_PICK_DISTANCE = 70
const REDUCED = prefersReducedMotion()
const EMBERS = 28

/** Sway at the tip, metres. */
const WIND_AMP: Record<string, number> = {
  Vegetation_Pines: 0.45,
  Vegetation_Broadleaf: 0.35,
  Vegetation_Shrubs: 0.18,
  Vegetation_Grass: 0.16,
  Vegetation_Flowers: 0.1,
}

/** Distant ranges: own colour, pulled toward the horizon by distance (aerial perspective). */
const BACKDROP: Record<string, { color: string; haze: number }> = {
  Backdrop_Ground: { color: '#55703F', haze: 0.45 },
  Backdrop_Ring_1: { color: '#3E5A3E', haze: 0.38 },
  Backdrop_Ring_2: { color: '#5F6E73', haze: 0.58 },
  Backdrop_Ring_3: { color: '#7D8A96', haze: 0.74 },
}

const keyOf = (o: Object3D) => (o.name.startsWith('Hotspot_') ? o.name.slice(8) : null)

/**
 * Gunung Arunika from Blender (blender/*.py -> public/models/arunika.glb).
 * One palette material for nearly everything; the flame and the warung window
 * are emissive. Hotspot_* meshes get their own material copy for highlighting.
 */
export function Arunika() {
  const { scene } = useModel(URL)
  const light = useRef<PointLight>(null)
  const embers = useRef<Points>(null)

  const { flame, firePos, hotspots, backdrops } = useMemo(() => {
    preparePalette(scene)
    const hotspots: { dom: string; mat: MeshStandardMaterial }[] = []
    const backdrops: { mat: MeshStandardMaterial; base: Color; haze: number }[] = []
    scene.traverse((o) => {
      const mesh = o as Mesh
      if (!mesh.isMesh) return
      const key = keyOf(mesh)
      if (key && HOTSPOTS[key]) {
        // Idempotent (StrictMode runs this twice): clone the shared palette
        // material once, so each hotspot can glow on its own.
        if (!mesh.userData.ownMaterial) {
          const mat = (mesh.material as MeshStandardMaterial).clone()
          mat.emissive = HIGHLIGHT.clone()
          mat.emissiveIntensity = 0
          mesh.material = mat
          mesh.userData.ownMaterial = true
        }
        hotspots.push({ dom: HOTSPOTS[key].dom, mat: mesh.material as MeshStandardMaterial })
      } else {
        // Only hotspots are pickable: keeps pointer raycasts cheap.
        mesh.raycast = () => {}
        // Idempotent like above. Vegetation sways; the far ranges fade into the sky.
        const wind = mesh.geometry.getAttribute('_wind') as BufferAttribute | undefined
        // Quantised to 8 bits on export; make sure the shader reads it as 0..1.
        if (wind && !wind.normalized && !(wind.array instanceof Float32Array)) wind.normalized = true
        if (!mesh.userData.ownMaterial && WIND_AMP[mesh.name] && wind) {
          mesh.material = windMaterial(mesh.material as MeshStandardMaterial, REDUCED ? 0 : WIND_AMP[mesh.name])
          mesh.userData.ownMaterial = true
        }
        const far = BACKDROP[mesh.name]
        if (far) {
          if (!mesh.userData.ownMaterial) {
            mesh.material = new MeshStandardMaterial({ flatShading: true, roughness: 1, fog: false })
            mesh.userData.ownMaterial = true
          }
          backdrops.push({ mat: mesh.material as MeshStandardMaterial, base: new Color(far.color), haze: far.haze })
        }
      }
    })
    const flame = scene.getObjectByName('Fire_Flame') as Mesh | undefined
    if (flame) {
      // The file says 6 (for Cycles); in the web that blows out to white.
      const m = flame.material as MeshStandardMaterial
      m.emissiveIntensity = 1
      m.toneMapped = false
      // Pure emission: lit by its own point light the base colour would wash out.
      m.color.set(0x000000)
    }
    const firePos = new Vector3()
    flame?.getWorldPosition(firePos)
    return { flame, firePos, hotspots, backdrops }
  }, [scene])

  const emberGeo = useMemo(() => {
    const g = new BufferGeometry()
    const pos = new Float32Array(EMBERS * 3)
    for (let i = 0; i < EMBERS; i++) pos[i * 3 + 1] = Math.random() * 2.5
    g.setAttribute('position', new BufferAttribute(pos, 3))
    return g
  }, [])
  const emberSeeds = useMemo(
    () => Array.from({ length: EMBERS }, () => ({ x: Math.random() - 0.5, z: Math.random() - 0.5, v: 0.5 + Math.random() })),
    [],
  )

  useEffect(() => () => {
    document.body.style.cursor = ''
  }, [])

  useFrame(({ clock }, dt) => {
    const time = clock.elapsedTime
    const sky = skyAt(rig.t)
    const fire = sky.fire
    WIND_TIME.value = time
    for (const b of backdrops) b.mat.color.copy(b.base).lerp(sky.horizon, b.haze)
    // Flicker: two incommensurate sines read as noise and cost nothing.
    const flick = REDUCED ? 1 : 0.82 + Math.sin(time * 13.1) * 0.08 + Math.sin(time * 7.3 + 1.7) * 0.1
    if (light.current) light.current.intensity = fire * 60 * flick
    if (flame && !REDUCED) {
      flame.scale.set(1 + Math.sin(time * 9.7) * 0.06, flick * 1.1, 1 + Math.cos(time * 8.3) * 0.06)
      flame.rotation.y = Math.sin(time * 2.1) * 0.4
    }

    // Embers rise and recycle above the fire, only once it is lit.
    const pts = embers.current
    if (pts) {
      pts.visible = fire > 0.05 && !REDUCED
      ;(pts.material as PointsMaterial).opacity = fire
      if (pts.visible) {
        const a = emberGeo.attributes.position as BufferAttribute
        for (let i = 0; i < EMBERS; i++) {
          let y = a.getY(i) + dt * emberSeeds[i].v
          if (y > 2.6) y = 0.2
          const sway = Math.sin(time * 2 + i) * 0.12 * y
          a.setXYZ(i, emberSeeds[i].x * 0.5 + sway, y, emberSeeds[i].z * 0.5)
        }
        a.needsUpdate = true
      }
    }

    // Hotspot glow follows the shared "hot" id (set from 3D or from the panel).
    const hot = useStore.getState().hot
    for (const h of hotspots) {
      const target = h.dom === hot ? 0.55 : 0
      h.mat.emissiveIntensity = MathUtils.damp(h.mat.emissiveIntensity, target, 10, dt)
    }
  })

  // The 3D side only clears a highlight it set itself, never one coming from
  // the panel (the canvas fires pointerout when the mouse moves onto the panel).
  const own = useRef<string | null>(null)
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    const key = keyOf(e.object)
    if (!key || e.distance > MAX_PICK_DISTANCE) return onOut()
    const dom = HOTSPOTS[key].dom
    own.current = dom
    if (useStore.getState().hot !== dom) useStore.getState().setHot(dom)
    document.body.style.cursor = 'pointer'
  }
  const onOut = () => {
    const st = useStore.getState()
    if (own.current && st.hot === own.current) st.setHot(null)
    own.current = null
    document.body.style.cursor = ''
  }
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    const key = keyOf(e.object)
    if (key && e.distance <= MAX_PICK_DISTANCE) activateHotspot(key)
  }

  return (
    <>
      <primitive object={scene} onPointerMove={onMove} onPointerOut={onOut} onClick={onClick} />
      <pointLight ref={light} position={[firePos.x, firePos.y + 1, firePos.z]} color="#FF8A3D" distance={22} decay={1.6} />
      <Glow
        position={new Vector3(firePos.x, firePos.y + 0.7, firePos.z)}
        color="#FF8A3D"
        size={5}
        strength={() => skyAt(rig.t).fire * 0.9}
      />
      <points ref={embers} geometry={emberGeo} position={firePos}>
        <pointsMaterial color="#FFB774" size={0.07} transparent depthWrite={false} blending={AdditiveBlending} />
      </points>
    </>
  )
}

