import { useStore } from '../store/useStore'
import { prefersReducedMotion, scrollToStation } from './scroll'

/**
 * Hotspot_<key> meshes in the Blender scene, mapped to their stop and to the
 * DOM element that holds the same information. The 3D object is only a way
 * in: everything it points at is already in the panel.
 */
export interface HotspotTarget {
  stop: number
  /** id of the DOM element to highlight / scroll into view inside the panel. */
  dom: string
  /** For project signs: open that card's details. */
  project?: string
}

export const HOTSPOTS: Record<string, HotspotTarget> = {
  Signboard: { stop: 0, dom: 'basecamp-title' },
  Gear_ml: { stop: 1, dom: 'skill-0' },
  Gear_mlops: { stop: 1, dom: 'skill-1' },
  Gear_backend: { stop: 1, dom: 'skill-2' },
  Gear_ai: { stop: 1, dom: 'skill-3' },
  Gear_frontend: { stop: 1, dom: 'skill-4' },
  Sign_autoclip: { stop: 2, dom: 'project-autoclip', project: 'autoclip' },
  Sign_proctoring: { stop: 2, dom: 'project-proctoring', project: 'proctoring' },
  Sign_wine: { stop: 2, dom: 'project-wine', project: 'wine' },
  Sign_smartenergy: { stop: 2, dom: 'project-smartenergy', project: 'smartenergy' },
  Sign_resepku: { stop: 2, dom: 'project-resepku', project: 'resepku' },
  Sign_trailprep: { stop: 2, dom: 'project-trailprep', project: 'trailprep' },
  Shelter: { stop: 3, dom: 'experience-list' },
  Flag: { stop: 3, dom: 'experience-list' },
  Notes: { stop: 3, dom: 'experience-list' },
  Tent: { stop: 4, dom: 'contact-list' },
  Campfire: { stop: 4, dom: 'contact-list' },
  Tugu: { stop: 4, dom: 'summit-title' },
}

/**
 * Click on a hotspot: go to its stop if needed, open the project card if it
 * is a sign, then bring the matching panel item into view and flash it.
 */
export function activateHotspot(key: string) {
  const target = HOTSPOTS[key]
  if (!target) return
  const st = useStore.getState()
  const travelling = st.active !== target.stop
  if (travelling) scrollToStation(target.stop)
  if (target.project) st.setOpenProject(target.project)
  window.setTimeout(() => revealInPanel(target.dom), travelling ? 1500 : 60)
}

function revealInPanel(id: string) {
  const el = document.getElementById(id)
  const panel = el?.closest<HTMLElement>('.panel')
  if (!el || !panel) return
  const top = el.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop - 24
  panel.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  el.classList.remove('is-flash')
  void el.offsetWidth // restart the animation
  el.classList.add('is-flash')
}
