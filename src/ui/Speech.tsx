import { useStore } from '../store/useStore'

/**
 * Speech bubble over a character. Its position (--x/--y) is written every
 * frame by the character it belongs to (scene/Character.tsx).
 * aria-live so the line is also announced.
 */
export function Speech() {
  const bubble = useStore((s) => s.bubble)
  return (
    <div id="speech" className="speech" aria-live="polite" data-show={bubble ? 'true' : 'false'}>
      {bubble && (
        <p key={bubble.id} className={`speech__body speech__body--${bubble.who}`}>
          {bubble.text}
          {bubble.link && <span className="speech__link">{bubble.link} ↗</span>}
        </p>
      )}
    </div>
  )
}
