import { LESSONS as AWS } from '../../tasks/certs/aws'
import { LESSONS as AZURE } from '../../tasks/certs/azure'
import { EXAMS } from '../../tasks/certs/exams'
import { LESSONS as GCP } from '../../tasks/certs/gcp'
import { LESSONS as INFOR } from '../../tasks/certs/infor'
import { LESSONS as SAP } from '../../tasks/certs/sap'
import type { CertLessonDef } from '../../tasks/certs/types'
import type { PathLesson } from '../../tasks/types'
import { ASKS, DEPTH as CLOUD_DEPTH } from '../content/certsCloud'
import * as ERP from '../content/certsErp'
import { ASKS as ERP_ASKS } from '../content/certsErpAsks'
import { b, merge } from '../content/cloudKit'
import type { Depth } from '../types'

const DEFS = new Map<string, CertLessonDef>([...GCP, ...AWS, ...AZURE, ...SAP, ...INFOR].map((d) => [`${d.area}-cert/${d.id}`, d]))

/** Titles for the further paragraphs of each lab, from whoever wrote its content. */
const TITLES: Record<string, string[]> = { ...ERP_ASKS, ...(ERP as { ASKS?: Record<string, string[]> }).ASKS, ...ASKS }

/** A lab says in depth what its own definition knows, after what was written for it. */
function derived(id: string, d: CertLessonDef): Partial<Depth> {
  const asks = TITLES[id] ?? []
  return {
    inside: d.flow.stages.slice(0, 7).map(([name, what, parts]) => {
      const jobs = (d.parts ?? []).filter(([, stage]) => stage === name).map(([part]) => part)
      const shows: [string, string][] = []
      if (parts) shows.push(['Part', parts])
      if (jobs.length) shows.push(['Done by', jobs.join(', ')])
      return b(name, `${what}.`, ...shows)
    }),
    // The first paragraph is already on the lesson's first screen.
    senior: d.idea.slice(1).map((answer, i) => ({ ask: asks[i] ?? `${d.title}: how does it work underneath? (part ${i + 2})`, answer })),
    links: [
      { label: 'Vendor documentation', url: d.docs },
      ...d.exams.flatMap((ref) => {
        const exam = EXAMS[ref.split(' ')[0]]
        return exam ? [{ label: `${exam.code} exam guide`, url: exam.guide }] : []
      }),
    ],
  }
}

export function depthOf(lesson: PathLesson): Depth | undefined {
  const def = DEFS.get(lesson.id)
  if (!def) return undefined
  return merge(derived(lesson.id, def), { ...CLOUD_DEPTH[lesson.id], ...ERP.DEPTH[lesson.id] })
}
