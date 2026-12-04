export type Lang = 'en' | 'id'

export type ProjectId =
  | 'autoclip'
  | 'proctoring'
  | 'wine'
  | 'smartenergy'
  | 'resepku'
  | 'trailprep'

export interface ProjectText {
  title: string
  /** Optional status line, e.g. "Thesis, in progress". */
  status?: string
  problem: string
  solution: string
  /** Only for team projects. */
  role?: string
  /** 2 to 4 technical points shown in the detail view. */
  points: string[]
  /** Shown instead of a link when the repo is private. */
  linkNote?: string
}

export interface ExperienceItem {
  title: string
  org?: string
  period?: string
  detail?: string
  /** Unconfirmed data. Rendered only in dev, never invented. */
  todo?: string
}

/** A certificate with a public verification page (dicoding.com/certificates/<id>). */
export interface Certificate {
  name: string
  date: string
  id: string
}

export interface StationText {
  name: string
  time: string
}

export interface Content {
  meta: { title: string; description: string }
  ui: {
    skip: string
    language: string
    soundOn: string
    soundOff: string
    altimeter: string
    unit: string
    jumpTo: string
    stack: string
    role: string
    details: string
    hideDetails: string
    screenshotPending: string
    scrollHint: string
    openInNewTab: string
    loading: string
  }
  /** Speech bubble when the hiker is clicked: one line per stop, one in between. */
  talk: {
    stops: [string, string, string, string, string]
    travel: string
    companionHint: string
  }
  /** Same order as STATIONS in lib/stations.ts. */
  stations: [StationText, StationText, StationText, StationText, StationText]
  hero: {
    headline: string
    sub: string
    cta: string
  }
  skills: {
    title: string
    intro: string
    groups: { name: string; items: string[] }[]
    alsoLabel: string
    also: string[]
  }
  projects: {
    title: string
    intro: string
    items: Record<ProjectId, ProjectText>
  }
  experience: {
    title: string
    items: ExperienceItem[]
    certsTitle: string
    certs: Certificate[]
  }
  contact: {
    title: string
    closing: string
    cvTitle: string
    cvEn: string
    cvId: string
    whatsapp: string
  }
}
