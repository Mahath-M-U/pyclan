import { Building2, Cloud, FileText, GitBranch, GitCompareArrows, KeyRound, ListChecks, Sparkles } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Route } from '../lib/useHashRoute'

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

export interface NavGroup {
  id: string
  label: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'python',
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
    label: 'Developer practice',
    items: [
      { route: 'skills', label: 'Python developer skills', icon: ListChecks },
      { route: 'git', label: 'Git practice', icon: GitBranch },
      { route: 'auth', label: 'Auth explorer', icon: KeyRound },
    ],
  },
  {
    id: 'cloud',
    label: 'Cloud platforms',
    items: [
      { route: 'gcp', label: 'Google Cloud', icon: Cloud },
      { route: 'aws', label: 'AWS', icon: Cloud },
      { route: 'azure', label: 'Azure', icon: Cloud },
      { route: 'compare', label: 'Compare platforms', icon: GitCompareArrows },
    ],
  },
  {
    id: 'enterprise',
    label: 'Enterprise systems',
    items: [{ route: 'sap', label: 'SAP', icon: Building2 }],
  },
]
