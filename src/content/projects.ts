import type { ProjectId } from './types'

/** Language-neutral project data. Text lives in en.ts / id.ts. Order = priority. */
export interface ProjectLink {
  label: string
  href: string
}

export interface ProjectMeta {
  id: ProjectId
  stack: string[]
  links: ProjectLink[]
  private?: boolean
  /** Unconfirmed items. Rendered only in dev. */
  todo?: string
}

export const PROJECTS: ProjectMeta[] = [
  {
    id: 'autoclip',
    stack: ['Groq STT', 'Whisper', 'LLM API', 'FFmpeg'],
    links: [],
    private: true,
    todo: 'Demo video/GIF + screenshots',
  },
  {
    id: 'proctoring',
    stack: ['MediaPipe Face Mesh', 'Page Visibility API'],
    links: [],
    private: true,
    todo: 'Naufal: OK to show before the final defense?',
  },
  {
    id: 'wine',
    stack: ['MLflow', 'DagsHub', 'Flask', 'Docker', 'GitHub Actions', 'Prometheus', 'Grafana'],
    links: [
      { label: 'GitHub', href: 'https://github.com/wanfalrid/SMSML_M_Najwan_Naufal_A' },
      { label: 'Workflow-CI', href: 'https://github.com/wanfalrid/Workflow-CI-M_Najwan_Naufal_A' },
      { label: 'Eksperimen', href: 'https://github.com/wanfalrid/Eksperimen_SML_M_Najwan_Naufal_A' },
    ],
  },
  {
    id: 'smartenergy',
    stack: ['XGBoost', 'FastAPI'],
    links: [{ label: 'GitHub', href: 'https://github.com/wanfalrid/smartenergy-predictor' }],
  },
  {
    id: 'resepku',
    stack: ['Laravel 13', 'Sanctum', 'REST API', 'Firebase ID token', 'Flutter'],
    links: [{ label: 'GitHub', href: 'https://github.com/wanfalrid/resepku' }],
  },
  {
    id: 'trailprep',
    stack: ['Langflow'],
    links: [],
    todo: 'Link or demo available?',
  },
]

export const CONTACT = {
  email: 'mnajwannaufal@gmail.com',
  linkedin: 'https://www.linkedin.com/in/najwanopal',
  github: 'https://github.com/wanfalrid',
  whatsapp: 'https://wa.me/628985242120',
  cvEn: '/cv/CV_Najwan_EN.pdf',
  cvId: '/cv/CV_Najwan_ID.pdf',
  cvTodo: 'CV PDF files from Naufal',
}

export const NAME = {
  full: 'Muhammad Najwan Naufal Alfarid',
  short: 'Naufal',
}

/** The companion on the trail links here (3D easter egg, not part of the panels). */
export const COMPANION = {
  handle: '@vikauliapr',
  url: 'https://www.instagram.com/vikauliapr/',
}
