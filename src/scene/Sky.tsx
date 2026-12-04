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
  ShaderMaterial,
  Vector3,
} from 'three'
import { CameraPath, LookPath } from '../lib/curves'
import { STATIONS } from '../lib/stations'
import { skyAt } from '../lib/timeOfDay'
import { mulberry } from '../lib/random'
import { rig } from './CameraRig'
import { prefersReducedMotion } from '../lib/scroll'

const NEUTRAL = new Color('#F4EDE0')
const UP = new Vector3(0, 1, 0)
const DOME_R = 1800
const STAR_COUNT = 900
const REDUCED = prefersReducedMotion()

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
  const phase = new Float32Array(STAR_COUNT)
  const size = new Float32Array(STAR_COUNT)
  for (let i = 0; i < STAR_COUNT; i++) {
    phase[i] = rand() * 6.283
    size[i] = 1.4 + Math.pow(rand(), 3) * 2.8
  }
  g.setAttribute('aPhase', new BufferAttribute(phase, 1))
  g.setAttribute('aSize', new BufferAttribute(size, 1))
  return g
}

/** Stars that twinkle each on their own beat. Size in pixels, no fog. */
function starMaterial() {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uScale: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      attribute float aSize;
      uniform float uTime;
      uniform float uScale;
      varying float vTw;
      void main() {
        vTw = 0.65 + 0.35 * sin(uTime * (1.3 + fract(aPhase) * 2.0) + aPhase * 7.0);
        gl_PointSize = aSize * uScale * (0.8 + 0.4 * vTw);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying float vTw;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.1, d);
        gl_FragColor = vec4(vec3(0.92, 0.94, 0.98), a * vTw * uOpacity);
      }`,
  })
}

/** Gradient sky dome with sun/moon disc, stars, fog and the two lights, all driven by the trail position. */
export function Sky() {
  const scene = useThree((s) => s.scene)
  const sun = useRef<DirectionalLight>(null)
  const hemi = useRef<HemisphereLight>(null)
  const dome = useRef<Mesh>(null)
  const stars = useRef<Points>(null)
  const starGeo = useMemo(starGeometry, [])
  const starMat = useMemo(starMaterial, [])
  const dpr = useThree((s) => s.viewport.dpr)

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
          glowAmount: { value: 0 },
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
          uniform float glowAmount;
          varying vec3 vDir;
          void main() {
            vec3 dir = normalize(vDir);
            float k = pow(clamp(dir.y * 1.6 + 0.05, 0.0, 1.0), 0.7);
            vec3 col = mix(horizon, top, k);
            // A brighter band hugging the horizon all round...
            col = mix(col, horizon * 1.06, pow(1.0 - k, 4.0) * 0.35);
            // ...and a warm wash on the side of the sun (or the moon).
            vec3 flatDir = normalize(vec3(dir.x, 0.0, dir.z) + 1e-5);
            vec3 flatSun = normalize(vec3(discDir.x, 0.0, discDir.z) + 1e-5);
            float side = pow(max(dot(flatDir, flatSun), 0.0), 3.0);
            float low = 1.0 - smoothstep(-0.05, 0.45, dir.y);
            col += discColor * side * low * glowAmount;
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

  useFrame(({ camera, clock }) => {
    const sky = skyAt(rig.t)
    const u = material.uniforms
    u.top.value.copy(sky.top)
    u.horizon.value.copy(sky.horizon)
    const d = discAt(rig.t)
    u.discDir.value.copy(d.dir)
    u.discColor.value.copy(d.color)
    u.discAmount.value = d.amount
    u.discSize.value = d.size
    // Strong at golden hour and sunset, faint for the moon.
    u.glowAmount.value = d.amount * (d.size > 0.03 ? 0.32 : 0.06)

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
      starMat.uniforms.uOpacity.value = night
      starMat.uniforms.uTime.value = REDUCED ? 0 : clock.elapsedTime
      starMat.uniforms.uScale.value = dpr
    }
  })

  return (
    <>
      <mesh ref={dome} material={material} renderOrder={-1} frustumCulled={false}>
        <sphereGeometry args={[DOME_R, 32, 16]} />
      </mesh>
      <points ref={stars} geometry={starGeo} material={starMat} frustumCulled={false} />
      <hemisphereLight ref={hemi} groundColor="#4A3F38" />
      <directionalLight ref={sun} />
    </>
  )
}
