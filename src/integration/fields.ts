import { SYSTEMS, systemName } from './data'
import { endName } from './ends'
import type { SystemId } from './data'
import { isQueued } from './engine'
import type { FlowSettings } from './engine'

/** The simulator's settings and their options, in the words the pages use. */
export type Field = { key: keyof FlowSettings; label: string; options: [string, string][] }

export const FIELDS: Field[] = [
  { key: 'from', label: 'From', options: SYSTEMS.map((s) => [s.id, s.name]) },
  { key: 'to', label: 'To', options: SYSTEMS.map((s) => [s.id, s.name]) },
  { key: 'style', label: 'Style', options: [['api', 'Synchronous API calls'], ['events', 'Events and messaging'], ['cdc', 'Change data capture'], ['batch', 'Scheduled batch and files']] },
  { key: 'schedule', label: 'Batch schedule', options: [['hourly', 'Hourly'], ['daily', 'Daily']] },
  { key: 'volume', label: 'Records a day', options: [['10000', '10 thousand'], ['1000000', '1 million'], ['50000000', '50 million']] },
  { key: 'buffer', label: 'Queue between the systems (for API calls)', options: [['false', 'No'], ['true', 'Yes']] },
  { key: 'retries', label: 'Retries with backoff', options: [['false', 'No'], ['true', 'Yes']] },
  { key: 'idempotent', label: 'Receiver is idempotent', options: [['false', 'No'], ['true', 'Yes: repeats are harmless']] },
  { key: 'deadLetter', label: 'Dead-letter queue', options: [['false', 'No'], ['true', 'Yes']] },
  { key: 'auth', label: 'Identity', options: [['keys', 'Stored keys'], ['federated', 'Federated, short-lived credentials']] },
  { key: 'network', label: 'Network', options: [['internet', 'Public internet'], ['private', 'Private link or VPN']] },
  { key: 'outage', label: 'Target outage', options: [['false', 'None'], ['true', 'Down for one hour']] },
]

const optionLabel = (key: keyof FlowSettings, s: FlowSettings) => FIELDS.find((f) => f.key === key)!.options.find(([v]) => v === String(s[key]))![1]

export type Switch = 'buffer' | 'retries' | 'idempotent' | 'deadLetter' | 'outage'

/** The on/off settings: a short name, and what it does with the other settings as they are now. */
export function switchText(key: Switch, s: FlowSettings): { label: string; hint: string; idle?: boolean } {
  switch (key) {
    case 'buffer':
      return s.style === 'api'
        ? { label: 'Queue between the systems', hint: 'Calls wait here while the target is busy or down.' }
        : { label: 'Queue between the systems', hint: 'No effect here: only API calls need one added.', idle: true }
    case 'retries':
      return s.style === 'api' && !s.buffer
        ? { label: 'Retries with backoff', hint: 'Tries a failed call again, waiting longer each time.' }
        : { label: 'Retries with backoff', hint: `No effect here: ${s.style === 'cdc' ? 'changes wait at the source' : s.style === 'batch' ? 'a failed run is re-run' : 'waiting messages are delivered again anyway'}.`, idle: true }
    case 'idempotent':
      return { label: 'Idempotent receiver', hint: 'The same record twice has the same effect as once.' }
    case 'deadLetter':
      return isQueued(s)
        ? { label: 'Dead-letter queue', hint: 'Sets aside messages that can never succeed.' }
        : { label: 'Dead-letter queue', hint: 'No effect here: it needs a queue or topic.', idle: true }
    case 'outage':
      return { label: `Take ${endName(s, 'to')} down`, hint: 'Tests the flow with a one-hour outage.' }
  }
}

/** The settings a case has fixed, in a few words each. */
export function fixedSettings(s: FlowSettings, editable: (keyof FlowSettings)[]): string[] {
  const fixed = (k: keyof FlowSettings) => !editable.includes(k)
  const out = [`${systemName(s.from)} to ${systemName(s.to)}`]
  if (fixed('style')) out.push(optionLabel('style', s))
  if (fixed('schedule') && s.style === 'batch') out.push(`${optionLabel('schedule', s)} runs`)
  if (fixed('volume')) out.push(`${optionLabel('volume', s)} records a day`)
  if (fixed('auth')) out.push(optionLabel('auth', s))
  if (fixed('network')) out.push(optionLabel('network', s))
  if (s.outage) out.push(`${systemName(s.to)} goes down for one hour`)
  return out
}

/** A flow in a new style with sound security, so what the reader sees is about the style. */
export const secured = (base: FlowSettings, patch: Partial<FlowSettings> & { from?: SystemId; to?: SystemId }): FlowSettings => ({ ...base, auth: 'federated', network: 'private', ...patch })
