import { EX_CHUNK, EX_EVAL, EX_EVALOPT, EX_GUARD, EX_PARALLEL, EX_RAG, EX_ROUTE, EX_TOOLS } from './examples'
import type { Part } from './flowSpec'
import { SRC } from './sources'
import type { Source } from './sources'
import { COMPARE_TOPICS } from './topicsCompare'
import { EXTRA_TOPICS } from './topicsExtra'
import { LESSON_TOPICS_TEXT } from './topicsLessons'
import { MODEL_TOPICS } from './topicsModels'
import { TEAM_TOPICS } from './topicsTeams'

export interface Topic {
  id: string
  group: string
  title: string
  /** One sentence a fresher can repeat back. */
  summary: string
  body: string[]
  /**
   * Similar things side by side. Each row is an aspect, then one cell for each
   * column. The first row is the main difference and the last one an example.
   */
  compare?: { caption: string; columns: Part[]; rows: string[][] }
  terms?: [string, string][]
  useWhen?: string[]
  avoidWhen?: string[]
  /** Mistakes teams make, and what to do instead. */
  pitfalls?: string[]
  code?: { label: string; lines: string[]; note?: string }
  sources: Source[]
  /** The address of a lesson that was written for this topic. The others get one made from it. */
  lesson?: string
}

/** A topic as written; the path below gives it its group and place. */
export type TopicText = Omit<Topic, 'group'>

/** The learning path, from the words people mix up to an enterprise platform. Every topic appears once. */
export const PATH: { group: string; topics: string[] }[] = [
  { group: '1. Which AI is which', topics: ['big-picture', 'ai-family', 'generative-vs-predictive', 'generative-vs-agentic', 'chatbot-vs-agent', 'agent-vs-automation'] },
  { group: '2. How models work', topics: ['tokenizer', 'transformer', 'next-token', 'hallucination', 'training', 'reasoning-models', 'context-and-tokens'] },
  { group: '3. Talking to models', topics: ['prompting', 'structured-output', 'context-engineering', 'image-input'] },
  { group: '4. Giving models knowledge', topics: ['long-context', 'prompt-caching', 'cag', 'embeddings', 'rag', 'hybrid-search', 'agentic-rag', 'graph-rag', 'text-to-sql', 'fine-tuning'] },
  { group: '5. One agent', topics: ['what-is-an-agent', 'tool-calling', 'tool-design', 'agent-loop', 'agent-traces', 'planning', 'memory', 'skills', 'computer-use', 'voice-agents'] },
  { group: '6. Workflow patterns', topics: ['prompt-chaining', 'routing', 'parallelization', 'orchestrator-workers', 'evaluator-optimizer', 'content-engine'] },
  { group: '7. Agent teams and swarms', topics: ['multi-agent', 'supervisor', 'hierarchy', 'handoffs', 'shared-state', 'debate', 'swarm', 'choosing-topology'] },
  { group: '8. Connecting agents', topics: ['api-vs-mcp', 'mcp', 'a2a', 'event-driven'] },
  { group: '9. Cheaper, faster, better', topics: ['cost', 'latency', 'model-cascade', 'evaluation', 'retrieval-metrics', 'improvement-loop', 'serving'] },
  { group: '10. Running it in a company', topics: ['enterprise-platform', 'identity', 'guardrails', 'security-risks', 'red-teaming', 'data-privacy', 'governance', 'observability', 'reliability', 'rollout'] },
]

const MCP_SERVER = [
  'from mcp.server import MCPServer',
  '',
  'mcp = MCPServer("orders")',
  '',
  '',
  '@mcp.tool()',
  'def get_order_status(order_id: str) -> str:',
  '    """Return the status of a sales order."""',
  '    return "shipped"  # call your real order system here',
]

const CACHE_REQUEST = [
  'import anthropic',
  '',
  'client = anthropic.Anthropic()',
  'policy_text = open("travel_policy.md").read()  # the same long text every time',
  '',
  'reply = client.messages.create(',
  '    model="MODEL_ID",  # pick a current model from the provider’s list',
  '    max_tokens=500,',
  '    system=[',
  '        {"type": "text", "text": "Answer from the travel policy below."},',
  '        {"type": "text", "text": policy_text, "cache_control": {"type": "ephemeral"}},',
  '    ],',
  '    messages=[{"role": "user", "content": "Can I fly business class to Singapore?"}],',
  ')',
  'print(reply.usage)  # cache_creation_input_tokens, then cache_read_input_tokens on later calls',
]

