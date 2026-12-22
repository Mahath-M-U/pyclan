import { systemName } from './data'
import type { FlowSettings } from './engine'
import { DEFAULTS, plan } from './plan'
import type { Plan } from './plan'
import { isCloud, serviceOf } from './services'
import type { Service } from './services'

/** The service that stands for a system when a design or a blueprint names only the system. */
const CALLS: Record<string, string> = { gcp: 'gcp-run', aws: 'aws-functions', azure: 'azure-functions', sap: 'sap-s4private', infor: 'infor-ln', other: 'other-onprem' }
const ANSWERS: Record<string, string> = { gcp: 'gcp-bigquery', aws: 'aws-storage', azure: 'azure-storage', sap: 'sap-s4private', infor: 'infor-ln', other: 'other-snowflake' }

/** The two services of a flow. */
export function endsOf(s: FlowSettings): [Service, Service] {
  const from = serviceOf(s.fromId ?? CALLS[s.from])!
  const to = serviceOf(s.toId ?? ANSWERS[s.to])!
  return [from, to.id === from.id ? serviceOf(isCloud(to.platform) ? `${to.platform}-storage` : 'other-snowflake')! : to]
}

/** The name of an end: the service when one was chosen, and the system otherwise. */
export const endName = (s: FlowSettings, end: 'from' | 'to') => serviceOf(s[`${end}Id`])?.name ?? systemName(s[end])

/** The connection under a flow, with all its layers. A flow carries records, so it writes unless it says otherwise. */
export function flowPlan(s: FlowSettings): Plan {
  const [from, to] = endsOf(s)
  return plan(from, to, { ...DEFAULTS, network: s.network, signIn: s.auth === 'federated' ? 'keyless' : 'key', access: s.access ?? 'write' })
}

/** The same flow with both services named, and with only what this pair allows. */
export function settled(s: FlowSettings, p: Plan): FlowSettings {
  return { ...s, from: p.from.platform, to: p.to.platform, fromId: p.from.id, toId: p.to.id, network: p.options.network, auth: p.options.signIn === 'keyless' ? 'federated' : 'keys' }
}
