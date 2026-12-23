import type { DocLink, Kind } from './types'

/**
 * The tiers, classes and settings of a component that change what it costs,
 * how fast it answers, or how much it can hold. Shown on the Learn tab.
 */

/** One choice: its name, then its effect on cost, on speed, and on storage and limits. */
export type TierOption = [name: string, cost: string, speed: string, limits: string]

export interface TierSetting {
  /** What you are choosing, such as "Storage class". */
  setting: string
  options: TierOption[]
}

export interface ComponentTiers {
  settings: TierSetting[]
  /** Said above the table, such as "IAM has no paid tiers". */
  note?: string
  /** Pages the facts come from, listed with the component's documentation. */
  docs: DocLink[]
}

/** Every component except the users themselves. */
export type ComponentKind = Exclude<Kind, 'client'>

export type TierMap = Record<ComponentKind, ComponentTiers>
