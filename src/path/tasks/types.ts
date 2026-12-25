import type { RoleId } from '../../explorer/types'
import type { StyleId } from '../../integration/data'
import type { LayerId } from '../../integration/plan'
import type { Values } from '../../process/types'
import type { LabId } from '../bench/labs'
import type { Topic } from '../modules'
import type { GitTry } from './gitTries'

/**
 * The learning path as things to do. A lesson is a run of tasks on one bench
 * that stays open: a program that is traced, a repository, a cloud design, a
 * workflow, a business process. A task is done when the reader has worked it
 * out there. Tasks are plain data so they can be counted at build time;
 * src/path/bench runs them and src/path/guide leads through them.
 */

export type CloudId = 'gcp' | 'aws' | 'azure'
export type ErpId = 'sap' | 'infor'

/** Something to look at beside or before a task. */
export type Picture =
  /** How to picture an idea, as a few boxes. They follow one another when `chain` is set. */
  | { type: 'boxes'; boxes: { label: string; detail: string }[]; chain?: boolean; /** What the reader will be able to do, as a short checklist. */ goals?: boolean }
  /** The moving diagram of an agentic topic or a blueprint, walked through stage by stage. */
  | { type: 'agentic'; id: string }
  | { type: 'blueprint'; id: string; cloud: CloudId }
  /** An ERP process as it usually runs, or with one edge case. */
  | { type: 'process'; area: ErpId; process: string; edge?: string }
  /** A sign-in exchange, message by message. */
  | { type: 'auth'; method: string; settings: Record<string, string> }
  /** One request on a cloud, as the simulator runs it. */
  | { type: 'request'; cloud: CloudId; action: string; who: 'asha' | 'ben'; roles: RoleId[] }
  | { type: 'outage'; cloud: CloudId; pattern: string; zone: string | null }
  /** Something to try, for the topics in agentic/demoTopics.ts. */
  | { type: 'demo'; id: string }
  | { type: 'terminal'; lines: string[] }

/** How a lesson goes, always in this order. */
export const PHASES = ['understand', 'observe', 'build', 'experiment', 'verify'] as const
export type Phase = (typeof PHASES)[number]

/** The tool a lesson is worked on. One bench stays open for the whole lesson. */
export type BenchId = 'python' | 'git' | 'cloud' | 'flow' | 'erp' | 'landscape' | 'auth' | 'connect' | 'style'

/** A workflow of stages: an AI system, a whole design, a chain of business documents. */
export interface FlowDef {
  title: string
  start: string
  end: string
  stages: {
    name: string
    what: string
    /** What stands in the stage, such as the services it uses. */
    parts?: string
    /** What the one example looks like in this stage. Pieces split by " | " show as chips, such as tokens. */
    example?: string
  }[]
  /** The one example that goes through, such as the customer's message. */
  sample?: string
  /** Its moving diagram, when it has one. */
  picture?: Extract<Picture, { type: 'agentic' | 'blueprint' }>
}

/** Work for one of the modules of a lesson, by its place in the list. */
export interface WorkItem {
  text: string
  to: number
}

export interface Teach {
  text?: string[]
  code?: string[]
  shell?: boolean
  /** Terms or choices with what they mean. */
  notes?: [name: string, what: string][]
  picture?: Picture
}

interface Base {
  /** Saved when the task is solved, so it must not change. */
  id: string
  /** What to do, as an instruction or a question. */
  ask: string
  teach?: Teach
  /** Said once it is solved. */
  why?: string
  /** Shown once it is solved, such as the run that proves the answer. */
  proof?: Picture
  /** How much it counts, when it is more work than one question. 0 is practice: it has to be done, and PyXP stays the same. */
  weight?: number
  phase?: Phase
  /** A few words for the checklist. */
  name?: string
  /** The part of the bench it is about: a data-guide name. */
  target?: string
  /** Shown one after the other when the reader asks for help. */
  hints?: string[]
}

