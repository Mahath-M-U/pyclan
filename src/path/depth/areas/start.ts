import type { PathLesson } from '../../tasks/types'
import { DEPTH } from '../content/start'
import type { Depth } from '../types'
import { startDepth } from '../../more/starts'

/** The project lessons are written by hand: how the parts of each project work together. */
export function depthOf(lesson: PathLesson): Depth | undefined {
  const own = startDepth(lesson.id)
  if (own) return own
  const written = DEPTH[lesson.id]
  return written && { inside: [], numbers: [], failures: [], tradeoffs: [], notFor: [], security: [], cost: [], traps: [], senior: [], links: [], ...written }
}
