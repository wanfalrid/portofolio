import { useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { CameraPath, TrailPath } from '../lib/curves'
import { trailT } from '../lib/progress'
import { useStore } from '../store/useStore'
import { prefersReducedMotion } from '../lib/scroll'

/** Damped trail position shared by everything that follows the walker. */
export const rig = { t: 0 }

const REDUCED = prefersReducedMotion()
const LOOK_AHEAD = 0.012
const target = new Vector3()
const desired = new Vector3()
const trailPoint = new Vector3()

export function CameraRig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)

  useEffect(() => {
    const portrait = size.width / size.height < 0.9
    camera.fov = portrait ? 62 : 45
    camera.updateProjectionMatrix()
  }, [camera, size.width, size.height])

  useFrame((_, dt) => {
    const { progress, windows } = useStore.getState()
    const goal = trailT(progress, windows)
    rig.t = REDUCED ? goal : MathUtils.damp(rig.t, goal, 3.2, Math.min(dt, 0.1))
    const t = Math.min(Math.max(rig.t, 0), 1)

    const portrait = size.width / size.height < 0.9
    // CameraPath points were sampled at even trail arc-length, so the curve's
    // parametric t (getPoint, not getPointAt) lines up with the trail's t.
    TrailPath.getPointAt(t, trailPoint)
    CameraPath.getPoint(t, desired)
    if (portrait) desired.sub(trailPoint).multiplyScalar(1.4).add(trailPoint)

    TrailPath.getPointAt(Math.min(t + LOOK_AHEAD, 1), target)
    target.y += 2

    camera.position.copy(desired)
    camera.lookAt(target)

    // Desktop: push the subject away from the panel side.
    // Hero panel sits on the left, every later panel on the right.
    if (!portrait) {
      const side = MathUtils.clamp(MathUtils.mapLinear(t, 0, 0.18, -1, 1), -1, 1)
      const w = size.width
      const h = size.height
      camera.setViewOffset(w, h, side * w * 0.14, 0, w, h)
    } else {
      // Phone: the bottom sheet covers the lower half, so lift the subject.
      camera.setViewOffset(size.width, size.height, 0, size.height * 0.2, size.width, size.height)
    }
  })

  return null
}
