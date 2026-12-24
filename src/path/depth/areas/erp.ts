import type { PlatformModule } from '../../../components/moduleData'
import { inforTrace } from '../../../infor/trace'
import { LN_PROCESSES, runLn } from '../../../infor/engine'
import { INFOR_MODULES } from '../../../infor/modules'
import { settingsOf } from '../../../process/types'
import type { EdgeCase, ProcessDef, Values } from '../../../process/types'
import type { TraceStep } from '../../../lib/trace'
import { runSap, SAP_PROCESSES } from '../../../sap/engine'
import { SAP_MODULES } from '../../../sap/modules'
import { sapTrace } from '../../../sap/trace'
import type { PathLesson } from '../../tasks/types'
import { DEPTH as LN_DEPTH } from '../content/infor'
import { DEPTH as SAP_DEPTH } from '../content/sap'
import type { Beat, Depth, Link } from '../types'

/**
 * The depth of the SAP and Infor LN lessons. What a process does inside is read
 * from the same run the simulator plays, so the two cannot disagree. What the
 * run cannot say (failures, exam traps, senior questions, and everything about
 * a module) is written by hand in content/sap.ts and content/infor.ts.
 */

interface System {
  defs: ProcessDef[]
  /** The messages of one run, the same as the simulator shows. */
  steps: (p: ProcessDef, s: Values) => TraceStep[]
  modules: PlatformModule[]
  written: Record<string, Partial<Depth>>
}

const SYSTEMS: Record<'sap' | 'infor', System> = {
  sap: {
    defs: SAP_PROCESSES,
    steps: (p: ProcessDef, s: Values) => sapTrace(runSap(p.id as Parameters<typeof runSap>[0], s), []).steps,
    modules: SAP_MODULES,
    written: SAP_DEPTH,
  },
  infor: {
    defs: LN_PROCESSES,
    steps: (p: ProcessDef, s: Values) => inforTrace(runLn(p.id as Parameters<typeof runLn>[0], s), []).steps,
    modules: INFOR_MODULES,
    written: LN_DEPTH,
  },
}

