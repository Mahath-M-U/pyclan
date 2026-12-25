/**
 * The words of the learning path lessons, for the glossary. The meanings stay in the
 * lessons. This file only says what a word is called where its lesson is not around it:
 * "Tag" is clear in a lesson about container images, and not in a list from A to Z.
 */
import { DEFS } from '../path/more/all'
import { lessonHref } from '../path/more/href'
import type { GlossaryEntry } from './areas'
import type { GlossaryArea } from './extra'

const AREA_OF: Record<string, GlossaryArea> = { python: 'Python', git: 'Git', cloud: 'Cloud', ai: 'AI and agents', erp: 'ERP' }

/** Lessons whose words belong to another area than the lesson does. */
const AREA_OF_LESSON: Record<string, GlossaryArea> = {
  'python/sql-sqlite': 'Data',
  'cloud/spark': 'Data',
  'cloud/dashboards': 'Data',
  'cloud/gcp-pipeline': 'Data',
  'cloud/database-changes': 'Data',
  'cloud/ml-platforms': 'AI and agents',
  'cloud/company-signon': 'Security and auth',
  'cloud/zero-trust': 'Security and auth',
  'cloud/cors': 'Security and auth',
  'cloud/azure-threats': 'Security and auth',
  'cloud/privacy-rules': 'Security and auth',
}

