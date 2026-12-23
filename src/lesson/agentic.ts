import { PRACTICE } from '../agentic/practice'
import { TOPICS } from '../agentic/topics'
import { pick, question, withoutHint } from './kit'
import type { LessonDoc } from './types'

/** Its last stages go round until the work passes, so more than one answer would be right. */
const LOOPS = new Set(['evaluator-optimizer'])

const ALL_TERMS = [...new Map(TOPICS.flatMap((t) => t.terms ?? []).map((t) => [t[0], t])).values()]

export const all = (): LessonDoc[] =>
  TOPICS.map((t) => {
    const p = PRACTICE[t.id]
    const terms = t.terms ?? []
    const own = new Set(terms.map(([term]) => term))
    const meanings = ALL_TERMS.filter(([term]) => !own.has(term)).map(([, meaning]) => meaning)
    const stages = p.flow.stages.map((s) => s.name)
    const asked = [
      ...terms.slice(0, 2).flatMap(([term, meaning]) => question(`What does “${term}” mean?`, meaning, pick(meanings, 2, t.id + term), `${term}: ${meaning}`)),
      ...(t.useWhen?.[0] && t.avoidWhen?.length ? question(/\?$| versus /.test(t.title) && / or | versus /.test(t.title) ? 'Which of these is a good match?' : 'When is this a good choice?', t.useWhen[0], t.avoidWhen.map(withoutHint), 'The other choices are cases where something simpler or different works better.') : []),
    ]
    const after = (i: number) =>
      question(`In the diagram, which stage comes right after “${stages[i - 1]}”?`, stages[i], stages.filter((_, j) => Math.abs(j - i) > 1 || j === i + 1), `${stages[i - 1]}, then ${stages[i]}: ${p.flow.stages[i].what}`)
    return {
      id: `agentic/${t.id}`,
      title: t.title,
      kicker: `AI and agents · ${t.group.replace(/^\d+\. /, '')}`,
      summary: t.summary,
      idea: { text: t.body, boxes: [], flow: t.id },
      guide: p.flow.stages.map((s) => ({ title: s.name, text: s.what })),
      terms,
      examples: [
        { kind: 'story', ...p.useCase },
        ...(t.code ? [{ kind: 'read' as const, note: t.code.note, steps: [{ title: t.code.label, code: t.code.lines }] }] : []),
      ],
      fit: { use: t.useWhen ?? [], avoid: t.avoidWhen ?? [] },
      mistakes: t.pitfalls ?? [],
      // A topic with few terms is also asked about its diagram.
      quiz: [...asked, ...[1, stages.length - 1].slice(0, LOOPS.has(t.id) ? 1 : Math.max(0, 2 - asked.length)).flatMap(after)],
      exercises: [],
      links: [
        { label: `${t.title} in full`, href: `/agentic/learn/${t.id}`, what: 'How to optimise it, what a company needs, and the sources.' },
        { label: 'Use cases', href: '/agentic/scenarios', what: 'See it at work in finance, IT and manufacturing.' },
        { label: 'Choose a method', href: '/agentic/chooser', what: 'Describe your task and see which method fits.' },
      ],
      docs: t.sources.map((s) => ({ label: s.label, url: s.url })),
    }
  })
export const groupOf = (id: string) => TOPICS.find((t) => t.id === id)!.group
