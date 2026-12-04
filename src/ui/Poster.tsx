import { useEffect, useState } from 'react'
import { useStore } from '../store/useStore'

/**
 * Still of the opening shot. Shown at once while the 3D scene is pending,
 * crossfaded away when the canvas is ready; the whole picture in the light
 * version. Decorative: the content is all in the panels.
 */
export function Poster() {
  const ready = useStore((s) => s.sceneReady)
  const [gone, setGone] = useState(false)
  useEffect(() => {
    if (!ready) return
    // Keep it under the canvas through the crossfade, then drop the layer.
    const id = window.setTimeout(() => setGone(true), 1200)
    return () => window.clearTimeout(id)
  }, [ready])
  if (gone) return null
  return (
    <picture className="poster" aria-hidden="true">
      <source media="(orientation: portrait) and (max-width: 1024px)" srcSet="/img/poster-portrait.webp" />
      <img src="/img/poster.webp" alt="" fetchPriority="high" decoding="async" />
    </picture>
  )
}
