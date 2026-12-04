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
    intro: 'Used in my projects, internship and coursework.',
    groups: [
      {
        name: 'Machine Learning & Data',
        items: ['Python', 'scikit-learn', 'XGBoost', 'TensorFlow / Keras', 'pandas', 'NumPy', 'MediaPipe (head pose)', 'NLP (TF-IDF)'],
      },
      {
        name: 'MLOps',
        items: ['MLflow', 'DagsHub', 'Docker', 'GitHub Actions', 'Prometheus', 'Grafana', 'Model serving (Flask, FastAPI)'],
      },
      {
        name: 'Backend',
        items: ['Laravel (Sanctum, REST API)', 'PHP', 'FastAPI', 'Flask', 'MySQL', 'Microservices', 'RBAC'],
      },
      {
        name: 'AI tooling',
        items: ['Whisper / Groq STT', 'LLM API', 'Langflow (LLM agents)', 'FFmpeg'],
      },
      {
        name: 'Frontend',
        items: ['JavaScript', 'TypeScript', 'React', 'Blade', 'PWA'],
      },
    ],
    alsoLabel: 'Also',
    also: ['Flutter', 'Firebase', 'Git', 'AWS cloud fundamentals', 'UML', 'Black-box, regression and UAT testing'],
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
      {
        title: 'Web Developer Intern',
        org: 'PT Sava Jaya Anugerah, Bekasi',
        period: 'Nov 2025 – Feb 2026',
        detail:
          'Laravel and MySQL web apps with a PWA version, Excel/PDF/Word import and export, and email delivery through the company domain.',
      },
      {
        title: 'Google Student Ambassador 2025',
        org: 'Google x Dicoding',
        period: 'Sep 2025 – Feb 2026',
        detail:
          'Selected from 12,000 students nationwide to lead Google AI adoption at Politeknik Enjinering Indorama. Graduated as GSA Alumni, Class of 2025.',
      },
      {
        title: 'Capstone: SmartEnergy Predictor, Data Engineer',
        org: 'Pijak x IBM SkillsBuild, Dicoding (PJK-GM096)',
        period: 'Jan – Jul 2026',
      },
      {
        title: 'Capstone: TrailPrep',
        org: 'IBM SkillsBuild University Education (Hacktiv8 x IBM)',
        period: '2026',
      },
      {
        title: 'Research & Development Division',
        org: 'Software Engineering Technology Student Association (HIMA TRPL), PEI',
        detail: 'Automated the annual activity and financial report from Excel data with Python and Node.js.',
      },
      {
        title: 'Participant, Data Analysis Competition',
        org: 'IFEST Universitas Padjadjaran 2026',
        detail: 'Built a news headline and content consistency classifier from scratch, evaluated by Macro F1.',
      },
      {
        title: 'Samsung Innovation Campus Batch 7',
        org: 'Samsung x dibimbing.id',
        period: 'Aug – Sep 2025',
        detail: 'Completed Stage 1, Code Kickstart: Python Programming.',
      },
    ],
    certsTitle: 'Certificates (Dicoding, verifiable)',
    certs: [
      { name: 'Building Machine Learning Systems (MLOps)', date: 'Mar 2026', id: 'N9ZON5YK6XG5' },
      { name: 'Deep Learning Fundamentals', date: 'Mar 2026', id: '1RXYW63EKZVM' },
      { name: 'Machine Learning for Beginners', date: 'Feb 2026', id: '53XE1WGRKZRN' },
      { name: 'AI Fundamentals', date: 'Feb 2026', id: 'L4PQ2OMWOZO1' },
      { name: 'Python Programming Fundamentals', date: 'Feb 2026', id: 'N9ZONE1GRXG5' },
      { name: 'Back-End Development with JavaScript', date: 'Sep 2025', id: 'JMZVVOLY3ZN9' },
      { name: 'Cloud and Generative AI Fundamentals on AWS', date: 'Sep 2025', id: '2VX35J4RJPYQ' },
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
