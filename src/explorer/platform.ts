import { createContext, useContext } from 'react'
import type { Binding, Category, DocLink, Graph, Kind, NodeConfig, PrincipalId, RoleId, SimNode } from './types'
import type { RunResult } from './engine'
import type { RefTopic } from './reference'
import type { TierMap } from './tiers'

/**
 * Everything that differs between cloud platforms. The simulation engine and
 * the explorer screens are shared; each platform supplies its names, roles,
 * documentation links and the wording of steps that behave differently.
 */

export interface ComponentInfo {
  kind: Kind
  name: string
  /** Short text label kept for compact places. */
  glyph: string
  category: Category
  summary: string
  bestFor: string[]
  avoidWhen: string[]
  keyChoices: { name: string; detail: string }[]
  gotchas: string[]
  scope: string
  pricingModel: string
  docs: DocLink[]
  defaultConfig: NodeConfig
  /** Lower runs earlier when a service calls several others in a row. */
  callOrder: number
}

/** A longer explanation for the component library. */
export interface ComponentDetail {
  /** What the service is and how it works, with terms explained. */
  overview: string
  /** More use cases, shown after bestFor. */
  useCases: string[]
  /** How certification exams and design reviews tend to test it. */
  examAngle: string[]
}

export interface Region {
  id: string
  label: string
  continent: 'Americas' | 'Europe' | 'Asia'
}

export interface Principal {
  id: PrincipalId
  label: string
  email: string
  kind: 'user' | 'serviceAccount'
}

export interface RoleInfo {
  id: RoleId
  title: string
  grants: string
}

export interface StorageClassInfo {
  id: string
  label: string
  minDays: number
  retrievalFee: boolean
  relativeAtRest: string
  /** Relative retrieval fee per read, used by the cost meter. */
  retrievalUnits: number
  /** Archive tiers on some platforms must be restored before they can be read. */
  restore?: { ms: number; label: string; why: string; doc: DocLink }
}

export interface ActionInfo {
  id: string
  kind: Kind
  title: string
  roles: RoleId[][] | null
  mode: 'visit' | 'upload' | 'op'
  done: string
  why: string
  realMs: number
  realLabel?: string
  doc: DocLink
  permission?: string
  rolesFor?: 'caller' | 'app'
  simplified?: string
}

/** What a starter design is for. Shown in this order. */
export const DESIGN_CATEGORIES = [
  'AI assistants and search',
  'AI agents',
  'Web apps and sites',
  'APIs and compute',
  'Events and workflows',
  'Files and documents',
  'Databases and caching',
  'Data and analytics',
  'Security and access',
  'Resilience and scale',
] as const

export type DesignCategory = (typeof DESIGN_CATEGORIES)[number]

/** One component on its own, a few that are often reused together, or a whole system. */
export type DesignSize = 'component' | 'group' | 'system'

export interface Pattern {
  id: string
  title: string
  category: DesignCategory
  size: DesignSize
  /** The component groups a full design is made from, by id. */
  uses?: string[]
  summary: string
  tryThis: string
  bestPractices: string[]
  graph: Graph
}

export interface ChallengeRun {
  key: string
  label: string
  runAs: PrincipalId
  userContinent: 'Americas' | 'Europe' | 'Asia'
  zoneOutage: string | null
  start?: 'client' | 'storage'
}

export interface CheckContext {
  graph: Graph
  runs: Record<string, RunResult>
}

export interface ChallengeCheck {
  label: string
  hint: string
  test: (c: CheckContext) => boolean
}

export interface Challenge {
  id: string
  track: 'Agentic AI' | 'Core cloud'
  group?: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  title: string
  brief: string
  starter: () => Graph
  runs: ChallengeRun[]
  checks: ChallengeCheck[]
  learn: DocLink[]
}

/** Wording that replaces a step's default text (looked up by the step's default title). */
export interface CopyOverride {
  title?: string
  why?: string
  doc?: DocLink
  simplified?: string
  realMs?: number
  realLabel?: string
}

/** Doc pages the engine links from its steps. */
export type EngineDocKey =
  | 'iamOverview'
  | 'regionsZones'
  | 'gkeRegional'
  | 'sqlHa'
  | 'redisTiers'
  | 'runZonal'
  | 'storageLocations'
  | 'storageClasses'
  | 'storageRoles'
  | 'storagePricing'
  | 'storageNotifications'
  | 'genai'
  | 'functionCalling'
  | 'agents'
  | 'lb'
  | 'cdn'
  | 'apigw'
  | 'runMin'
  | 'workflows'
  | 'secret'
  | 'docai'
  | 'embeddings'
  | 'vectorSearch'
  | 'firestoreLocations'
  | 'bigqueryIntro'
  | 'pubsub'
  | 'pubsubRetry'
  | 'tasks'
  | 'saPermissions'

