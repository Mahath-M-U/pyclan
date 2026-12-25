/**
 * The list of every lesson of the learning path with the ids and weights of
 * its tasks, worked out at build time (see vite.config.ts), so the path can
 * show progress without loading the content behind it.
 */
import { GCP } from '../../platforms/gcp'
import { MODULES } from '../modules'
import * as agentic from './agentic'
import * as aws from './aws'
import * as azure from './azure'
import { designTasks } from './design'
import * as gcp from './gcp'
import * as git from './git'
import * as infor from './infor'
import { startLessons } from './modules'
import { toLesson } from './certs'
import { LESSONS as AWS_CERT } from './certs/aws'
import { LESSONS as GCP_CERT } from './certs/gcp'
import { LESSONS as AZURE_CERT } from './certs/azure'
import { LESSONS as SAP_CERT } from './certs/sap'
import { LESSONS as INFOR_CERT } from './certs/infor'
import * as python from './python'
import * as sap from './sap'
import { DEFS, all as more } from '../more/all'
import { inPhases, weightOf } from './types'
import type { PathEntry, PathLesson } from './types'
import { clip } from '../../seo/text'

export const allLessons = (): PathLesson[] => [...startLessons(), ...python.all(), ...git.all(), ...gcp.all(), ...aws.all(), ...azure.all(), ...agentic.all(), ...sap.all(), ...infor.all(), ...designTasks('gcp', GCP), ...[...AWS_CERT, ...GCP_CERT, ...AZURE_CERT, ...SAP_CERT, ...INFOR_CERT].map(toLesson), ...more()]

/** What a card has room for: the whole sentences that fit. Only a first sentence that is too long itself is cut. */
const short = (text: string) => {
  let out = ''
  for (const s of text.match(/.+?[.!?](?=\s|$)|.+$/gs) ?? []) {
    if ((out + s).length > 140) break
    out += s
  }
  return out.trim() || clip(text, 140)
}

const lessons = allLessons()
const own = new Set(DEFS.map((d) => d.id))
const ids = lessons.map((l) => l.id)
const twice = ids.filter((id, i) => ids.indexOf(id) !== i)
if (twice.length) throw new Error(`Two lessons of the path share an id: ${twice.join(', ')}`)

export const pathIndex: PathEntry[] = lessons.map(({ tasks: written, bench: _b, flow: _f, modules: _m, connect: _c, ...l }) => {
  const tasks = inPhases(written)
  const names = tasks.map((t) => t.id)
  if (new Set(names).size < names.length) throw new Error(`Two tasks share an id in ${l.id}: ${names.join(', ')}`)
  if (!MODULES.some((m) => m.id === l.module)) throw new Error(`${l.id} is in a module that does not exist: ${l.module}`)
  if (!tasks.some((t) => weightOf(t))) throw new Error(`${l.id} has nothing to solve`)
  return { ...l, summary: short(l.summary), ...((own.has(l.id) || l.id.includes('-cert/')) && { own: true }), tasks: tasks.map((t) => [t.id, weightOf(t)]) }
})
const empty = MODULES.filter((m) => !lessons.some((l) => l.module === m.id && !l.id.startsWith('start/')) && m.id !== 'erp-compare')
if (empty.length) throw new Error(`Modules of the path without lessons: ${empty.map((m) => m.id).join(', ')}`)
