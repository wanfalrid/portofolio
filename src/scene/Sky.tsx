import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  Mesh,
  Points,
  PointsMaterial,
  ShaderMaterial,
  Vector3,
} from 'three'
import { CameraPath, LookPath } from '../lib/curves'
import { STATIONS } from '../lib/stations'
import { skyAt } from '../lib/timeOfDay'
import { mulberry } from '../lib/random'
import { rig } from './CameraRig'

const NEUTRAL = new Color('#F4EDE0')
const UP = new Vector3(0, 1, 0)
const DOME_R = 1800
const STAR_COUNT = 700

/**
 * Direction of a celestial disc that sits in frame at stop i: the camera's
 * view direction there, turned `left` radians to the left (the panel covers
 * the right), raised by `elev` radians.
 */
function discDir(i: number, left: number, elev: number) {
  const t = STATIONS[i].t
  const d = LookPath.getPoint(t).sub(CameraPath.getPoint(t))
  d.y = 0
  d.normalize().applyAxisAngle(UP, left)
  return d.multiplyScalar(Math.cos(elev)).addScaledVector(UP, Math.sin(elev)).normalize()
}

const SUN_GOLDEN = discDir(2, 0.35, 0.2)
const SUN_SET = discDir(3, 0.35, 0.05)
const SUN_GONE = discDir(3, 0.35, -0.12)
// Low, so it sits in the summit shot above the horizon, left of the panel.
const MOON = discDir(4, 0.22, 0.13)
const C_GOLDEN = new Color('#FFE2B0')
const C_SET = new Color('#FFA066')
const C_MOON = new Color('#E9EEF7')

const disc = { dir: new Vector3(), color: new Color(), amount: 0, size: 0.03 }
const smooth = (x: number) => x * x * (3 - 2 * x)

/** Sun from golden hour to sunset, sinking out; then the moon rises at the summit. */
function discAt(t: number) {
  const t2 = STATIONS[2].t
  const t3 = STATIONS[3].t
  const mid = (t3 + STATIONS[4].t) / 2
  if (t < t2) {
    disc.dir.copy(SUN_GOLDEN)
    disc.color.copy(C_GOLDEN)
    disc.amount = smooth(Math.max(0, (t - (t2 - 0.1)) / 0.1))
    disc.size = 0.032
  } else if (t < t3) {
    const u = smooth((t - t2) / (t3 - t2))
    disc.dir.copy(SUN_GOLDEN).lerp(SUN_SET, u).normalize()
    disc.color.copy(C_GOLDEN).lerp(C_SET, u)
    disc.amount = 1
    disc.size = 0.032 + u * 0.01
  } else if (t < mid) {
    const u = (t - t3) / (mid - t3)
    disc.dir.copy(SUN_SET).lerp(SUN_GONE, u).normalize()
    disc.color.copy(C_SET)
    disc.amount = 1 - smooth(u)
    disc.size = 0.042
  } else {
    const u = (t - mid) / (1 - mid)
    disc.dir.copy(MOON)
    disc.color.copy(C_MOON)
    disc.amount = smooth(Math.min(1, u * 1.4))
    disc.size = 0.022
  }
  return disc
}

function starGeometry() {
  const rand = mulberry(42)
  const pos = new Float32Array(STAR_COUNT * 3)
  const r0 = DOME_R - 100
  for (let i = 0; i < STAR_COUNT; i++) {
    // Upper hemisphere, a little denser toward the horizon.
    const y = Math.pow(rand(), 1.6) * 0.95 + 0.03
    const a = rand() * Math.PI * 2
    const r = Math.sqrt(1 - y * y)
    pos.set([Math.cos(a) * r * r0, y * r0, Math.sin(a) * r * r0], i * 3)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  return g
}

/** Gradient sky dome with sun/moon disc, stars, fog and the two lights, all driven by the trail position. */
export function Sky() {
  const scene = useThree((s) => s.scene)
  const sun = useRef<DirectionalLight>(null)
  const hemi = useRef<HemisphereLight>(null)
  const dome = useRef<Mesh>(null)
  const stars = useRef<Points>(null)
  const starGeo = useMemo(starGeometry, [])

  const material = useMemo(
    () =>
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new Color() },
          horizon: { value: new Color() },
          discDir: { value: new Vector3(0, 1, 0) },
          discColor: { value: new Color() },
          discAmount: { value: 0 },
          discSize: { value: 0.03 },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 top;
          uniform vec3 horizon;
          uniform vec3 discDir;
          uniform vec3 discColor;
          uniform float discAmount;
          uniform float discSize;
          varying vec3 vDir;
          void main() {
            vec3 dir = normalize(vDir);
            float k = pow(clamp(dir.y * 1.6 + 0.05, 0.0, 1.0), 0.7);
            vec3 col = mix(horizon, top, k);
            float d = dot(dir, discDir);
            float edge = cos(discSize);
            float core = smoothstep(edge - 0.00012, edge + 0.00012, d);
            float glow = pow(max(d, 0.0), 260.0) * 0.45 + pow(max(d, 0.0), 24.0) * 0.12;
            col = mix(col, discColor, clamp(core + glow, 0.0, 1.0) * discAmount);
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  )

  const fog = useMemo(() => new Fog('#E6E0CC', 150, 900), [])
  useEffect(() => {
    scene.fog = fog
    return () => {
      scene.fog = null
    }
  }, [scene, fog])

  useFrame(({ camera }) => {
    const sky = skyAt(rig.t)
    const u = material.uniforms
    u.top.value.copy(sky.top)
    u.horizon.value.copy(sky.horizon)
    const d = discAt(rig.t)
    u.discDir.value.copy(d.dir)
    u.discColor.value.copy(d.color)
    u.discAmount.value = d.amount
    u.discSize.value = d.size

    fog.color.copy(sky.horizon)
    // Morning mist is thick; the night is clear.
    fog.near = 120 + rig.t * 200
    fog.far = 750 + rig.t * 650

    if (sun.current) {
      sun.current.color.copy(sky.light)
      sun.current.intensity = sky.sun
      // Key light from above and beside the camera, so the faces we look at
      // are lit and the low-poly facets still read.
      sun.current.position.set(camera.position.x + 200, camera.position.y + 300, camera.position.z - 100)
      sun.current.target.position.copy(camera.position)
      sun.current.target.updateMatrixWorld()
    }
    if (hemi.current) {
      // Fill light: the sky tint pulled halfway to neutral, so golden hour
      // and sunset stay warm without drowning every face in orange.
      hemi.current.color.copy(sky.top).lerp(NEUTRAL, 0.5)
      hemi.current.intensity = sky.ambient
    }
    // Dome and stars follow the camera so they never clip.
    dome.current?.position.copy(camera.position)
    if (stars.current) {
      stars.current.position.copy(camera.position)
      const night = sky.night * sky.night
      stars.current.visible = night > 0.01
      ;(stars.current.material as PointsMaterial).opacity = night
    }
  })

  return (
    <>
      <mesh ref={dome} material={material} renderOrder={-1} frustumCulled={false}>
        <sphereGeometry args={[DOME_R, 32, 16]} />
      </mesh>
      <points ref={stars} geometry={starGeo} frustumCulled={false}>
        <pointsMaterial color="#E9EEF7" size={2.2} sizeAttenuation={false} transparent fog={false} depthWrite={false} />
      </points>
      <hemisphereLight ref={hemi} groundColor="#4A3F38" />
      <directionalLight ref={sun} />
    </>
  )
}
