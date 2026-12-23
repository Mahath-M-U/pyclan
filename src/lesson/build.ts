/**
 * The list of every lesson, worked out at build time (see vite.config.ts), so
 * the learning path can name lessons and count their parts without loading them.
 */
import { INFOR_MODULES } from '../infor/modules'
import { AWS } from '../platforms/aws'
import { AZURE } from '../platforms/azure'
import { GCP } from '../platforms/gcp'
import { SAP_MODULES } from '../sap/modules'
import { clip } from '../seo/pageSeo'
import * as agentic from './agentic'
import * as aws from './aws'
import * as azure from './azure'
import { groupOf as cloudGroup } from './cloud'
import { PROCESS_GROUP } from './erp'
import * as gcp from './gcp'
import * as git from './git'
import * as infor from './infor'
import * as python from './python'
import * as sap from './sap'
import { sectionsOf } from './types'
import type { LessonDoc, LessonEntry } from './types'

const erpGroup = (mods: { id: string; group: string }[]) => (id: string) => mods.find((m) => m.id === id)?.group ?? PROCESS_GROUP

const list = (docs: LessonDoc[], group: (id: string) => string): LessonEntry[] =>
  docs.map((d) => ({ id: d.id, title: d.title, summary: clip(d.summary, 110), group: group(d.id.slice(d.id.indexOf('/') + 1)), sections: sectionsOf(d) }))

export const lessonIndex: LessonEntry[] = [
  ...list(python.all(), python.groupOf),
  ...list(git.all(), git.groupOf),
  ...list(gcp.all(), (k) => cloudGroup(GCP, k)),
  ...list(aws.all(), (k) => cloudGroup(AWS, k)),
  ...list(azure.all(), (k) => cloudGroup(AZURE, k)),
  ...list(agentic.all(), agentic.groupOf),
  ...list(sap.all(), erpGroup(SAP_MODULES)),
  ...list(infor.all(), erpGroup(INFOR_MODULES)),
]

const ids = lessonIndex.map((l) => l.id)
const twice = ids.filter((id, i) => ids.indexOf(id) !== i)
if (twice.length) throw new Error(`Two lessons share an address: ${twice.join(', ')}`)
