import { useContent } from '../content'
import { useStore } from '../store/useStore'

/** Expected compressed sizes, used until the server reports a total. */
const EXPECTED: Record<string, number> = {
  '/models/arunika.glb': 1_104_000,
  '/models/hiker.glb': 8_840,
}

/**
 * Real download progress of the 3D models. Small and out of the way: the
 * panels are readable the whole time.
 */
export function Loader() {
  const t = useContent()
  const load = useStore((s) => s.load)
  let loaded = 0
  let total = 0
  for (const [url, size] of Object.entries(EXPECTED)) {
    const l = load[url]
    loaded += l ? l.loaded : 0
    total += l && l.total ? l.total : size
  }
  const pct = Math.min(99, Math.round((loaded / total) * 100))
  return (
    <div className="loader" role="status">
      <span className="loader__label">
        {t.ui.loading} · {pct}%
      </span>
      <span className="loader__bar" aria-hidden="true">
        <span style={{ transform: `scaleX(${pct / 100})` }} />
      </span>
    </div>
  )
}
