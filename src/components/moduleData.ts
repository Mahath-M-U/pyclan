import { createElement } from 'react'
import type { LucideIcon } from 'lucide-react'
import { ItemIcon } from '../layout/ItemIcon'
import type { DocLink } from '../explorer/types'
import type { LayoutGroup } from '../layout/items'

/** One module or product in an enterprise platform's component library. */
export interface PlatformModule {
  id: string
  name: string
  /** A short code people use, such as FI or EWM. */
  code?: string
  group: string
  icon: LucideIcon
  /** One or two sentences. The first sentence shows on the tile. */
  summary: string
  /** What it covers, one short line each. */
  covers: string[]
  /** When an engineer meets it in a project. */
  meetIt: string
  /** What it hands data to or takes data from. */
  connects: string
  doc: DocLink
}

export const ALL_MODULES = 'all-modules'
const PREFIX = 'mod-'

export function moduleItemId(id: string): string {
  return PREFIX + id
}

export function moduleFromItem(mods: PlatformModule[], itemId: string): PlatformModule | undefined {
  return itemId.startsWith(PREFIX) ? mods.find((m) => PREFIX + m.id === itemId) : undefined
}

/** List groups for the sidebar: a "Start here" entry, then one group per module group. */
export function moduleGroups(mods: PlatformModule[], startLabel: string): LayoutGroup[] {
  const groups = [...new Set(mods.map((m) => m.group))]
  return [
    { id: 'mod-start', label: 'Start here', lead: true, items: [{ id: ALL_MODULES, label: startLabel, meta: `${mods.length}` }] },
    ...groups.map((g) => ({
      id: `mod-g-${g}`,
      label: g,
      items: mods.filter((m) => m.group === g).map((m) => ({ id: moduleItemId(m.id), label: m.code ? `${m.name} (${m.code})` : m.name, icon: createElement(ItemIcon, { icon: m.icon }) })),
    })),
  ]
}

