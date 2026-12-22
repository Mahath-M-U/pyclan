import { endName } from './ends'
import type { StyleId, SystemId } from './data'

/**
 * A small model of one integration flow between two systems: how fresh the
 * data is, what happens when the target is down for an hour, whether
 * records can be lost or duplicated, how it is secured, and what drives
 * its cost. Rules of thumb, not a vendor’s behaviour; each is explained.
 */

export interface FlowSettings {
  from: SystemId | 'other'
  to: SystemId | 'other'
  /** The exact services, once someone has chosen them. */
  fromId?: string
  toId?: string
  /** What the caller does at the other end; it writes unless this says otherwise. */
  access?: 'read' | 'write'
  style: Exclude<StyleId, 'identity' | 'query' | 'ipaas'>
  /** Records a day. */
  volume: 10_000 | 1_000_000 | 50_000_000
  buffer: boolean
  deadLetter: boolean
  idempotent: boolean
  retries: boolean
  auth: 'keys' | 'federated'
  network: 'internet' | 'private'
  outage: boolean
  schedule: 'hourly' | 'daily'
}

export const DEFAULT_FLOW: FlowSettings = {
  from: 'sap',
  to: 'gcp',
  style: 'api',
  volume: 1_000_000,
  buffer: false,
  deadLetter: false,
  idempotent: false,
  retries: false,
  auth: 'keys',
  network: 'internet',
  outage: false,
  schedule: 'daily',
}

export type Level = 'good' | 'warn' | 'bad'

export interface Finding {
  level: Level
  title: string
  detail: string
  /** The change that settles it, for a "fix it" button. */
  fix?: { label: string; patch: Partial<FlowSettings> }
}

export interface FlowResult {
  steps: string[]
  freshness: string
  /** Records lost during a one-hour outage. */
  lost: number
  /** Records that could arrive twice. */
  duplicates: number
  delivered: 'all' | 'some lost' | 'late'
  findings: Finding[]
  monthlyGiB: number
  /** Records sent in an average hour, which is what an outage puts at risk. */
  perHour: number
  facts: { secure: boolean; lossless: boolean; noDuplicates: boolean; freshMinutes: number }
}

const RECORD_KB = 2

/** Messages wait between the systems. The queue setting belongs to API calls; the other styles have their own waiting place. */
export const isQueued = (s: FlowSettings) => s.style === 'events' || (s.style === 'api' && s.buffer)

/** What this pair of services cannot change, and why. */
export type Fixed = { network?: string; signIn?: string }

