/** The depth of an AI topic: what the topic already says on its own page, under what was written for Understand. */
import { PRACTICE } from '../../../agentic/practice'
import { TOPICS } from '../../../agentic/topics'
import type { Topic } from '../../../agentic/topics'
import type { PathLesson } from '../../tasks/types'
import { DEPTH as AGENTS } from '../content/agenticAgents'
import { DEPTH as MODELS } from '../content/agenticModels'
import { DEPTH as PRODUCTION } from '../content/agenticProduction'
import type { Depth, Link } from '../types'

const AUTHORED: Record<string, Partial<Depth>> = { ...MODELS, ...AGENTS, ...PRODUCTION }

/** "Chunks cut in the middle of a table. Chunk by structure." is a sign and its fix. */
function failures(t: Topic): Depth['failures'] {
  return (t.pitfalls ?? []).flatMap((p) => {
    const at = p.search(/[.?!] (?=[A-Z])/)
    return at < 0 ? [] : [{ sign: p.slice(0, at + 1).replace(/\.$/, ''), cause: 'A known design mistake.', fix: p.slice(at + 2) }]
  })
}

/** Each link once, and the ones written for the lesson first. */
function once(links: Link[]): Link[] {
  return [...new Map(links.map((l) => [l.url, l] as const).reverse()).values()].reverse()
}

export function depthOf(lesson: PathLesson): Depth | undefined {
  const id = lesson.id.slice('agentic/'.length)
  const topic = TOPICS.find((t) => t.id === id)
  if (!topic) return undefined
  const practice = PRACTICE[id]
  const own = AUTHORED[lesson.id] ?? {}
  return {
    basics: own.basics,
    inside: own.inside ?? [],
    numbers: own.numbers ?? [],
    failures: own.failures ?? failures(topic),
    tradeoffs: own.tradeoffs ?? practice.optimise.map(([choice, gain]) => ({ choice, gain, cost: 'Measure before and after.' })),
    notFor: own.notFor ?? topic.avoidWhen ?? [],
    // What a company must have in place is mostly about access and records, so it follows the security points.
    security: [...(own.security ?? []), ...practice.enterprise],
    cost: own.cost ?? practice.optimise.map(([lever, effect]) => `${lever}. ${effect}`),
    traps: own.traps ?? [],
    senior: own.senior ?? [],
    links: once([...(own.links ?? []), ...topic.sources.map(({ label, url }) => ({ label, url }))]),
  }
}
