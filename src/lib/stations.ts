// JSON only, no three.js: this file is in the main bundle via the altimeter.
// The whole paths JSON (~5 KB gzip) lands in the main chunk and the 3D chunk
// reuses it, so nothing is downloaded twice.
import { stops } from './arunika-paths.json'

const STOP_T = stops.map((s) => s.t)

/**
 * The five stops of the climb. Order matches content `stations` and the DOM
 * sections. `t` (position along TrailPath, 0..1) comes from the Blender
 * empties POS_0..POS_4; the altitudes are the storyboard's.
 */
export const STATIONS = [
  { id: 'basecamp', alt: 1250, t: STOP_T[0] },
  { id: 'skills', alt: 1580, t: STOP_T[1] },
  { id: 'projects', alt: 1890, t: STOP_T[2] },
  { id: 'experience', alt: 2170, t: STOP_T[3] },
  { id: 'summit', alt: 2410, t: STOP_T[4] },
] as const

export type StationId = (typeof STATIONS)[number]['id']

export const ALT_MIN = STATIONS[0].alt
export const ALT_MAX = STATIONS[STATIONS.length - 1].alt

/** Altitude in metres for a trail position, piecewise linear between stops. */
export function altitudeAt(t: number): number {
  if (t <= STATIONS[0].t) return STATIONS[0].alt
  for (let i = 1; i < STATIONS.length; i++) {
    const a = STATIONS[i - 1]
    const b = STATIONS[i]
    if (t <= b.t) return a.alt + ((t - a.t) / (b.t - a.t)) * (b.alt - a.alt)
  }
  return ALT_MAX
}
