import { CatmullRomCurve3, Vector3 } from 'three'
import { heightAt } from './terrain'

/**
 * TrailPath and CameraPath. In Phase 1 they are generated as a spiral over the
 * procedural terrain; in Phase 2 the points come from the Blender curves of the
 * same names. Everything downstream only sees two CatmullRomCurve3.
 */

const TURNS = 1.15
const START_ANGLE = Math.PI * 0.35
const START_RADIUS = 84
const END_RADIUS = 2.5
const SAMPLES = 90

const CAM_OUT = 44
const CAM_UP = 21
const CAM_BACK = 16

function spiral(u: number) {
  const r = START_RADIUS + (END_RADIUS - START_RADIUS) * Math.pow(u, 0.85)
  const a = START_ANGLE + u * Math.PI * 2 * TURNS + Math.sin(u * 23) * 0.04
  return { r, a, x: Math.cos(a) * r, z: Math.sin(a) * r }
}

function buildTrail(): CatmullRomCurve3 {
  const pts: Vector3[] = []
  for (let i = 0; i <= SAMPLES; i++) {
    const { x, z } = spiral(i / SAMPLES)
    pts.push(new Vector3(x, heightAt(x, z) + 0.35, z))
  }
  return new CatmullRomCurve3(pts, false, 'centripetal')
}

function buildCamera(trail: CatmullRomCurve3): CatmullRomCurve3 {
  const pts: Vector3[] = []
  const n = 36
  for (let i = 0; i <= n; i++) {
    const u = i / n
    const p = trail.getPointAt(u)
    const tan = trail.getTangentAt(u)
    const { a } = spiral(u)
    // Outward from the mountain, up, and a little behind the walker.
    const out = new Vector3(Math.cos(a), 0, Math.sin(a))
    const c = p
      .clone()
      .addScaledVector(out, CAM_OUT)
      .addScaledVector(tan, -CAM_BACK)
      .add(new Vector3(0, CAM_UP, 0))
    c.y = Math.max(c.y, heightAt(c.x, c.z) + 10)
    pts.push(c)
  }
  return new CatmullRomCurve3(pts, false, 'centripetal')
}

export const TrailPath = buildTrail()
export const CameraPath = buildCamera(TrailPath)