export function runFlow(s: FlowSettings, fixed: Fixed = {}): FlowResult {
  const from = endName(s, 'from')
  const to = endName(s, 'to')
  const perHour = Math.round(s.volume / 24)
  const steps: string[] = []
  const findings: Finding[] = []
  let lost = 0
  let duplicates = 0
  let freshMinutes = 0
  let freshness = ''

  if (s.style === 'api') {
    steps.push(`${from} calls ${to}’s API for each record and waits for the answer.`)
    if (s.buffer) steps.push('A queue holds the calls, and a worker sends them to the API at a steady rate.')
    freshMinutes = s.buffer ? 1 : 0
    freshness = s.buffer ? 'About a minute, through the queue' : 'Immediate, while both systems are up'
  } else if (s.style === 'events') {
    steps.push(`${from} publishes an event for each change to a topic.`, `${to} subscribes and processes events as they arrive, acknowledging each one.`)
    freshMinutes = 0.1
    freshness = 'Seconds'
  } else if (s.style === 'cdc') {
    steps.push(`A replication tool reads changes from ${from}’s tables or delta queue.`, `It applies inserts, updates and deletes to ${to}.`)
    freshMinutes = 1
    freshness = 'Near real time to about a minute'
  } else {
    steps.push(`A ${s.schedule} job extracts the changed records from ${from} into files.`, `${to} loads the files.`)
    freshMinutes = s.schedule === 'hourly' ? 60 : 1440
    freshness = s.schedule === 'hourly' ? 'Up to an hour old' : 'Up to a day old'
  }

  // A one-hour outage of the target.
  if (s.outage) {
    steps.push(`${to} is down for one hour.`)
    if (s.style === 'api' && !s.buffer) {
      if (s.retries) {
        lost = Math.round(perHour * 0.5)
        duplicates = s.idempotent ? 0 : Math.round(perHour * 0.05)
        steps.push('Retries with backoff recover calls made near the end of the outage; earlier calls give up and are lost.')
      } else {
        lost = perHour
        steps.push('Every call during the hour fails, and nothing tries again.')
      }
    } else if (s.style === 'api' || s.style === 'events') {
      steps.push('Messages wait in the queue or topic and are delivered when the target returns.')
      if (!s.idempotent) duplicates = Math.round(perHour * 0.02)
    } else if (s.style === 'cdc') {
      steps.push('Changes wait at the source and replicate when the target returns, as long as the source keeps them long enough.')
      if (!s.idempotent) duplicates = Math.round(perHour * 0.01)
    } else {
      steps.push(s.schedule === 'hourly' ? 'The hour’s run fails and is re-run when the target returns.' : 'The daily run is not affected unless it falls in that hour; then it is re-run.')
      if (!s.idempotent) duplicates = Math.round(perHour * 0.01)
    }
    if (!s.deadLetter && isQueued(s)) steps.push('Messages that still fail after the outage keep being retried, with nowhere to park them.')
  }

  // Findings.
  if (s.auth === 'keys' && fixed.signIn) findings.push({ level: 'warn', title: 'A stored secret is needed', detail: `${fixed.signIn} Keep it in a secret store, rotate it on a schedule, and set an alert before it expires.` })
  else if (s.auth === 'keys') findings.push({ level: 'bad', title: 'Long-lived keys', detail: 'Copied API keys or service account keys can leak and rarely get rotated. Use identity federation (for example Workload Identity Federation into Google Cloud) or the platform’s managed identity.', fix: { label: 'Use federated identity', patch: { auth: 'federated' } } })
  else findings.push({ level: 'good', title: 'Federated identity', detail: 'Short-lived credentials from a trusted identity provider; no keys to leak or rotate.' })
  if ((s.from === 'sap' || s.from === 'infor' || s.to === 'sap' || s.to === 'infor') && s.network === 'internet' && !fixed.network)
    findings.push({ level: 'warn', title: 'ERP traffic over the public internet', detail: 'Business data from an ERP normally travels over a private link: Cloud Interconnect or Cloud VPN on Google Cloud, AWS PrivateLink or Direct Connect, Azure ExpressRoute or VPN.', fix: { label: 'Use a private link', patch: { network: 'private' } } })
  if (s.style === 'api' && s.volume >= 1_000_000 && !s.buffer)
    findings.push({ level: 'warn', title: 'Call-per-record at high volume', detail: `About ${perHour.toLocaleString('en-US')} calls an hour keep both systems busy and hit rate limits. Bulk the records, add a queue, or use replication.`, fix: { label: 'Add a queue', patch: { buffer: true } } })
  if (lost > 0) findings.push({ level: 'bad', title: 'Records lost in an outage', detail: 'With direct calls and no buffer, a down target means lost data. Put a queue or topic between the systems.', fix: { label: 'Add a queue', patch: { buffer: true } } })
  if (duplicates > 0) findings.push({ level: 'warn', title: 'Possible duplicates', detail: 'Retries and at-least-once delivery can send a record twice. Make the receiver idempotent, for example by upserting on a business key.', fix: { label: 'Make the receiver idempotent', patch: { idempotent: true } } })
  if (isQueued(s) && !s.deadLetter)
    findings.push({ level: 'warn', title: 'No dead-letter queue', detail: 'A message that can never succeed (bad data) blocks or loops. Send it to a dead-letter topic or queue after a few attempts, and alert someone.', fix: { label: 'Add a dead-letter queue', patch: { deadLetter: true } } })
  if (s.style === 'cdc' && (s.to === 'sap' || s.to === 'infor'))
    findings.push({ level: 'bad', title: 'Replicating into an ERP', detail: 'Write into SAP or Infor through their APIs or integration platform, which run the business checks, not by replicating into their tables.', fix: { label: 'Send through the API, with a queue', patch: { style: 'api', buffer: true } } })
  if (s.style === 'batch' && s.schedule === 'daily' && s.volume >= 50_000_000)
    findings.push({ level: 'warn', title: 'Large daily batch', detail: 'A big nightly load can overrun its window. Consider hourly runs or replication.', fix: { label: 'Run it hourly', patch: { schedule: 'hourly' } } })

  const monthlyGiB = (s.volume * 30 * RECORD_KB) / 1024 / 1024
  return {
    steps,
    freshness,
    lost,
    duplicates,
    delivered: lost > 0 ? 'some lost' : s.outage ? 'late' : 'all',
    findings,
    monthlyGiB,
    perHour,
    facts: { secure: (s.auth === 'federated' || !!fixed.signIn) && !findings.some((f) => f.title.startsWith('ERP traffic')), lossless: lost === 0, noDuplicates: duplicates === 0, freshMinutes },
  }
}
