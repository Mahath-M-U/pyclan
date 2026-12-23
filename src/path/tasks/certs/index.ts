import { AWS } from '../../../platforms/aws'
import { AZURE } from '../../../platforms/azure'
import { GCP } from '../../../platforms/gcp'
import type { Platform } from '../../../explorer/platform'
import type { Kind } from '../../../explorer/types'
import { accessTasks, lab, outageTask } from '../cloud'
import { hasRebuild } from '../cloudLabs'
import { matchTask, mix, sortTask } from '../kit'
import type { CloudId, PathLesson, Task, WorkItem } from '../types'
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

/** The service on the canvas that each cloud lesson is about, or stands closest to. */
const KIND: Record<string, Kind> = {
  'aws/vpc': 'lb', 'aws/route53': 'cdn', 'aws/hybrid': 'lb', 'aws/observe': 'run', 'aws/ingest': 'pubsub', 'aws/kms': 'secret', 'aws/org': 'storage', 'aws/threats': 'secret',
  'aws/dr': 'sql', 'aws/migrate': 'sql', 'aws/saa-case': 'run', 'aws/sap-case': 'run', 'aws/ha-scale': 'lb', 'aws/storage-tiers': 'storage', 'aws/cost': 'storage', 'aws/deploy': 'run',
  'gcp/hierarchy': 'storage', 'gcp/vpc': 'lb', 'gcp/lb-choose': 'lb', 'gcp/billing': 'bigquery', 'gcp/compute-ops': 'run', 'gcp/data-choose': 'sql', 'gcp/cli': 'storage', 'gcp/terraform': 'run',
  'gcp/hybrid': 'lb', 'gcp/ops': 'run', 'gcp/iam-sa': 'run', 'gcp/secure': 'secret', 'gcp/reliability': 'sql', 'gcp/migrate': 'sql', 'gcp/ace-case': 'run', 'gcp/pca-case': 'run',
  'azure/entra': 'storage', 'azure/governance': 'storage', 'azure/shell': 'storage', 'azure/bicep': 'storage', 'azure/vnet': 'lb', 'azure/dns-lb': 'lb', 'azure/storage': 'storage', 'azure/compute': 'run',
  'azure/monitor': 'run', 'azure/backup': 'sql', 'azure/hybrid': 'lb', 'azure/data-design': 'firestore', 'azure/app-arch': 'tasks', 'azure/migrate': 'sql', 'azure/az104-case': 'run', 'azure/az305-case': 'run',
}
const PLATFORM: Record<CloudId, Platform> = { gcp: GCP, aws: AWS, azure: AZURE }
const CLOUDS: CertArea[] = ['gcp', 'aws', 'azure']

