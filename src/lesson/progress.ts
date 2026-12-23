/**
 * Which parts of each lesson are done. Kept only in this browser, under one
 * key. The privacy and cookies pages (src/data/legal.ts) describe it: change
 * them together. The learning path turns it into the PyXP score.
 */
import { savedStore } from '../lib/savedStore'
import { AREAS, SECTIONS } from './types'
import type { LessonId, SectionId } from './types'

export type LessonsDone = Partial<Record<LessonId, SectionId[]>>

const ID = new RegExp(`^(${AREAS.join('|')})/[a-z0-9-]+$`)

/** Reads saved text, and drops whatever is not a lesson address with known parts. */
function parse(raw: string | null): LessonsDone {
  try {
    const data: unknown = JSON.parse(raw ?? '{}')
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {}
    return Object.fromEntries(
      Object.entries(data)
        .filter(([id, parts]) => ID.test(id) && Array.isArray(parts))
        .map(([id, parts]) => [id, SECTIONS.filter((s) => (parts as unknown[]).includes(s))]),
    )
  } catch {
    return {}
  }
}

const store = savedStore<LessonsDone>('pyclan:lessons', parse, {})

export const useLessonsDone = store.use

export function markPart(id: LessonId, part: SectionId, done: boolean) {
  const now = store.read()
  const parts = new Set(now[id])
  if (parts.has(part) === done) return
  if (done) parts.add(part)
  else parts.delete(part)
  store.write({ ...now, [id]: SECTIONS.filter((s) => parts.has(s)) })
}

export const clearLessons = () => store.write({})

/** How much of a lesson is done, from 0 to 1. `sections` are the parts it has. */
export function lessonShare(done: LessonsDone, id: LessonId, sections: SectionId[]): number {
  const parts = done[id] ?? []
  return sections.filter((s) => parts.includes(s)).length / sections.length
}
