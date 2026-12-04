import { Suspense, lazy, useEffect, useState } from 'react'
import { CONTENT } from './content'
import { initScroll, refreshScroll } from './lib/scroll'
import { detectMode } from './lib/deviceTier'
import { ambience, hasAmbience } from './lib/audio'
import { trailT } from './lib/progress'
import { useStore } from './store/useStore'
import { Altimeter } from './ui/Altimeter'
import { Loader } from './ui/Loader'
import { Poster } from './ui/Poster'
import { Speech } from './ui/Speech'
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

/** Full 3D or light version, decided once per visit; reflected on <html data-mode>. */
function useMode() {
  const mode = useStore((s) => s.mode)
  useEffect(() => {
    detectMode().then((m) => useStore.getState().setMode(m))
  }, [])
  useEffect(() => {
    document.documentElement.dataset.mode = mode
    if (mode === 'lite') refreshScroll()
  }, [mode])
  return mode
}

const INTERACTIONS = ['pointermove', 'pointerdown', 'wheel', 'touchstart', 'keydown'] as const
const IDLE_START_MS = 4000

/**
 * The 3D scene is heavy to start (three.js, shaders, first frames). The
 * poster already shows the opening shot, so the scene starts on the
 * visitor's first interaction, or once the page has been idle for a while.
 */
function useStart3d(enabled: boolean) {
  const [start, setStart] = useState(false)
  useEffect(() => {
    if (!enabled || start) return
    const go = () => setStart(true)
    INTERACTIONS.forEach((e) => window.addEventListener(e, go, { once: true, passive: true }))
    let timer = 0
    const arm = () => {
      timer = window.setTimeout(go, IDLE_START_MS)
    }
    if (document.readyState === 'complete') arm()
    else window.addEventListener('load', arm, { once: true })
    return () => {
      INTERACTIONS.forEach((e) => window.removeEventListener(e, go))
      window.removeEventListener('load', arm)
      window.clearTimeout(timer)
    }
  }, [enabled, start])
  return start
}

export default function App() {
  useDocumentLang()
  useNightFlag()
  useAmbience()
  useEffect(() => initScroll(), [])
  const mode = useMode()
  const start3d = useStart3d(mode === 'full')
  const sceneReady = useStore((s) => s.sceneReady)

  return (
    <>
      <SkipLink />
      <Poster />
      {start3d && (
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      )}
      {start3d && !sceneReady && <Loader />}
      {mode === 'full' && <Speech />}
      <Altimeter />
      <TopBar />
      <Panels />
    </>
  )
}
