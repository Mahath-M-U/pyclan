import { Activity, AppWindow, Binary, Bot, BrainCircuit, Braces, Building2, Cpu, Database, FileText, Gauge, Inbox, KeyRound, Network, NotebookPen, Search, ShieldCheck, Split, UserCheck, Users, Waypoints, Wrench, Zap } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { linksOf } from '../lib/flowLayout'
import type { FlowCells } from '../lib/flowLayout'

/** What a part of an AI system is. The category sets its colour, as on the cloud and Blueprints diagrams. */
export const PARTS = {
  user: [Users, 'Your users'],
  app: [AppWindow, 'Networking'],
  model: [BrainCircuit, 'Agentic AI'],
  agent: [Bot, 'Agentic AI'],
  lead: [Network, 'Agentic AI'],
  tool: [Wrench, 'Compute'],
  code: [Braces, 'Compute'],
  server: [Cpu, 'Compute'],
  erp: [Building2, 'Storage and databases'],
  data: [Database, 'Storage and databases'],
  memory: [NotebookPen, 'Storage and databases'],
  doc: [FileText, 'Storage and databases'],
  cache: [Zap, 'Storage and databases'],
  token: [Binary, 'Data and analytics'],
  vector: [Waypoints, 'Data and analytics'],
  search: [Search, 'Data and analytics'],
  score: [Gauge, 'Data and analytics'],
  log: [Activity, 'Data and analytics'],
  router: [Split, 'Integration'],
  queue: [Inbox, 'Integration'],
  gate: [ShieldCheck, 'Security'],
  human: [UserCheck, 'Security'],
  key: [KeyRound, 'Security'],
} satisfies Record<string, [LucideIcon, string]>

/** What it is, its name on the tile, and the topic that explains it. */
export type Part = [kind: keyof typeof PARTS, name: string, topic?: string]

export interface FlowStage {
  name: string
  what: string
  parts: Part[]
}

/**
 * A flow of stages. In `links`, "2.b" is the second part of stage 2, "a1" the
 * first start and "z1" the first end. Without links each part passes its work
 * to the next.
 */
export interface FlowSpec {
  start: Part[]
  stages: FlowStage[]
  end: Part[]
  links?: string
}

export function flowOf(spec: FlowSpec): { flow: FlowCells; parts: Map<string, Part> } {
  const parts = new Map<string, Part>()
  const group = (list: Part[], idOf: (i: number) => string) =>
    list.map((p, i) => {
      parts.set(idOf(i), p)
      return { id: idOf(i) }
    })
  const cells: FlowCells['cells'] = [
    { nodes: group(spec.start, (i) => `a${i + 1}`) },
    ...spec.stages.map((s, stage) => ({ stage, nodes: group(s.parts, (i) => `${stage + 1}.${'abcdef'[i]}`) })),
    { nodes: group(spec.end, (i) => `z${i + 1}`) },
  ]
  return { flow: { cells, ...linksOf(cells, spec.links) }, parts }
}
