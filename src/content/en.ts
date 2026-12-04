import type { Content } from './types'

export const en: Content = {
  meta: {
    title: 'Najwan Naufal · Software Engineer, Machine Learning',
    description:
      'Portfolio of Muhammad Najwan Naufal Alfarid, a software engineer building machine learning into real products.',
  },
  ui: {
    skip: 'Skip to content',
    language: 'Language',
    soundOn: 'Sound on',
    soundOff: 'Sound off',
    altimeter: 'Altimeter, jump to a stop',
    unit: 'MASL',
    jumpTo: 'Jump to',
    stack: 'Stack',
    role: 'Role',
    details: 'Details',
    hideDetails: 'Hide details',
    screenshotPending: 'Screenshot coming soon',
    scrollHint: 'Scroll to climb',
    openInNewTab: 'opens in a new tab',
    loading: 'Loading the mountain',
  },
  talk: {
    stops: [
      "Hi, I'm Naufal. Ready? Scroll and we'll start climbing.",
      'My gear: one item per skill group. Try clicking them.',
      'Every sign is a project. Click one to open it.',
      "Quick rest at the shelter. Here's where I've been.",
      "We made it. If you'd like to talk, the links are right here.",
    ],
    travel: 'Still climbing. Keep scrolling.',
    companionHint: 'Instagram',
  },
  stations: [
    { name: 'Basecamp', time: 'Misty morning' },
    { name: 'Post 1', time: 'Clear midday' },
    { name: 'Post 2', time: 'Golden hour' },
    { name: 'Post 3', time: 'Sunset' },
    { name: 'Summit', time: 'Starry night' },
  ],
  hero: {
    headline: 'Software engineer building machine learning into real products.',
    sub: 'Final-year Software Engineering Technology student at Politeknik Enjinering Indorama, Purwakarta.',
    cta: 'Start the climb',
  },
  skills: {
    title: 'Skills',
    intro: 'Only what my repositories show.',
    groups: [
      {
        name: 'Machine Learning & Data',
        items: ['Python', 'scikit-learn', 'XGBoost', 'pandas', 'NumPy', 'MediaPipe'],
      },
      {
        name: 'MLOps',
        items: ['MLflow', 'DagsHub', 'Docker', 'GitHub Actions', 'Prometheus', 'Grafana'],
      },
      {
        name: 'Backend',
        items: ['Laravel (Sanctum, REST API)', 'FastAPI', 'Flask', 'MySQL'],
      },
      {
        name: 'AI tooling',
        items: ['Whisper / Groq STT', 'LLM API', 'FFmpeg', 'Langflow'],
      },
      {
        name: 'Frontend',
        items: ['JavaScript', 'TypeScript', 'React'],
      },
    ],
    alsoLabel: 'Also',
    also: ['Flutter'],
  },
  projects: {
    title: 'Projects',
    intro: 'Ordered by what I would show first.',
    items: {
      autoclip: {
        title: 'AutoClip',
        problem:
          'Finding clip-worthy moments in a long stream means rewatching hours of footage.',
        solution:
          'Transcribes the stream, has an LLM score each moment for viral potential, then cuts the clips automatically with FFmpeg.',
        points: [
          'Hybrid speech-to-text: Groq API first, local Whisper as the fallback.',
          'An LLM scores transcript moments by viral potential.',
          'FFmpeg cuts the selected moments into clips, no manual editing.',
        ],
        linkNote: 'Private repo, demo on request',
      },
      proctoring: {
        title: 'Computer Vision Proctoring Module',
        status: 'Thesis, in progress',
        problem:
          'Online exams need a way to flag suspicious behavior without the system accusing anyone of cheating.',
        solution:
          'A module design that runs MediaPipe Face Mesh in the browser to read head pose, combines it with Page Visibility events, and weights every event into a proctoring score.',
        points: [
          'Head pose (yaw and pitch) from MediaPipe Face Mesh, computed in the browser.',
          'Page Visibility API detects when the exam page is hidden.',
          'The final status is "Needs review". A human proctor decides; the system never issues a cheating verdict.',
        ],
        linkNote: 'Private repo',
      },
      wine: {
        title: 'Wine Quality MLOps',
        problem:
          'A model in a notebook is not a system yet: it still needs tracking, serving, deployment and monitoring.',
        solution:
          'An end-to-end ML system: experiments tracked in MLflow and DagsHub, a Flask serving API in Docker, CI/CD on GitHub Actions, monitoring with Prometheus and Grafana.',
        points: [
          'Experiment tracking with MLflow, hosted on DagsHub.',
          'Model served through Flask and packaged with Docker.',
          'CI/CD workflow on GitHub Actions, kept in its own repo.',
          'Prometheus metrics and Grafana dashboards for monitoring.',
        ],
      },
      smartenergy: {
        title: 'SmartEnergy Predictor',
        problem:
          'Household electricity use is hard to plan when all you see is the total on the bill.',
        solution:
          'Predicts household electricity consumption with XGBoost, estimates the bill and suggests ways to save energy, served by a FastAPI backend.',
        role: 'Data Engineer, team capstone (Pijak x IBM SkillsBuild)',
        points: [
          'Consumption prediction model built with XGBoost.',
          'Bill estimate and energy-saving recommendations from the prediction.',
          'Backend API built with FastAPI.',
        ],
      },
      resepku: {
        title: 'ResepKu',
        problem:
          'A recipe-sharing app has to know who is really signed in, and a login that only happens on the client cannot prove that.',
        solution:
          'A Laravel 13 REST API with Sanctum that verifies Google Sign-In on the server through the Firebase ID token, consumed by a Flutter client.',
        points: [
          'REST API in Laravel 13 with Sanctum authentication.',
          'Google Sign-In is verified server-side from the Firebase ID token instead of trusting the client.',
          'Flutter client consumes the API.',
        ],
      },
      trailprep: {
        title: 'TrailPrep',
        problem: 'Preparing a hike means juggling gear lists, schedules and risk checks.',
        solution:
          'An AI agent built in Langflow that drafts a gear checklist, an itinerary and a risk analysis for a hike.',
        role: 'Team capstone, IBM SkillsBuild (Hacktiv8 x IBM)',
        points: [
          'Agent flow built in Langflow.',
          'Outputs a gear checklist, an itinerary and a risk analysis.',
        ],
      },
    },
  },
  experience: {
    title: 'Experience',
    items: [
      { title: 'Google Student Ambassador', todo: 'Official program name + period' },
      {
        title: 'Research & Development Division',
        org: 'Software Engineering Technology Student Association (HIMA TRPL), PEI',
        todo: 'Period + one contribution',
      },
      {
        title: 'Capstone: TrailPrep',
        org: 'IBM SkillsBuild University Education (Hacktiv8 x IBM)',
      },
      {
        title: 'Capstone: SmartEnergy Predictor, Data Engineer',
        org: 'Pijak x IBM SkillsBuild (PJK-GM096)',
      },
      {
        title: 'Building a Machine Learning System',
        org: 'Dicoding',
        todo: 'Certificate + date',
      },
      {
        title: 'Participant, Data Analysis Competition',
        org: 'IFEST Unpad 2026',
        todo: 'Result, or remove',
      },
    ],
  },
  contact: {
    title: 'Contact',
    closing: "Made it to the top. Let's build something together.",
    cvTitle: 'Download CV',
    cvEn: 'CV, English',
    cvId: 'CV, Bahasa Indonesia',
    whatsapp: 'Chat on WhatsApp',
  },
}
