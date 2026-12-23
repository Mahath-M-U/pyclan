import {
  BookOpenCheck,
  CircleQuestionMark,
  Handshake,
  ShoppingBag,
  ShoppingCart,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

/** Business processes, by id. */
export const PROCESS_ICONS: Record<string, LucideIcon> = {
  o2c: ShoppingCart,
  p2p: ShoppingBag,
  s2p: Handshake,
  r2r: BookOpenCheck,
}

/** A challenge's icon: its process, or a question mark for a question. Its id starts with either, as in "o2c-credit". */
export const challengeIcon = (id: string): LucideIcon => PROCESS_ICONS[id.split('-')[0]] ?? CircleQuestionMark
