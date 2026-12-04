import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BackSide, Color, DirectionalLight, Fog, HemisphereLight, Mesh, ShaderMaterial } from 'three'
import { skyAt } from '../lib/timeOfDay'
import { rig } from './CameraRig'

/**
 * Gradient sky dome, fog and the two lights, all driven by the trail position.
 * Phase 3 adds stars, sun/moon placement and the finer transitions.
 */
const NEUTRAL = new Color('#F4EDE0')

export function Sky() {
  const scene = useThree((s) => s.scene)
  const sun = useRef<DirectionalLight>(null)
  const hemi = useRef<HemisphereLight>(null)
  const dome = useRef<Mesh>(null)

  const material = useMemo(
    () =>
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new Color() },
          horizon: { value: new Color() },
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
          varying vec3 vDir;
          void main() {
            float k = pow(clamp(vDir.y * 1.6 + 0.05, 0.0, 1.0), 0.7);
            gl_FragColor = vec4(mix(horizon, top, k), 1.0);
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
    material.uniforms.top.value.copy(sky.top)
    material.uniforms.horizon.value.copy(sky.horizon)
    fog.color.copy(sky.horizon)
    // Morning mist is thicker; the night is clear.
    fog.near = 120 + rig.t * 200
    fog.far = 750 + rig.t * 650
    if (sun.current) {
      sun.current.color.copy(sky.light)
      sun.current.intensity = sky.sun
    }
    if (hemi.current) {
      // Fill light: the sky tint, pulled halfway to neutral so golden hour
      // and sunset stay warm without drowning every face in orange.
      hemi.current.color.copy(sky.top).lerp(NEUTRAL, 0.5)
      hemi.current.intensity = sky.ambient
    }
    // Dome follows the camera so it never clips.
    dome.current?.position.copy(camera.position)
    // Key light from above and to the side of the camera, so the faces we
    // look at are lit and the low-poly facets still read.
    if (sun.current) {
      sun.current.position.set(camera.position.x + 200, camera.position.y + 300, camera.position.z - 100)
      sun.current.target.position.copy(camera.position)
      sun.current.target.updateMatrixWorld()
    }
  })

  return (
    <>
      <mesh ref={dome} material={material} renderOrder={-1} frustumCulled={false}>
        <sphereGeometry args={[1800, 24, 12]} />
      </mesh>
      <hemisphereLight ref={hemi} groundColor="#4A3F38" />
      <directionalLight ref={sun} position={[120, 160, 60]} />
    </>
  )
}
