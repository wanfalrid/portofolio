import { useEffect, useRef } from 'react'
import { formatAlt, useContent } from '../content'
import { ALT_MAX, ALT_MIN, STATIONS, altitudeAt } from '../lib/stations'
import { trailT } from '../lib/progress'
import { scrollToStation } from '../lib/scroll'
import { useStore } from '../store/useStore'

const frac = (alt: number) => (alt - ALT_MIN) / (ALT_MAX - ALT_MIN)

/**
 * Left-edge altimeter. The number and the needle update outside React (store
 * subscription) so scrolling never re-renders the tree.
 */
export function Altimeter() {
  const t = useContent()
  const lang = useStore((s) => s.lang)
  const active = useStore((s) => s.active)
  const value = useRef<HTMLSpanElement>(null)
  const needle = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const update = () => {
      const { progress, windows } = useStore.getState()
      const alt = altitudeAt(trailT(progress, windows))
      if (value.current) value.current.textContent = formatAlt(alt, lang)
      if (needle.current) needle.current.style.setProperty('--f', String(frac(alt)))
    }
    update()
    return useStore.subscribe(update)
  }, [lang])

  return (
    <nav className="altimeter" aria-label={t.ui.altimeter}>
      <p className="altimeter__readout" aria-hidden="true">
        <span ref={value} className="altimeter__value">
          {formatAlt(ALT_MIN, lang)}
        </span>
        <span className="altimeter__unit">{t.ui.unit}</span>
      </p>
      <div className="altimeter__track">
        <span ref={needle} className="altimeter__needle" aria-hidden="true" />
        <ol>
          {STATIONS.map((s, i) => (
            <li key={s.id} style={{ ['--f' as string]: frac(s.alt) }}>
              <button
                type="button"
                className="altimeter__stop"
                aria-current={active === i ? 'step' : undefined}
                aria-label={`${t.ui.jumpTo} ${t.stations[i].name}, ${formatAlt(s.alt, lang)} ${t.ui.unit}`}
                onClick={() => scrollToStation(i)}
              >
                <span className="altimeter__dot" aria-hidden="true" />
                <span className="altimeter__name" aria-hidden="true">
                  {t.stations[i].name}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  )
}
