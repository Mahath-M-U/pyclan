import { useEffect, useState } from 'react'
import { courses } from '../data/courses'
import { pythonLesson } from './python'
import { AREAS } from './types'
import type { Area, LessonDoc, LessonId } from './types'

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
const areaOf = (id: LessonId) => id.slice(0, id.indexOf('/')) as Area

/** The lessons of an area, or undefined while they still have to load. */
export function lessonsOf(area: Area): LessonDoc[] | undefined {
  if (area === 'python' && !loaded.has(area)) loaded.set(area, courses.map(pythonLesson))
  return loaded.get(area)
}

export const isArea = (text: string | undefined): text is Area => (AREAS as readonly string[]).includes(text ?? '')

export type LessonState = { doc: LessonDoc } | 'loading' | 'missing' | 'failed'

/** One lesson, loaded when it is needed. `retry` tries again after a failed download. */
export function useLesson(id: LessonId): { state: LessonState; retry: () => void } {
  const area = areaOf(id)
  const [, refresh] = useState(0)
  const [failed, setFailed] = useState<Area | null>(null)
  const docs = lessonsOf(area)

  useEffect(() => {
    if (docs || area === 'python' || failed === area) return
    let open = true
    LOADERS[area]()
      .then((m) => {
        if (!loaded.has(area)) loaded.set(area, m.all())
        if (open) refresh((n) => n + 1)
      })
      .catch(() => open && setFailed(area))
    return () => {
      open = false
    }
  }, [area, docs, failed])

  const doc = docs?.find((d) => d.id === id)
  return { state: doc ? { doc } : docs ? 'missing' : failed === area ? 'failed' : 'loading', retry: () => setFailed(null) }
}

/** The address of a lesson. Python lessons were here first, so theirs have no area in them. */
export const lessonHref = (id: LessonId) => (areaOf(id) === 'python' ? `/learn/${id.slice('python/'.length)}` : `/learn/${id}`)
