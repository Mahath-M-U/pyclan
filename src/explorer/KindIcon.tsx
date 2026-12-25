import {
  AlarmClock,
  Binary,
  Bot,
  Boxes,
  BrickWall,
  ChartColumn,
  Container,
  Database,
  FileStack,
  Flame,
  FolderTree,
  Globe,
  HardDrive,
  KeyRound,
  ListOrdered,
  MemoryStick,
  RadioTower,
  Route,
  ScanText,
  Search,
  Server,
  ShieldCheck,
  Signpost,
  Sparkles,
  Split,
  Table,
  Users,
  Workflow,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Kind } from './types'

/**
 * Open-source Lucide icons (ISC licence) that convey what each service does.
 * Google's official Google Cloud icons are offered for architecture diagrams,
 * but their download page states no licence terms, so PyClan does not use them.
 */
const ICONS: Record<Kind, LucideIcon> = {
  client: Users,
  iam: ShieldCheck,
  lb: Split,
  cdn: Globe,
  apigw: Route,
  run: Container,
  functions: Zap,
  gke: Boxes,
  gce: Server,
  storage: HardDrive,
  files: FolderTree,
  sql: Database,
  firestore: FileStack,
  memorystore: MemoryStick,
  bigquery: Table,
  pubsub: RadioTower,
  tasks: ListOrdered,
  workflows: Workflow,
  secret: KeyRound,
  gemini: Sparkles,
  embeddings: Binary,
  vectorsearch: Search,
  agent: Bot,
  docai: ScanText,
  dns: Signpost,
  waf: BrickWall,
  scheduler: AlarmClock,
  spark: Flame,
  bi: ChartColumn,
}

export function KindIcon({ kind, size = 18 }: { kind: Kind; size?: number }) {
  const Icon = ICONS[kind]
  return (
    <span className="kind-icon" aria-hidden="true">
      <Icon size={size} strokeWidth={1.8} />
    </span>
  )
}
