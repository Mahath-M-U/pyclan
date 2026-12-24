import { Route as RouteIcon, BrainCircuit, LayoutTemplate, Workflow, KeyRound } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Route } from '../lib/router'

/**
 * Everything the sidebar lists, grouped. New sections are added here, so the
 * sidebar, the mobile section menu and the footer stay in step.
 */

export interface NavItem {
  route: Route
  label: string
  icon: LucideIcon | string
  darkIcon?: string
  /** Shape for the one-colour resting state, where the logo's own outline would hide its lettering. */
  monoIcon?: string
  badge?: string
}

/** The sidebar's two halves: where beginners start, and the platforms and systems to explore later. */
export const NAV_AREAS = [
  { id: 'basics', label: 'Start with Python, Git' },
  { id: 'platforms', label: 'Explore cloud, AI, ERP' },
] as const

export interface NavGroup {
  id: string
  /** Which half of the sidebar the group sits in. Every group starts open. */
  area: (typeof NAV_AREAS)[number]['id']
  label: string
  items: NavItem[]
}

const PYTHON_ICON = '/brand/platforms/python.svg'

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'python',
    area: 'basics',
    label: 'Python',
    items: [
      { route: 'learning-path', label: 'Learning path', icon: RouteIcon },
      {
        route: 'cheatsheet',
        label: 'Python cheat sheet',
        icon: PYTHON_ICON,
      },
      {
        route: 'idioms',
        label: 'Idiomatic Python',
        icon: PYTHON_ICON,
      },
    ],
  },
  {
    id: 'practice',
    area: 'basics',
    label: 'Developer practice',
    items: [
      { route: 'git', label: 'Git practice', icon: '/brand/platforms/git.svg' },
      { route: 'auth', label: 'Auth explorer', icon: KeyRound },
    ],
  },
  {
    id: 'cloud',
    area: 'platforms',
    label: 'Cloud platforms',
    items: [
      { route: 'gcp', label: 'Google Cloud', icon: '/brand/platforms/gcp.svg' },
      { route: 'aws', label: 'AWS', icon: '/brand/platforms/aws.svg', darkIcon: '/brand/platforms/aws-dark.svg' },
      { route: 'azure', label: 'Azure', icon: '/brand/platforms/azure.svg' },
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
      { route: 'sap', label: 'SAP', icon: '/brand/platforms/sap.svg', monoIcon: '/brand/platforms/sap-mono.svg' },
      { route: 'infor', label: 'Infor LN', icon: '/brand/platforms/infor.png', monoIcon: '/brand/platforms/infor-mono.svg' },
    ],
  },
]

const LEARN_ROUTES = new Set<Route>([
  'learning-path',
  'learn',
  'lesson',
  'saved',
  ...NAV_GROUPS.flatMap((g) => g.items.map((i) => i.route)),
])

/**
 * Learn pages are the courses and everything the sidebar lists, and only they
 * show it. Other pages hide it, so a page's own list is the only sidebar.
 */
export function isLearnRoute(route: Route): boolean {
  return LEARN_ROUTES.has(route)
}
