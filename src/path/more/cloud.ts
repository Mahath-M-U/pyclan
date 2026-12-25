import { CLOUD_BUILD } from './cloudBuild'
import { CLOUD_RUN } from './cloudRun'
import type { Def } from './kit'

export const CLOUD: Def[] = [...CLOUD_BUILD, ...CLOUD_RUN]
