import type { PathLesson } from '../../tasks/types'
import { ERP } from '../../more/erp'
import { depthIn } from '../../more/kit'

const of = depthIn(ERP)
export const depthOf = (lesson: PathLesson) => of(lesson.id)
