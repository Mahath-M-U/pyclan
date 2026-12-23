import { BrainCircuit, Building2, Cloud, GitBranch, SquareTerminal } from 'lucide-react'
import { PlatformIcon } from '../components/PlatformIcon'
import type { Topic, TrackId } from './modules'

/** The icon beside a topic's name. Platforms keep the shapes they have on the rest of the site. */
export function TopicIcon({ id, size = 15 }: { id: Topic; size?: number }) {
  if (id === 'python') return <SquareTerminal size={size} aria-hidden="true" />
  if (id === 'git') return <GitBranch size={size} aria-hidden="true" />
  if (id === 'ai') return <BrainCircuit size={size} aria-hidden="true" />
  return <PlatformIcon id={id} size={size} />
}

const TRACK_ICONS = { python: SquareTerminal, git: GitBranch, cloud: Cloud, ai: BrainCircuit, erp: Building2 }

/** The icon of a whole track on its coloured tile. */
export function TrackTile({ id }: { id: TrackId }) {
  const Icon = TRACK_ICONS[id]
  return (
    <span className="lp-tile" aria-hidden="true">
      <Icon size={20} />
    </span>
  )
}
