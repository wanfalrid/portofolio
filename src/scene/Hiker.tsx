import { useRef } from 'react'
import { CONTENT } from '../content'
import { COMPANION } from '../content/projects'
import { useStore } from '../store/useStore'
import { Character } from './Character'
import { preloadModel } from './useModel'

const HIKER = '/models/hiker.glb'
const COMPANION_URL = '/models/companion.glb'

/** Hiker (Naufal) and his companion. Click him to talk; click her for her Instagram. */
export function Hikers() {
  const hideTimer = useRef(0)

  const sayFor = (who: 'hiker' | 'companion', text: string, link?: string, ms = 4200) => {
    const st = useStore.getState()
    st.say({ who, text, link })
    window.clearTimeout(hideTimer.current)
    hideTimer.current = window.setTimeout(() => useStore.getState().say(null), ms)
  }

  const talk = () => {
    const st = useStore.getState()
    const t = CONTENT[st.lang].talk
    sayFor('hiker', st.active >= 0 ? t.stops[st.active] : t.travel)
  }

  const visitCompanion = () => {
    window.open(COMPANION.url, '_blank', 'noopener,noreferrer')
  }
  const hoverCompanion = (over: boolean) => {
    const st = useStore.getState()
    if (over) sayFor('companion', COMPANION.handle, CONTENT[st.lang].talk.companionHint, 2600)
    else if (st.bubble?.who === 'companion') st.say(null)
  }

  return (
    <>
      <Character url={HIKER} prefix="Hiker" who="hiker" onClick={talk} />
      <Character
        url={COMPANION_URL}
        prefix="Companion"
        who="companion"
        behind={1.7}
        aside={0.95}
        onClick={visitCompanion}
        onHover={hoverCompanion}
      />
    </>
  )
}

// Tiny (9 KB each): start them alongside the mountain instead of after it.
preloadModel(HIKER)
preloadModel(COMPANION_URL)
