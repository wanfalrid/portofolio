import type { ReactNode } from 'react'
import { useContent } from '../content'

/**
 * Unconfirmed data from CLAUDE.md marked [TODO]. Visible in dev only, so the
 * gaps stay obvious during review and never ship as invented text.
 */
export function Todo({ children }: { children: ReactNode }) {
  if (!import.meta.env.DEV) return null
  return <span className="todo">TODO: {children}</span>
}

export function ExternalLink({
  href,
  children,
  className,
}: {
  href: string
  children: ReactNode
  className?: string
}) {
  const t = useContent()
  return (
    <a href={href} className={className} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="sr-only"> ({t.ui.openInNewTab})</span>
    </a>
  )
}

export function Chips({ items, label }: { items: string[]; label?: string }) {
  return (
    <ul className="chips" aria-label={label}>
      {items.map((s) => (
        <li key={s} className="chip">
          {s}
        </li>
      ))}
    </ul>
  )
}
