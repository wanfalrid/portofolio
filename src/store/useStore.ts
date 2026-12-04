import { create } from 'zustand'
import type { Lang } from '../content/types'
import { activeIndex, type Window } from '../lib/progress'

const LANG_KEY = 'arunika.lang'

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY)
    if (saved === 'en' || saved === 'id') return saved
  } catch {
    /* storage blocked: fall through */
  }
  const nav = typeof navigator !== 'undefined' ? navigator.language.toLowerCase() : 'en'
  return nav.startsWith('id') ? 'id' : 'en'
}

interface State {
  /** Scroll progress 0..1. The single source of truth for camera, time, panels. */
  progress: number
  /** Rest window per stop, measured from the DOM sections. */
  windows: Window[]
  /** Stop currently in its rest window, or -1 while travelling. */
  active: number
  lang: Lang
  audio: boolean
  /** DOM id currently highlighted from either side (3D hotspot or panel item). */
  hot: string | null
  /** Project card to open, set by clicking its sign in 3D. */
  openProject: string | null
  setProgress: (p: number) => void
  setWindows: (w: Window[]) => void
  setLang: (l: Lang) => void
  toggleAudio: () => void
  setHot: (id: string | null) => void
  setOpenProject: (id: string | null) => void
}

export const useStore = create<State>((set, get) => ({
  progress: 0,
  windows: [],
  active: 0,
  lang: initialLang(),
  audio: false,
  hot: null,
  openProject: null,
  setProgress: (progress) => {
    const active = activeIndex(progress, get().windows)
    set(active === get().active ? { progress } : { progress, active })
  },
  setWindows: (windows) => set({ windows, active: activeIndex(get().progress, windows) }),
  setLang: (lang) => {
    try {
      localStorage.setItem(LANG_KEY, lang)
    } catch {
      /* ignore */
    }
    set({ lang })
  },
  toggleAudio: () => set({ audio: !get().audio }),
  setHot: (hot) => set({ hot }),
  setOpenProject: (openProject) => set({ openProject }),
}))
