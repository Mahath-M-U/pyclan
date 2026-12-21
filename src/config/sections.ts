import { BookA, Bot, BrainCircuit, Building2, LayoutTemplate, Cloud, Factory, Workflow, FileText, GitBranch, KeyRound, Sparkles } from 'lucide-react'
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
      { route: 'glossary', label: 'Glossary', icon: BookA },
    ],
  },
  {
    id: 'practice',
    label: 'Developer practice',
    items: [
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
    ],
  },
  {
    id: 'design',
    label: 'Design across systems',
    items: [
      { route: 'integration', label: 'Integration', icon: Workflow },
      { route: 'blueprints', label: 'Blueprints', icon: LayoutTemplate },
    ],
  },
  {
    id: 'ai',
    label: 'AI engineering',
    items: [
      { route: 'agentic', label: 'Agentic AI', icon: BrainCircuit },
      { route: 'agents', label: 'Agents', icon: Bot },
    ],
  },
  {
    id: 'enterprise',
    label: 'Enterprise systems',
    items: [
      { route: 'sap', label: 'SAP', icon: Building2 },
      { route: 'infor', label: 'Infor LN', icon: Factory },
    ],
  },
]
