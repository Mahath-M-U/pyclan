import type { PlatformModule } from '../../components/moduleData'
import { pick } from '../../lesson/kit'
import type { ErpProcess } from '../../lesson/erp'
import type { ProcessDef } from '../../process/types'
import { askTask, lower, mix, question3, seed } from './kit'
import type { ErpId, PathLesson, Task, WorkItem } from './types'

interface ErpChallenge {
  id: string
  kind: 'case' | 'question'
  group: string
  title: string
  process?: string
  question?: string
  options?: string[]
  answer?: number
  explain?: string
}

export interface ErpSource {
  area: ErpId
  name: string
  defs: ProcessDef[]
  processes: ErpProcess[]
  modules: PlatformModule[]
  challenges: ErpChallenge[]
}

const PROCESS_MODULE: Record<string, string> = { o2c: 'erp-documents', p2p: 'erp-documents', s2p: 'erp-three-way', r2r: 'erp-close' }

const MODULE_OF: Record<string, string> = {
  Finance: 'erp-basics',
  'Sales and service': 'erp-basics',
  'Order management': 'erp-basics',
  'People and travel': 'erp-basics',
  'Procurement and spend': 'erp-three-way',
  'Supply chain and manufacturing': 'erp-supply',
  'Supply chain': 'erp-supply',
  'Manufacturing and projects': 'erp-supply',
  'Data and analytics': 'erp-platform',
  'Platform and development': 'erp-platform',
  'Process and AI': 'erp-platform',
  'Infor OS platform': 'erp-platform',
}

/** More decisions than this at once are watched, not worked out. */
const MOST_DECISIONS = 2

/**
 * Every edge case of a process, in lessons of a sitting each. For one half the
 * reader takes the decision that leads to the case, for the other half they say
 * how it ends. Both times the process runs and shows it.
 */
