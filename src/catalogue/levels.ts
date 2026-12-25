import type { Level } from '../data/courses'

/**
 * How hard each topic is, for the topics whose own content does not say.
 * Beginner needs no earlier knowledge of the subject. Intermediate builds on the
 * basics, such as a first service, program or model call. Advanced joins several
 * systems, or is about scale, security design or failure.
 *
 * Used at build time only (build.ts). The build stops when a topic has no
 * level here, and when an entry here has no topic.
 */
type Ids = Record<Level, string>

/** The three clouds have the same components, so one judgement serves all of them. */
const COMPONENTS: Ids = {
  Beginner: 'storage run functions gce sql secret gemini dns scheduler bi',
  Intermediate: 'iam lb cdn apigw files firestore memorystore bigquery pubsub tasks workflows embeddings docai waf',
  Advanced: 'gke vectorsearch agent spark',
}
const SDK: Ids = {
  Beginner: 'storage secret gemini functions',
  Intermediate: 'run gce files sql firestore memorystore bigquery pubsub tasks workflows embeddings docai',
  Advanced: 'iam gke vectorsearch agent',
}
/** Comparing clouds takes a first idea of one of them, so nothing here is for beginners. */
const COMPARED: Ids = { Beginner: '', Intermediate: `${COMPONENTS.Beginner} ${COMPONENTS.Intermediate}`, Advanced: COMPONENTS.Advanced }
const OVERVIEWS = 'where-to-run where-to-store how-to-connect front-door ai-parts'
/** The parts of an explorer. */
const TABS: Ids = { Beginner: 'simulator reference', Intermediate: 'challenges designs sdk', Advanced: '' }

