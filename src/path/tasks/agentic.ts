import { hasDemo } from '../../agentic/demoTopics'
import { PRACTICE } from '../../agentic/practice'
import { LESSON_TOPICS } from '../../agentic/topics'
import type { Topic } from '../../agentic/topics'
import type { Part } from '../../agentic/flowSpec'
import { withoutHint } from '../../lesson/kit'
import { LABS, LAB_OF } from '../bench/labs'
import { askTask, matchTask, newTerms, sortTask } from './kit'
import type { PathLesson, Task } from './types'

/** Its last stages go round until the work passes, so more than one order would be right. */
const LOOPS = new Set(['evaluator-optimizer'])

const MODULE_OF: [prefix: string, module: string][] = [
  ['1.', 'ai-models'],
  ['2.', 'ai-models'],
  ['3.', 'ai-models'],
  ['4.', 'ai-rag'],
  ['5.', 'ai-agents'],
  ['6.', 'ai-patterns'],
  ['7.', 'ai-patterns'],
  ['8.', 'ai-agents'],
  ['9.', 'ai-safe'],
  ['10.', 'ai-safe'],
]

/** "Chunks cut in the middle of a table. Chunk by structure." is a mistake and its repair. */
function repairs(t: Topic): [string, string][] {
  return (t.pitfalls ?? []).flatMap((p) => {
    const at = p.search(/[.?!] (?=[A-Z])/)
    return at < 0 ? [] : [[p.slice(0, at + 1).replace(/\.$/, ''), p.slice(at + 2)] as [string, string]]
  })
}

/** One row of a comparison: which column does each cell describe? The cells must tell them apart. */
function compareTasks(t: Topic): Task[] {
  if (!t.compare) return []
  const names = t.compare.columns.map((c) => c[1])
  const clear = t.compare.rows.filter((r) => new Set(r.slice(1)).size === names.length && r.slice(1).every((c) => c.length > 6))
  // The first row is the main difference and the last one an example.
  const rows = [...new Set([clear[0], clear.at(-1)])].filter((r) => !!r)
  return names.length < 3
    ? rows.flatMap((r, i) => askTask(`compare${i + 1}`, `${r[0]}: “${r[1]}”. Which one is it?`, names[0], names.slice(1), `${names[1]}: ${r[2]}.`))
    : rows.flatMap((r, i) => matchTask(`compare${i + 1}`, `${r[0]}: which is which?`, names.map((n, j) => [n, r[j + 1]])))
}

export const all = (): PathLesson[] => {
  const fresh = newTerms()
  return LESSON_TOPICS.map((t): PathLesson => {
    const p = PRACTICE[t.id]
    const stages = p.flow.stages
    const fixes = repairs(t)
    const others = LESSON_TOPICS.filter((x) => x.group !== t.group)
    const [lab, ...goals] = LAB_OF[t.id]
    const words = fresh(t.terms ?? [])
    const names = (list: Part[]) => list.map((x) => x[1]).join(', ')
    const checks: Task[] = [
      ...sortTask('fit', 'Is this the right choice for the job?', ['Good choice', 'Something else fits better'], t.useWhen ?? [], (t.avoidWhen ?? []).map(withoutHint), { name: 'When to use it' }),
      ...compareTasks(t).slice(0, 1),
      ...matchTask('repairs', 'Each of these goes wrong in real projects. What puts it right?', fixes, { name: 'Repair it' }),
      ...(fixes.length === 2 ? fixes.slice(0, 1).flatMap(([bad, good]) => askTask('repair1', `A team reports: “${bad}”. What do you tell them?`, good, [fixes[1][1], ...others.flatMap((x) => repairs(x).slice(0, 1)).slice(0, 2).map((r) => r[1])], '', { name: 'Repair it' })) : []),
      ...matchTask('improve', 'You want it cheaper, faster or better. Why does each move help?', p.optimise, { name: 'Improve it' }),
    ]
    return {
      id: `agentic/${t.id}`,
      title: t.title,
      summary: t.summary,
      module: MODULE_OF.find(([prefix]) => t.group.startsWith(prefix))![1],
      needs: [['ai']],
      group: t.group.replace(/^\d+\. /, ''),
      page: `/learn/agentic/${t.id}`,
      bench: 'flow',
      flow: { title: t.title, start: names(p.flow.start), end: names(p.flow.end), stages: stages.map((s) => ({ name: s.name, what: s.what, parts: names(s.parts) })), picture: { type: 'agentic', id: t.id } },
      tasks: [
        { kind: 'look', id: 'idea', phase: 'understand', name: 'Get the idea', ask: t.summary, teach: { text: t.body, notes: words.length ? words : undefined } },
        { kind: 'flowrun', id: 'flow', phase: 'observe', name: 'Run it once', ask: 'Run it, and follow the work from stage to stage' },
        ...(hasDemo(t.id) ? [{ kind: 'look', id: 'demo', phase: 'observe', name: 'Your own words', ask: 'Try it with your own words', teach: { picture: { type: 'demo', id: t.id } } } as Task] : []),
        // The places in this task were matched with their jobs before as well, so it keeps its id.
        { kind: 'flowbuild', id: 'stages', phase: 'build', name: 'Build the chain', ask: 'Which stage does this job?' },
        { kind: 'flowbreak', id: 'break', phase: 'experiment', name: 'Take one stage out', ask: 'Which stage could it do without? Take one out' },
        ...goals.map((g, i): Task => ({ kind: 'lab', id: `lab${i + 1}`, phase: 'experiment', name: LABS[lab].goals[g].name, ask: LABS[lab].goals[g].ask, lab, goal: g })),
        ...(LOOPS.has(t.id) ? [] : [{ kind: 'flowbuild', id: 'order', phase: 'verify', name: 'From memory', ask: 'Now from memory. What happens first?', recall: true } as Task]),
        ...checks.slice(0, 3),
      ],
    }
  })
}
