import { useEffect, useRef, type ReactNode } from 'react'
import { gsap } from 'gsap'
import { formatAlt, useContent } from '../content'
import { STATIONS } from '../lib/stations'
import { prefersReducedMotion, scrollToStation } from '../lib/scroll'
import { useStore } from '../store/useStore'

/**
 * One stop of the climb: a tall section that sets the camera's rest window,
 * holding a sticky DOM panel. Content is always in the DOM; only its opacity
 * follows the scroll, so screen readers and search engines read everything.
 */
export function Stop({
  index,
  children,
  side = 'right',
  tone = 'day',
}: {
  index: number
  children: ReactNode
  side?: 'left' | 'right'
  tone?: 'day' | 'night'
}) {
  const station = STATIONS[index]
  const t = useContent()
  const lang = useStore((s) => s.lang)
  const lite = useStore((s) => s.mode === 'lite')
  // In the light version every panel is simply part of the page.
  const active = useStore((s) => s.active === index) || lite
  const panel = useRef<HTMLDivElement>(null)
  const first = useRef(true)

  useEffect(() => {
    const el = panel.current
    if (!el) return
    const vars = { opacity: active ? 1 : 0, y: active ? 0 : 24 }
    if (first.current || lite || prefersReducedMotion()) {
      gsap.set(el, vars)
      first.current = false
    } else {
      gsap.to(el, { ...vars, duration: active ? 0.7 : 0.4, ease: 'power2.out', overwrite: true })
    }
    el.classList.toggle('is-active', active)
  }, [active, lite])

  const label = `${t.stations[index].name} · ${formatAlt(station.alt, lang)} ${t.ui.unit}`

  return (
    <section
      id={station.id}
      data-station={station.id}
      className={`stop stop--${station.id}`}
      aria-labelledby={`${station.id}-title`}
    >
      <div className={`stop__sticky stop__sticky--${side}`}>
        <div
          ref={panel}
          className={`panel panel--${tone}`}
          // Panels scroll on their own only in the 3D version.
          data-lenis-prevent={lite ? undefined : true}
          onFocus={() => {
            const st = useStore.getState()
            if (st.mode !== 'lite' && st.active !== index) scrollToStation(index)
          }}
        >
          <p className="meta">
            <span>{label}</span>
            <span className="meta__time">{t.stations[index].time}</span>
          </p>
          {children}
        </div>
      </div>
    </section>
  )
}
