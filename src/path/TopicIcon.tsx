import { BrainCircuit, GitBranch, SquareTerminal } from 'lucide-react'
import { PlatformIcon } from '../components/PlatformIcon'
import type { Topic } from './modules'

/** The icon beside a topic's name. Platforms keep the shapes they have on the rest of the site. */
export function TopicIcon({ id, size = 15 }: { id: Topic; size?: number }) {
  if (id === 'python') return <SquareTerminal size={size} aria-hidden="true" />
  if (id === 'git') return <GitBranch size={size} aria-hidden="true" />
  if (id === 'ai') return <BrainCircuit size={size} aria-hidden="true" />
  return <PlatformIcon id={id} size={size} />
}
