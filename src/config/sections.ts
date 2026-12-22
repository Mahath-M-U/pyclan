import { BrainCircuit, Building2, LayoutTemplate, Cloud, Factory, Workflow, FileText, GitBranch, KeyRound, Sparkles } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Route } from '../lib/router'

/**
 * Everything the sidebar lists, grouped. New sections are added here, so the
 * sidebar, the mobile section menu and the footer stay in step.
 */

export interface NavItem {
  route: Route
  label: string
  icon: LucideIcon
  badge?: string
}

/** The sidebar's two halves: where beginners start, and the platforms and systems to explore later. */
export const NAV_AREAS = [
  { id: 'basics', label: 'Python & developer basics' },
  { id: 'platforms', label: 'Cloud, AI & enterprise' },
] as const

export interface NavGroup {
  id: string
  /** Groups in "basics" start open; the others open when one of their pages is shown. */
  area: (typeof NAV_AREAS)[number]['id']
  label: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'python',
    area: 'basics',
    label: 'Python',
    items: [
      {
        route: 'cheatsheet',
        label: 'Python cheat sheet',
        icon: FileText,
      },
      {
        route: 'idioms',
        label: 'Idiomatic Python',
        icon: Sparkles,
      },
    ],
  },
  {
    id: 'practice',
    area: 'basics',
    label: 'Developer practice',
    items: [
      { route: 'git', label: 'Git practice', icon: GitBranch },
      { route: 'auth', label: 'Auth explorer', icon: KeyRound },
    ],
  },
  {
    id: 'cloud',
    area: 'platforms',
    label: 'Cloud platforms',
    items: [
      { route: 'gcp', label: 'Google Cloud', icon: Cloud },
      { route: 'aws', label: 'AWS', icon: Cloud },
      { route: 'azure', label: 'Azure', icon: Cloud },
    ],
  },
  {
    id: 'design',
    area: 'platforms',
    label: 'Design across systems',
    items: [
      { route: 'integration', label: 'Integration', icon: Workflow },
      { route: 'blueprints', label: 'Blueprints', icon: LayoutTemplate },
    ],
  },
  {
    id: 'ai',
    area: 'platforms',
    label: 'AI engineering',
    items: [{ route: 'agentic', label: 'Agentic AI', icon: BrainCircuit }],
  },
  {
    id: 'enterprise',
    area: 'platforms',
    label: 'Enterprise systems',
    items: [
      { route: 'sap', label: 'SAP', icon: Building2 },
      { route: 'infor', label: 'Infor LN', icon: Factory },
    ],
  },
]
