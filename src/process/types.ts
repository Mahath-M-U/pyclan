import type { LucideIcon } from 'lucide-react'
import type { DocLink } from '../explorer/types'
import type { Payload } from '../lib/trace'

/**
 * What the SAP and Infor LN simulators share: a process is a set of choices,
 * a run that follows from them, a picture with a place for every step, and a
 * list of edge cases, each of which is one set of choices.
 */

export type StepStatus = 'done' | 'blocked' | 'stopped' | 'skipped' | 'info'
export type Outcome = 'complete' | 'open' | 'blocked' | 'stopped'
export type Values = Record<string, string | number | boolean>

/** A step as messages: what goes in, what the system looks at, what it answers. */
export interface StepIO {
  /** The part of the system that does the work. */
  module: string
  /** Fields as a person fills them in. */
  input: string[]
  /** What the system looks at before it saves. */
  check?: string[]
  /** What is different afterwards. */
  change?: string[]
  /** What another part of the system gets. */
  sends?: { to: string; tag: string; lines: string[] }
  /** What the screen answers. */
  reply?: string
  code: string
  facts?: [string, string][]
  api?: Payload[]
}

export interface RunStep {
  title: string
  role: string
  status: StepStatus
  why: string
  /** Its place in the picture. */
  at: string
  doc?: DocLink
  simplified?: string
}

export interface MapNode {
  id: string
  label: string
  icon: LucideIcon
  /** Which lane it is in, counted from the top. */
  lane: number
  /** How far along the process it is, counted from the left. */
  col: number
  /** Part of the usual way through; the rest are exceptions. */
  main?: boolean
}

export interface ProcessMapDef {
  /** Who does the work, from top to bottom. */
  lanes: string[]
  nodes: MapNode[]
}

export interface FieldDef {
  key: string
  label: string
  /** The part of the process it belongs to. */
  group: string
  options: [string, string][]
  /** Whether it can make a difference with the other choices as they are. */
  when?: (s: Values) => boolean
}

export interface EdgeCase {
  id: string
  /** The part of the process where it happens. */
  group: string
  title: string
  /** What goes wrong or differs, and how it ends. */
  what: string
  /** The choices that differ from the usual ones. */
  set: Values
}

export interface ProcessDef {
  id: string
  name: string
  /** From where to where, in one line. */
  summary: string
  usual: Values
  fields: FieldDef[]
  map: ProcessMapDef
  cases: EdgeCase[]
}

export const settingsOf = (p: ProcessDef, c: EdgeCase): Values => ({ ...p.usual, ...c.set })

/** The case these choices are, if they are exactly one. */
export const caseOf = (p: ProcessDef, s: Values): EdgeCase | undefined =>
  p.cases.find((c) => Object.entries(settingsOf(p, c)).every(([k, v]) => s[k] === v))

/** The choices in words, for the input of a run. Those that make no difference are left out. */
export const choicesOf = (p: ProcessDef, s: Values): string[] =>
  p.fields.filter((f) => !f.when || f.when(s)).map((f) => `${f.label}: ${f.options.find(([v]) => v === String(s[f.key]))?.[1] ?? ''}`)

type Run = (s: Values) => { steps: Pick<RunStep, 'at'>[]; summary: string }

/** The value of an option, in the type its setting has. */
export const valueOf = (raw: string, usual: Values[string]): Values[string] => (typeof usual === 'boolean' ? raw === 'true' : typeof usual === 'number' ? Number(raw) : raw)

/** Whether another choice for this setting would change the run, with the other choices as they are. */
export function fieldMatters(p: ProcessDef, f: FieldDef, s: Values, run: Run): boolean {
  if (f.when && !f.when(s)) return false
  const now = JSON.stringify(run(s))
  return f.options.some(([o]) => JSON.stringify(run({ ...s, [f.key]: valueOf(o, p.usual[f.key]) })) !== now)
}

/** The places a run goes through, in order, without repeats next to each other. */
export const pathOfRun = (steps: Pick<RunStep, 'at'>[]): string[] => steps.map((s) => s.at).filter((at, i, all) => at !== all[i - 1])

/** Every way from one place to the next that the usual run or an edge case takes. */
export function linksOfProcess(p: ProcessDef, run: Run): [string, string][] {
  const seen = new Map<string, [string, string]>()
  for (const s of [p.usual, ...p.cases.map((c) => settingsOf(p, c))]) {
    const path = pathOfRun(run(s).steps)
    path.slice(1).forEach((to, i) => seen.set(`${path[i]}>${to}`, [path[i], to]))
  }
  return [...seen.values()]
}
