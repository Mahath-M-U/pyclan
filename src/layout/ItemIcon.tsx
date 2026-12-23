import type { LucideIcon } from 'lucide-react'

/** The small icon before an item in a page's list. Decorative: the label beside it says what the item is. */
export function ItemIcon({ icon: Icon }: { icon: LucideIcon }) {
  return <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
}
