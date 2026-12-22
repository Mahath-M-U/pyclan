import type { Trace } from '../lib/trace'
import { DEFAULT_CALL, styleProblem } from './callTrace'
import type { CallSettings, Fault, Place } from './callTrace'
import type { FlowSettings } from './engine'
import { LAYER_SHORT } from './layers'
import type { LayerId, Plan } from './plan'

export type NodeState = 'now' | 'passed' | 'failed' | 'warn'

/** How each part of the picture stands once this step is reached; nothing is marked in the overview. */
export function statesAt(t: Trace, at: number | null): Partial<Record<Place, NodeState>> {
  const out: Partial<Record<Place, NodeState>> = {}
  if (at === null) return out
  t.steps.slice(0, at + 1).forEach((s, i) => {
    const place = s.at as Place
    if (i === at) out[place] = s.tone === 'bad' ? 'failed' : 'now'
    else if (out[place] !== 'failed') out[place] = s.tone === 'bad' ? 'failed' : s.tone === 'warn' ? 'warn' : 'passed'
  })
  // The target checks both at once, so a permission that holds means the sign-in held too.
  if (out.permission && out.permission !== 'failed' && !out.trust) out.trust = 'passed'
  if (out.entry && !out.client) out.client = 'passed'
  if (out.permission && !out.secret) out.secret = 'passed'
  return out
}

/** The step to open for a part of the picture. Layers that share a step with another open that one. */
export function stepFor(t: Trace, place: Place): number {
  const find = (p: Place) => t.steps.findIndex((s) => s.at === p)
  const fallback: Partial<Record<Place, Place[]>> = { trust: ['entry', 'permission'], secret: ['identity'], client: ['entry'], permission: ['entry'], identity: ['client'] }
  return [place, ...(fallback[place] ?? [])].map(find).find((i) => i >= 0) ?? -1
}

export const FAULTS: { group: string; options: { id: Fault; label: string }[] }[] = [
  { group: 'A layer is broken', options: (['identity', 'client', 'secret', 'egress', 'link', 'entry', 'trust', 'permission'] as Exclude<LayerId, 'watch'>[]).map((id) => ({ id, label: { identity: 'Wrong identity', client: 'Client set up wrongly', secret: 'Secret out of date', egress: 'No way out of the network', link: 'Path between the two is down', entry: 'The door refuses the call', trust: 'Sign-in not trusted', permission: 'Permission missing' }[id] ?? LAYER_SHORT[id] })) },
  { group: 'The connection works, but', options: [{ id: 'down', label: 'the target is down (503)' }, { id: 'busy', label: 'the target is too busy (429)' }, { id: 'invalid', label: 'the data is wrong (400)' }, { id: 'lost', label: 'the answer gets lost' }] },
]

/** A flow's settings as one call sees them. A style this pair cannot use falls back to one it can. */
export function callOf(p: Plan, s: Pick<FlowSettings, 'style' | 'buffer' | 'deadLetter' | 'idempotent' | 'retries'>, fault: Fault = 'none'): CallSettings {
  const style = styleProblem(p, s.style) ? (styleProblem(p, 'events') || p.from.call!.speaks !== 'push' ? 'api' : 'events') : s.style
  return { ...DEFAULT_CALL, style, buffer: s.buffer, deadLetter: s.deadLetter, idempotent: s.idempotent, retries: s.retries, fault }
}
