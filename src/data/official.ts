import type { InstallItem } from '../lib/agentInstall'
import type { DocLink } from './agentLinks'

/**
 * Skills and agents published by the companies themselves. We link to them and
 * describe them in our own words; their files are not copied here, because
 * each one keeps its publisher's licence and this site's content is CC0.
 *
 * To be listed, an item must come from the publisher's own GitHub repository,
 * have a clear open licence, work when installed on its own, and be rated
 * SAFE (0 to 20 of 100) by a complete static scan with NVIDIA SkillSpector.
 * The commit is the version that was scanned: scan again before changing it.
 */
export const OFFICIAL_CHECK = { tool: 'NVIDIA SkillSpector', version: '2.14.0', url: 'https://github.com/NVIDIA/SkillSpector', checked: '2026-12-25' }

type LicenceId = 'Apache-2.0' | 'MIT' | 'MPL-2.0' | 'CC-BY-SA-4.0' | 'CC-BY-4.0 and Apache-2.0'

export const LICENCE_TERMS: Record<LicenceId, string> = {
  'Apache-2.0': 'Free to use and change, also at work. Keep the licence and notices if you pass it on.',
  MIT: 'Free to use and change, also at work. Keep the copyright and licence notice if you pass it on.',
  'MPL-2.0': 'Free to use and change, also at work. If you share changed files, share them under the same licence.',
  'CC-BY-SA-4.0': 'Free to use and change with credit, also at work. If you share a changed version, use the same licence.',
  'CC-BY-4.0 and Apache-2.0': 'Free to use and change, also at work. Give credit and keep the licence and notices if you pass it on.',
}

interface Publisher {
  name: string
  repo: string
  commit: string
  licence: LicenceId
  licenceFile: string
  /** The publisher's own catalogue page, where it has one besides the repository. */
  catalogue?: string
  /** The publisher's own installation guide. */
  guide: string
  /** The publisher's documentation for its skills or agents as a whole. */
  docs?: DocLink
  /** The copyright line its licence or notice file gives, where there is one. */
  copyright?: string
}

