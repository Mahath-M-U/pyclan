import { BookOpen, Bot, Brain, Cloud, Coins, Columns3, Cpu, LayoutGrid, SlidersHorizontal, CircleCheck, Compass, Dumbbell, FlaskConical, Footprints, Layers, LayoutTemplate, Table2, MessagesSquare, Target, TriangleAlert } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

const ICONS: Record<string, LucideIcon> = {
  learn: BookOpen,
  designs: LayoutTemplate,
  reference: Table2,
  simulator: FlaskConical,
  challenges: Target,
  explore: Compass,
  styles: Layers,
  stories: MessagesSquare,
  model: Brain,
  walkthrough: Footprints,
  mistakes: TriangleAlert,
  practice: Dumbbell,
  check: CircleCheck,
  models: Cpu,
  agents: Bot,
  chooser: SlidersHorizontal,
  scenarios: MessagesSquare,
  jobs: Columns3,
  cost: Coins,
  within: Cloud,
  all: LayoutGrid,
}

/** The icon beside a section tab, by the tab's id; nothing for an unknown id. */
export function TabIcon({ id }: { id: string }) {
  const Icon = ICONS[id]
  return Icon ? <Icon size={16} aria-hidden="true" /> : null
}