/** By the address of the page above the topics, then the last part of each topic's own. An empty id is that page itself. */
const LEVELS: Record<string, Ids> = {
  '/cheatsheet': {
    Beginner: 'getting-started variables-types operators strings conditionals loops lists tuples-sets dicts functions files builtins debugging',
    Intermediate: 'comprehensions classes exceptions type-hints dataclasses enums functional-tools collections-itertools json-csv sqlite dates command-line modules logging regex environments testing code-quality',
    Advanced: 'iterators-generators decorators context-managers async concurrency publishing performance',
  },
  '/idioms': {
    Beginner: 'enumerate iterate-directly dict-items truthiness is-none chained-comparison f-strings join with-files zen dict-get',
    Intermediate: 'zip comprehensions any-all unpacking counter defaultdict sorted-key pathlib eafp specific-except mutable-default isinstance dataclass main-guard',
    Advanced: 'generator-sum',
  },
  '/gcp/learn': COMPONENTS,
  '/aws/learn': COMPONENTS,
  '/azure/learn': COMPONENTS,
  '/gcp/sdk': SDK,
  '/aws/sdk': SDK,
  '/azure/sdk': SDK,
  '/gcp': TABS,
  '/aws': TABS,
  '/azure': TABS,
  '/gcp/reference': {
    Beginner: `${OVERVIEWS} storage-classes machine-families`,
    Intermediate: 'data-parts security-parts vm-pricing bucket-locations filestore-tiers sql-editions firestore-editions redis-tiers load-balancers subscription-types topic-or-queue role-types run-billing model-options',
    Advanced: 'gke-modes bigquery-pricing',
  },
  '/aws/reference': {
    Beginner: `${OVERVIEWS} storage-classes machine-families`,
    Intermediate: 'data-parts security-parts model-options ecs-capacity ec2-purchasing file-systems rds-availability sqs-types workflow-types load-balancers iam-policies dynamodb-capacity',
    Advanced: 'lambda-concurrency eks-compute',
  },
  '/azure/reference': {
    Beginner: `${OVERVIEWS} storage-classes machine-families`,
    Intermediate: 'data-parts security-parts storage-redundancy container-apps-plans functions-hosting file-shares postgres-tiers cosmos-capacity service-bus-tiers logic-apps-plans front-door-tiers role-types model-options',
    Advanced: 'aks-modes',
  },
  '/compare/jobs': COMPARED,
  '/compare': { Beginner: '', Intermediate: 'cost within', Advanced: '' },
  '/integration': { Beginner: '', Intermediate: 'explore designs styles', Advanced: 'agents challenges' },
  '/': { Beginner: 'compare glossary sap infor auth', Intermediate: 'integration', Advanced: '' },
  '/agentic/learn': {
    Beginner: 'big-picture ai-family generative-vs-predictive generative-vs-agentic chatbot-vs-agent agent-vs-automation tokenizer next-token hallucination context-and-tokens prompting what-is-an-agent',
    Intermediate:
      'transformer training reasoning-models structured-output context-engineering image-input long-context prompt-caching cag embeddings rag hybrid-search text-to-sql tool-calling tool-design agent-loop agent-traces planning memory skills prompt-chaining routing parallelization api-vs-mcp mcp cost latency evaluation guardrails data-privacy',
    Advanced:
      'agentic-rag graph-rag fine-tuning computer-use voice-agents orchestrator-workers evaluator-optimizer content-engine multi-agent supervisor hierarchy handoffs shared-state debate swarm choosing-topology a2a event-driven model-cascade retrieval-metrics improvement-loop serving enterprise-platform identity security-risks red-teaming governance observability reliability rollout',
  },
  '/agentic': { Beginner: 'chooser', Intermediate: 'scenarios cost', Advanced: '' },
  '/agents': {
    Beginner: 'docs-writer pr-describer meeting-actions anthropic-comment-analyzer',
    Intermediate:
      'code-reviewer test-writer debugger dependency-upgrader sql-analyst data-quality-checker research-assistant anthropic-code-reviewer anthropic-pr-test-analyzer anthropic-code-simplifier anthropic-code-explorer anthropic-test-engineer microsoft-wiki-researcher microsoft-wiki-architect',
    Advanced:
      'security-reviewer incident-investigator invoice-matcher anthropic-silent-failure-hunter anthropic-type-design-analyzer anthropic-code-architect anthropic-agent-sdk-verifier-py anthropic-legacy-analyst anthropic-business-rules-extractor anthropic-architecture-critic anthropic-security-auditor',
  },
  '/skills': {
    Beginner: 'python-project-conventions git-commits-prs nvidia-skill-finder anthropic-internal-comms sentry-pr-writer hugging-face-huggingface-datasets',
    Intermediate:
      'fastapi-service pydantic-models pytest-testing sqlalchemy-database python-logging code-review dockerize-python llm-app-python cli-tools nvidia-data-designer anthropic-frontend-design google-gemini-api google-bigquery-basics aws-database aws-securing-s3-buckets aws-creating-secrets-using-best-practices microsoft-azure-identity-py microsoft-azure-keyvault-py microsoft-azure-storage-blob-py microsoft-azure-servicebus-py sentry-find-bugs sentry-code-review hashicorp-terraform-style-guide',
    Advanced:
      'python-security async-python nvidia-accelerated-computing-cudf nvidia-cuda-python nvidia-cuopt nvidia-nemo-retriever-mcp openai-security-threat-model google-bigquery-ai-ml google-agent-platform-rag-engine-management google-managed-airflow-dag-troubleshooting google-cloud-waf-security aws-storing-and-querying-vectors microsoft-azure-search-documents-py microsoft-agent-framework-azure-ai-py microsoft-azure-monitor-opentelemetry-py hugging-face-trl-training sentry-django-perf-review sentry-django-access-review trail-of-bits-property-based-testing trail-of-bits-differential-review supabase-postgres-best-practices hashicorp-terraform-test',
  },
  '/sap': tabsWithout('reference'),
  '/sap/sdk': { Beginner: '', Intermediate: 'hana', Advanced: 'btp' },
  '/infor': tabsWithout('reference sdk'),
  '/auth': { Beginner: '', Intermediate: 'simulator', Advanced: 'challenges' },
  '/integration/styles': { Beginner: 'api batch', Intermediate: 'events query ipaas', Advanced: 'cdc identity' },
  '/integration/agents': { Beginner: '', Intermediate: 'read-through-mcp analytics-copy', Advanced: 'write-with-approval event-triggered rag-over-documents agent-to-agent' },
  '/integration/designs': {
    Beginner: 'run-azure-openai lambda-gemini snowflake-reads-s3 btp-aicore',
    Intermediate:
      'adk-reads-s3 adk-reads-s4cloud joule-reads-s3 joule-reads-bigquery agentcore-infor foundry-reads-s3 adk-azure-openai three-models sap-to-bigquery portal-infor salesforce-to-sap invoice-to-sap s3-to-bigquery infor-lake-snowflake pubsub-to-lambda eventgrid-to-run eventbridge-to-servicenow datacentre-to-s3 flows',
    Advanced: 'adk-reads-s4private agents-across-clouds run-azure-openai-private sap-orders-to-infor new-joiner databricks-reads-warehouse github-to-three-clouds cloud-to-datacentre order-desk',
  },
  '/blueprints': {
    Beginner: 'mail-triage expense-checks call-notes',
    Intermediate:
      'ap-automation erp-analytics finance-assistant order-status-agent supplier-portal cash-application month-end-commentary usage-billing claim-intake web-shop-orders product-finder dealer-ordering delivery-tracking quality-reports service-desk contract-search credit-release cash-position customer-view returns purchase-approval time-to-payroll cloud-cost-chargeback quote-to-order field-service shop-floor shortage-warning project-costs carbon-report group-stock erp-archive cloud-file-exchange referral-letters permit-applications',
    Advanced:
      'payment-alerts group-consolidation kyc-onboarding master-data-sync demand-forecast one-sign-in machine-maintenance joiner-mover-leaver access-review regulatory-reporting warehouse-robots erp-security-events s4-migration clean-core-app edi-schedules engineering-changes ln-lakehouse e-invoicing sanctions-screening lot-recall privacy-requests intercompany-orders erp-api-layer cross-erp-agent loan-application cross-cloud-analytics cloud-event-bridge legacy-replacement second-region',
  },
}

/** The tabs of an explorer that does not have all of them. */
function tabsWithout(ids: string): Ids {
  const gone = ids.split(' ')
  const keep = (list: string) => list.split(' ').filter((id) => !gone.includes(id)).join(' ')
  return { Beginner: keep(TABS.Beginner), Intermediate: keep(TABS.Intermediate), Advanced: keep(TABS.Advanced) }
}

/** The level of every address listed above. */
export const levels = new Map<string, Level>(
  Object.entries(LEVELS).flatMap(([page, ids]) =>
    (Object.entries(ids) as [Level, string][]).flatMap(([level, list]) => list.split(' ').filter(Boolean).map((id): [string, Level] => [`${page === '/' ? '' : page}/${id}`, level])),
  ),
)
