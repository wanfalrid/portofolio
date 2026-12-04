import { Color } from 'three'
import { STATIONS } from './stations'

/** Palette per stop from CLAUDE.md section 4. Interpolated along the trail. */
interface Key {
  top: string
  horizon: string
  light: string
  sun: number
  ambient: number
  fire: number
}

const KEYS: Key[] = [
  { top: '#BFD8DC', horizon: '#E6E0CC', light: '#FFF1D6', sun: 2.4, ambient: 1.6, fire: 0 },
  { top: '#8FC1D4', horizon: '#E4E9DF', light: '#FFF8E8', sun: 3.0, ambient: 1.6, fire: 0 },
  { top: '#E9A86A', horizon: '#F6D7A1', light: '#FFB774', sun: 2.8, ambient: 1.5, fire: 0 },
  { top: '#3E4C6E', horizon: '#D9775A', light: '#E8875B', sun: 2.0, ambient: 1.2, fire: 0.3 },
  { top: '#0C1424', horizon: '#1E2B45', light: '#9FB4D9', sun: 0.9, ambient: 0.7, fire: 1 },
]

const parsed = KEYS.map((k) => ({
  ...k,
  topC: new Color(k.top),
  horizonC: new Color(k.horizon),
  lightC: new Color(k.light),
}))

export interface Sky {
  top: Color
  horizon: Color
  light: Color
  sun: number
  ambient: number
  fire: number
  /** 0 at day, 1 at the summit night. */
  night: number
}

const out: Sky = {
  top: new Color(),
  horizon: new Color(),
  light: new Color(),
  sun: 0,
  ambient: 0,
  fire: 0,
  night: 0,
}

/** Mutates and returns a shared object: call every frame without allocating. */
export function skyAt(t: number): Sky {
  let i = 0
  while (i < STATIONS.length - 2 && t > STATIONS[i + 1].t) i++
  const a = parsed[i]
  const b = parsed[i + 1]
  const u = Math.min(Math.max((t - STATIONS[i].t) / (STATIONS[i + 1].t - STATIONS[i].t), 0), 1)
  out.top.copy(a.topC).lerp(b.topC, u)
  out.horizon.copy(a.horizonC).lerp(b.horizonC, u)
  out.light.copy(a.lightC).lerp(b.lightC, u)
  out.sun = a.sun + (b.sun - a.sun) * u
  out.ambient = a.ambient + (b.ambient - a.ambient) * u
  out.fire = a.fire + (b.fire - a.fire) * u
  out.night = Math.min(Math.max((t - STATIONS[3].t) / (1 - STATIONS[3].t), 0), 1)
  return out
}
