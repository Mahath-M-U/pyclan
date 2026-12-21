import type { Answers } from './chooser'

/**
 * Worked scenarios: a situation, the design we would start with, why, and
 * what we ruled out. They are teaching examples, not reference architectures.
 */
export interface Scenario {
  id: string
  area: 'Finance' | 'IT and operations' | 'Sales and service' | 'Engineering' | 'Legal and compliance'
  title: string
  situation: string
  design: string[]
  why: string
  ruledOut: { option: string; why: string }[]
  risks: string[]
  /** Topic ids to read next. */
  topics: string[]
  /** Opens the method chooser with these answers. */
  preset: Answers
  /** Needs sign-off beyond the engineering team. */
  review?: string
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'policy-assistant',
    area: 'Finance',
    title: 'Travel and expense policy assistant',
    situation: 'Employees ask the same questions about a 40-page travel and expense policy all day. The policy changes once or twice a year.',
    design: ['Put the whole policy first in the prompt, in a fixed order, marked for caching.', 'Add the question after the cached part.', 'Ask the model to quote the section number it relied on.', 'Rebuild the cache when the policy is updated.'],
    why: 'The policy fits easily in the context window, rarely changes and is read by every question, which is the case CAG was proposed for.',
    ruledOut: [
      { option: 'RAG', why: 'A vector index adds a retrieval step that can miss the right clause, for no gain on a document this small.' },
      { option: 'Fine-tuning', why: 'Policy facts would be frozen in the model and go stale at the next update.' },
    ],
    risks: ['Answers that sound certain about edge cases. Tell the model to say when the policy does not cover a case and point to the finance team.'],
    topics: ['cag', 'prompt-caching', 'evaluation'],
    preset: { size: 'small', change: 'rarely', reuse: true, cite: true, perUser: false, act: false, tabular: false, style: false },
  },
  {
    id: 'invoice-extraction',
    area: 'Finance',
    title: 'Supplier invoice extraction and matching',
    situation: 'Accounts payable receives PDF invoices by email. Each must be read, matched to a purchase order and goods receipt, and posted or sent for review.',
    design: ['Extract fields into a fixed JSON schema (prompt chaining step 1).', 'Check in code that line totals, tax and the grand total add up.', 'Look up the purchase order and goods receipt through a read-only tool.', 'Compare quantities and prices against tolerance rules in code.', 'Post matched invoices only after a person approves; send mismatches to a review queue with the reason.'],
    why: 'The steps are always the same, so a workflow with checks between steps is more reliable and easier to audit than a free agent.',
    ruledOut: [
      { option: 'A fully autonomous agent', why: 'Posting to the ledger is a financial write; it needs approval and an audit trail, not a model’s own judgement.' },
      { option: 'RAG', why: 'The task is extraction and matching against live records, not answering questions from documents.' },
    ],
    risks: ['Changed bank details in an invoice. Never update payee details from a document; flag them as possible fraud.', 'Instructions hidden in a PDF. Treat document text as data.'],
    topics: ['prompt-chaining', 'tool-calling', 'guardrails'],
    preset: { size: 'small', change: 'live', reuse: false, cite: false, perUser: false, act: true, tabular: true, style: false },
    review: 'Posting rules and approval limits need sign-off from finance and internal audit.',
  },
  {
    id: 'service-desk-triage',
    area: 'IT and operations',
    title: 'IT service desk triage',
    situation: 'Thousands of tickets a week arrive by email and chat. Many are password resets; some are outages that must reach the on-call engineer quickly.',
    design: ['Classify each ticket with a small, fast model into a fixed list of categories and an urgency.', 'Route: self-service links for resets, the right queue for the rest, a page to on-call for outages.', 'Send anything the classifier is unsure about to a person.', 'Review a sample of classifications every week.'],
    why: 'Routing keeps each path simple, and a small model is fast and cheap enough for every ticket.',
    ruledOut: [{ option: 'One large agent for every ticket', why: 'Slow and costly for simple tickets, and harder to test than a classifier with fixed outputs.' }],
    risks: ['A missed outage. Use keyword rules as a backstop for words like “down” or “outage”.'],
    topics: ['routing', 'evaluation', 'observability'],
    preset: { size: 'small', change: 'live', reuse: false, cite: false, perUser: false, act: true, tabular: false, style: false },
  },
  {
    id: 'product-support',
    area: 'Sales and service',
    title: 'Product support over thousands of manuals',
    situation: 'Customers and field engineers ask about thousands of product manuals and service bulletins, updated weekly. Some bulletins are internal only.',
    design: ['Chunk manuals by heading and table, with product, version and audience stored per chunk.', 'Use hybrid search: keywords for part numbers, vectors for meaning.', 'Filter by audience before retrieval, so customers never see internal bulletins.', 'Re-rank the top results and answer with citations to manual and section.', 'Re-index only changed documents each week.'],
    why: 'The knowledge is far larger than any context window, changes weekly and has access rules, which is where RAG fits best.',
    ruledOut: [{ option: 'CAG', why: 'The manuals do not fit in one prompt, and one cache cannot respect per-audience access.' }],
    risks: ['Leaking internal bulletins through retrieval. Enforce the filter in the query, not in the prompt.'],
    topics: ['rag', 'embeddings', 'security-risks'],
    preset: { size: 'large', change: 'daily', reuse: true, cite: true, perUser: true, act: false, tabular: false, style: false },
  },
  {
    id: 'order-status',
    area: 'Sales and service',
    title: 'Order status for customers',
    situation: 'Customers ask where their order is. The answer lives in the ERP and changes during the day.',
    design: ['Give the model one read-only tool that fetches order status by order number.', 'Check that the order belongs to the signed-in customer in code, before calling the ERP.', 'Answer from the tool result only; offer a person when the status is “on hold”.'],
    why: 'The data is live and structured, so it should be read from its system at question time.',
    ruledOut: [{ option: 'RAG over exported order data', why: 'An export is out of date within hours, and search is the wrong way to look up one record by ID.' }],
    risks: ['One customer asking about another’s order. Authorise in code, never by asking the model.'],
    topics: ['tool-calling', 'mcp', 'guardrails'],
    preset: { size: 'small', change: 'live', reuse: false, cite: false, perUser: true, act: false, tabular: true, style: false },
  },
  {
    id: 'code-review',
    area: 'Engineering',
    title: 'Automated first-pass code review',
    situation: 'A team wants every pull request checked for bugs, security issues and style before a person reviews it.',
    design: ['Run three reviews in parallel: correctness, security, style.', 'Give each the diff, the changed files and the team’s written conventions.', 'Have an evaluator drop findings that do not point to a specific line with a reason.', 'Post findings as comments; a person still approves the merge.'],
    why: 'The checks are independent, so parallel calls are faster, and the evaluator cuts noisy comments that make people ignore the bot.',
    ruledOut: [{ option: 'Letting the bot approve and merge', why: 'Merging is an action that affects everyone; the bot advises, a person decides.' }],
    risks: ['Instructions hidden in code comments or the pull request text. Treat them as data.'],
    topics: ['parallelization', 'evaluator-optimizer', 'security-risks'],
    preset: { size: 'small', change: 'daily', reuse: false, cite: true, perUser: false, act: false, tabular: false, style: false },
  },
  {
    id: 'research-assistant',
    area: 'Engineering',
    title: 'Technical research assistant',
    situation: 'An architect asks open questions such as “which message queue fits our order events?” that need several sources compared.',
    design: ['An orchestrator splits the question into sub-questions after reading it.', 'Workers search and read sources in parallel, each with a complete brief.', 'The orchestrator combines findings, keeping each claim with its source and date.', 'The architect reviews the result; nothing is decided automatically.'],
    why: 'The sub-tasks cannot be known in advance, which is the case the orchestrator-workers pattern is for.',
    ruledOut: [{ option: 'A single long prompt', why: 'The sources do not exist yet; they must be found first.' }],
    risks: ['Out-of-date or unsourced claims. Require a source and date on every claim and drop claims without one.', 'Cost growing with each worker. Set a budget per run.'],
    topics: ['orchestrator-workers', 'observability', 'evaluation'],
    preset: { size: 'large', change: 'daily', reuse: false, cite: true, perUser: false, act: false, tabular: false, style: false },
  },
  {
    id: 'contract-review',
    area: 'Legal and compliance',
    title: 'Contract clause checker',
    situation: 'The legal team wants supplier contracts checked against the company’s standard clause library before a lawyer reviews them.',
    design: ['Send the contract (long context) with the relevant standard clauses retrieved from the library (RAG).', 'Ask for a table: clause, standard wording, contract wording, difference, section reference.', 'Mark anything uncertain for the lawyer rather than guessing.', 'Keep the contract inside the company’s approved AI platform.'],
    why: 'The contract is one document that fits in the window; the clause library is large and is searched for the parts that matter.',
    ruledOut: [{ option: 'Fine-tuning on past contracts', why: 'Contracts are confidential and the clause library changes; retrieval keeps sources visible and current.' }],
    risks: ['Confidential data sent to an unapproved service.', 'Treating the output as legal advice.'],
    topics: ['long-context', 'rag', 'guardrails'],
    preset: { size: 'large', change: 'rarely', reuse: false, cite: true, perUser: true, act: false, tabular: false, style: false },
    review: 'Needs the legal team’s approval of the process and the company’s approval of the AI platform; a lawyer reviews every result.',
  },
]
