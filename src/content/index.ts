import { en } from './en'
import { id } from './id'
import type { Content, Lang } from './types'
import { useStore } from '../store/useStore'

export const CONTENT: Record<Lang, Content> = { en, id }

export function useContent(): Content {
  return CONTENT[useStore((s) => s.lang)]
}

/** Altitude formatted per language: 1,890 (EN) / 1.890 (ID). */
export function formatAlt(m: number, lang: Lang): string {
  return Math.round(m).toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')
}
