import { P2P_ROWS } from '../../sap/rows'
import { PURCHASE_ROWS } from '../../infor/rows'
import { MODULES, TRACKS } from '../modules'
import { matchTask, orderTask, quizTask } from './kit'
import { projectOf } from './projects'
import type { ErpId, PathLesson, Task } from './types'

const topicsOf = (track: string) => TRACKS.find((t) => t.id === track)!.topics

/** The same purchase in two systems, from the tables on their own pages. */
const SIDE_BY_SIDE: Task[] = [
  ...orderTask('sap', 'A purchase in SAP. Put the steps in order', P2P_ROWS.slice(0, 5).map((r) => r[0]), { phase: 'build', name: 'The chain in SAP' }),
  ...orderTask('infor', 'The same purchase in Infor LN', PURCHASE_ROWS.slice(0, 5).map((r) => r[0]), { phase: 'build', name: 'The chain in Infor LN' }),
]

/** The first lesson of every module: its goal, a piece of the project of its track, and its words. The ERP it is worked out in follows the reader's plan. */
export const startLessons = (erp: ErpId = 'sap'): PathLesson[] =>
  MODULES.map((m) => {
    const { tasks, ...project } = projectOf(m.id, erp)
    return {
      id: `start/${m.id}`,
      module: m.id,
      needs: m.needs ? m.needs.map((t) => [t]) : [topicsOf(m.track)],
      page: `/learning-path/${m.id}`,
      ...project,
      tasks: [
        { kind: 'look', id: 'goal', phase: 'understand', name: 'The project', ask: m.goal, teach: { text: [project.summary], picture: { type: 'boxes', boxes: m.steps.map((s, i) => ({ label: String(i + 1), detail: s })), goals: true } } },
        ...tasks,
        ...(m.id === 'erp-compare' ? SIDE_BY_SIDE : []),
        ...matchTask('terms', 'Match each word with its meaning', m.terms.map((t) => [t.term, t.meaning]), { name: 'The words' }),
        ...(m.example?.kind === 'python' && project.bench === 'python' ? [{ kind: 'type', id: 'example', phase: 'verify', name: 'Predict the output', target: 'predict', ask: 'What does this print?', code: m.example.code, expect: m.example.output, why: m.example.note ?? 'Exactly what Python prints.' } as Task] : []),
        quizTask('check', m.check),
      ],
    }
  })