/** One certification lesson, laid out like the other labs of its area: the cloud canvas, or the ERP landscape. */
export function toLesson(d: CertLessonDef): PathLesson {
  // A lesson with no exam refs is consultant practice from the gap list; it still carries the area's unverified note.
  const basis = d.exams.length ? d.exams : AREA_EXAM[d.area] ? [AREA_EXAM[d.area]!] : []
  const unverified = exams(basis).flatMap((e) => (e.unverified ? [e.unverified] : []))
  // Short, as a note beside the terms: "SAA-C03 1.2, 3.4; SAP-C02 1.2". The full wording comes with the last step.
  const codes = [...new Set(d.exams.map((r) => r.split(' ')[0]))].map((c) => `${EXAMS[c]?.code ?? c} ${d.exams.filter((r) => r.startsWith(c + ' ')).map((r) => r.split(' ')[1]).join(', ')}`.trim())
  const objectives: [string, string] = ['Exam objectives', d.exams.length ? codes.join('; ') : 'None listed: implementation practice that consultant roles expect']
  const question = (q: CertLessonDef['qs'][number], i: number): Task => {
    // The right answer moves to a place that depends on the question, so it is not always first.
    const order = mix(q.options.map((_, j) => j), d.id + i)
    return {
      kind: 'pick', id: `q${i + 1}`, phase: i < 2 ? 'experiment' : 'verify', name: i < 2 ? 'Decide in a scenario' : 'Exam-style question',
      ask: q.ask, options: order.map((j) => q.options[j]), answer: order.indexOf(q.answer), why: q.why,
      ...(q.whyNot && { whyNot: order.map((j) => q.whyNot![j]) }),
    }
  }
  // The longer reading goes with the two scenario questions, one paragraph each, so the canvas and the landscape stay clear.
  const [first, ...more] = d.idea
  const qs = d.qs.map((q, i) => (i < 2 && more[i] ? { ...question(q, i), teach: { text: [more[i]] } } : question(q, i)))
  const cli: Task | undefined = d.cli && qs[2] ? { ...qs[2], teach: { text: [d.cli.note], code: d.cli.lines, shell: true } } : undefined
  const verify: Task[] = [
    ...(cli ? [cli, ...qs.slice(3)] : qs.slice(2)),
    ...(d.fit ? sortTask('fit', d.fit.ask, d.fit.sides, d.fit.left, d.fit.right, { phase: 'verify', name: 'Choose all that apply' }) : []),
    ...matchTask('terms', 'Match each word with its meaning', d.terms, { phase: 'verify', name: 'The words' }).map((t): Task => (d.exams.length ? { ...t, teach: { text: [`This lab covers ${d.exams.map(objectiveText).join('; ')}.`] } } : t)),
  ]
  const base = { id: `${d.area}-cert/${d.id}`, title: d.title, summary: d.summary, module: d.module, needs: [[d.area]], group: d.group, page: d.docs }

  if ((CLOUDS as string[]).includes(d.area)) {
    const cloud = d.area as CloudId
    const p = PLATFORM[cloud]
    const kind = KIND[`${d.area}/${d.id}`]
    if (!kind) throw new Error(`${base.id}: no canvas service`)
    const access = accessTasks(p, cloud, kind)
    const watch: Task[] = [...outageTask(p, cloud, kind), ...access.crossed].map((t): Task => ({ ...t, phase: 'observe' }))
    const build: Task[] = hasRebuild(p, kind) ? [lab(p, cloud, `rebuild-${kind}`)] : access.grants.slice(0, 1).map((t): Task => ({ ...t, phase: 'build' }))
    const grants = (hasRebuild(p, kind) ? access.grants.slice(0, 1) : access.grants.slice(1, 2)).map((t): Task => ({ ...t, phase: 'experiment' }))
    return {
      ...base,
      bench: 'cloud',
      tasks: [
        {
          kind: 'cloudrun', id: 'idea', phase: 'understand', name: 'Watch it work', ask: 'Send a request and follow it', target: 'send', cloud, component: kind,
          teach: { text: [first], notes: [...d.terms.slice(0, 2), objectives] },
          hints: [`Find ${p.catalog[kind].name} on the canvas, and what stands before and after it.`],
        },
        ...watch,
        ...build,
        ...grants,
        ...qs.slice(0, 2),
        ...verify,
      ],
    }
  }

  // ERP: the parts of the system stand on the landscape, and the work of the case goes to the part that does it.
  const stages = d.flow.stages.slice(0, 4)
  const partOf = (stage: string) => stages.findIndex((s) => s[0] === stage)
  const items: WorkItem[] = mix(
    [...stages.map(([, what], to) => ({ text: what, to })), ...(d.parts ?? []).filter(([, st]) => partOf(st) >= 0).map(([part, st]) => ({ text: part, to: partOf(st) }))],
    d.id,
  )
  const [watchItems, sendItems] = [items.filter((_, i) => i % 2 === 1).slice(0, 4), items.filter((_, i) => i % 2 === 0).slice(0, 5)]
  return {
    ...base,
    bench: 'landscape',
    // The stage says where it stands in the case; its name says what it is, once ("Payment run", not "Payment run: payment run").
    modules: stages.map(([name, what, parts], i) => ({ name: !parts || parts.toLowerCase().includes(name.toLowerCase()) || name.toLowerCase().includes(parts.toLowerCase()) ? (parts && parts.length > name.length ? parts[0].toUpperCase() + parts.slice(1) : name) : `${name}: ${parts}`, group: `Step ${i + 1} of ${stages.length}`, what })),
    tasks: [
      { kind: 'look', id: 'idea', phase: 'understand', name: 'Get the idea', ask: d.summary, target: 'module-0', teach: { text: [first, ...unverified], notes: [...d.terms.slice(0, 2), objectives] } },
      { kind: 'dayrun', id: 'day', phase: 'observe', name: 'Follow the case', ask: `${d.flow.start}. Send the work and see where each piece goes`, items: watchItems.length ? watchItems : items.slice(0, 3) },
      { kind: 'route', id: 'send', phase: 'build', name: 'Send the work', ask: 'Now you send it. Which part does this?', items: sendItems },
      { kind: 'cutoff', id: 'off', phase: 'experiment', name: `Without ${stages[0][0]}`, ask: `Switch ${stages[0][0]} off. What stays undone?`, items: items.slice(0, 5) },
      ...qs.slice(0, 2),
      ...verify,
    ],
  }
}
