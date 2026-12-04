/**
 * The five stops of the climb. Order matches content `stations` and the DOM sections.
 * `t` is the position along TrailPath (0..1). In Phase 2 these come from the
 * Blender empties POS_0..POS_4.
 */
export const STATIONS = [
  { id: 'basecamp', alt: 1250, t: 0 },
  { id: 'skills', alt: 1580, t: 0.24 },
  { id: 'projects', alt: 1890, t: 0.5 },
  { id: 'experience', alt: 2170, t: 0.76 },
  { id: 'summit', alt: 2410, t: 1 },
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
