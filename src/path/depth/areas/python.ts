import { lessonFor } from '../../../data/lessons'
import type { PathLesson } from '../../tasks/types'
import { DEPTH } from '../content/python'
import type { Depth, Link } from '../types'

/** What was written for a lesson, with the course's own page of the Python docs. Without written text the course page stands in. */
export function depthOf(lesson: PathLesson): Depth | undefined {
  const course = lessonFor(lesson.id.slice('python/'.length))
  const written = DEPTH[lesson.id]
  if (!written && !course) return undefined
  const links: Link[] = [...(written?.links ?? []), ...(course ? [course.doc] : [])]
  return {
    inside: course?.sections.map((s) => ({ title: s.title, text: s.text })) ?? [],
    numbers: [],
    failures: [],
    tradeoffs: [],
    notFor: [],
    security: [],
    cost: [],
    traps: [],
    senior: [],
    ...written,
    links: links.filter((x, i) => links.findIndex((y) => y.url === x.url) === i),
  }
}
