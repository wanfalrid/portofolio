import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useStore } from '../store/useStore'
import type { Window } from './progress'

gsap.registerPlugin(ScrollTrigger)

let lenis: Lenis | null = null

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const scrollMax = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight)

function sections(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('[data-station]'))
}

/**
 * A stop's rest window is the scroll range in which its sticky panel is pinned:
 * from the section's top reaching the viewport top until its bottom reaches the
 * viewport bottom.
 */
function measure() {
  const max = scrollMax()
  const vh = window.innerHeight
  const w: Window[] = sections().map((el) => {
    const top = el.offsetTop
    const start = Math.min(1, Math.max(0, top / max))
    const end = Math.min(1, Math.max(start, (top + el.offsetHeight - vh) / max))
    return [start, end]
  })
  useStore.getState().setWindows(w)
}

/** Scroll to the start of stop i's rest window. Native scroll is never blocked. */
export function scrollToStation(i: number) {
  const w = useStore.getState().windows[i]
  if (!w) return
  const target = w[0] * scrollMax() + 2
  if (lenis) lenis.scrollTo(target, { duration: 1.4 })
  else window.scrollTo({ top: target, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
}

/**
 * Soft snap: once scrolling settles in the gap between two stops, and close to
 * one of them, glide the last few metres. Never fights an active scroll.
 */
function softSnap() {
  // The light version is a plain document: nothing to snap to.
  if (!lenis || useStore.getState().mode === 'lite') return
  const { progress: p, windows } = useStore.getState()
  for (let i = 0; i < windows.length - 1; i++) {
    const end = windows[i][1]
    const next = windows[i + 1][0]
    if (p > end && p < next) {
      const u = (p - end) / (next - end)
      const max = scrollMax()
      if (u < 0.22) lenis.scrollTo(end * max - 2, { duration: 0.9 })
      else if (u > 0.78) lenis.scrollTo(next * max + 2, { duration: 0.9 })
      return
    }
  }
}

/** Re-measure after a layout change (e.g. switching to the light version). */
export function refreshScroll() {
  requestAnimationFrame(() => ScrollTrigger.refresh())
}

/** Sets up Lenis + ScrollTrigger. Returns a cleanup function. */
export function initScroll(): () => void {
  const reduced = prefersReducedMotion()
  let snapTimer = 0
  let tick: ((time: number) => void) | null = null

  if (!reduced) {
    lenis = new Lenis({ autoRaf: false, lerp: 0.1, smoothWheel: true })
    lenis.on('scroll', () => {
      ScrollTrigger.update()
      window.clearTimeout(snapTimer)
      snapTimer = window.setTimeout(softSnap, 220)
    })
    tick = (time: number) => lenis?.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
  }

  const trigger = ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => useStore.getState().setProgress(self.progress),
  })

  ScrollTrigger.addEventListener('refresh', measure)
  ScrollTrigger.refresh()
  document.fonts?.ready.then(() => ScrollTrigger.refresh())

  return () => {
    window.clearTimeout(snapTimer)
    ScrollTrigger.removeEventListener('refresh', measure)
    trigger.kill()
    if (tick) gsap.ticker.remove(tick)
    lenis?.destroy()
    lenis = null
  }
}
