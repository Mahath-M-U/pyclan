import type { Answers, Change, Size } from './chooser'
import type { FlowSpec } from './flowSpec'
import type { ReadyId } from './readyAgents'
import type { Source } from './sources'

export const AREAS = [
  'Procure to pay',
  'Order to cash',
  'Record to report',
  'Treasury and risk',
  'People and expenses',
  'Supply chain',
  'Electronics manufacturing',
  'AI data centres',
  'IT operations',
  'Customer service',
  'Engineering',
] as const
export type Area = (typeof AREAS)[number]

export const SHAPES = [
  { id: 'assistant', one: 'Assistant', many: 'Assistants' },
  { id: 'workflow', one: 'Workflow', many: 'Workflows' },
  { id: 'agent', one: 'One agent', many: 'One agent' },
  { id: 'team', one: 'Agent team', many: 'Agent teams' },
] as const
export type Shape = (typeof SHAPES)[number]['id']

/**
 * A worked use case: a situation, the design we would start with, why, and
 * what we ruled out. They are teaching examples, not reference architectures.
 */
export interface Scenario {
  id: string
  area: Area
  shape: Shape
  title: string
  situation: string
  flow: FlowSpec
  design: string[]
  why: string
  ruledOut: { option: string; why: string }[]
  risks: string[]
  /** Topic ids to read next. */
  topics: string[]
  /** Opens the method chooser with these answers. */
  preset: Answers
  /** Needs sign-off beyond the engineering team. */
  review?: string
  /** Agents an ERP vendor sells for this work. */
  ready?: ReadyId[]
  /** Pages behind the technical facts, where there are any. */
  sources?: Source[]
}

type Flag = 'reuse' | 'cite' | 'perUser' | 'act' | 'tabular' | 'style'

/** Answers for the method chooser. Flags that are not named are "No". */
export function answers(size: Size, change: Change, ...yes: Flag[]): Answers {
  const is = (f: Flag) => yes.includes(f)
  return { size, change, reuse: is('reuse'), cite: is('cite'), perUser: is('perUser'), act: is('act'), tabular: is('tabular'), style: is('style') }
}
