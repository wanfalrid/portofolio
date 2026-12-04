import { Suspense, lazy, useEffect } from 'react'
import { CONTENT } from './content'
import { initScroll } from './lib/scroll'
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

export default function App() {
  useDocumentLang()
  useNightFlag()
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
