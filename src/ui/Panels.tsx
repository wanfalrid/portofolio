import { useEffect, useId, useState } from 'react'
import { useContent } from '../content'
import { CONTACT, NAME, PROJECTS, type ProjectMeta } from '../content/projects'
import { scrollToStation } from '../lib/scroll'
import { useStore } from '../store/useStore'
import { Chips, ExternalLink, Todo } from './bits'
import { Stop } from './Stop'

/**
 * Panel items linked to a 3D hotspot: hovering either side lights up both.
 * Returns props for the item element.
 */
function useHotItem(id: string) {
  const hot = useStore((s) => s.hot === id)
  const setHot = useStore((s) => s.setHot)
  return {
    id,
    'data-hot': hot || undefined,
    onMouseEnter: () => setHot(id),
    onMouseLeave: () => {
      if (useStore.getState().hot === id) setHot(null)
    },
  }
}

function SkillGroup({ index, name, items }: { index: number; name: string; items: string[] }) {
  const hot = useHotItem(`skill-${index}`)
  return (
    <div className="skills__group hot-item" {...hot}>
      <dt className="label">{name}</dt>
      <dd>
        <Chips items={items} />
      </dd>
    </div>
  )
}

function Hero() {
  const t = useContent()
  return (
    <Stop index={0} side="left">
      <h1 id="basecamp-title" className="hero__name">
        {NAME.full}
      </h1>
      <p className="hero__headline">{t.hero.headline}</p>
      <p className="hero__sub">{t.hero.sub}</p>
      <div className="hero__actions">
        <button type="button" className="btn btn--primary" onClick={() => scrollToStation(1)}>
          {t.hero.cta}
          <span aria-hidden="true" className="btn__arrow">
            ↑
          </span>
        </button>
        <span className="hero__hint" aria-hidden="true">
          {t.ui.scrollHint}
        </span>
      </div>
    </Stop>
  )
}

function Skills() {
  const t = useContent()
  return (
    <Stop index={1}>
      <h2 id="skills-title" className="panel__title">
        {t.skills.title}
      </h2>
      <p className="panel__intro">{t.skills.intro}</p>
      <dl className="skills">
        {t.skills.groups.map((g, i) => (
          <SkillGroup key={g.name} index={i} name={g.name} items={g.items} />
        ))}
      </dl>
      <p className="skills__also">
        <span className="label">{t.skills.alsoLabel}</span> {t.skills.also.join(', ')}
      </p>
    </Stop>
  )
}

function ProjectCard({ meta, n }: { meta: ProjectMeta; n: number }) {
  const t = useContent()
  const p = t.projects.items[meta.id]
  const [open, setOpen] = useState(false)
  const detailId = useId()
  const hot = useHotItem(`project-${meta.id}`)
  // Clicking this project's sign in 3D opens the card.
  const requested = useStore((s) => s.openProject === meta.id)
  useEffect(() => {
    if (!requested) return
    setOpen(true)
    useStore.getState().setOpenProject(null)
  }, [requested])

  return (
    <li className="project hot-item" {...hot}>
      <div className="project__head">
        <span className="project__num" aria-hidden="true">
          {String(n).padStart(2, '0')}
        </span>
        <h3 className="project__title">{p.title}</h3>
        {p.status && <span className="badge">{p.status}</span>}
      </div>
      <p className="project__problem">{p.problem}</p>
      <p className="project__solution">{p.solution}</p>
      {p.role && (
        <p className="project__role">
          <span className="label">{t.ui.role}</span> {p.role}
        </p>
      )}
      <Chips items={meta.stack} label={t.ui.stack} />
      <div className="project__foot">
        {meta.links.map((l) => (
          <ExternalLink key={l.href} href={l.href} className="textlink">
            {l.label}
          </ExternalLink>
        ))}
        {p.linkNote && <span className="project__note">{p.linkNote}</span>}
        <button
          type="button"
          className="textlink textlink--button"
          aria-expanded={open}
          aria-controls={detailId}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? t.ui.hideDetails : t.ui.details}
        </button>
      </div>
      {meta.todo && <Todo>{meta.todo}</Todo>}
      <div id={detailId} className="project__detail" hidden={!open}>
        <div className="shot" role="img" aria-label={t.ui.screenshotPending}>
          <span>{t.ui.screenshotPending}</span>
        </div>
        <ul className="points">
          {p.points.map((pt) => (
            <li key={pt}>{pt}</li>
          ))}
        </ul>
      </div>
    </li>
  )
}

function Projects() {
  const t = useContent()
  return (
    <Stop index={2}>
      <h2 id="projects-title" className="panel__title">
        {t.projects.title}
      </h2>
      <p className="panel__intro">{t.projects.intro}</p>
      <ol className="projects">
        {PROJECTS.map((m, i) => (
          <ProjectCard key={m.id} meta={m} n={i + 1} />
        ))}
      </ol>
    </Stop>
  )
}

function Experience() {
  const t = useContent()
  return (
    <Stop index={3}>
      <h2 id="experience-title" className="panel__title">
        {t.experience.title}
      </h2>
      <ol className="timeline" id="experience-list">
        {t.experience.items.map((e) => (
          <li key={e.title} className="timeline__item">
            <p className="timeline__title">{e.title}</p>
            {e.org && (
              <p className="timeline__org">
                {e.org}
                {e.period && <span className="timeline__period"> · {e.period}</span>}
              </p>
            )}
            {e.detail && <p className="timeline__detail">{e.detail}</p>}
            {e.todo && <Todo>{e.todo}</Todo>}
          </li>
        ))}
      </ol>
      <p className="label certs__title">{t.experience.certsTitle}</p>
      <ul className="certs">
        {t.experience.certs.map((c) => (
          <li key={c.id}>
            <ExternalLink className="textlink" href={`https://www.dicoding.com/certificates/${c.id}`}>
              {c.name}
            </ExternalLink>
            <span className="certs__date">{c.date}</span>
          </li>
        ))}
      </ul>
    </Stop>
  )
}

function Contact() {
  const t = useContent()
  return (
    <Stop index={4} tone="night">
      <h2 id="summit-title" className="panel__title">
        {t.contact.title}
      </h2>
      <p className="contact__closing">{t.contact.closing}</p>
      <ul className="contact" id="contact-list">
        <li>
          <span className="label">Email</span>
          <a className="textlink" href={`mailto:${CONTACT.email}`}>
            {CONTACT.email}
          </a>
        </li>
        <li>
          <span className="label">LinkedIn</span>
          <ExternalLink className="textlink" href={CONTACT.linkedin}>
            in/najwanopal
          </ExternalLink>
        </li>
        <li>
          <span className="label">GitHub</span>
          <ExternalLink className="textlink" href={CONTACT.github}>
            wanfalrid
          </ExternalLink>
        </li>
      </ul>
      <div className="contact__actions">
        <ExternalLink className="btn btn--primary" href={CONTACT.whatsapp}>
          {t.contact.whatsapp}
        </ExternalLink>
      </div>
      <p className="label contact__cvtitle">{t.contact.cvTitle}</p>
      <div className="contact__actions">
        <a className="btn btn--ghost" href={CONTACT.cvEn} download>
          {t.contact.cvEn}
        </a>
        <a className="btn btn--ghost" href={CONTACT.cvId} download>
          {t.contact.cvId}
        </a>
      </div>
    </Stop>
  )
}

export function Panels() {
  return (
    <main id="content" tabIndex={-1}>
      <Hero />
      <Skills />
      <Projects />
      <Experience />
      <Contact />
    </main>
  )
}