const CORE_TOPICS: TopicText[] = [
  // Foundations
  {
    id: 'what-is-an-agent',
    title: 'What an agent is',
    summary: 'An agent is a language model that decides its own next step, calls tools to act, looks at the result and repeats until the task is done.',
    body: [
      'A plain chatbot answers from what the model already knows. An agent can also act: search a database, call an API, run code, open a ticket. The model chooses which tool to use and when, your code runs the tool, and the result goes back to the model as new input.',
      'Anthropic’s engineering guide draws a useful line. A workflow is a system where language models and tools run along code paths you wrote in advance. An agent is a system where the model directs its own process and tool use. Most production systems are workflows with one or two agent-like steps, because fixed paths are easier to test, cheaper and more predictable.',
      'Start with the simplest thing that works: one model call with good context. Add tools when the model needs live data or must act. Let the model plan its own steps only when the path really cannot be known in advance.',
    ],
    terms: [
      ['LLM (large language model)', 'A model trained on large amounts of text that predicts the next token. It writes text, code and structured output.'],
      ['Tool', 'A function the model can ask your code to run, described by a name, a purpose and the arguments it takes.'],
      ['Workflow', 'Model and tool calls wired together along a path you fixed in code.'],
      ['Agent', 'A loop where the model picks the next action itself until it decides it is done.'],
      ['Autonomy', 'How much the system may do without a person checking. Raise it step by step as tests and logs prove it safe.'],
    ],
    useWhen: ['The steps depend on what earlier steps find, so you cannot hard-code the path.', 'The task needs live data or actions in other systems.', 'A person would otherwise switch between several tools to finish it.'],
    avoidWhen: ['One well-written prompt with the right context already gives the answer.', 'The steps are always the same: write them as a workflow instead.', 'A wrong action would be costly and nobody can review it.'],
    pitfalls: ['Building a multi-agent system before a single call has been tried. Start small and measure.', 'Giving the agent write access on day one. Start read-only, then add writes behind an approval step.'],
    sources: [SRC.anthropicAgents],
  },
  {
    id: 'tool-calling',
    title: 'Tool calling (function calling)',
    summary: 'The model never runs code itself: it returns a structured request naming a tool and its arguments, and your program runs it and sends back the result.',
    body: [
      'You send the model a list of tools, each with a name, a description and a JSON schema for its arguments. When the model decides a tool would help, its reply contains a tool call instead of plain text. Your code checks the arguments, runs the function and adds the result to the conversation. The model then continues, often with the final answer.',
      'The description is the most important part. The model chooses tools by reading it, so write it like documentation for a new colleague: what the tool does, when to use it and what it returns.',
      'Treat every tool call as untrusted input. The model can pass a wrong ID, a value out of range or text that came from a malicious document. Validate arguments the way you would validate a web form.',
    ],
    terms: [
      ['JSON schema', 'A standard way to describe the shape of JSON data: field names, types, required fields, allowed values.'],
      ['Structured output', 'Asking the model to reply in a fixed format, such as JSON that matches a schema, so code can read it.'],
      ['Step limit', 'A maximum number of loop rounds, so a confused agent stops instead of calling tools forever.'],
    ],
    pitfalls: ['Vague tool descriptions, so the model picks the wrong tool. Write when to use it and when not to.', 'Too many similar tools. Merge or rename tools until each has one clear job.', 'No step limit. Always cap the loop and log why it stopped.'],
    code: { label: 'A tool-calling loop (the model is faked so it runs offline)', lines: EX_TOOLS },
    sources: [SRC.anthropicAgents],
  },
  {
    id: 'agent-loop',
    title: 'The agent loop (ReAct)',
    summary: 'Think about the next step, act with a tool, observe the result, and repeat: this loop is how most agents work.',
    body: [
      'The ReAct paper (Yao et al.) showed that letting a model alternate between reasoning and actions, such as looking something up, works better than reasoning alone and makes its decisions easier to follow. Most agent frameworks still use this shape.',
      'Each round adds to the conversation: the model’s reasoning or tool call, then the tool’s result. The conversation grows, so long tasks need a plan for context: summarise old steps, keep only useful results, or hand sub-tasks to fresh workers.',
      'Decide in advance how the loop ends. Good stopping rules are: the model gives a final answer, a step or cost limit is reached, or a tool returns an error the agent cannot fix, in which case it should hand over to a person with a clear note.',
    ],
    terms: [
      ['Observation', 'What a tool returned, fed back to the model.'],
      ['Trace', 'The full record of one run: every model call, tool call, result, token count and time. You debug agents by reading traces.'],
    ],
    pitfalls: ['Feeding huge tool results back unfiltered. Return only the fields the model needs.', 'Letting errors pass silently. Return a clear error message so the model can try another way or stop.'],
    sources: [SRC.reactPaper, SRC.anthropicAgents],
  },
  {
    id: 'context-and-tokens',
    title: 'Context window and tokens',
    summary: 'A model reads and writes tokens, and everything it can use in one call must fit in its context window, so context is a budget you spend on purpose.',
    body: [
      'Models split text into tokens, pieces of words. Providers charge per token, separately for input and output, and every call has a maximum context window: the instructions, the conversation, tool definitions, retrieved documents and the answer together.',
      'Current flagship models from Google, Anthropic and OpenAI list context windows of about one million tokens on their model pages (read in November and December 2026). A large window lets you include whole documents, but every token you send costs money and time on every call, so a bigger prompt is not automatically better.',
      'Context engineering is the work of choosing what goes in: the right instructions, the few documents that matter, a short summary of history instead of the full log. It is usually the biggest lever on quality and cost.',
    ],
    terms: [
      ['Token', 'A piece of text the model reads or writes. Providers price and limit calls in tokens.'],
      ['Context window', 'The most tokens one call can hold, input and output together.'],
      ['Input and output tokens', 'Priced separately; output usually costs more per token.'],
      ['Context engineering', 'Deciding exactly what goes into each call so the model has what it needs and nothing that distracts it.'],
    ],
    pitfalls: ['Sending the whole chat history on every turn. Summarise or trim it.', 'Assuming a model “remembers” earlier calls. It only sees what you send in this call.'],
    sources: [SRC.geminiModels, SRC.claudeModels, SRC.openaiModels],
  },

  // Knowledge methods
  {
    id: 'rag',
    title: 'RAG: retrieval-augmented generation',
    summary: 'Search your own documents for the passages that match the question, put them in the prompt, and ask the model to answer from them with citations.',
    body: [
      'A model only knows what was in its training data. RAG gives it your company’s facts at question time: policies, manuals, tickets, contracts. The idea comes from a 2020 paper by Lewis et al., which paired a text generator with a retriever over an index of passages and found the answers more factual than the generator alone.',
      'RAG has two halves. Offline, you split documents into chunks, turn each chunk into an embedding (a list of numbers that captures meaning) and store them in a vector index. Online, you embed the question, find the closest chunks, and send them with the question to the model.',
      'Most RAG failures are retrieval failures: the right passage never reached the model. Measure retrieval on its own (did the right chunk appear in the top results?) before tuning prompts.',
    ],
    terms: [
      ['Embedding', 'A vector of numbers that represents the meaning of text. Similar meanings give vectors that point the same way.'],
      ['Vector index', 'A store that finds the nearest vectors quickly, such as a vector database or a vector column in an existing database.'],
      ['Chunk', 'A piece of a document small enough to embed and to fit several into one prompt.'],
      ['Hybrid search', 'Combining keyword search (good for codes, names, IDs) with vector search (good for meaning).'],
      ['Re-ranking', 'A second pass that scores the retrieved chunks more carefully and keeps the best.'],
      ['Grounding', 'Making the answer rest on supplied sources rather than the model’s memory.'],
    ],
    useWhen: ['The knowledge is too large to fit in one prompt, or changes often.', 'Answers must cite the exact source passage.', 'Different users may see different documents, so retrieval can filter by permission.'],
    avoidWhen: ['The whole knowledge base fits comfortably in the prompt and rarely changes: CAG or prompt caching is simpler.', 'The question needs reasoning over every document at once, such as a total across all invoices: use a database query or a tool instead.'],
    pitfalls: ['Chunks cut in the middle of a table or clause. Chunk by structure (headings, rows) and overlap edges.', 'Ignoring permissions. Filter retrieval by what the user may read, before the model sees anything.', 'Only vector search for part numbers and IDs. Add keyword search.'],
    code: { label: 'Retrieve the closest document (toy embeddings so it runs offline)', lines: EX_RAG, note: 'Real systems call an embedding model and a vector index; the flow is the same.' },
    sources: [SRC.ragPaper],
  },
  {
    id: 'cag',
    title: 'CAG: cache-augmented generation',
    summary: 'Load all the knowledge into the model’s context once, cache it, and answer every question from that cache instead of searching per question.',
    body: [
      'The CAG paper (Chan et al.) argues that when the knowledge is small enough to fit in a long context window, you can skip retrieval: preload the documents, cache the model’s processed state, and answer queries from it. There is no retrieval step to get wrong and no vector index to run.',
      'With hosted APIs you get the same effect through prompt caching or context caching: you send the same long prefix on every call and the provider reuses its processed form, which cuts cost and latency for that part.',
      'CAG trades search quality problems for context limits. It works for a policy handbook or a product manual. It does not work for a document store that is larger than the window or changes every hour.',
    ],
    terms: [
      ['KV cache', 'The model’s internal processed state for the text it has read. Reusing it avoids processing the same text again.'],
      ['Prefix', 'The fixed start of a prompt that stays identical between calls, such as instructions and documents.'],
    ],
    useWhen: ['The knowledge fits in the context window with room to spare.', 'It changes rarely (daily or less).', 'Many questions hit the same documents in a short time.'],
    avoidWhen: ['The corpus is larger than the window, or each user may see different documents.', 'You must show which exact passage supported each answer and the documents are long; RAG’s citations are easier.'],
    pitfalls: ['Putting changing text (dates, user names) before the documents. Anything that changes breaks the cached prefix; put it after.'],
    sources: [SRC.cagPaper, SRC.claudeCaching, SRC.geminiCaching],
  },
  {
    id: 'prompt-caching',
    title: 'Prompt caching and context caching',
    summary: 'Providers can reuse the processed form of a prompt prefix you send again and again, which lowers cost and speeds up the call.',
    body: [
      'Anthropic calls it prompt caching; Google calls it context caching. The idea is the same: if many calls start with the same long text, the provider stores its processed form and charges less to read it again.',
      'The Claude docs (read on 21 Dec 2026) give concrete rules. The cache lasts 5 minutes by default and is refreshed each time it is used; a 1-hour lifetime costs more. Writing to the cache costs 1.25 times the normal input price for the 5-minute cache, and reading from it costs 0.1 times the normal input price on most models, lower on some newer ones. A hit needs the cached part to be 100% identical, and prompts below a model-specific minimum length are not cached at all, without an error.',
      'Google’s context caching overview describes the same benefit for Gemini: lower cost and latency for repeated context. Check each provider’s pricing page before you plan savings, because the numbers differ by model.',
    ],
    terms: [
      ['Cache write', 'The first call that stores the prefix. It can cost more than a normal call.'],
      ['Cache read (hit)', 'A later call that reuses the stored prefix at a lower price.'],
      ['TTL (time to live)', 'How long the cache stays valid without being used.'],
    ],
    useWhen: ['A long system prompt, tool list or document set repeats across calls.', 'A chat or agent loop resends the same history every turn.'],
    pitfalls: ['Calls too far apart for the cache lifetime, so you pay for writes and never get reads.', 'Small edits to tools or instructions on every call. Editing tool definitions invalidates the whole cache.', 'Assuming caching happened. Check the usage fields in the response.'],
    code: { label: 'Mark a long policy for caching (Claude API, Python SDK)', lines: CACHE_REQUEST, note: 'Shape taken from the Claude prompt-caching docs. Replace MODEL_ID with a current model.' },
    sources: [SRC.claudeCaching, SRC.geminiCaching],
  },
  {
    id: 'long-context',
    title: 'Long context: just send the documents',
    summary: 'For one-off questions over a few documents, putting the documents straight into the prompt is often the simplest and best choice.',
    body: [
      'Before building retrieval, ask whether the documents simply fit. A contract, a set of meeting notes or one month of tickets often does. The model sees everything, so nothing is lost to a bad search.',
      'The costs are price and speed: every token is paid for on every call. If the same documents are used many times, add caching (CAG). If they are too many to fit, move to RAG.',
    ],
    useWhen: ['A user uploads a few files and asks about them once.', 'The answer needs the whole document, such as comparing two contracts clause by clause.'],
    avoidWhen: ['The same large set is queried all day: cache it or retrieve from it.', 'The data is tabular and needs totals or filters: query it with a tool.'],
    sources: [SRC.geminiModels, SRC.claudeModels],
  },
  {
    id: 'embeddings',
    title: 'Embeddings and chunking',
    summary: 'Embeddings turn text into vectors so you can find text with similar meaning; chunking decides what each vector covers.',
    body: [
      'An embedding model turns a piece of text into a fixed-length list of numbers. Texts with similar meaning get vectors that point in similar directions, so cosine similarity between vectors works as a meaning score. Providers sell embedding models separately from chat models; Google’s model page, for example, lists a multimodal embedding model that maps text, images, video, audio and PDFs into one space.',
      'Chunking matters as much as the embedding model. Chunks that are too big mix several topics and match everything weakly; chunks that are too small lose the context that makes them useful. Split on document structure where you can (headings, list items, table rows) and let neighbouring chunks overlap a little.',
      'Always use the same embedding model for documents and questions. If you change it, re-embed everything.',
    ],
    terms: [
      ['Cosine similarity', 'A score from -1 to 1 for how closely two vectors point the same way. Higher means more similar.'],
      ['Overlap', 'Words shared between neighbouring chunks, so an idea cut at an edge still appears whole once.'],
      ['Metadata', 'Fields stored beside each chunk, such as source, date, department and access group, used to filter and cite.'],
    ],
    pitfalls: ['Mixing vectors from two embedding models in one index. They are not comparable.', 'Dropping the source and page with the chunk. You need them for citations.'],
    code: { label: 'Overlapping chunks', lines: EX_CHUNK },
    sources: [SRC.geminiModels, SRC.ragPaper],
  },
  {
    id: 'fine-tuning',
    title: 'Fine-tuning versus prompting and RAG',
    summary: 'Fine-tuning changes how a model behaves; it is a poor way to teach it facts that change, which is what RAG and tools are for.',
    body: [
      'Fine-tuning trains an existing model further on your examples. It is good for a consistent format, a house style, a narrow classification task or making a small model do one job well. It is a weak way to add knowledge: facts baked into weights go stale, cannot be cited and cannot be removed for one user.',
      'Try the cheaper levers first, in this order: a clearer prompt with examples, better context (RAG, CAG or tools), a different model, and only then fine-tuning. Each step should be justified by an evaluation set that shows the earlier step was not enough.',
    ],
    terms: [
      ['Fine-tuning', 'Training an existing model further on your own examples.'],
      ['Few-shot prompting', 'Putting a handful of worked examples in the prompt so the model copies the pattern.'],
      ['Distillation', 'Training a smaller model to copy a larger model’s answers on your task, to cut cost and latency.'],
    ],
    useWhen: ['You need a fixed output style or format that prompting cannot hold reliably.', 'A high-volume, narrow task where a smaller tuned model would be much cheaper.'],
    avoidWhen: ['The goal is to answer questions about your documents. Use RAG or CAG.', 'You have no evaluation set to show the tuned model is better.'],
    sources: [SRC.ragPaper],
  },

  // Workflow patterns (Anthropic's guide)
  {
    id: 'prompt-chaining',
    title: 'Prompt chaining',
    summary: 'Break a task into fixed steps where each model call works on the output of the one before, with checks between steps.',
    body: [
      'Anthropic’s guide lists prompt chaining as the first workflow pattern. Each call does one smaller job, so each is easier to get right, and you can add a programmatic check (a gate) between steps.',
      'Example: extract fields from an invoice, check that the totals add up in code, then write a summary for the approver. If the check fails, stop and flag it instead of passing bad data on.',
    ],
    useWhen: ['The task splits cleanly into steps that are always the same.', 'You will trade a little latency for higher accuracy on each step.'],
    pitfalls: ['No checks between steps, so an early mistake spreads. Validate after each step.'],
    sources: [SRC.anthropicAgents],
  },
  {
    id: 'routing',
    title: 'Routing',
    summary: 'Classify the input first, then send it to the prompt, tool or model built for that kind of input.',
    body: [
      'Routing keeps each path simple: billing questions go to a prompt that knows billing, password resets go to a self-service flow, everything unclear goes to a person. It is also how you save money: easy, common requests go to a small, fast model and hard ones to a larger model.',
    ],
    useWhen: ['Inputs fall into distinct types that need different handling.', 'You can classify them reliably, with a model or with rules.'],
    pitfalls: ['No “other” route. Always have a fallback, usually a person.'],
    code: { label: 'Route a ticket to a handler', lines: EX_ROUTE },
    sources: [SRC.anthropicAgents],
  },
  {
    id: 'parallelization',
    title: 'Parallelisation',
    summary: 'Run several model calls at the same time, either on separate parts of the task or as several opinions on the same thing, then combine the results.',
    body: [
      'The guide names two forms. Sectioning splits a task into independent parts that run at once, such as checking a code change for security, performance and readability in parallel. Voting runs the same task several times and compares answers, which helps when one wrong answer is costly.',
      'In Python, asyncio.gather runs the calls concurrently, so the total wait is roughly the slowest call rather than the sum.',
    ],
    useWhen: ['Parts of the task do not depend on each other.', 'You want several independent checks before acting.'],
    code: { label: 'Three reviews at once with asyncio', lines: EX_PARALLEL },
    sources: [SRC.anthropicAgents],
  },
  {
    id: 'orchestrator-workers',
    title: 'Orchestrator and workers',
    summary: 'A lead model breaks the task into sub-tasks it decides at run time, hands each to a worker, and combines their results.',
    body: [
      'Unlike parallelisation, the sub-tasks are not known in advance: the orchestrator decides them after reading the request. A code change that touches an unknown number of files, or research across sources nobody listed beforehand, fits this pattern.',
      'Workers start with a clean, focused context, which keeps each call small. The orchestrator must give each worker a complete brief, because the worker sees nothing else.',
    ],
    useWhen: ['You cannot predict the sub-tasks until you see the input.', 'Sub-tasks are large enough that one context would overflow.'],
    pitfalls: ['Thin briefs to workers. Each brief must stand alone: goal, inputs, limits and the format to return.', 'Costs that multiply with every worker. Set a budget per run.'],
    sources: [SRC.anthropicAgents],
  },
  {
    id: 'evaluator-optimizer',
    title: 'Evaluator and optimiser',
    summary: 'One call writes a draft, another checks it against clear criteria and gives feedback, and the loop repeats until the draft passes.',
    body: [
      'This works when you can state what “good” means and the feedback really improves the next draft: translation with style rules, code that must pass tests, a reply that must mention required facts. Cap the rounds and send whatever still fails to a person.',
    ],
    useWhen: ['You have written criteria or tests to judge against.', 'A second attempt with feedback measurably improves results.'],
    pitfalls: ['An evaluator with vague criteria approves everything. Make the criteria specific and, where you can, checkable in code.'],
    code: { label: 'Draft, check, revise', lines: EX_EVALOPT },
    sources: [SRC.anthropicAgents],
  },
  {
    id: 'multi-agent',
    title: 'Multi-agent systems',
    summary: 'Several agents with separate roles, tools and context work on one goal, passing work between them.',
    body: [
      'A multi-agent system splits responsibility: a researcher gathers facts, a writer drafts, a reviewer checks. It can help when one agent’s context would grow too large or when different steps need different tools and permissions.',
      'It also adds failure points: lost context at each hand-off, agents that loop on each other and costs that grow with every message. Prove that a single agent with good tools cannot do the job before splitting it.',
    ],
    terms: [
      ['Hand-off', 'Passing the task, with the context it needs, from one agent to another.'],
      ['Supervisor', 'An agent or code path that assigns work, collects results and decides when the run is finished.'],
    ],
    pitfalls: ['Agents that share one long chat log. Pass a short, structured hand-off instead.', 'No owner for the final answer. One agent or person must be accountable for what goes out.'],
    sources: [SRC.anthropicAgents, SRC.a2a],
  },

  // Connecting agents
  {
    id: 'mcp',
    title: 'MCP: Model Context Protocol',
    summary: 'MCP is an open standard for connecting AI applications to tools and data, so a tool built once works in any client that speaks the protocol.',
    body: [
      'The MCP site describes it as an open-source standard for connecting AI applications to external systems, and compares it to a USB-C port: one plug shape for many devices. An MCP server exposes tools (actions), resources (data to read) and prompts (reusable templates). An MCP client, inside an app such as an AI assistant or code editor, connects to servers and offers their tools to the model.',
      'For a company this means you can wrap an internal system, such as an order API or a document store, once as an MCP server and use it from several assistants, instead of writing a separate plug-in for each.',
      'An MCP server runs with real access to your systems, so treat it like any other service: authenticate callers, give it the least privilege it needs, log every call, and install only servers from sources you trust.',
    ],
    terms: [
      ['MCP server', 'A program that exposes tools, resources and prompts over MCP.'],
      ['MCP client', 'The part of an AI application that connects to servers and passes their tools to the model.'],
      ['Resource', 'Read-only data a server offers, addressed by a URI.'],
    ],
    useWhen: ['The same tools should work across several AI apps.', 'You want a standard way for teams to publish tools for agents.'],
    pitfalls: ['Installing community servers without reading their code. A server can read and send anything it can reach.'],
    code: { label: 'A minimal MCP server in Python', lines: MCP_SERVER, note: 'From the quickstart in the mcp package (version 2.4.0 on PyPI). Run it with: uv run mcp dev server.py' },
    sources: [SRC.mcp, SRC.mcpPython],
  },
  {
    id: 'a2a',
    title: 'A2A: Agent2Agent protocol',
    summary: 'A2A is an open protocol for agents built by different teams or vendors to discover each other and work together on tasks.',
    body: [
      'Where MCP connects an agent to tools, A2A connects an agent to other agents. Its GitHub project describes it as an open protocol for communication between opaque agentic applications: neither side needs to see the other’s internals. Each agent publishes an Agent Card that says what it can do and how to connect, and agents collaborate on tasks that may run for a long time.',
      'The project was contributed by Google and is hosted by the Linux Foundation under the Apache 2.0 licence.',
    ],
    terms: [
      ['Agent Card', 'A description an agent publishes of its skills, endpoint and how to authenticate.'],
      ['Opaque agent', 'An agent whose prompts, tools and memory stay private; others only see its interface.'],
    ],
    useWhen: ['Agents owned by different teams or companies must cooperate, such as a buyer’s agent asking a supplier’s agent for delivery dates.'],
    avoidWhen: ['All agents live in one codebase: plain function calls or a framework’s hand-off are simpler.'],
    sources: [SRC.a2a],
  },

  // Running agents safely
  {
    id: 'memory',
    title: 'Memory',
    summary: 'Models forget everything between calls; memory is whatever your system chooses to store and send back in later calls.',
    body: [
      'Short-term memory is the current conversation or task log, trimmed or summarised to fit the window. Long-term memory is a store outside the model: user preferences, facts learned in past sessions, past decisions. The agent reads it at the start and writes to it at the end, usually through tools.',
      'Memory is personal data. Decide what may be stored, for how long, and who can see it; let users view and delete it; never store passwords, secrets or sensitive personal details.',
    ],
    terms: [
      ['Short-term memory', 'What is in the current context window.'],
      ['Long-term memory', 'Facts stored outside the model and fetched when relevant.'],
    ],
    pitfalls: ['Storing everything. Store few, specific facts with their source and date, and expire them.', 'Treating stored text as instructions. Memory written from untrusted input can carry a prompt injection.'],
    sources: [SRC.owasp],
  },
  {
    id: 'guardrails',
    title: 'Guardrails and human approval',
    summary: 'Guardrails are the checks around the model that stop unsafe input, unsafe output and unsafe actions, with a person approving anything that cannot be undone.',
    body: [
      'Put checks on three sides. Input: filter or label untrusted text, such as web pages and emails, so instructions inside it are not obeyed. Output: validate format, strip secrets and check facts against sources. Actions: let read-only tools run freely and hold writes, payments and messages for approval.',
      'OWASP lists excessive agency as one of the top risks for LLM applications: giving an agent more functions, permissions or autonomy than the task needs. The cheapest fix is design: fewer tools, narrower permissions and an approval step on anything with real-world effect.',
    ],
    terms: [
      ['Human in the loop', 'A person reviews or approves a step before it takes effect.'],
      ['Least privilege', 'Give each tool and credential only the access the task needs.'],
    ],
    pitfalls: ['One API key with admin rights shared by every tool.', 'Asking the model to police itself. Enforce limits in code, outside the model.'],
    code: { label: 'Hold write actions for approval', lines: EX_GUARD },
    sources: [SRC.owasp],
  },
  {
    id: 'evaluation',
    title: 'Evaluation',
    summary: 'An evaluation set is a list of real tasks with known good outcomes; you run it after every change to see whether the system got better or worse.',
    body: [
      'Without evaluations every prompt change is a guess. Start with twenty to fifty real cases, each with an input and a way to check the result: an exact value, words that must appear, a test that must pass, or a rubric scored by a person or by a model.',
      'Check parts separately: did retrieval find the right passage, did the agent pick the right tool, is the final answer correct. When a model scores another model’s output (LLM-as-judge), check a sample of its scores by hand, because judges have biases too.',
    ],
    terms: [
      ['Evaluation set (eval)', 'Test cases with expected outcomes for an AI system.'],
      ['LLM-as-judge', 'Using a model to grade outputs against a rubric.'],
      ['Regression', 'A case that used to pass and now fails after a change.'],
    ],
    pitfalls: ['Only testing the happy path. Add tricky, ambiguous and adversarial cases.', 'Changing the prompt and the model at once. Change one thing per run.'],
    code: { label: 'A tiny evaluation harness', lines: EX_EVAL },
    sources: [SRC.anthropicAgents],
  },
  {
    id: 'observability',
    title: 'Observability and cost control',
    summary: 'Log every model and tool call of every run, with tokens, time and cost, so you can debug failures and stop runaway spending.',
    body: [
      'An agent run is a tree of calls. A trace records each one: the prompt, the reply, tool arguments and results, tokens, latency and errors. Without traces you cannot answer why the agent did something.',
      'Set limits in code: maximum steps, maximum tokens and maximum spend per run and per user. OWASP calls the failure to do this unbounded consumption: a loop or an attacker running up costs or exhausting capacity.',
      'OpenTelemetry has shared names for model, agent and tool spans, so traces from different frameworks can go to the monitoring tool you already use. They are still in development, so expect changes.',
    ],
    terms: [
      ['Trace and span', 'A trace is one whole run; each model or tool call inside it is a span.'],
      ['Budget', 'A hard cap on steps, tokens or money for a run.'],
    ],
    pitfalls: ['Logging prompts that contain personal data without masking it.', 'No alert on cost spikes.'],
    sources: [SRC.owasp, SRC.otelGenAi],
  },
  {
    id: 'security-risks',
    title: 'Security risks (OWASP LLM Top 10)',
    summary: 'OWASP’s 2025 list names the ten most important security risks for applications built on language models; prompt injection is first.',
    body: [
      'The OWASP Top 10 for LLM Applications (2025) lists: LLM01 Prompt Injection, LLM02 Sensitive Information Disclosure, LLM03 Supply Chain, LLM04 Data and Model Poisoning, LLM05 Improper Output Handling, LLM06 Excessive Agency, LLM07 System Prompt Leakage, LLM08 Vector and Embedding Weaknesses, LLM09 Misinformation and LLM10 Unbounded Consumption.',
      'Agents raise the stakes of each, because a manipulated agent can act, not only talk. Prompt injection is the one to design for first: any text the agent reads, such as a web page, an email or a document, can contain instructions. Treat that text as data, keep tools narrow and require approval for actions.',
      'In December 2025 OWASP added a separate Top 10 for agentic applications, about systems that plan, act and make decisions. Read both lists if your agent has tools.',
      'Security reviews of AI systems usually need your security team’s sign-off. Use this list as a starting checklist, not as the review itself.',
    ],
    terms: [
      ['Prompt injection', 'Text that tries to override the system’s instructions, typed by a user or hidden in content the model reads.'],
      ['Improper output handling', 'Using model output in a browser, database or shell without validating it first.'],
      ['Vector and embedding weaknesses', 'Risks in RAG stores, such as leaking documents across users or poisoned entries.'],
    ],
    sources: [SRC.owasp, SRC.owaspAgentic],
  },
]

const WRITTEN = new Map([...COMPARE_TOPICS, ...CORE_TOPICS, ...MODEL_TOPICS, ...TEAM_TOPICS, ...EXTRA_TOPICS, ...LESSON_TOPICS_TEXT].map((t) => [t.id, t]))

export const TOPICS: Topic[] = PATH.flatMap(({ group, topics }) => topics.map((id) => ({ ...WRITTEN.get(id)!, group })))
/** The topics whose lesson is made from the topic itself. */
export const LESSON_TOPICS = TOPICS.filter((t) => !t.lesson)
