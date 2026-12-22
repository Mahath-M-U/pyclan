import { endName } from './ends'
import { isQueued } from './engine'
import type { FlowResult, FlowSettings } from './engine'

/** The three moments of an outage. Without one, a flow is always in the first. */
export type Phase = 'normal' | 'down' | 'after'
export const PHASES: { id: Phase; label: string }[] = [
  { id: 'normal', label: 'Working' },
  { id: 'down', label: 'Target down' },
  { id: 'after', label: 'Back up' },
]

/** Where records wait between the two systems; undefined when one calls the other directly. */
export function middleOf(s: FlowSettings): { name: string; what: string } | undefined {
  if (s.style === 'events') return { name: 'Topic', what: 'events' }
  if (s.style === 'cdc') return { name: 'Change log', what: 'changes' }
  if (s.style === 'batch') return { name: 'Files', what: 'files' }
  return s.buffer ? { name: 'Queue', what: 'calls' } : undefined
}

const n = (x: number) => x.toLocaleString('en-US')

/** What the picture shows in one phase, in words. The numbers come from the same run as the review. */
export function captionOf(s: FlowSettings, r: FlowResult, phase: Phase): string {
  const from = endName(s, 'from')
  const to = endName(s, 'to')
  const middle = middleOf(s)
  if (phase === 'normal') {
    if (s.style === 'events') return `${from} publishes each change to a topic. ${to} takes events from it as they arrive.`
    if (s.style === 'cdc') return `Every insert, update and delete in ${from} is read from its change log and applied to ${to}.`
    if (s.style === 'batch') return `A ${s.schedule} job writes changed records from ${from} into files, and ${to} loads them.`
    return middle ? `${from} puts each call in a queue. A worker sends them on to ${to} at a steady rate.` : `${from} calls ${to} for each record and waits for every answer.`
  }
  if (!middle) {
    if (phase === 'down') return s.retries ? `Calls fail and are tried again with longer waits. The ones made early in the hour give up: ${n(r.lost)} records are lost.` : `Every call fails and nothing tries again: ${n(r.lost)} records are lost.`
    const twice = r.duplicates ? ` ${n(r.duplicates)} could arrive twice.` : ''
    return `New calls work again, but the ${n(r.lost)} lost records do not come back.${s.retries ? ` Calls made near the end of the outage get through on a retry.${twice}` : ''}`
  }
  if (phase === 'down') {
    if (s.style === 'batch') return s.schedule === 'daily' ? `The daily run is only affected if it falls in this hour. Then it waits, and nothing is lost.` : `This hour’s run fails. Its records are still in ${from}, so nothing is lost.`
    if (s.style === 'cdc') return `Changes wait at the source. Nothing is lost, as long as ${from} keeps them long enough.`
    return `${from} carries on as usual. About ${n(r.perHour)} ${middle.what} wait in the ${middle.name.toLowerCase()}, and none are lost.`
  }
  const arrive = s.style === 'batch' ? 'The run is started again and the data arrives late.' : `The waiting ${middle.what} are delivered.`
  const repeats = r.duplicates ? ` About ${n(r.duplicates)} could arrive twice, and the receiver would apply both.` : ' If one arrives twice, the idempotent receiver ignores the repeat.'
  const bad = isQueued(s) ? (s.deadLetter ? ' Any that can never succeed are set aside in the dead-letter queue.' : ' Any that can never succeed keep being retried, with nowhere to go.') : ''
  return arrive + repeats + bad
}
