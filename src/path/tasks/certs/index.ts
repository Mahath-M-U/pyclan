import { matchTask, mix, sortTask } from '../kit'
import type { PathLesson, Task } from '../types'
import { EXAMS, objectiveText } from './exams'
import type { CertArea, CertLessonDef } from './types'

/** The lessons of one area, in the order they are written. Loaded only when one of them is opened. */
const LOADERS: Record<CertArea, () => Promise<{ LESSONS: CertLessonDef[] }>> = {
  aws: () => import('./aws'),
  gcp: () => import('./gcp'),
  azure: () => import('./azure'),
  sap: () => import('./sap'),
  infor: () => import('./infor'),
}

export const certLessonsOf = async (area: CertArea) => (await LOADERS[area]()).LESSONS.map(toLesson)

const AREA_EXAM: Partial<Record<CertLessonDef['area'], string>> = { sap: 'C_TS4FI', infor: 'LN-MPC' }
const exams = (refs: string[]) => [...new Set(refs.map((r) => r.split(' ')[0]))].map((c) => EXAMS[c]).filter(Boolean)

/** One certification lesson as a lab on the workflow bench. */
export function toLesson(d: CertLessonDef): PathLesson {
  const stages = d.flow.stages.map(([name, what, parts]) => ({ name, what, ...(parts && { parts }) }))
  const whatOf = (stage: string) => {
    const s = stages.find((x) => x.name === stage)
    if (!s) throw new Error(`${d.area}-cert/${d.id}: no stage ${stage}`)
    return s.what
  }
  // A lesson with no exam refs is consultant practice from the gap list; it still carries the area's unverified note.
  const basis = d.exams.length ? d.exams : AREA_EXAM[d.area] ? [AREA_EXAM[d.area]!] : []
  const unverified = exams(basis).flatMap((e) => (e.unverified ? [e.unverified] : []))
  const objectives = d.exams.length
    ? `Exam objectives: ${d.exams.map(objectiveText).join('; ')}.`
    : 'Not a listed exam topic. This is implementation practice that consultant roles expect alongside the exam.'
  const question = (q: CertLessonDef['qs'][number], i: number): Task => {
    // The right answer moves to a place that depends on the question, so it is not always first.
    const order = mix(q.options.map((_, j) => j), d.id + i)
    return {
      kind: 'pick', id: `q${i + 1}`, phase: i < 2 ? 'experiment' : 'verify', name: i < 2 ? 'Decide in a scenario' : 'Exam-style question',
      ask: q.ask, options: order.map((j) => q.options[j]), answer: order.indexOf(q.answer), why: q.why,
      ...(q.whyNot && { whyNot: order.map((j) => q.whyNot![j]) }),
    }
  }
  return {
    id: `${d.area}-cert/${d.id}`,
    title: d.title,
    summary: d.summary,
    module: d.module,
    needs: [[d.area]],
    group: d.group,
    page: d.docs,
    bench: 'flow',
    flow: { title: d.flow.title, start: d.flow.start, end: d.flow.end, stages },
    tasks: [
      {
        kind: 'look', id: 'idea', phase: 'understand', name: 'How it works', ask: d.summary,
        teach: { text: [...d.idea, objectives, ...unverified], notes: d.terms.slice(0, 6) },
      },
      ...(d.cli ? [{ kind: 'look', id: 'cli', phase: 'observe', name: 'Read the commands', ask: d.cli.ask, teach: { text: [d.cli.note], code: d.cli.lines, shell: true } } as Task] : []),
      { kind: 'flowrun', id: 'flow', phase: 'observe', name: 'Run it once', ask: 'Run it, and follow the work from stage to stage' },
      { kind: 'flowbuild', id: 'stages', phase: 'build', name: 'Build the chain', ask: 'Which stage does this job?' },
      ...(d.parts && d.parts.length >= 3 ? [{ kind: 'flowparts', id: 'parts', phase: 'build', name: 'Choose the services', ask: 'Which service or setting does this job?', pairs: d.parts.slice(0, 5).map(([part, stage]) => [part, whatOf(stage)]) } as Task] : []),
      { kind: 'flowbreak', id: 'break', phase: 'experiment', name: 'Take one stage out', ask: 'Which stage could it do without? Take one out' },
      ...d.qs.map(question),
      ...(d.fit ? sortTask('fit', d.fit.ask, d.fit.sides, d.fit.left, d.fit.right, { phase: 'verify', name: 'Choose all that apply' }) : []),
      ...matchTask('terms', 'Match each word with its meaning', d.terms, { phase: 'verify', name: 'The words' }),
      { kind: 'flowbuild', id: 'order', phase: 'verify', name: 'From memory', ask: 'Now from memory. What happens first?', recall: true },
    ],
  }
}
