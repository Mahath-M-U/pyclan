import { DATA_WEB } from './pythonData'
import { LARGER } from './pythonLarger'
import { TOOLS } from './pythonTools'
import type { Def } from './kit'

/** The Python lessons that go beyond the course: tools, data and web, larger programs. */
export const PYTHON: Def[] = [...TOOLS, ...DATA_WEB, ...LARGER]
