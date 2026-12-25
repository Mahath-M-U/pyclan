import type { FlowSpec } from './flowSpec'
import { COMPARE_PRACTICE } from './practiceCompare'
import { EXTRA_PRACTICE } from './practiceExtra'
import { LESSON_PRACTICE } from './practiceLessons'
import { MODEL_PRACTICE } from './practiceModels'
import { TEAM_PRACTICE } from './practiceTeams'

/** What each topic looks like at work: its diagram, a use case, how to improve it, and what a company must have in place. */
export interface Practice {
  flow: FlowSpec
  useCase: { title: string; text: string }
  /** What to change, and what it gains. */
  optimise: [lever: string, effect: string][]
  /** True before it goes live in a company. */
  enterprise: string[]
}

export const PRACTICE: Record<string, Practice> = { ...COMPARE_PRACTICE, ...MODEL_PRACTICE, ...TEAM_PRACTICE, ...EXTRA_PRACTICE, ...LESSON_PRACTICE }
