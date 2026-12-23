import type { ReactNode } from 'react'

export interface LayoutItem {
  id: string
  label: string
  /** A short note under the label, such as a level or a count. */
  meta?: string
  /** A small icon before the label. */
  icon?: ReactNode
}

export interface LayoutGroup {
  id: string
  label: string
  items: LayoutItem[]
  /** The page's overview, such as "All components": shown as plain rows with no heading, and left out of the count. */
  lead?: boolean
}

/** Pick the chosen id when it is in the list, else the first item. */
export function pickSelected(groups: LayoutGroup[], wanted: string): string {
  const flat = groups.flatMap((g) => g.items)
  return flat.some((i) => i.id === wanted) ? wanted : (flat[0]?.id ?? '')
}

/** Group items by a key, keeping the order in which groups first appear. */
export function groupBy<T>(items: T[], key: (item: T) => string, toItem: (item: T) => LayoutItem): LayoutGroup[] {
  const map = new Map<string, LayoutGroup>()
  for (const item of items) {
    const k = key(item)
    if (!map.has(k)) map.set(k, { id: k, label: k, items: [] })
    map.get(k)!.items.push(toItem(item))
  }
  return [...map.values()]
}