const PUBLISHERS = {
  nvidia: { name: 'NVIDIA', repo: 'NVIDIA/skills', commit: '6082b69f5fc93f713e7a5a59f6a54708e34bb82d', licence: 'Apache-2.0', licenceFile: 'LICENSE-APACHE', catalogue: 'https://build.nvidia.com/agentic-tools/skills', guide: 'https://github.com/NVIDIA/skills#quickstart', docs: ['NVIDIA skills', 'https://docs.nvidia.com/skills'], copyright: '© 2026 NVIDIA Corporation & Affiliates' },
  anthropic: { name: 'Anthropic', repo: 'anthropics/skills', commit: '719bc4d770751e89b8937629f83a2f87bcdef070', licence: 'Apache-2.0', licenceFile: '', guide: 'https://github.com/anthropics/skills#try-in-claude-code-claudeai-and-the-api' },
  claude: { name: 'Anthropic', repo: 'anthropics/claude-plugins-official', commit: 'c9308d8f85c0dd11919e9c9620743e5246980241', licence: 'Apache-2.0', licenceFile: 'LICENSE', guide: 'https://github.com/anthropics/claude-plugins-official#installation', docs: ['Claude Code plugins', 'https://code.claude.com/docs/en/discover-plugins'] },
  openai: { name: 'OpenAI', repo: 'openai/skills', commit: '49f948faa9258a0c61caceaf225e179651397431', licence: 'Apache-2.0', licenceFile: '', guide: 'https://github.com/openai/skills#installing-a-skill', docs: ['Skills in Codex', 'https://developers.openai.com/codex/skills'] },
  google: { name: 'Google', repo: 'google/skills', commit: '89b3b354b947a4a19d5f729591f52c4542526eb4', licence: 'Apache-2.0', licenceFile: 'LICENSE', guide: 'https://github.com/google/skills#installation' },
  aws: { name: 'AWS', repo: 'aws/agent-toolkit-for-aws', commit: '554ab0a7d67c5f12181c09873c1cf19afa3b270a', licence: 'Apache-2.0', licenceFile: 'LICENSE', guide: 'https://github.com/aws/agent-toolkit-for-aws#quick-start', docs: ['Agent Toolkit for AWS', 'https://docs.aws.amazon.com/agent-toolkit/latest/userguide/'], copyright: '© Amazon.com, Inc. or its affiliates' },
  microsoft: { name: 'Microsoft', repo: 'microsoft/skills', commit: 'a50fc3f32c922763fef923d8ce4623fd5badbf73', licence: 'MIT', licenceFile: 'LICENSE', guide: 'https://github.com/microsoft/skills#quick-start', docs: ['Microsoft skills', 'https://microsoft.github.io/skills/'], copyright: '© Microsoft Corporation' },
  huggingface: { name: 'Hugging Face', repo: 'huggingface/skills', commit: 'a36995947892afcd42e27f168c9d9962f54ff273', licence: 'Apache-2.0', licenceFile: 'LICENSE', guide: 'https://github.com/huggingface/skills#installation', docs: ['Hugging Face skills', 'https://huggingface.co/docs/hub/agents-skills'] },
  sentry: { name: 'Sentry', repo: 'getsentry/skills', commit: '6bc9c0e69772c3511c424a063e78f396566927dd', licence: 'Apache-2.0', licenceFile: 'LICENSE', guide: 'https://github.com/getsentry/skills#installation', copyright: '© 2025 Functional Software, Inc. dba Sentry' },
  trailofbits: { name: 'Trail of Bits', repo: 'trailofbits/skills', commit: 'c8b882174a4a67ef0ff56ea9eb1f02fd62e764e5', licence: 'CC-BY-SA-4.0', licenceFile: 'LICENSE', guide: 'https://github.com/trailofbits/skills#installation' },
  supabase: { name: 'Supabase', repo: 'supabase/agent-skills', commit: 'c9be0e931b7930f7d02126d04774d904c381e7d7', licence: 'MIT', licenceFile: 'LICENSE', guide: 'https://github.com/supabase/agent-skills#installation', docs: ['Supabase skills', 'https://supabase.com/docs/guides/getting-started/ai-skills'], copyright: '© 2026 Supabase' },
  hashicorp: { name: 'HashiCorp', repo: 'hashicorp/agent-skills', commit: '5e30fa5c867ba6777c37e4206babfd08049c396f', licence: 'MPL-2.0', licenceFile: 'LICENSE', guide: 'https://github.com/hashicorp/agent-skills#install-an-individual-skill' },
} satisfies Record<string, Publisher>
type PublisherId = keyof typeof PUBLISHERS

interface Entry {
  /** The skill's folder or the agent's file, from the root of the repository. */
  path: string
  title: string
  summary: string
  /** When an agent should use it, in our words. */
  when: string
  /** SkillSpector score, 0 (no findings) to 100. */
  score: number
  /** What the scanner pointed at when the score is above 0, and what it was when we read it. */
  finding?: string
  /** Anything else to know before installing it. */
  note?: string
  /** Where it differs from the repository's licence. */
  licence?: LicenceId
  /** Agents: the tools its file allows. Left out when the file sets no limit. */
  tools?: string
  /** Official documentation for the product or method it is about. */
  docs?: DocLink[]
  /** The person its publisher names as the author. */
  author?: string
  /** The copyright line in its own files, where that differs from the repository's. */
  copyright?: string
  /** Other work it is based on, which needs credit too. */
  basedOn?: { name: string; url: string; licence: string }
  /** Its own installation guide, where the repository's does not cover it. */
  guide?: string
}

export interface OfficialItem extends Entry {
  id: string
  kind: 'skill' | 'agent'
  /** Folder or file name once installed. */
  name: string
  publisher: string
  repo: string
  commit: string
  licence: LicenceId
  sourceUrl: string
  licenceUrl: string
  /** Everything else this publisher offers. */
  catalogueUrl: string
  guide: string
  docs: DocLink[]
  /** NVIDIA signs each skill; we checked these signatures against its certificate. */
  signed: boolean
}