export type Task = Base &
  (
    | /** Something to read or watch first. It counts for nothing. */ { kind: 'look' }
    | { kind: 'pick'; options: string[]; answer: number; /** The options are code. */ code?: boolean; /** What is wrong with each option, without saying which is right. */ whyNot?: (string | undefined)[] }
    /** Type what the code prints. */
    | { kind: 'type'; code: string[]; input?: string; expect: string[] }
    /** Put items in their places. `slots` are the places in words, or left out when the order is the point. */
    | { kind: 'place'; items: string[]; slots?: string[] }
    /** Say on which of two sides each statement belongs. */
    | { kind: 'sort'; sides: [string, string]; items: { text: string; side: 0 | 1 }[] }
    /** Write Python that prints what is expected. `tail` runs after the reader's code. */
    | { kind: 'write'; starter: string[]; tail?: string[]; input?: string; expect: string[]; hint: string }
    // ---- Git bench
    /** Work through a ticket in the terminal, up to this step or to its end. */
    | { kind: 'git'; story: string; upTo?: number }
    /** Try something in a copy of the repository, line by line. */
    | { kind: 'gittry'; run: GitTry }
    // ---- Python bench
    /** Run a program and watch it line by line. */
    | { kind: 'watch'; code: string[]; input?: string }
    /** Put the missing line back. `gap` is its position; the program has to end as the whole one does. */
    | { kind: 'gap'; code: string[]; gap: number; options: string[]; input?: string }
    /** Say how a program ends, then run it to find out. */
    | { kind: 'outcome'; code: string[]; options: string[]; answer: number }
    /** Change one value in a program and see what follows from it. `to` is the new value, or the whole line when it sets no name. */
    | { kind: 'change'; code: string[]; line: number; /** The name that line gives a value to. */ sets: string; to: string; watch: string }
    // ---- Cloud bench
    /** Put a design in the simulator right. */
    | { kind: 'cloud'; /** The reader's own cloud, when it is left out. */ cloud?: CloudId; challenge: string }
    /** Send a request through a working design and see where it goes. */
    | { kind: 'cloudrun'; cloud?: CloudId; component: string; /** A design with that component, when it should not be the smallest one. */ pattern?: string }
    /** Say how a request ends when someone else sends it, or when a zone is down, then send it. */
    | { kind: 'cloudguess'; cloud: CloudId; scene: Extract<Picture, { type: 'request' | 'outage' }>; options: string[]; answer: number }
    /** Give a person exactly the access a job needs, and prove it with a request. */
    | { kind: 'grant'; cloud: CloudId; action: string; options: RoleId[][]; answer: number }
    // ---- Workflow bench
    | { kind: 'flowrun' }
    /** Put the stages in place. `recall` leaves out what each place is for. */
    | { kind: 'flowbuild'; recall?: boolean; /** Only these places, from and up to. */ range?: [number, number] }
    /** Give each stage the service that does its job. */
    | { kind: 'flowparts'; pairs: [part: string, job: string][] }
    /** Take a stage out, see what no longer happens, and put it back. */
    | { kind: 'flowbreak' }
    /** One goal of a lab in bench/labs. */
    | { kind: 'lab'; lab: LabId; goal: number }
    // ---- ERP bench
    /** A business case whose decisions the reader takes. */
    | { kind: 'erp'; area: ErpId; challenge: string }
    | { kind: 'erprun'; area: ErpId; process: string; edge?: string }
    /** Make the decision that leads to an edge case, and follow what it does. */
    | { kind: 'erpset'; area: ErpId; process: string; edge: string }
    /** Say how an edge case ends, then run it. */
    | { kind: 'erpguess'; area: ErpId; process: string; edge: string; options: string[]; answer: number }
    /** Choose the document in the chain that does something. */
    | { kind: 'chainpick'; right: string[] }
    /** A day of work goes to the modules that take care of it. */
    | { kind: 'dayrun'; items: WorkItem[] }
    /** Send each piece of work to the module that takes care of it. */
    | { kind: 'route'; items: WorkItem[] }
    /** Switch the first module off, see what stays undone, and switch it on again. */
    | { kind: 'cutoff'; items: WorkItem[] }
    // ---- Sign-in bench
    /** A sign-in that leaks, with settings to put it right. */
    | { kind: 'auth'; challenge: string }
    | { kind: 'authrun'; method: string; settings: Record<string, string> }
    /** Find the setting that lets an attacker in. `fixed` are the facts of the situation. */
    | { kind: 'authset'; method: string; start: Record<string, string>; fixed: string[] }
    /** Say how a sign-in ends, then send it. */
    | { kind: 'authguess'; method: string; settings: Record<string, string>; options: string[]; answer: number }
    // ---- Integration bench
    /** Decide what goes into one layer of a connection. */
    | { kind: 'layer'; layer: LayerId; options: string[]; answer: number; whyNot: (string | undefined)[] }
    /** Find the layer that is broken, from what the systems say. */
    | { kind: 'fault'; answer: LayerId; whyNot: Partial<Record<LayerId, string>> }
    /** Choose the repair, and prove it with a call. */
    | { kind: 'layerfix'; options: string[]; answer: number; whyNot: (string | undefined)[] }
    /** Send a call. It stops at the first of these layers that is still open. */
    | { kind: 'callrun'; open: LayerId[] }
    /** Take a layer out, see where the call stops, and put it back. */
    | { kind: 'callbreak' }
    /** Send a change with a style and see when it arrives, with the other system up or down. */
    | { kind: 'styletry'; style: StyleId; down: boolean }
    /** Choose the style for a job, and see it at work. */
    | { kind: 'stylepick'; options: StyleId[]; answer: number }
  )

export type TaskKind = Task['kind']

export interface PathLesson {
  /** Its area and name, as in "gcp/storage". */
  id: string
  title: string
  summary: string
  /** The module of the path it belongs to. */
  module: string
  /** It is in a plan that has one topic of every group. */
  needs: Topic[][]
  /** The heading it stands under in its module, when the module is long. */
  group?: string
  /** The page that explains the same thing in full. */
  page: string
  bench: BenchId
  /** What the bench opens with. */
  flow?: FlowDef
  /** The modules on the landscape bench. The first one is what the lesson is about. */
  modules?: { name: string; group: string; what: string }[]
  /** The case on the integration bench. */
  connect?: string
  tasks: Task[]
}

/** What the path knows about a lesson without loading it: its tasks are ids with their weights. */
export interface PathEntry extends Omit<PathLesson, 'tasks' | 'bench' | 'flow' | 'modules' | 'connect'> {
  /** No other page of the site explains the same thing, so search engines list the lesson itself. */
  own?: boolean
  tasks: [id: string, weight: number][]
}

/** Watching is practice as well: it has to be done, but there is nothing to get right. */
const PRACTICE: Task['kind'][] = ['look', 'watch', 'gittry', 'change', 'cloudrun', 'flowrun', 'flowbreak', 'lab', 'erprun', 'dayrun', 'cutoff', 'authrun', 'callrun', 'callbreak', 'styletry']
export const weightOf = (t: Task) => t.weight ?? (PRACTICE.includes(t.kind) ? 0 : 1)

/** The tasks in the order of the phases. Within a phase they keep the order they were written in. A question without a phase is there to verify. */
export const inPhases = (tasks: Task[]): Task[] => PHASES.flatMap((phase) => tasks.filter((t) => (t.phase ?? 'verify') === phase).map((t) => ({ ...t, phase })))

export type { Values }
