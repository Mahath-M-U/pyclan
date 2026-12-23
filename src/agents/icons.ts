import {
  Bug,
  Database,
  FilePen,
  FlaskConical,
  GitPullRequest,
  ListChecks,
  NotebookPen,
  PackagePlus,
  Receipt,
  SearchCode,
  ShieldAlert,
  Siren,
  Telescope,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

/** Agents, by id. */
export const AGENT_ICONS: Record<string, LucideIcon> = {
  'code-reviewer': SearchCode,
  'test-writer': FlaskConical,
  debugger: Bug,
  'security-reviewer': ShieldAlert,
  'docs-writer': FilePen,
  'dependency-upgrader': PackagePlus,
  'pr-describer': GitPullRequest,
  'sql-analyst': Database,
  'data-quality-checker': ListChecks,
  'incident-investigator': Siren,
  'invoice-matcher': Receipt,
  'meeting-actions': NotebookPen,
  'research-assistant': Telescope,
}
