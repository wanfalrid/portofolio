import { Suspense, lazy, useEffect } from 'react'
import { CONTENT } from './content'
import { initScroll } from './lib/scroll'
import { ambience, hasAmbience } from './lib/audio'
import { trailT } from './lib/progress'
import { useStore } from './store/useStore'
import { Altimeter } from './ui/Altimeter'
import { Panels } from './ui/Panels'
import { SkipLink, TopBar } from './ui/TopBar'

// The 3D scene loads after the DOM content, which is readable on its own.
const Scene = lazy(() => import('./scene/Scene'))

function useDocumentLang() {
  const lang = useStore((s) => s.lang)
  useEffect(() => {
    const c = CONTENT[lang]
    document.documentElement.lang = lang
    document.title = c.meta.title
    document.querySelector('meta[name="description"]')?.setAttribute('content', c.meta.description)
  }, [lang])
}

/** Flags the summit night on <html> so fixed UI can switch to its night colours. */
function useNightFlag() {
  useEffect(() => {
    const root = document.documentElement
    const update = () => {
      const { progress, windows } = useStore.getState()
      const night = trailT(progress, windows) > 0.86
      if (root.dataset.night !== String(night)) root.dataset.night = String(night)
    }
    update()
    return useStore.subscribe(update)
  }, [])
}

/**
 * Sound follows the store. The store update runs synchronously inside the
 * toggle's click, so the AudioContext is created within a user gesture.
 */
function useAmbience() {
  useEffect(() => {
    const mix = () => {
      if (!hasAmbience()) return
      const { progress, windows } = useStore.getState()
      ambience().setMix(trailT(progress, windows))
    }
    const unsub = useStore.subscribe((s, prev) => {
      if (s.audio !== prev.audio) {
        if (s.audio) {
          ambience().start()
          mix()
        } else if (hasAmbience()) ambience().stop()
      } else if (s.audio && s.progress !== prev.progress) mix()
    })
    // Pause in background tabs.
    const onVis = () => {
      if (!useStore.getState().audio || !hasAmbience()) return
      if (document.hidden) ambience().stop()
      else ambience().start()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      unsub()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])
}

export default function App() {
  useDocumentLang()
  useNightFlag()
  useAmbience()
  useEffect(() => initScroll(), [])

  return (
    <>
      <SkipLink />
      <Suspense fallback={null}>
        <Scene />
      </Suspense>
      <Altimeter />
      <TopBar />
      <Panels />
    </>
  )
}