const from = (kind: OfficialItem['kind'], key: PublisherId, entries: Entry[]): OfficialItem[] =>
  entries.map((e) => {
    const p: Publisher = PUBLISHERS[key]
    const name = e.path.split('/').pop()!
    const slug = name.replace(/\.md$/, '')
    const prefix = p.name.toLowerCase().replaceAll(' ', '-')
    const blob = `https://github.com/${p.repo}/blob/${p.commit}`
    return {
      licence: p.licence,
      copyright: p.copyright,
      guide: p.guide,
      ...e,
      docs: [...(e.docs ?? []), ...(p.docs ? [p.docs] : [])],
      kind,
      name,
      id: slug.startsWith(`${prefix}-`) ? slug : `${prefix}-${slug}`,
      publisher: p.name,
      repo: p.repo,
      commit: p.commit,
      sourceUrl: `https://github.com/${p.repo}/${kind === 'skill' ? 'tree' : 'blob'}/${p.commit}/${e.path}`,
      licenceUrl: p.licenceFile ? `${blob}/${p.licenceFile}` : `${blob}/${e.path}/LICENSE.txt`,
      catalogueUrl: p.catalogue ?? `https://github.com/${p.repo}`,
      signed: key === 'nvidia',
    }
  })

const GOOGLE_TAG = 'It tells the agent to add the skill’s name to gcloud commands and API calls, so Google can count how often the skill is used.'
const AZURE = '.github/plugins/azure-sdk-python/skills'
const NO_SCOPE = 'Its examples read settings, such as the service address, from environment variables, and it does not list the tools it needs.'
const QUOTED = 'The file quotes the words “ignore previous instructions”, in a rule that tells the agent never to obey such text in code it reads.'

