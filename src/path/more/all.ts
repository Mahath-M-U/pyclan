import type { PathLesson } from '../tasks/types'
import { AI } from './ai'
import { CLOUD } from './cloud'
import { ERP } from './erp'
import { GIT } from './git'
import { toLesson } from './kit'
import type { Def } from './kit'
import { PYTHON } from './python'

export const DEFS: Def[] = [...PYTHON, ...GIT, ...CLOUD, ...AI, ...ERP]

/** Every lesson written in this folder. */
export const all = (): PathLesson[] => DEFS.map(toLesson)
