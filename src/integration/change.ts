import type { FlowResult } from './engine'

/** The problems a change settled and the ones it brought, by title. */
export interface Change {
  fixed: string[]
  added: string[]
}

export function changeBetween(before: FlowResult, after: FlowResult): Change {
  const open = (r: FlowResult) => r.findings.filter((f) => f.level !== 'good').map((f) => f.title)
  const [a, b] = [open(before), open(after)]
  return { fixed: a.filter((t) => !b.includes(t)), added: b.filter((t) => !a.includes(t)) }
}
