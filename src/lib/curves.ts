import { CatmullRomCurve3, Vector3 } from 'three'
import paths from './arunika-paths.json'

/**
 * TrailPath, CameraPath and LookPath come from the Blender curves of the same
 * names (blender/06_export.py writes arunika-paths.json, already Y-up).
 *
 * TrailPath is evenly spaced, so its arc-length t is what the stops use.
 * CameraPath and LookPath were sampled at even trail fractions, so read them
 * with getPoint (parametric), not getPointAt.
 */

type P = number[]
const toCurve = (pts: P[]) =>
  new CatmullRomCurve3(pts.map(([x, y, z]) => new Vector3(x, y, z)), false, 'centripetal')

export const TrailPath = toCurve(paths.trail)
export const CameraPath = toCurve(paths.camera)
export const LookPath = toCurve(paths.look)

/** Summit (POS_4) position, Y-up. */
export const SUMMIT = new Vector3(...(paths.stops[4].position as [number, number, number]))