function edgeLessons(e: ErpSource, p: ProcessDef, title: string): PathLesson[] {
  const groups = [...new Set(p.cases.map((c) => c.group))]
  return groups.flatMap((g): PathLesson[] => {
    const cases = p.cases.filter((c) => c.group === g)
    const base = { area: e.area, process: p.id }
    let turn = 0
    let set = 0
    const tasks = cases.flatMap((c): Task[] => {
      const wrong = [...mix(cases.filter((x) => x !== c && x.what !== c.what).map((x) => x.what), c.id), ...mix(p.cases.filter((x) => x.group !== g && x.what !== c.what).map((x) => x.what), c.id)]
      const own = { ...base, id: `case-${c.id}`, edge: c.id, name: c.title }
      if (Object.keys(c.set).length <= MOST_DECISIONS && turn++ % 2 === 0) return [{ kind: 'erpset', ...own, phase: set++ ? 'experiment' : 'build', ask: `Make this happen: ${lower(c.title)}` }]
      const options = question3(c.id, c.what, [...new Set(wrong)])
      return [{ kind: 'erpguess', ...own, phase: 'verify', ask: `${c.title}. How does it end?`, options, answer: options.indexOf(c.what), why: c.what }]
    })
    return tasks.length
      ? [{
          id: `${e.area}/${p.id}-${g.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          title: `${title}: ${lower(g)}`,
          summary: `What can go differently here, and how each case ends in ${e.name}.`,
          module: PROCESS_MODULE[p.id],
          needs: [[e.area]],
          group: title,
          page: `/${e.area}/simulator`,
          bench: 'erp',
          tasks: [
            { kind: 'look', id: 'idea', phase: 'understand', name: 'What this part is about', ask: p.summary, teach: { text: [`This lesson is about one part of it: ${lower(g)}. First see it go well. Then you change one thing at a time, and find out what the system does about it.`] } },
            { kind: 'erprun', id: 'usual', ...base, phase: 'observe', name: 'The usual way', ask: 'Run it once with nothing unusual' },
            ...tasks,
          ],
        }]
      : []
  })
}

export function erpTasks(e: ErpSource): PathLesson[] {
  const processes = e.processes.flatMap((r): PathLesson[] => {
    const p = e.defs.find((d) => d.id === r.id)!
    const posting = r.posts ? r.rows.filter((x) => r.posts!(x) !== 'Nothing') : []
    const names = r.rows.map((x) => x[0])
    // A long chain is built in two parts, five steps at most in each.
    const half = names.length > 6 ? Math.min(5, Math.ceil(names.length / 2)) : names.length
    const same = posting.length ? r.rows.filter((x) => r.posts!(x) === r.posts!(posting[0])).map((x) => x[0]) : []
    const cases = e.challenges.filter((c) => c.kind === 'case' && c.process === r.id)
    const questions = e.challenges.filter((c) => c.kind === 'question' && c.group === r.title)
    return [
      {
        id: `${e.area}/${r.id}`,
        title: r.title,
        summary: r.body,
        module: PROCESS_MODULE[r.id],
        needs: [[e.area]],
        group: r.title,
        page: `/learn/${e.area}/${r.id}`,
        bench: 'erp',
        flow: { title: r.title, start: '', end: '', stages: r.rows.map((x) => ({ name: x[0], what: r.step(x).text ?? '', parts: x[1] })) },
        tasks: [
          { kind: 'look', id: 'idea', phase: 'understand', name: 'Get the idea', ask: r.body, teach: { text: ['Each step creates or changes a document, and the next step starts from it.'] } },
          { kind: 'erprun', id: 'run', phase: 'observe', name: 'Follow one order', ask: 'Run it once, and follow the documents from left to right', area: e.area, process: r.id },
          { kind: 'flowbuild', id: 'order1', phase: 'build', name: names.length > 6 ? 'The first half' : 'Build the chain', ask: 'What does it start with?', range: [0, Math.min(half, 6) - 1] },
          ...(names.length - half >= 3 ? [{ kind: 'flowbuild', id: 'order2', phase: 'build', name: 'The second half', ask: 'And how does it go on?', range: [half, Math.min(half + 5, names.length) - 1] } as Task] : []),
          ...cases.map((c): Task => ({ kind: 'erp', id: `lab-${c.id}`, phase: 'experiment', name: c.title, ask: c.title, area: e.area, challenge: c.id, weight: 4 })),
          ...(posting.length ? [{ kind: 'chainpick', id: 'posting', phase: 'verify', name: 'What accounting sees', ask: posting.length > 1 ? `Which step posts this to accounting: ${lower(r.posts!(posting[0]))}?` : 'Only one of these steps posts to accounting. Which one?', right: same, hints: ['Accounting changes when goods move, when an invoice is posted, and when money is paid. An order alone changes nothing.'] } as Task] : []),
          ...questions.map((c): Task => ({ kind: 'pick', id: `q-${c.id}`, phase: 'verify', ask: c.question!, options: c.options!, answer: c.answer!, why: c.explain })),
        ],
      },
      ...edgeLessons(e, p, r.title),
    ]
  })
  // Challenges about a process whose lesson is written by hand stay on their page.
  const used = new Set([...e.processes.map((r) => r.title), ...e.defs.map((d) => d.name), ...e.challenges.filter((c) => c.kind === 'case' && !e.processes.some((r) => r.id === c.process)).map((c) => c.group)])
  const loose = e.challenges.filter((c) => c.kind === 'question' && !used.has(c.group))
  const modules = e.modules.map((m): PathLesson => {
    const others = e.modules.filter((x) => x.group !== m.group)
    // Neighbours from three different areas, so that every piece of work has one clear home.
    const near = pick([...new Set(others.map((x) => x.group))], 3, m.id).flatMap((g) => pick(others.filter((x) => x.group === g), 1, m.id + g))
    const cover = (x: PlatformModule, k: number) => x.covers[(seed(m.id + x.id) + k) % x.covers.length]
    const mixed = (own: string[], k: number): WorkItem[] => mix([...own.map((text) => ({ text, to: 0 })), ...near.map((x, i) => ({ text: cover(x, k), to: i + 1 }))], m.id + k)
    // The sentence that names the module would answer the question.
    const plain = !new RegExp(`\\b(${[m.name, m.code].filter(Boolean).join('|').replace(/[()/+.]/g, '.')})\\b`, 'i').test(m.meetIt)
    return {
      id: `${e.area}/${m.id}`,
      title: m.code ? `${m.name} (${m.code})` : m.name,
      summary: m.summary,
      module: MODULE_OF[m.group] ?? 'erp-platform',
      needs: [[e.area]],
      group: m.group,
      page: `/learn/${e.area}/${m.id}`,
      bench: 'landscape',
      modules: [m, ...near].map((x) => ({ name: x.name, group: x.group, what: x.summary })),
      tasks: [
        { kind: 'look', id: 'idea', phase: 'understand', name: 'Get the idea', ask: m.summary, target: 'module-0', teach: { notes: [['Works with the rest', m.connects], ['Where you meet it', m.meetIt]] } },
        { kind: 'dayrun', id: 'day', phase: 'observe', name: 'A day of work', ask: `Send the work of a day, and see what reaches ${m.name}`, items: mixed(m.covers.slice(-1), 1) },
        { kind: 'route', id: 'covers', phase: 'build', name: 'Send the work', ask: 'Now you send it. Where does this go?', items: mixed(m.covers.slice(0, 3), 0) },
        { kind: 'cutoff', id: 'off', phase: 'experiment', name: 'Without it', ask: `Switch ${m.name} off. What stays undone?`, items: mixed(m.covers.slice(0, 2), 1) },
        ...(plain ? askTask('meet', `Where are you when this is true? “${m.meetIt}”`, m.name, pick(others, 2, `${m.id}meet`).map((x) => x.name), m.summary) : []),
        ...askTask('connects', `How does ${m.name} work with the rest?`, m.connects, pick(others, 2, `${m.id}connects`).map((x) => x.connects), 'The other two describe other modules.'),
      ],
    }
  })
  // One module from each of four areas, to have the whole system in view.
  const some = [...new Map(e.modules.map((m) => [m.group, m])).values()].slice(0, 4)
  const extra: PathLesson[] = loose.length
    ? [{ id: `${e.area}/questions`, title: `${e.name} in practice`, summary: 'Questions a consultant would ask you.', module: 'erp-platform', needs: [[e.area]], group: 'In practice', page: `/${e.area}/challenges`, bench: 'landscape', modules: some.map((x) => ({ name: x.name, group: x.group, what: x.summary })), tasks: [
        { kind: 'look', id: 'idea', phase: 'understand', name: 'What a consultant does', ask: 'A consultant hears a wish, and says which part of the system can do it', teach: { text: ['Four parts of the system stand below. Get to know them first. Then come the questions a customer would ask you.'] } },
        { kind: 'dayrun', id: 'day', phase: 'observe', name: 'A day of work', ask: 'Send the work of a day, and see where it goes', items: some.map((x, to) => ({ text: x.covers[0], to })) },
        { kind: 'route', id: 'wishes', phase: 'build', name: 'Answer the wishes', ask: 'Your turn. Which part takes care of this?', weight: 0, items: mix(some.flatMap((x, to) => x.covers.slice(1, 2).map((text) => ({ text, to }))), e.area) },
        { kind: 'cutoff', id: 'without', phase: 'experiment', name: `Without ${some[0].name}`, ask: `Switch ${some[0].name} off. What stays undone?`, items: some.flatMap((x, to) => x.covers.slice(0, to ? 1 : 2).map((text) => ({ text, to }))) },
        ...loose.map((c): Task => ({ kind: 'pick', id: `q-${c.id}`, ask: c.question!, options: c.options!, answer: c.answer!, why: c.explain })),
      ] }]
    : []
  return [...processes, ...modules, ...extra]
}

