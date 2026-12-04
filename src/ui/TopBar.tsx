import { useContent } from '../content'
import type { Lang } from '../content/types'
import { useStore } from '../store/useStore'

const LANGS: Lang[] = ['en', 'id']

export function SkipLink() {
  const t = useContent()
  return (
    <a className="skip" href="#content">
      {t.ui.skip}
    </a>
  )
}

export function TopBar() {
  const t = useContent()
  const lang = useStore((s) => s.lang)
  const setLang = useStore((s) => s.setLang)
  const audio = useStore((s) => s.audio)
  const toggleAudio = useStore((s) => s.toggleAudio)

  return (
    <div className="topbar">
      <div className="seg" role="group" aria-label={t.ui.language}>
        {LANGS.map((l, i) => (
          <span key={l} className="seg__item">
            {i > 0 && (
              <span className="seg__sep" aria-hidden="true">
                |
              </span>
            )}
            <button
              type="button"
              lang={l}
              aria-pressed={lang === l}
              onClick={() => setLang(l)}
            >
              {l.toUpperCase()}
            </button>
          </span>
        ))}
      </div>
      {/* Audio is wired up in Phase 3; the toggle and its state exist now. */}
      <button type="button" className="sound" aria-pressed={audio} onClick={toggleAudio}>
        <span className="sound__bars" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        {audio ? t.ui.soundOn : t.ui.soundOff}
      </button>
    </div>
  )
}
