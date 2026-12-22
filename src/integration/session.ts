import { navigate } from '../lib/router'
import type { Fault } from './callTrace'
import { flowPlan, settled } from './ends'
import { DEFAULT_FLOW } from './engine'
import type { FlowSettings } from './engine'
import { DEFAULTS } from './plan'
import type { Options } from './plan'
import type { PlatformId } from './services'

/** Shown above a connection that was opened from somewhere: what it is, and what to try. */
export interface LoadedFrom {
  title: string
  tryThis: string
}

/** The parts of the Connect tab. The first is the one it opens on. */
export const CONNECT_VIEWS = ['call', 'messages', 'traffic', 'setup', 'code', 'care', 'faults'] as const
export type ConnectView = (typeof CONNECT_VIEWS)[number]

/** Both services named, and only what this pair allows. Records that wait on the way are written at the end. */
export function connected(s: FlowSettings): FlowSettings {
  const p = flowPlan(s)
  const next = settled(s, p)
  return p.blocked || (s.style === 'api' && !s.buffer) || !p.to.accept!.write || p.locked.access ? next : { ...next, access: 'write' }
}

/** A sound connection between two services, so that what goes wrong is what the reader breaks. */
export function pairFlow(from: string, to: string, patch: Partial<FlowSettings> = {}): FlowSettings {
  return connected({ ...DEFAULT_FLOW, auth: 'federated', network: 'internet', access: 'read', retries: true, ...patch, fromId: from, toId: to })
}

/**
 * What the reader has done on this page, so that moving between its tabs
 * loses nothing. Memory only: a reload starts again, and nothing is stored
 * in the browser.
 */
export const session: {
  /** The two platforms on the Platform map tab. */
  platforms: [PlatformId, PlatformId]
  /** The connection on the Connect tab: its two services, how they are joined, and the traffic. */
  flow: FlowSettings
  /** What goes wrong in its call. */
  fault: Fault
  loaded?: LoadedFrom
  solved: Set<string>
  /** Settings of cases that were started, by case id. */
  drafts: Record<string, FlowSettings>
} = {
  platforms: ['gcp', 'aws'],
  flow: pairFlow('gcp-adk', 'aws-storage'),
  fault: 'none',
  solved: new Set(),
  drafts: {},
}

export const connectPath = (from: string, to: string, view: ConnectView = 'call') => `/integration/connect/${from}/${to}${view === 'call' ? '' : `/${view}`}`

/** Opens the Connect tab with these settings, from the top. */
export function openSimulator(flow: FlowSettings, loaded?: LoadedFrom, view: ConnectView = 'traffic') {
  session.flow = connected(flow)
  session.fault = 'none'
  session.loaded = loaded
  navigate(connectPath(session.flow.fromId!, session.flow.toId!, view))
  window.scrollTo({ top: 0, behavior: 'instant' })
}

/** Opens the Connect tab on these two services. */
export function openConnection(from: string, to: string, options?: Partial<Options>) {
  const o = { ...DEFAULTS, ...options }
  openSimulator(pairFlow(from, to, { network: o.network, auth: o.signIn === 'keyless' ? 'federated' : 'keys', access: o.access }), undefined, 'call')
}
