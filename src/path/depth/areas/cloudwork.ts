import type { PathLesson } from '../../tasks/types'
import { CLOUD } from '../../more/cloud'
import { depthIn } from '../../more/kit'

const of = depthIn(CLOUD)
export const depthOf = (lesson: PathLesson) => of(lesson.id)
