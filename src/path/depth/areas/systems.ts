/**
 * The depth of a whole design, a sign-in method or a way to connect two
 * systems: what the page about it already says, under what was written for
 * Understand.
 */
import { METHODS } from '../../../auth/methods'
import { BLUEPRINTS } from '../../../blueprints/data'
import { AGENT_PATTERNS } from '../../../integration/agentPatterns'
import { CONNECT_CASES } from '../../../integration/connectCases'
import type { ConnectCase } from '../../../integration/connectCases'
import { LAYER_SHORT } from '../../../integration/layers'
import { planFor } from '../../../integration/plan'
import { GUIDES as STYLE_GUIDES } from '../../../integration/styleGuides'
import { handsOn } from '../../flow/scripts/systems'
import type { PathLesson } from '../../tasks/types'
import { DEPTH } from '../content/systems'
import type { Beat, Depth, Link } from '../types'

const beat = (title: string, text: string, ...shows: [string, string][]): Beat => ({ title, text, shows: shows.length ? shows : undefined })

/** The hosts that may be quoted. A design page may point elsewhere for background. */
const ELSEWHERE = /^https:\/\/(www\.)?(isa\.org|gdpr-info\.eu|hl7\.org)\//

/** Each link once, and only to the makers of the product or standard. */
function official(links: Link[]): Link[] {
  return [...new Map(links.filter((l) => !ELSEWHERE.test(l.url)).map((l) => [l.url, { label: l.label, url: l.url }] as const)).values()]
}

function complete(own: Partial<Depth>, derived: Partial<Depth>): Depth {
  return {
    basics: own.basics,
    inside: own.inside ?? derived.inside ?? [],
    numbers: own.numbers ?? [],
    failures: [...(own.failures ?? []), ...(derived.failures ?? [])],
    tradeoffs: [...(own.tradeoffs ?? []), ...(derived.tradeoffs ?? [])],
    notFor: own.notFor ?? derived.notFor ?? [],
    security: own.security ?? derived.security ?? [],
    cost: own.cost ?? derived.cost ?? [],
    traps: [...(own.traps ?? []), ...(derived.traps ?? [])],
    senior: [...(derived.senior ?? []), ...(own.senior ?? [])],
    links: official([...(own.links ?? []), ...(derived.links ?? [])]),
  }
}

/** A whole design: stages, decisions, controls and cost drivers are on its own page. */
function design(lesson: PathLesson, id: string): Depth | undefined {
  const blueprint = BLUEPRINTS.find((b) => b.id === id)
  if (!blueprint) return undefined
  const out = handsOn(id)
  return complete(DEPTH[lesson.id] ?? {}, {
    inside: blueprint.stages.slice(0, 7).map((stage, i) => {
      const shows: [string, string][] = []
      const services = lesson.flow?.stages[i]?.parts
      if (services) shows.push(['Service', services])
      if (stage.other?.length) shows.push(['Works with', stage.other.join(', ')])
      if (out[i]) shows.push(['Hands on, for example', out[i]])
      return beat(stage.name, stage.what, ...shows)
    }),
    senior: blueprint.decisions.map((d) => ({ ask: d.question, answer: d.options })),
    security: blueprint.controls,
    cost: blueprint.costDrivers,
    links: blueprint.guides ?? [],
  })
}

/** The documentation behind the layers that a case is about. */
function sources(c: ConnectCase): Link[] {
  const layers = planFor(c.from, c.to, c.options)?.layers ?? []
  const about = c.group === 'Build it' ? c.steps.map((s) => s.layer) : [c.broken]
  const near = layers.filter((l) => about.includes(l.id)).flatMap((l) => l.sources)
  return (near.length ? near : layers.flatMap((l) => l.sources)).slice(0, 5)
}

/** A case to build or to repair: its own steps, evidence and wrong turns. */
function connect(lesson: PathLesson, id: string): Depth | undefined {
  const c = CONNECT_CASES.find((x) => x.id === id)
  if (!c) return undefined
  const own = DEPTH[lesson.id] ?? {}
  if (c.group === 'Build it') {
    const picks = c.steps.map((s) => ({ ...s, right: s.choices.find((x) => x.right)!, wrong: s.choices.filter((x) => !x.right) }))
    return complete(own, {
      inside: picks.map((p) => beat(LAYER_SHORT[p.layer], `${p.right.text}. ${p.right.why}`, ['Question', p.ask])),
      failures: picks.map((p) => ({ sign: `Chosen instead: ${p.wrong[0].text}`, cause: p.wrong[0].why, fix: p.right.text })),
      traps: picks.flatMap((p) => p.wrong.slice(1).map((w) => ({ trap: w.text, truth: w.why }))),
      links: sources(c),
    })
  }
  const right = c.fix.choices.find((x) => x.right)!
  return complete(own, {
    // Three things to read at least, so a short case starts from what was reported.
    inside: [...(c.evidence.length < 3 ? [beat('The report', c.brief)] : []), ...c.evidence.map((e) => beat(e.label, e.text.replaceAll('\n', ' · ')))],
    failures: [{ sign: c.brief, cause: right.why, fix: right.text }],
    traps: Object.entries(c.notIt).map(([layer, why]) => ({ trap: `The fault is in the ${LAYER_SHORT[layer as keyof typeof LAYER_SHORT].toLowerCase()} layer`, truth: why })),
    links: sources(c),
  })
}

/** A way for an agent to work with an ERP. */
function pattern(lesson: PathLesson, id: string): Depth | undefined {
  const p = AGENT_PATTERNS.find((x) => x.id === id)
  if (!p) return undefined
  return complete(DEPTH[lesson.id] ?? {}, {
    inside: p.stages.map((s) => beat(s.name, s.what, ['Parts', s.parts])),
    security: p.controls,
  })
}

export function depthOf(lesson: PathLesson): Depth | undefined {
  const [area, id] = lesson.id.split('/')
  if (area === 'systems') return design(lesson, id)
  if (area === 'connect') return connect(lesson, id)
  const own = DEPTH[lesson.id]
  if (area === 'integration') {
    if (id === 'styles') return own && complete(own, { links: STYLE_GUIDES.api.services.flatMap((s) => s.items).slice(0, 3) })
    return pattern(lesson, id) ?? (own && complete(own, {}))
  }
  return own && complete(own, { links: METHODS.find((m) => m.id === id)?.docs ?? [] })
}
