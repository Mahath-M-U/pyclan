import { Contact, DoorOpen, Handshake, KeyRound, ListChecks, LogOut, Radar, Route, Wrench } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Layer, LayerId, Plan } from './plan'

export const LAYER_ICON: Record<LayerId, LucideIcon> = { identity: Contact, client: Wrench, secret: KeyRound, egress: LogOut, link: Route, entry: DoorOpen, trust: Handshake, permission: ListChecks, watch: Radar }
/** The layer in a word or two, for chips and tables. */
export const LAYER_SHORT: Record<LayerId, string> = { identity: 'Identity', client: 'Client', secret: 'Secret', egress: 'Way out', link: 'Path', entry: 'Door', trust: 'Trust', permission: 'Permission', watch: 'Monitoring' }
export const NEED: Record<Layer['need'], string> = { add: 'You add this', have: 'Already there', none: 'Not needed' }

const ORDER: LayerId[] = ['identity', 'client', 'secret', 'egress', 'link', 'entry', 'trust', 'permission']

/** The layers in the order a call meets them. Monitoring watches the call; it is not on its way. */
export function pathOf(p: Plan): Layer[] {
  const path = ORDER.map((id) => p.layers.find((l) => l.id === id)!)
  const client = path.find((l) => l.id === 'client')!
  if (client.side === 'from') return path
  // A helper beside the target is met after its own sign-in.
  const rest = path.filter((l) => l !== client)
  rest.splice(rest.length - 1, 0, client)
  return rest
}

/** The order to build in: who and what first, then the network, then the code. */
const BUILD: LayerId[] = ['identity', 'trust', 'permission', 'secret', 'egress', 'link', 'entry', 'client', 'watch']
export const buildOrder = (p: Plan) => BUILD.map((id) => p.layers.find((l) => l.id === id)!).filter((l) => l.need === 'add' || (l.id === 'identity' && l.setup))

/** What an option changed, in words, and which layers to point at. */
export function planChange(before: Plan, after: Plan): { text: string; ids: LayerId[] } | undefined {
  if (before.from.id !== after.from.id || before.to.id !== after.to.id) return undefined
  const changed = after.layers.filter((l) => {
    const old = before.layers.find((x) => x.id === l.id)!
    return old.name !== l.name || old.need !== l.need
  })
  if (!changed.length) return undefined
  const adds = (p: Plan) => p.layers.filter((l) => l.need === 'add').length
  const diff = adds(after) - adds(before)
  const names = changed.map((l) => LAYER_SHORT[l.id].toLowerCase())
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]
  const work = diff > 0 ? `${diff} more ${diff === 1 ? 'layer' : 'layers'} to build` : diff < 0 ? `${-diff} fewer ${diff === -1 ? 'layer' : 'layers'} to build` : 'The same number of layers to build'
  return { text: `${work}. Changed: ${list}.`, ids: changed.map((l) => l.id) }
}
