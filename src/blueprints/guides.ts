import type { DocLink } from '../explorer/types'
import type { FlowSettings } from '../integration/engine'

/** Published guidance the blueprints follow. Each page was opened when it was added (2026-12-22). */
export const GUIDES = {
  loadLeveling: { label: 'Azure Architecture Center: Queue-Based Load Leveling pattern', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/queue-based-load-leveling' },
  publishSubscribe: { label: 'AWS Prescriptive Guidance: Publish-subscribe pattern', url: 'https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/publish-subscribe.html' },
  outbox: { label: 'AWS Prescriptive Guidance: Transactional outbox pattern', url: 'https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html' },
  saga: { label: 'AWS Prescriptive Guidance: Saga orchestration pattern', url: 'https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/saga-orchestration.html' },
  compensate: { label: 'Azure Architecture Center: Compensating Transaction pattern', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/compensating-transaction' },
  supervisor: { label: 'Azure Architecture Center: Scheduler Agent Supervisor pattern', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/scheduler-agent-supervisor' },
  materializedView: { label: 'Azure Architecture Center: Materialized View pattern', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/materialized-view' },
  aggregation: { label: 'Azure Architecture Center: Gateway Aggregation pattern', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/gateway-aggregation' },
  antiCorruption: { label: 'Azure Architecture Center: Anti-Corruption Layer pattern', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/anti-corruption-layer' },
  claimCheck: { label: 'Azure Architecture Center: Claim Check pattern', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/claim-check' },
  valetKey: { label: 'Azure Architecture Center: Valet Key pattern', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/valet-key' },
  stranglerAws: { label: 'AWS Prescriptive Guidance: Strangler fig pattern', url: 'https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/strangler-fig.html' },
  stranglerAzure: { label: 'Azure Architecture Center: Strangler Fig pattern', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/strangler-fig' },
  medallion: { label: 'Microsoft Fabric: Medallion lakehouse architecture', url: 'https://learn.microsoft.com/en-us/fabric/onelake/onelake-medallion-lakehouse-architecture' },
  agentPatterns: { label: 'Azure Architecture Center: AI agent orchestration patterns', url: 'https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/ai-agent-design-patterns' },
  aiRisk: { label: 'NIST: AI Risk Management Framework', url: 'https://www.nist.gov/itl/ai-risk-management-framework' },
  drAws: { label: 'AWS: Disaster recovery options in the cloud', url: 'https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html' },
  drGoogle: { label: 'Google Cloud: Disaster recovery planning guide', url: 'https://docs.cloud.google.com/architecture/dr-scenarios-planning-guide' },
  multicloud: { label: 'Google Cloud: Build hybrid and multicloud architectures', url: 'https://docs.cloud.google.com/architecture/hybrid-multicloud-patterns' },
  costPillar: { label: 'Google Cloud Well-Architected Framework: Cost optimization', url: 'https://docs.cloud.google.com/architecture/framework/cost-optimization' },
  focus: { label: 'FinOps Foundation: FOCUS cost and usage specification', url: 'https://focus.finops.org/' },
  billingGoogle: { label: 'Google Cloud: Export billing data to BigQuery', url: 'https://docs.cloud.google.com/billing/docs/how-to/export-data-bigquery' },
  billingAws: { label: 'AWS: What is AWS Data Exports?', url: 'https://docs.aws.amazon.com/cur/latest/userguide/what-is-data-exports.html' },
  lockGoogle: { label: 'Google Cloud: Bucket Lock', url: 'https://docs.cloud.google.com/storage/docs/bucket-lock' },
  lockAws: { label: 'Amazon S3: Object Lock', url: 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock.html' },
  lockAzure: { label: 'Azure Storage: Immutable storage for blob data', url: 'https://learn.microsoft.com/en-us/azure/storage/blobs/immutable-storage-overview' },
  sapLens: { label: 'AWS Well-Architected Framework: SAP Lens', url: 'https://docs.aws.amazon.com/wellarchitected/latest/sap-lens/sap-lens.html' },
  sentinelSap: { label: 'Microsoft Sentinel: Solutions for SAP', url: 'https://learn.microsoft.com/en-us/azure/sentinel/sap/solution-overview' },
  cleanCore: { label: 'SAP Learning: Clean core extensibility best practices', url: 'https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487' },
  migrationCockpit: { label: 'SAP Learning: Migrating data with the SAP S/4HANA migration cockpit', url: 'https://learning.sap.com/courses/migrating-data-to-sap-s-4hana-using-the-migration-cockpit' },
  sapCompliance: { label: 'SAP Learning: Introducing SAP Document and Reporting Compliance', url: 'https://learning.sap.com/courses/applying-localization-as-a-self-service-for-sap-s-4hana-cloud-public-edition-1/introducing-sap-document-and-reporting-compliance_c4d01859-6f23-4d7c-b033-165ae4c767f5' },
  sapCredit: { label: 'SAP Learning: SAP Credit Management operations', url: 'https://learning.sap.com/courses/detailing-credit-management-processes-in-accounts-receivable/executing-the-main-sap-credit-management-operations_ef834364-0d7e-455a-8c19-e285a8b7c9a4' },
  sapP2p: { label: 'SAP Learning: Exploring the procure-to-pay process', url: 'https://learning.sap.com/courses/explaining-payables-invoice-processing/exploring-the-procure-to-pay-process_d7a4061e-3d6a-44ff-bab5-e548bc258dfc' },
  peppol: { label: 'OpenPeppol: the network for electronic documents', url: 'https://peppol.org/' },
  ofac: { label: 'US Treasury (OFAC): Sanctions List Service', url: 'https://ofac.treasury.gov/sanctions-list-service' },
  bcbs239: { label: 'BIS: Principles for risk data aggregation and risk reporting', url: 'https://www.bis.org/publ/bcbs239.htm' },
  isa95: { label: 'ISA: ISA-95, enterprise and control system integration', url: 'https://www.isa.org/standards-and-publications/isa-standards/isa-95-standard' },
  epcis: { label: 'GS1: EPCIS standard for traceability events', url: 'https://ref.gs1.org/standards/epcis/' },
  scope3: { label: 'GHG Protocol: Corporate value chain (Scope 3) standard', url: 'https://ghgprotocol.org/corporate-value-chain-scope-3-standard' },
  gdprAccess: { label: 'GDPR Article 15: Right of access', url: 'https://gdpr-info.eu/art-15-gdpr/' },
  gdprErase: { label: 'GDPR Article 17: Right to erasure', url: 'https://gdpr-info.eu/art-17-gdpr/' },
  gdprAutomated: { label: 'GDPR Article 22: Automated individual decisions', url: 'https://gdpr-info.eu/art-22-gdpr/' },
  apiSecurity: { label: 'OWASP: API Security Top 10', url: 'https://api-security.owasp.org/editions/2023/en/0x11-t10/' },
  fhir: { label: 'HL7: FHIR overview', url: 'https://hl7.org/fhir/overview.html' },
  wcag: { label: 'W3C: Web Content Accessibility Guidelines 2.2', url: 'https://www.w3.org/TR/WCAG22/' },
} satisfies Record<string, DocLink>

/** Safe starting settings for the integration simulator: short-lived credentials, a private network and safe repeats. */
const SAFE = { idempotent: true, deadLetter: true, auth: 'federated', network: 'private' } as const

export const FLOWS = {
  /** Writes into an ERP: queued, retried and safe to repeat. */
  write: { ...SAFE, style: 'api', buffer: true, retries: true, volume: 10_000 },
  events: { ...SAFE, style: 'events', buffer: true, retries: true, volume: 10_000 },
  replicate: { ...SAFE, style: 'cdc', volume: 1_000_000 },
  daily: { ...SAFE, style: 'batch', schedule: 'daily', volume: 10_000 },
  hourly: { ...SAFE, style: 'batch', schedule: 'hourly', volume: 1_000_000 },
} satisfies Record<string, Partial<FlowSettings>>
