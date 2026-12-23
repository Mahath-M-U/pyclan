import { lazyPage } from './lib/lazyPage'
import type { Route } from './lib/router'

// These pages load only when someone opens them. The explorers are the heaviest.
export const CoursesPage = lazyPage(() => import('./catalogue/CoursesPage').then((m) => m.CoursesPage))
export const GcpPage = lazyPage(() => import('./platforms/gcp/Page').then((m) => m.GcpPage))
export const AwsPage = lazyPage(() => import('./platforms/aws/Page').then((m) => m.AwsPage))
export const ComparePage = lazyPage(() => import('./components/ComparePage').then((m) => m.ComparePage))
export const GitPage = lazyPage(() => import('./git/GitPage').then((m) => m.GitPage))
export const PathPage = lazyPage(() => import('./path/PathPage').then((m) => m.PathPage))
export const AuthPage = lazyPage(() => import('./auth/AuthPage').then((m) => m.AuthPage))
export const SapPage = lazyPage(() => import('./sap/SapPage').then((m) => m.SapPage))
export const IntegrationPage = lazyPage(() => import('./integration/IntegrationPage').then((m) => m.IntegrationPage))
export const GlossaryPage = lazyPage(() => import('./glossary/GlossaryPage').then((m) => m.GlossaryPage))
export const AgentsPage = lazyPage(() => import('./agents/AgentsPage').then((m) => m.AgentsPage))
export const AgenticPage = lazyPage(() => import('./agentic/AgenticPage').then((m) => m.AgenticPage))
export const BlueprintsPage = lazyPage(() => import('./blueprints/BlueprintsPage').then((m) => m.BlueprintsPage))
export const InforPage = lazyPage(() => import('./infor/InforPage').then((m) => m.InforPage))
export const AzurePage = lazyPage(() => import('./platforms/azure/Page').then((m) => m.AzurePage))

/** The pages above by route. src/entry-prerender.tsx lists their files too. Each waits for its code, so it has its own entrance inside its Suspense. */
const lazyPages = {
  'learning-path': PathPage,
  learn: CoursesPage,
  saved: CoursesPage,
  gcp: GcpPage,
  aws: AwsPage,
  azure: AzurePage,
  compare: ComparePage,
  git: GitPage,
  auth: AuthPage,
  sap: SapPage,
  infor: InforPage,
  integration: IntegrationPage,
  blueprints: BlueprintsPage,
  agentic: AgenticPage,
  agents: AgentsPage,
  glossary: GlossaryPage,
} satisfies Partial<Record<Route, { preload: () => Promise<void> }>>

export type LazyRoute = keyof typeof lazyPages
export const LAZY_PAGES: Partial<Record<Route, { preload: () => Promise<void> }>> = lazyPages
