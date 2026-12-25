import { AREAS } from './types'
import type { Area, LessonDoc } from './types'

/** Python lessons come with the site. The others load with the content of their own area, when one is opened. */
const LOADERS: Record<Exclude<Area, 'python'>, () => Promise<{ all: () => LessonDoc[] }>> = {
  git: () => import('./git'),
  gcp: () => import('./gcp'),
  aws: () => import('./aws'),
  azure: () => import('./azure'),
  agentic: () => import('./agentic'),
  sap: () => import('./sap'),
  infor: () => import('./infor'),
}

const loaded = new Map<Area, LessonDoc[]>()

/** The lessons of an area, or undefined while they still have to load. */
export const loadedLessons = (area: Area) => loaded.get(area)

/** Loads the lessons of an area once, so a page that opens later has them at its first drawing. */
export async function loadLessons(area: Exclude<Area, 'python'>): Promise<LessonDoc[]> {
  const docs = loaded.get(area) ?? (await LOADERS[area]()).all()
  loaded.set(area, docs)
  return docs
}

export const isArea = (text: string | undefined): text is Area => (AREAS as readonly string[]).includes(text ?? '')
