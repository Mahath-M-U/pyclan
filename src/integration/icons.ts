import {
  ArrowLeftRight,
  BellRing,
  CalendarClock,
  ChartColumn,
  DatabaseZap,
  FileLock,
  Fingerprint,
  Network,
  Plug,
  RadioTower,
  ScanSearch,
  UserCheck,
  Waypoints,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

/** Integration styles, by id. */
export const STYLE_ICONS: Record<string, LucideIcon> = {
  api: ArrowLeftRight,
  events: RadioTower,
  cdc: DatabaseZap,
  batch: CalendarClock,
  ipaas: Waypoints,
  identity: Fingerprint,
  query: ScanSearch,
}

/** Agent patterns, by id. */
export const PATTERN_ICONS: Record<string, LucideIcon> = {
  'read-through-mcp': Plug,
  'write-with-approval': UserCheck,
  'event-triggered': BellRing,
  'analytics-copy': ChartColumn,
  'rag-over-documents': FileLock,
  'agent-to-agent': Network,
}
