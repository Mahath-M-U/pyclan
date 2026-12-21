/**
 * A one-time hand-over between pages, kept in memory only (nothing is
 * stored in the browser). A blueprint uses it to open its design in a
 * simulator: it hands over a starting point, then changes the address.
 */

let pattern: string | null = null
let flow: Record<string, unknown> | null = null

export function handPattern(id: string) {
  pattern = id
}

/** Read the handed-over cloud design without clearing it. */
export function peekPattern(): string | null {
  return pattern
}

export function clearPattern() {
  pattern = null
}

export function handFlow(settings: Record<string, unknown>) {
  flow = settings
}

/** Read the handed-over integration flow without clearing it. */
export function peekFlow(): Record<string, unknown> | null {
  return flow
}

export function clearFlow() {
  flow = null
}
