import type { ReactNode } from 'react'
import { Activity, AppWindow, ArrowRightLeft, BadgeCheck, Blocks, Bot, Brain, Braces, Building2, Cable, ChartLine, ClipboardCheck, ClipboardList, Code, Database, DoorOpen, Eye, EyeOff, Factory, FileStack, Fingerprint, FolderOpen, Gauge, Hash, History, IdCard, Layers, LibraryBig, ListFilter, MessageCircle, Network, NotebookPen, PackageOpen, Plug, Route, ScanText, Server, ServerCog, Shield, ShieldCheck, Signpost, SlidersHorizontal, Sparkles, SquareTerminal, Table, UserCheck, UserCog, Users, Warehouse, Waypoints, Workflow, Zap, Mic, Volume2 } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { KindIcon } from '../explorer/KindIcon'
import { KINDS } from './platforms'
import type { PlatformId, Role } from './platforms'

/**
 * The icon of each platform's service. Lucide icons that say what the product
 * does, for the reason given in KindIcon: this site uses no vendor logos.
 * Services that a cloud explorer covers keep the icon they have there.
 */
const ICONS: Record<PlatformId, Partial<Record<Role, LucideIcon>>> = {
  gcp: { hear: Mic, speak: Volume2, lead: Blocks, tools: DoorOpen, gateway: DoorOpen, guard: Shield, mask: EyeOff, identity: Fingerprint, app: AppWindow, search: LibraryBig, rerank: ListFilter, graph: Waypoints, cache: Zap, count: Hash, schema: Braces, tuning: SlidersHorizontal, batch: Layers, gpu: ServerCog, eval: ClipboardCheck, trace: Activity, memory: NotebookPen, sandbox: SquareTerminal, inventory: ClipboardList },
  aws: { hear: Mic, speak: Volume2, lead: Network, tools: Route, gateway: Route, router: Signpost, guard: ShieldCheck, mask: EyeOff, identity: IdCard, app: MessageCircle, search: FolderOpen, rerank: ListFilter, graph: Waypoints, cache: Zap, count: Hash, schema: Braces, tuning: SlidersHorizontal, batch: Layers, gpu: Server, eval: Gauge, trace: ChartLine, memory: History, sandbox: SquareTerminal, inventory: ClipboardList },
  azure: { hear: Mic, speak: Volume2, lead: Workflow, tools: PackageOpen, gateway: Route, router: Signpost, guard: Shield, mask: EyeOff, identity: UserCog, app: AppWindow, search: LibraryBig, rerank: ListFilter, graph: Waypoints, cache: Zap, count: Hash, schema: Braces, tuning: SlidersHorizontal, batch: Layers, gpu: ServerCog, eval: BadgeCheck, trace: Eye, memory: NotebookPen, sandbox: SquareTerminal, inventory: ClipboardList },
  sap: { model: Brain, agent: Blocks, lead: Users, tools: Plug, gateway: DoorOpen, guard: Shield, mask: EyeOff, identity: Fingerprint, approval: Workflow, app: Sparkles, search: FileStack, vector: Database, embed: Hash, graph: Waypoints, extract: ScanText, cache: Zap, schema: Braces, batch: Layers, gpu: Server, eval: ClipboardCheck, trace: Activity, inventory: ClipboardList, state: Database, data: Table, files: FolderOpen, code: Code, queue: ArrowRightLeft, event: ArrowRightLeft, erp: Building2 },
  infor: { model: Sparkles, agent: Bot, lead: Network, tools: Cable, guard: ShieldCheck, approval: UserCheck, identity: IdCard, app: MessageCircle, extract: ScanText, eval: Gauge, trace: Eye, inventory: BadgeCheck, data: Warehouse, files: FolderOpen, code: AppWindow, queue: Workflow, event: Workflow, erp: Factory },
}

/** One colour for each platform, the same as on the Integration page. */
export const PLATFORM_COLOR: Record<PlatformId, string> = {
  gcp: 'var(--cat-data)',
  aws: 'var(--cat-functions)',
  azure: 'var(--cat-oop)',
  sap: 'var(--cat-projects)',
  infor: 'var(--cat-files)',
}

/** The icon of the service that does this job on the platform. */
export function serviceIcon(platform: PlatformId, role: Role, size = 20): ReactNode {
  const Icon = ICONS[platform][role]
  if (Icon) return <Icon size={size} strokeWidth={1.8} />
  const kind = KINDS[role]
  return kind && <KindIcon kind={kind} size={size} />
}
