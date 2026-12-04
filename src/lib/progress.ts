import { STATIONS } from './stations'

/** [start, end] in scroll progress (0..1) during which the camera rests at a stop. */
export type Window = [number, number]

const easeInOutSine = (x: number) => -(Math.cos(Math.PI * x) - 1) / 2

/** Fallback when the DOM has not been measured yet: even spacing, short rests. */
export function defaultWindows(): Window[] {
  const n = STATIONS.length
  return STATIONS.map((_, i) => {
    const c = i / (n - 1)
    return [Math.max(0, c - 0.04), Math.min(1, c + 0.04)] as Window
  })
}

/**
 * Scroll progress -> trail position. Flat inside each rest window (the camera
 * stops), eased in between (the camera slows down near each stop).
 */
export function trailT(p: number, windows: Window[]): number {
  const w = windows.length === STATIONS.length ? windows : defaultWindows()
  if (p <= w[0][1]) return STATIONS[0].t
  for (let i = 0; i < w.length - 1; i++) {
    const end = w[i][1]
    const nextStart = w[i + 1][0]
    if (p <= nextStart) {
      const span = Math.max(nextStart - end, 1e-6)
      const u = Math.min(Math.max((p - end) / span, 0), 1)
      return STATIONS[i].t + (STATIONS[i + 1].t - STATIONS[i].t) * easeInOutSine(u)
    }
    if (p <= w[i + 1][1]) return STATIONS[i + 1].t
  }
  return STATIONS[STATIONS.length - 1].t
}

/** Index of the stop whose window contains p (with a small margin), or -1 while travelling. */
export function activeIndex(p: number, windows: Window[], margin = 0.01): number {
  const w = windows.length === STATIONS.length ? windows : defaultWindows()
  for (let i = 0; i < w.length; i++) {
    if (p >= w[i][0] - margin && p <= w[i][1] + margin) return i
  }
  return -1
}