/** What a word is called in the glossary, by lesson and word. An empty name leaves it out: the lesson needs it, a list does not. */
const NAMES: Record<string, Record<string, string>> = {
  'python/own-modules': { Module: 'Module (Python)', Package: 'Package (Python)' },
  'python/json': { null: 'null (JSON)' },
  'python/sql-sqlite': { Transaction: 'Transaction (database)' },
  'python/regex': { Pattern: 'Pattern (regular expression)', Group: 'Group (regular expression)' },
  'python/command-line': { Option: 'Option (command line)' },
  'python/web-service': { Route: 'Route (web service)', '422': '422 (status code)' },
  'python/type-hints': { Union: 'Union type' },
  'python/generators': { Lazy: 'Lazy evaluation' },
  'python/threads-processes': { Process: 'Process (running program)' },
  'python/inheritance': { Property: 'Property (Python)' },
  'python/enums-match': { Member: 'Enum member', Pattern: 'Pattern (match)', Wildcard: 'Wildcard (match)' },
  'python/own-errors': { Cause: '' },
  'git/start-repository': { Upstream: 'Upstream branch' },
  'git/ignore-files': { Tracked: 'Tracked file' },
  'git/add-patch': { Stage: '' },
  'git/bisect': { 'Good and bad': '', 'Exit code': '' },
  'git/leaked-secret': { Revoke: 'Revoke a key' },
  'git/hooks': { Hook: 'Git hook', 'Exit code': '' },
  'git/reviews-owners': { Draft: 'Draft pull request', Template: 'Pull request template' },
  'git/forks': { Upstream: 'Upstream project' },
  'git/signed-commits': { Signature: 'Signature (commit)', Verified: 'Verified commit' },
  'git/worktrees': { Prune: 'Prune (worktrees)' },
  'cloud/files-from-code': { Object: 'Object (storage)' },
  'cloud/queue-worker': { 'At least once': '' },
  'cloud/secrets-config': { 'Secret store': '', 'Environment variable': '' },
  'cloud/containers': { Image: 'Container image', Digest: 'Image digest' },
  'cloud/registry-scanning': { Registry: 'Container registry', Tag: 'Image tag' },
  'cloud/pipeline': { Pipeline: 'Pipeline (CI/CD)', Artifact: 'Build artifact', Canary: 'Canary release', OIDC: '' },
  'cloud/helm-gitops': { Chart: 'Helm chart', Values: 'Helm values', Drift: 'Drift (configuration)' },
  'cloud/database-changes': { Migration: 'Database migration', Lock: 'Database lock' },
  'cloud/feature-flags': { Targeting: 'Targeting (feature flag)' },
  'cloud/aws-cli': { Profile: 'Profile (AWS CLI)' },
  'cloud/incidents': { Severity: 'Severity (incident)' },
  'cloud/load-testing': { p95: '' },
  'cloud/azure-cost': { Reservation: 'Reservation (cloud price)', Spot: 'Spot machine' },
  'cloud/spark': { Partition: 'Partition (Spark)', Shuffle: 'Shuffle (Spark)', Skew: 'Skew (Spark)', Lazy: '' },
  'cloud/dashboards': { Dimension: 'Dimension (analytics)' },
  'cloud/scheduled-jobs': { Job: 'Job (scheduled)', Backfill: '' },
  'cloud/ml-platforms': { Training: 'Training (machine learning)', Endpoint: 'Endpoint (model)', Drift: 'Drift (model)', Feature: 'Feature (machine learning)' },
  'cloud/gcp-pipeline': { Window: 'Window (data stream)', Watermark: 'Watermark (data stream)' },
  'cloud/aws-db-cost': { Provisioned: 'Provisioned capacity', 'On demand': 'On-demand capacity' },
  'cloud/cors': { Origin: 'Origin (browser)' },
  'ai/model-call': { Messages: 'Messages (model call)' },
  'ai/framework': { State: 'State (agent)' },
  'ai/mcp-server': { Host: 'Host (MCP)', Server: 'Server (MCP)' },
  'ai/image-input': { Resolution: '', Confidence: 'Confidence (reading)' },
  'ai/ml-metrics': { Threshold: 'Threshold (classifier)' },
  'ai/voice-agents': { Latency: 'Latency (voice agent)' },
  'ai/image-generation': { Seed: 'Seed (image generation)', Watermark: 'Watermark (AI image)' },
  'ai/chat-design': { Onboarding: 'Onboarding (assistant)', Repair: 'Repair (conversation)', Handoff: 'Handoff to a person', Containment: 'Containment (assistant)' },
  'erp/plan-to-produce': { Confirmation: 'Confirmation (production order)' },
  'erp/process-manufacturing': { Formula: 'Formula (process manufacturing)', Batch: 'Batch (production)' },
  'erp/kanban': { Pull: 'Pull (production)', Supermarket: 'Supermarket (kanban)' },
  'erp/variants': { Constraint: 'Constraint (variants)' },
  'erp/ln-sales': { 'Order type': 'Order type (Infor LN)', Activity: 'Activity (Infor LN order)' },
  'erp/consignment': { Withdrawal: 'Withdrawal (consignment)', Settlement: 'Settlement (consignment)' },
  'erp/rebates': { Settlement: 'Settlement (rebate)' },
  'erp/sap-warehouse': { Wave: 'Wave (picking)' },
  'erp/revenue': { 'Over time or at a point in time': 'Revenue over time or at a point in time' },
  'erp/ln-finance': { Dimension: 'Dimension (Infor LN)' },
  'erp/hire-to-retire': { Position: 'Position (HR)' },
  'erp/duties': { Conflict: 'Conflict of duties' },
  'erp/rap': { Validation: 'Validation (RAP)', Determination: 'Determination (RAP)' },
  'erp/cap': { Handler: 'Handler (CAP)', Destination: 'Destination (BTP)' },
  'erp/ln-migration': { Batch: 'Batch (data move)', Rehearsal: 'Cutover rehearsal' },
  'erp/ln-testing': { Acceptance: 'Acceptance test' },
}

export const LESSON_TERMS: GlossaryEntry[] = DEFS.flatMap((d) =>
  d.terms.flatMap(([word, meaning]) => {
    const term = NAMES[d.id]?.[word] ?? word
    return term ? [{ term, meaning, area: AREA_OF_LESSON[d.id] ?? AREA_OF[d.id.split('/')[0]], from: { label: `Lesson: ${d.title}`, href: lessonHref(d) } }] : []
  }),
)
