import { BrainCircuit, Building2, Cloud, GitBranch, SquareTerminal } from 'lucide-react'
import { PlatformIcon } from '../components/PlatformIcon'
import type { Topic, TrackId } from './modules'

const TOPIC_LOGOS: Partial<Record<Topic, string>> = {
  python: 'python.svg',
  git: 'git.svg',
  gcp: 'gcp.svg',
  aws: 'aws.svg',
  azure: 'azure.svg',
  sap: 'sap.svg',
  infor: 'infor.png',
}

/** The icon beside a topic's name. Platforms keep the shapes they have on the rest of the site. */
export function TopicIcon({ id, size = 15 }: { id: Topic; size?: number }) {
  const logo = TOPIC_LOGOS[id]
  if (logo) {
    return (
      <>
        <img className={id === 'aws' ? 'topic-icon-mark topic-icon-mark-light' : 'topic-icon-mark'} src={`/brand/platforms/${logo}`} width={size} height={size} alt="" />
        {id === 'aws' && <img className="topic-icon-mark topic-icon-mark-dark" src="/brand/platforms/aws-dark.svg" width={size} height={size} alt="" />}
      </>
    )
  }
  if (id === 'ai') return <BrainCircuit size={size} aria-hidden="true" />
  if (id === 'gcp' || id === 'aws' || id === 'azure' || id === 'sap' || id === 'infor') {
    return <PlatformIcon id={id} size={size} />
  }
  return <GitBranch size={size} aria-hidden="true" />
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
