import type { PathLesson } from '../../tasks/types'
import { AI } from '../../more/ai'
import { depthIn } from '../../more/kit'

const of = depthIn(AI)
export const depthOf = (lesson: PathLesson) => of(lesson.id)
