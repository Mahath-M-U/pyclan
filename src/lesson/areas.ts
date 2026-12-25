import { AREAS } from './types'
import type { Area, LessonDoc } from './types'

/** Python lessons come with the site. The others load with the content of their own area, when one is opened. */
export const LOADERS: Record<Exclude<Area, 'python'>, () => Promise<{ all: () => LessonDoc[] }>> = {
  git: () => import('./git'),
  gcp: () => import('./gcp'),
  aws: () => import('./aws'),
  azure: () => import('./azure'),
  agentic: () => import('./agentic'),
  sap: () => import('./sap'),
  infor: () => import('./infor'),
}

export const isArea = (text: string | undefined): text is Area => (AREAS as readonly string[]).includes(text ?? '')
