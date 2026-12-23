import type { PlatformModule } from '../components/moduleData'
import { BUSINESS_TERMS } from '../glossary/workplace'
import { pick, question, termsIn, termsOfArea } from './kit'
import type { Term } from './kit'
import type { LessonDoc, LessonStep } from './types'

const TERMS: Term[] = [...termsOfArea('ERP'), ...BUSINESS_TERMS.map((t): Term => [t.term, t.meaning]), ...termsOfArea('Integration', 'Data')]

export interface ErpProcess {
  id: string
  title: string
  body: string
  rows: string[][]
  /** Puts one row of the table into words. */
  step: (row: string[]) => LessonStep
  /** What a row posts to accounting, when the table says so. */
  posts?: (row: string[]) => string
}

export interface Erp {
  area: 'sap' | 'infor'
  name: string
  processes: ErpProcess[]
  modules: PlatformModule[]
}

export const PROCESS_GROUP = 'Processes'

const links = (e: Erp) => [
  { label: `${e.name} simulator`, href: `/${e.area}/simulator`, what: 'Run a process with its edge cases.' },
  { label: `${e.name} challenges`, href: `/${e.area}/challenges`, what: 'Find what is blocking a process.' },
  { label: `${e.name} explorer`, href: `/${e.area}`, what: 'Every process and module, with diagrams.' },
]

export function erpLessons(e: Erp): LessonDoc[] {
  const processes = e.processes.map((p): LessonDoc => {
    const names = p.rows.map((r) => r[0])
    const posting = p.posts ? p.rows.filter((r) => p.posts!(r) !== 'Nothing') : []
    const guide = p.rows.map(p.step)
    // Questions about the order, from two places in the process.
    const at = [1, Math.floor(names.length / 2) + 1].filter((i) => i < names.length)
    return {
      id: `${e.area}/${p.id}`,
      title: `${p.title} in ${e.name}`,
      kicker: `${e.name} · Process`,
      summary: p.body,
      idea: { text: [p.body, 'Each step creates or changes a document, and the next step starts from it.'], boxes: p.rows.slice(0, 4).map((r) => ({ label: r[0], detail: r[1] })), chain: true },
      guide,
      terms: termsIn([p.title, p.body, ...p.rows.flat()].join('. '), TERMS),
      examples: [],
      mistakes: [],
      quiz: [
        ...at.flatMap((i) => question(`Which step comes right after “${names[i - 1]}”?`, names[i], names.filter((_, j) => Math.abs(j - i) > 1), `${names[i - 1]}, then ${names[i]}.`)),
        ...(posting[0] ? question(`What does “${posting[0][0]}” post to accounting?`, p.posts!(posting[0]), [...posting.slice(1).map((r) => p.posts!(r)), 'Nothing'], `${posting[0][0]}: ${p.posts!(posting[0])}.`) : []),
      ],
      exercises: [],
      links: links(e),
      docs: [],
    }
  })
  const modules = e.modules.map((m): LessonDoc => {
    const others = e.modules.filter((x) => x.group !== m.group).map((x) => x.name)
    return {
      id: `${e.area}/${m.id}`,
      title: m.code ? `${m.name} (${m.code})` : m.name,
      kicker: `${e.name} · ${m.group}`,
      summary: m.summary,
      idea: { text: [m.summary, m.connects], boxes: [] },
      guide: m.covers.map((c) => ({ title: c })),
      terms: termsIn([m.summary, ...m.covers, m.meetIt, m.connects].join('. '), TERMS),
      examples: [{ kind: 'story', title: 'Where you meet it', text: m.meetIt }],
      mistakes: [],
      quiz: m.covers.slice(0, 2).flatMap((c) => question(`Which part of ${e.name} covers this: ${c}?`, m.name, pick(others, 2, m.id + c), m.summary)),
      exercises: [],
      links: links(e),
      docs: [m.doc],
    }
  })
  return [...processes, ...modules]
}