/** Whole sentences only, within the length a beat may have. */
function fit(text: string, max = 320): string {
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  const end = cut.lastIndexOf('. ')
  return end > 80 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`
}

const sentences = (text: string) => text.split(/(?<=[.?!])\s+/)

/** "Bank, debit" lines of a posting message as "Debit Bank. Credit Receivables.". */
function postingOf(step: TraceStep): string | undefined {
  const rows = step.wires.find((w) => w.tag === 'Posting')?.lines.slice(1)
  if (!rows?.length) return undefined
  const side = (debit: boolean) =>
    rows
      .filter((r) => (r.slice(31, 39).trim() !== '') === debit && r.slice(31).trim() !== '')
      .map((r) => r.slice(0, 31).trim())
      .join(' and ')
  return `Debit ${side(true)}. Credit ${side(false)}.`
}

/** What can be seen at a step: who does it, how it ends and what the books get. */
function showsOf(step: TraceStep): [string, string][] {
  const posting = postingOf(step)
  const facts = step.facts.filter(([k]) => k !== 'Done by' && k !== 'Works in').slice(0, 1)
  return [
    ['Who and how', step.sub],
    ...(step.code ? [['Status', step.code] as [string, string]] : []),
    ...(posting ? [['Posting', posting] as [string, string]] : facts),
  ]
}

const beatOf = (step: TraceStep, title = step.title, text = step.text): Beat => ({ title, text: fit(text), shows: showsOf(step) })

const docsOf = (steps: TraceStep[]): Link[] => steps.flatMap((s) => s.docs ?? [])

/** The usual run of a process. When it has more steps than fit, the ones that post nothing go first. */
function processDepth(system: System, p: ProcessDef): Partial<Depth> {
  const steps = system.steps(p, p.usual)
  const kept = [...steps]
  for (let i = kept.length - 2; i > 0 && kept.length > 7; i--) if (!postingOf(kept[i])) kept.splice(i, 1)
  return { inside: kept.slice(0, 7).map((s) => beatOf(s)), links: docsOf(steps) }
}

/**
 * The edge cases of one lesson: for each, the first step that the usual run does
 * not have, which is where the system does something else. Lessons with few
 * cases go on to the steps that follow.
 */
function edgeDepth(system: System, p: ProcessDef, cases: EdgeCase[]): Partial<Depth> {
  const normal = system.steps(p, p.usual)
  const usual = new Set(normal.map((s) => s.title))
  // Sentences that many lessons would show: those of the usual run, and of steps that five or more cases pass.
  const passed = new Map<string, number>()
  for (const c of p.cases) for (const s of system.steps(p, settingsOf(p, c))) passed.set(s.text, (passed.get(s.text) ?? 0) + 1)
  const common = new Set([...normal.map((s) => s.text), ...[...passed].flatMap(([text, n]) => (n >= 5 ? [text] : []))].flatMap(sentences))
  const runs = cases.map((c) => {
    const steps = system.steps(p, settingsOf(p, c))
    const own = steps.filter((s) => !usual.has(s.title))
    // A case that only leaves steps out differs where the run stops.
    return { c, own: own.length ? own : steps.slice(-1) }
  })
  const seen = new Set<string>()
  const picked: { c: EdgeCase; step: TraceStep; order: number }[] = []
  for (let depth = 0; depth < 4 && picked.length < (depth ? 3 : 7); depth++) {
    runs.forEach(({ c, own }, order) => {
      const step = own[depth]
      if (!step || seen.has(step.title) || picked.length >= 7) return
      seen.add(step.title)
      picked.push({ c, step, order: order * 10 + depth })
    })
  }
  const told = new Set<string>()
  const inside = picked
    .sort((a, b) => a.order - b.order)
    .map(({ c, step }) => {
      // What this case adds to the step. A step that adds nothing, or says it twice, says how the case ends.
      const more = sentences(step.text).filter((x) => !common.has(x)).join(' ')
      const text = told.has(step.text) || !more ? c.what : more
      told.add(step.text)
      return beatOf(step, step.title === c.title ? step.title : `${c.title}: ${step.title}`, text)
    })
  return { inside, links: docsOf(picked.map((x) => x.step)) }
}

/** A module says what it covers and what it hands on. The written text goes further and takes its place. */
function moduleDepth(m: PlatformModule): Partial<Depth> {
  return {
    inside: [
      { title: 'What it is for', text: fit(m.summary) },
      { title: 'What it covers', text: fit(`${m.covers.join('. ')}.`) },
      { title: 'What it shares', text: fit(m.connects) },
    ],
    links: [m.doc],
  }
}

function derived(system: System, lesson: PathLesson): Partial<Depth> | undefined {
  const slug = lesson.id.slice(lesson.id.indexOf('/') + 1)
  const m = system.modules.find((x) => x.id === slug)
  if (m) return moduleDepth(m)
  const p = system.defs.find((x) => x.id === slug)
  if (p) return processDepth(system, p)
  const edges = lesson.tasks.flatMap((t) => (t.kind === 'erpset' || t.kind === 'erpguess' ? [t] : []))
  const def = edges.length ? system.defs.find((x) => x.id === edges[0].process) : undefined
  if (!def) return undefined
  const cases = edges.flatMap((t) => def.cases.filter((c) => c.id === t.edge))
  return edgeDepth(system, def, cases)
}

/** Addresses in the module lists that answer "not found". They are left out here until those lists are corrected. */
const DEAD = ['/summarizing-key-products-of-sap-business-technology-platform', '/ionapiag_cloud/cover.html']

/** The same link said twice is shown once, and the list stays short. */
const unique = (links: Link[]) =>
  links.filter((x, i) => links.findIndex((y) => y.url === x.url) === i && !DEAD.some((end) => x.url.endsWith(end))).slice(0, 6)

export function depthOf(lesson: PathLesson): Depth | undefined {
  const area = lesson.id.slice(0, lesson.id.indexOf('/'))
  if (area !== 'sap' && area !== 'infor') return undefined
  const system = SYSTEMS[area]
  const base = derived(system, lesson)
  const written = system.written[lesson.id]
  if (!base && !written) return undefined
  return {
    inside: [],
    numbers: [],
    failures: [],
    tradeoffs: [],
    notFor: [],
    security: [],
    cost: [],
    traps: [],
    senior: [],
    ...base,
    ...written,
    links: unique([...(written?.links ?? []), ...(base?.links ?? [])]),
  }
}