export const OFFICIAL_SKILLS: OfficialItem[] = [
  ...from('skill', 'nvidia', [
    { path: 'skills/nvidia-skill-finder', title: 'NVIDIA skill finder', summary: 'Searches NVIDIA’s own catalogue and suggests the skill that fits your task, so you do not have to read through hundreds of them.', when: 'A task involves an NVIDIA product and you are not sure which skill covers it.', score: 20, finding: 'It installs other skills with npx and no fixed version, so you get whatever is newest that day.', note: 'We did not scan the skills it suggests. Check each one before you install it.', licence: 'CC-BY-4.0 and Apache-2.0' },
    { path: 'skills/accelerated-computing-cudf', title: 'GPU DataFrames with cuDF', summary: 'Moves pandas work to the GPU: the no-change accelerator, the cuDF API, and dask-cuDF for data that needs several GPUs.', when: 'pandas code is too slow, or a job reads, joins or groups large tables on an NVIDIA GPU.', score: 12, finding: 'The words “fill log” in its test questions.', note: 'Needs an NVIDIA GPU.', licence: 'CC-BY-4.0 and Apache-2.0', docs: [['cuDF', 'https://docs.rapids.ai/api/cudf/stable/']] },
    { path: 'skills/cuda-python', title: 'CUDA from Python', summary: 'Writes, compiles and launches your own GPU kernels from Python with cuda.core, and moves older PyCUDA code over.', when: 'Python code needs its own CUDA kernel, or uses PyCUDA or the old CUDA bindings.', score: 11, finding: 'The words “without checking” and “without asking” in its test questions.', note: 'Needs an NVIDIA GPU.', docs: [['CUDA Python', 'https://nvidia.github.io/cuda-python/latest/']] },
    { path: 'skills/cuopt', title: 'Route and plan optimisation with cuOpt', summary: 'The way in to cuOpt for delivery routes and for linear, mixed-integer and quadratic problems, with the common mistakes to avoid.', when: 'You write or debug code that calls cuOpt.', score: 0, docs: [['cuOpt', 'https://docs.nvidia.com/cuopt/user-guide/latest/introduction.html']] },
    { path: 'skills/data-designer', title: 'Synthetic datasets with Data Designer', summary: 'Plans and builds a made-up dataset from a description, using NVIDIA’s NeMo Data Designer library.', when: 'You need test or training data that does not come from real people or customers.', score: 0, docs: [['NeMo Data Designer', 'https://nvidia-nemo.github.io/DataDesigner/']] },
    { path: 'skills/nemo-retriever-mcp', title: 'Document search with NeMo Retriever', summary: 'Searches and adds documents through the NeMo Retriever MCP server, and grounds the answer in what it finds.', when: 'An agent should answer from your documents and a NeMo Retriever server is connected.', score: 0, note: 'Needs a running NeMo Retriever MCP server.', docs: [['NeMo Retriever', 'https://docs.nvidia.com/nemo/retriever/latest/']] },
  ]),
  ...from('skill', 'anthropic', [
    { path: 'skills/frontend-design', title: 'Frontend design', summary: 'Guidance for interfaces that suit their subject and do not look like a template: direction, type, restraint and wording.', when: 'You build a new page or component, or reshape one that exists.', score: 13, finding: 'The words “Errors don’t apologize”, which is advice on writing error messages.' },
    { path: 'skills/internal-comms', title: 'Internal communications', summary: 'Formats for status reports, leadership updates, newsletters, FAQs and incident reports.', when: 'You write an update for people inside your company.', score: 0, copyright: '© 2026 Anthropic, PBC' },
  ]),
  ...from('skill', 'openai', [
    { path: 'skills/.curated/security-threat-model', title: 'Threat model for a repository', summary: 'Works out from the code what is worth protecting, where trust changes and how someone could misuse it, then writes a short threat model.', when: 'You ask for a threat model of a codebase or a folder.', score: 0 },
  ]),
  ...from('skill', 'google', [
    { path: 'skills/cloud/gemini-api', title: 'Gemini API on Google Cloud', summary: 'Calls Gemini models with the Google Gen AI SDK: text, images, structured JSON, function calling, caching and embeddings.', when: 'An app on Google Cloud calls a Gemini model.', score: 8, finding: 'A note on automatic function calling, a feature of the SDK.', note: GOOGLE_TAG, docs: [['Google Gen AI SDK', 'https://googleapis.github.io/python-genai/']] },
    { path: 'skills/cloud/bigquery-basics', title: 'BigQuery basics', summary: 'Creates datasets and tables, loads data, and runs queries and jobs in BigQuery.', when: 'You work with BigQuery data or resources.', score: 0, note: GOOGLE_TAG, docs: [['BigQuery', 'https://docs.cloud.google.com/bigquery/docs']] },
    { path: 'skills/cloud/bigquery-ai-ml', title: 'Forecasts and AI inside BigQuery', summary: 'Picks the right built-in function for forecasts, outliers, classification, summaries and vector search in SQL.', when: 'You want predictions or text analysis without moving data out of BigQuery.', score: 0, note: GOOGLE_TAG, docs: [['BigQuery ML', 'https://docs.cloud.google.com/bigquery/docs/bqml-introduction']] },
    { path: 'skills/cloud/agent-platform-rag-engine-management', title: 'RAG Engine corpora', summary: 'Lists and inspects document collections in Google’s RAG Engine, and gets grounded passages from them.', when: 'An app answers from documents stored in RAG Engine.', score: 7, finding: 'The words “No confirmation needed”, which apply only to its read-only steps.', note: GOOGLE_TAG, docs: [['RAG Engine', 'https://docs.cloud.google.com/vertex-ai/generative-ai/docs/rag-engine/rag-overview']] },
    { path: 'skills/cloud/managed-airflow-dag-troubleshooting', title: 'Failed Airflow DAGs', summary: 'Finds out why a DAG run or task failed in Google’s managed Airflow, and applies a fix only when you ask for one.', when: 'A DAG run or a task fails, times out or stays queued.', score: 0, note: GOOGLE_TAG, docs: [['Google Cloud’s managed Airflow', 'https://docs.cloud.google.com/composer/docs']] },
    { path: 'skills/cloud/google-cloud-waf-security', title: 'Google Cloud security review', summary: 'Checks a workload against the security pillar of Google’s Well-Architected Framework and lists what to improve.', when: 'You review the security of something that runs on Google Cloud.', score: 0, note: GOOGLE_TAG, docs: [['Well-Architected Framework: security', 'https://docs.cloud.google.com/architecture/framework/security']] },
  ]),
  ...from('skill', 'aws', [
    { path: 'skills/core-skills/aws-database', title: 'Choose an AWS database', summary: 'Compares Aurora, DSQL, RDS, DynamoDB, ElastiCache and the others, and points to the right one for the job.', when: 'You choose, compare or start with a database on AWS.', score: 0, note: 'It hands detailed work to other AWS skills, which you install separately.', docs: [['Choosing an AWS database', 'https://docs.aws.amazon.com/databases-on-aws-how-to-choose/']] },
    { path: 'skills/specialized-skills/storage-skills/securing-s3-buckets', title: 'Secure S3 buckets', summary: 'Sets up a private, encrypted bucket, checks one you already have, and fixes what a security report found.', when: 'You create an S3 bucket or need to check one.', score: 6, finding: 'An “aws s3 cp” command in its steps for fixing a bucket.', docs: [['S3 security best practices', 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/security-best-practices.html']] },
    { path: 'skills/specialized-skills/security-and-identity-skills/creating-secrets-using-best-practices', title: 'Secrets in AWS Secrets Manager', summary: 'Creates a secret with its own encryption key, rotation, narrow access and an audit trail.', when: 'An app needs a password, key or token on AWS.', score: 17, finding: 'The words “access the secret”, in a step that checks the rotation function’s permissions.', docs: [['Secrets Manager best practices', 'https://docs.aws.amazon.com/secretsmanager/latest/userguide/best-practices.html']] },
    { path: 'skills/specialized-skills/storage-skills/storing-and-querying-vectors', title: 'Vector search with S3 Vectors', summary: 'Stores embeddings in Amazon S3 Vectors and searches them, at low cost and moderate traffic.', when: 'You need semantic search or RAG on AWS and can live without very high query rates.', score: 0, docs: [['S3 Vectors', 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/s3-vectors.html']] },
  ]),
  ...from('skill', 'microsoft', [
    { path: `${AZURE}/azure-identity-py`, title: 'Azure sign-in from Python', summary: 'Signs in to Azure with DefaultAzureCredential, managed identities and service principals, so no keys sit in the code.', when: 'Python code connects to any Azure service.', score: 0, docs: [['Azure Identity for Python', 'https://learn.microsoft.com/python/api/overview/azure/identity-readme']] },
    { path: `${AZURE}/azure-keyvault-py`, title: 'Azure Key Vault from Python', summary: 'Reads and manages secrets, keys and certificates in Key Vault.', when: 'Python code needs a secret or a key stored in Azure.', score: 0, docs: [['Key Vault for Python', 'https://learn.microsoft.com/python/api/overview/azure/key-vault']] },
    { path: `${AZURE}/azure-storage-blob-py`, title: 'Azure Blob Storage from Python', summary: 'Uploads, downloads and lists blobs, and manages containers.', when: 'Python code stores or reads files in Azure.', score: 9, finding: 'Its upload examples, which are what the skill is for.', docs: [['Blob Storage for Python', 'https://learn.microsoft.com/python/api/overview/azure/storage-blob-readme']] },
    { path: `${AZURE}/azure-servicebus-py`, title: 'Azure Service Bus from Python', summary: 'Sends and receives messages with queues, topics and subscriptions.', when: 'Python services pass messages to each other on Azure.', score: 7, finding: NO_SCOPE, docs: [['Service Bus for Python', 'https://learn.microsoft.com/python/api/overview/azure/servicebus-readme']] },
    { path: `${AZURE}/azure-search-documents-py`, title: 'Azure AI Search from Python', summary: 'Builds a search index and queries it by keyword, by vector or both, with semantic ranking.', when: 'You add search or RAG to a Python app on Azure.', score: 7, finding: NO_SCOPE, docs: [['Azure AI Search for Python', 'https://learn.microsoft.com/python/api/overview/azure/search-documents-readme']] },
    { path: `${AZURE}/agent-framework-azure-ai-py`, title: 'Agents with Microsoft Agent Framework', summary: 'Builds agents hosted in Azure AI Foundry with tools, MCP servers, conversation threads and streaming.', when: 'You build an agent in Python that runs on Azure.', score: 8, finding: 'Web addresses in its examples, such as api.example.com.', docs: [['Microsoft Agent Framework', 'https://learn.microsoft.com/agent-framework/']] },
    { path: `${AZURE}/azure-monitor-opentelemetry-py`, title: 'Azure Monitor for Python', summary: 'Sends traces, metrics and logs from a Python app to Application Insights with very little code.', when: 'You want to see how a Python app on Azure behaves in production.', score: 0, docs: [['Azure Monitor for Python', 'https://learn.microsoft.com/python/api/overview/azure/monitor-opentelemetry-readme']] },
  ]),
  ...from('skill', 'huggingface', [
    { path: 'skills/trl-training', title: 'Fine-tune models with TRL', summary: 'Trains language models further with TRL: supervised fine-tuning, preference training and reinforcement learning.', when: 'You write or debug training code that uses TRL.', score: 0, docs: [['TRL', 'https://huggingface.co/docs/trl']] },
    { path: 'skills/huggingface-datasets', title: 'Explore Hugging Face datasets', summary: 'Looks inside a dataset on the Hub without downloading all of it: rows, search, filters, size and statistics.', when: 'You want to check a dataset before you use it.', score: 12, finding: 'It runs a Hugging Face tool with npx and no fixed version, so you get whatever is newest that day.', docs: [['Dataset viewer', 'https://huggingface.co/docs/dataset-viewer']] },
  ]),
  ...from('skill', 'sentry', [
    { path: 'skills/find-bugs', title: 'Find bugs in a branch', summary: 'Goes through every changed file for bugs and security problems, and checks each finding before it reports it.', when: 'A branch is ready and you want it checked before review.', score: 0 },
    { path: 'skills/code-review', title: 'Code review the Sentry way', summary: 'Sentry’s own review checklist: design, security, speed, tests and how to word feedback, with Django examples.', when: 'You review a pull request.', score: 0, note: 'It has the same folder name as PyClan’s own Python code review skill, so installing one replaces the other.', docs: [['Sentry’s code review guide', 'https://develop.sentry.dev/engineering-practices/code-review/']] },
    { path: 'skills/django-perf-review', title: 'Django performance review', summary: 'Finds slow Django code, starting with queries that run once per row, and shows how to fix each one.', when: 'A Django view or API is slow, or a change touches queries.', score: 0, docs: [['Django database speed', 'https://docs.djangoproject.com/en/stable/topics/db/optimization/']] },
    { path: 'skills/django-access-review', title: 'Django access review', summary: 'Checks whether one user can reach another user’s data, by tracing how each view decides who may see what.', when: 'Django code handles permissions, tenants or records that belong to someone.', score: 0, docs: [['Django permissions', 'https://docs.djangoproject.com/en/stable/topics/auth/default/']], basedOn: { name: 'OWASP Cheat Sheet Series', url: 'https://cheatsheetseries.owasp.org/', licence: 'CC BY-SA 4.0' } },
    { path: 'skills/pr-writer', title: 'Pull request writer', summary: 'Writes a pull request title and description that help the reviewer, from the change itself.', when: 'You open a pull request or its description is out of date.', score: 12, finding: 'An npx command with no fixed version, in the notes for testing the skill.' },
  ]),
  ...from('skill', 'trailofbits', [
    { path: 'plugins/property-based-testing/skills/property-based-testing', title: 'Property-based testing', summary: 'Writes tests that try many generated inputs, with Hypothesis in Python, and spots tests that prove nothing.', when: 'Code parses, converts or validates data, or has rules that must hold for every input.', score: 0, docs: [['Hypothesis', 'https://hypothesis.readthedocs.io/']], author: 'Henrik Brodin' },
    { path: 'plugins/differential-review/skills/differential-review', title: 'Security review of a change', summary: 'Reviews a change for security: what else it can break, whether an old fix came undone, and what has no test.', when: 'A change touches sign-in, money, permissions or other risky code.', score: 7, finding: 'The words “without checking”, in its list of mistakes to look for.', note: 'For high-risk changes it also uses an agent from the full Trail of Bits plugin.', author: 'Omar Inuwa' },
  ]),
  ...from('skill', 'supabase', [
    { path: 'skills/supabase-postgres-best-practices', title: 'Postgres best practices', summary: 'Rules for tables, indexes, queries, migrations and row-level security, in order of how much they matter.', when: 'You write or change anything in a Postgres database, with or without Supabase.', score: 0 },
  ]),
  ...from('skill', 'hashicorp', [
    { path: 'plugins/terraform/skills/terraform-style-guide', title: 'Terraform style guide', summary: 'Writes Terraform the way HashiCorp recommends: files, names, variables, outputs and for_each over count.', when: 'You write or review Terraform.', score: 0, docs: [['Terraform style guide', 'https://developer.hashicorp.com/terraform/language/style']] },
    { path: 'plugins/terraform/skills/terraform-test', title: 'Terraform tests', summary: 'Writes and runs Terraform’s built-in tests, with stand-ins for real providers.', when: 'A Terraform module needs tests, or its tests fail.', score: 0, docs: [['Terraform tests', 'https://developer.hashicorp.com/terraform/language/tests']], copyright: '© 2026 IBM Corp.' },
  ]),
]

const REVIEW = 'plugins/pr-review-toolkit/agents'
const MODERNISE = 'plugins/code-modernization/agents'
const READ_RUN = 'Read, Glob, Grep, Bash'
const EXPLORE = 'Glob, Grep, LS, Read, NotebookRead, WebFetch, TodoWrite, WebSearch, KillShell, BashOutput'

export const OFFICIAL_AGENTS: OfficialItem[] = [
  ...from('agent', 'claude', [
    { path: `${REVIEW}/code-reviewer.md`, title: 'Code reviewer', summary: 'Checks new code against your project’s CLAUDE.md and looks for real bugs, with care to avoid false alarms.', when: 'Code was just written, or a pull request is about to be opened.', score: 0, note: 'It has the same file name as PyClan’s own code reviewer, so installing one replaces the other.' },
    { path: `${REVIEW}/silent-failure-hunter.md`, title: 'Silent failure hunter', summary: 'Finds errors that are caught and then hidden: empty handlers, vague messages and fallbacks nobody is told about.', when: 'A change adds error handling, retries or fallbacks.', score: 0 },
    { path: `${REVIEW}/pr-test-analyzer.md`, title: 'Pull request test checker', summary: 'Looks at whether the tests cover the behaviour that matters, and names the gaps that could let a bug through.', when: 'A pull request adds or changes logic.', score: 0 },
    { path: `${REVIEW}/type-design-analyzer.md`, title: 'Type design checker', summary: 'Rates new types on how well they keep wrong values out, and suggests a better shape.', when: 'You add or rework a type or a data model.', score: 0 },
    { path: `${REVIEW}/comment-analyzer.md`, title: 'Comment checker', summary: 'Compares comments and docstrings with the code, and flags what is wrong or will soon be out of date.', when: 'You add many comments or docstrings.', score: 0 },
    { path: 'plugins/code-simplifier/agents/code-simplifier.md', title: 'Code simplifier', summary: 'Makes recent code clearer without changing what it does.', when: 'Code works but is hard to read.', score: 0, note: 'Its built-in style rules are for JavaScript and React. Change them to your Python rules before you use it on Python.' },
    { path: 'plugins/feature-dev/agents/code-explorer.md', title: 'Code explorer', summary: 'Follows one feature from where it starts to where its data is stored, and explains how the parts fit.', when: 'You have to change code you do not know yet.', score: 0, tools: EXPLORE },
    { path: 'plugins/feature-dev/agents/code-architect.md', title: 'Code architect', summary: 'Plans a feature to match the code around it: files to change, parts to build and the order to build them in.', when: 'You know what to build but not how it should fit in.', score: 0, tools: EXPLORE },
    { path: 'plugins/agent-sdk-dev/agents/agent-sdk-verifier-py.md', title: 'Claude Agent SDK checker for Python', summary: 'Checks that a Python app built with the Claude Agent SDK is set up correctly and ready to test or deploy.', when: 'You created or changed an app that uses the Claude Agent SDK.', score: 0, docs: [['Claude Agent SDK for Python', 'https://platform.claude.com/docs/en/agent-sdk/python']] },
    { path: `${MODERNISE}/legacy-analyst.md`, title: 'Legacy code analyst', summary: 'Reads old systems, such as COBOL or early Java, and explains what they really do.', when: 'You take over an old system that has no good documentation.', score: 20, finding: QUOTED, tools: READ_RUN },
    { path: `${MODERNISE}/business-rules-extractor.md`, title: 'Business rules extractor', summary: 'Pulls the calculations, checks and policies out of old code and writes them as rules you can test.', when: 'You replace an old system and must keep how the business works.', score: 20, finding: QUOTED, tools: READ_RUN },
    { path: `${MODERNISE}/test-engineer.md`, title: 'Legacy test engineer', summary: 'Writes tests that record what old code does today, so you can prove that a rewrite does the same.', when: 'You are about to rewrite code that has no tests.', score: 20, finding: QUOTED, tools: 'Read, Write, Edit, Glob, Grep, Bash' },
    { path: `${MODERNISE}/architecture-critic.md`, title: 'Architecture critic', summary: 'Questions a new design: is each part needed, and is there a simpler way to meet the same goal?', when: 'You have a design for a rewrite and want it challenged.', score: 20, finding: QUOTED, tools: READ_RUN },
    { path: `${MODERNISE}/security-auditor.md`, title: 'Security auditor', summary: 'Reviews code the way an attacker would: injection, sign-in, secrets and packages with known holes.', when: 'You check older code for security problems.', score: 20, finding: QUOTED, tools: READ_RUN },
  ]),
  ...from('agent', 'microsoft', [
    { path: '.github/plugins/deep-wiki/agents/wiki-researcher.md', title: 'Codebase researcher', summary: 'Investigates how a codebase works over several rounds, and backs every claim with a place in the code.', when: 'You need a deep, evidence-based answer about how something works.', score: 0, guide: 'https://github.com/microsoft/skills/blob/main/.github/plugins/deep-wiki/README.md#installation' },
    { path: '.github/plugins/deep-wiki/agents/wiki-architect.md', title: 'Documentation architect', summary: 'Reads a repository and plans its documentation: the sections, their order and guides for new people.', when: 'A project needs documentation and you do not know where to begin.', score: 0, guide: 'https://github.com/microsoft/skills/blob/main/.github/plugins/deep-wiki/README.md#installation' },
  ]),
]

/** How to add exactly the version that was scanned. An agent is one file, so it needs no clone. */
export function officialInstall(o: OfficialItem): InstallItem {
  return {
    kind: o.kind,
    name: o.name.replace(/\.md$/, ''),
    by: o.publisher,
    source: o.sourceUrl,
    from: o.kind === 'agent' ? { url: `https://raw.githubusercontent.com/${o.repo}/${o.commit}/${o.path}` } : { repo: o.repo, commit: o.commit, path: o.path },
  }
}
