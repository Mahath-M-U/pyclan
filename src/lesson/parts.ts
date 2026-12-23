import { BookOpenCheck, Dumbbell, FlaskConical, HelpCircle, Lightbulb, ListChecks, Scale, TriangleAlert } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { LessonDoc, SectionId } from './types'

export const PART_ICONS: Record<SectionId, LucideIcon> = {
  idea: Lightbulb,
  guide: ListChecks,
  terms: BookOpenCheck,
  example: FlaskConical,
  fit: Scale,
  mistakes: TriangleAlert,
  check: HelpCircle,
  practice: Dumbbell,
}

/** The address of a part inside the page. */
export const partId = (doc: LessonDoc, s: SectionId) => `${doc.id.replace('/', '-')}-${s}`

/** Moves to a part and puts the focus on its heading, so the keyboard and screen readers follow. */
export function goToPart(id: string) {
  document.getElementById(`${id}-title`)?.focus({ preventScroll: true })
  document.getElementById(id)?.scrollIntoView({ block: 'start' })
}