/** Component settings the inspector can show. */
export type SettingKey = 'auth' | 'minInstances' | 'ha' | 'fileZones' | 'tier' | 'cache' | 'clusterType' | 'model' | 'retry' | 'locationType' | 'onMatch' | 'board'

export interface PlatformUi {
  /** Option lists for a setting, replacing the default wording. */
  options: Partial<Record<SettingKey, [string, string][]>>
  labels: Partial<Record<SettingKey, string>>
  /** Settings that make no sense for a component on this platform. */
  hidden: Partial<Record<Kind, SettingKey[]>>
  logsNote: string
  traceNote: string
  pricing: DocLink
  iamNote: string
  /** What a grant is called: Role on Google Cloud, Permission on AWS. */
  grantWord: string
  storageLede: string
  storagePriceNote: string
}

export interface Scenario {
  id: string
  group: string
  title: string
  summary: string
  tryThis?: string
  graph: () => Graph
}

export interface Platform {
  id: 'gcp' | 'aws' | 'azure'
  name: string
  /** Route of this explorer, such as "gcp". */
  route: string
  /** "Design and run … systems" page copy. */
  title: string
  /** What the platform is and what the explorer does, in 40 to 60 words. */
  lede: string
  disclaimer: string
  catalog: Record<Kind, ComponentInfo>
  details: Partial<Record<Kind, ComponentDetail>>
  /** Tiers and settings that change cost, speed or storage, for each component. */
  tiers: TierMap
  categoryOrder: Category[]
  reference: RefTopic[]
  regions: Region[]
  /** The i-th zone of a region (0, 1, 2), in this platform's naming. */
  zoneId: (region: string, i: number) => string
  regionOfZone: (zone: string) => string
  principals: Principal[]
  /** How the app's identity is named in sentences: "the app service account". */
  appIdentity: string
  serviceAgentLabel: string
  roles: RoleInfo[]
  /** Each inner list is "any one of these"; every inner list must be satisfied. */
  requiredRoles: (node: SimNode, upload: boolean) => RoleId[][] | null
  permission: Record<string, string>
  resource: Record<Kind, string>
  iamDoc: Partial<Record<Kind, DocLink>>
  docs: Record<EngineDocKey, DocLink>
  storageClasses: StorageClassInfo[]
  defaultStorageClass: string
  modelLabels: { flash: string; pro: string; flashShort: string; proShort: string }
  /** Explains a missing grant in this platform's terms. */
  deniedWhy: (who: string, titles: string[], ids: string[], hasIam: boolean) => string
  /** The error log line for a refused call. */
  deniedLog: (permission: string, who: string) => string
  computeKinds: Kind[]
  /** Kinds that start an instance on demand when minimum instances is 0. */
  coldStartKinds: Kind[]
  terms: {
    /** "the app service account" */
    app: string
    /** "signed URL" */
    signedUrl: string
    /** "Google Cloud access" */
    access: string
  }
  /** Kinds whose outgoing calls are made by the provider's own service, checked by a resource policy rather than a caller's grants. */
  serviceCallerKinds?: Kind[]
  /** Who calls a subscriber or event handler; default is the app's identity. */
  asyncCaller?: 'sa:app' | 'service-agent'
  /** Retry delays for a queue or topic that failed to deliver; default is the Google Cloud behaviour. */
  retryDelays?: (node: SimNode) => number[]
  spanNames: Record<string, string>
  /** A component's standing-cost note: a string replaces the default, null removes it, undefined keeps the default. */
  standingNote?: (node: SimNode) => string | null | undefined
  ui: PlatformUi
  /** Single-component demos for components that sit in a request path. */
  demos: Scenario[]
  actions: Record<string, ActionInfo>
  patterns: Pattern[]
  /** Design, setting and cross-integration challenges; per-action challenges are generated. */
  challenges: Challenge[]
  copy: Record<string, CopyOverride>
}

export function nodeMaker(catalog: Record<Kind, ComponentInfo>) {
  return (id: string, kind: Kind, x: number, y: number, config: NodeConfig = {}): SimNode => ({
    id,
    kind,
    x,
    y,
    config: { ...structuredClone(catalog[kind].defaultConfig), ...config },
  })
}

export function grant(principal: PrincipalId, ...roles: RoleId[]): Binding[] {
  return roles.map((role) => ({ principal, role }))
}

export const PlatformContext = createContext<Platform | null>(null)

export function usePlatform(): Platform {
  const p = useContext(PlatformContext)
  if (!p) throw new Error('usePlatform needs a PlatformContext provider')
  return p
}
