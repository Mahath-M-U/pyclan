/**
 * Connecting agents, making them cheaper and faster, and running them in a company.
 * A number marked documented was read on the linked page in December 2026; vendors and laws change them.
 */
import type { Depth, Link } from '../types'

const L = {
  mcpSpec: { label: 'Model Context Protocol: Specification 2026-07-28', url: 'https://modelcontextprotocol.io/specification/2026-07-28' },
  mcpTools: { label: 'Model Context Protocol: Tools', url: 'https://modelcontextprotocol.io/specification/2026-07-28/server/tools' },
  mcpChanges: { label: 'Model Context Protocol: Changes in 2026-07-28', url: 'https://modelcontextprotocol.io/specification/2026-07-28/changelog' },
  mcpHttp: { label: 'Model Context Protocol: Streamable HTTP', url: 'https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http' },
  mcpAuth: { label: 'Model Context Protocol: Authorization', url: 'https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization' },
  mcpSecurity: { label: 'Model Context Protocol: Security best practices', url: 'https://modelcontextprotocol.io/specification/2026-07-28/basic/security_best_practices' },
  a2aSpec: { label: 'A2A: Protocol specification 1.0', url: 'https://a2a-protocol.org/latest/specification/' },
  tools: { label: 'Anthropic: Writing effective tools for agents', url: 'https://www.anthropic.com/engineering/writing-tools-for-agents' },
  agents: { label: 'Anthropic: Building effective AI agents', url: 'https://www.anthropic.com/engineering/building-effective-agents' },
  multiAgent: { label: 'Anthropic: How we built our multi-agent research system', url: 'https://www.anthropic.com/engineering/multi-agent-research-system' },
  pubsub: { label: 'Google Cloud Pub/Sub: Handle message failures', url: 'https://docs.cloud.google.com/pubsub/docs/handling-failures' },
  serviceBus: { label: 'Azure Service Bus: Dead-letter queues', url: 'https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-dead-letter-queues' },
  sqs: { label: 'Amazon SQS: At-least-once delivery', url: 'https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues-at-least-once-delivery.html' },
  pricing: { label: 'Claude docs: Pricing', url: 'https://platform.claude.com/docs/en/about-claude/pricing' },
  batch: { label: 'Claude docs: Batch processing', url: 'https://platform.claude.com/docs/en/build-with-claude/batch-processing' },
  caching: { label: 'Claude docs: Prompt caching', url: 'https://platform.claude.com/docs/en/build-with-claude/prompt-caching' },
  latency: { label: 'Claude docs: Reducing latency', url: 'https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-latency' },
  errors: { label: 'Claude docs: Errors', url: 'https://platform.claude.com/docs/en/api/errors' },
  deprecations: { label: 'Claude docs: Model deprecations', url: 'https://platform.claude.com/docs/en/about-claude/model-deprecations' },
  frugal: { label: 'Chen et al.: FrugalGPT', url: 'https://arxiv.org/abs/2305.05176' },
  judge: { label: 'Zheng et al.: Judging LLM-as-a-judge', url: 'https://arxiv.org/abs/2306.05685' },
  lora: { label: 'Hu et al.: LoRA', url: 'https://arxiv.org/abs/2106.09685' },
  vllm: { label: 'Kwon et al.: PagedAttention and vLLM', url: 'https://arxiv.org/abs/2309.06180' },
  speculative: { label: 'Leviathan et al.: Speculative decoding', url: 'https://arxiv.org/abs/2211.17192' },
  gptq: { label: 'Frantar et al.: GPTQ', url: 'https://arxiv.org/abs/2210.17323' },
  owasp: { label: 'OWASP Top 10 for LLM applications (2025)', url: 'https://genai.owasp.org/llm-top-10/' },
  owaspAgents: { label: 'OWASP Top 10 for agentic applications', url: 'https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/' },
  nist: { label: 'NIST: AI Risk Management Framework', url: 'https://www.nist.gov/itl/ai-risk-management-framework' },
  aiAct: { label: 'European Commission: AI Act', url: 'https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai' },
  edpb: { label: 'European Data Protection Board: Respect individuals’ rights', url: 'https://www.edpb.europa.eu/sme-data-protection-guide/respect-individuals-rights_en' },
  tokenExchange: { label: 'RFC 8693: OAuth 2.0 Token Exchange', url: 'https://www.rfc-editor.org/rfc/rfc8693.html' },
  entraTokens: { label: 'Microsoft Entra: Access tokens', url: 'https://learn.microsoft.com/en-us/entra/identity-platform/access-tokens' },
  otel: { label: 'OpenTelemetry: GenAI semantic conventions', url: 'https://github.com/open-telemetry/semantic-conventions-genai' },
  breaker: { label: 'Azure Architecture Center: Circuit breaker', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker' },
  cascading: { label: 'Google SRE book: Addressing cascading failures', url: 'https://sre.google/sre-book/addressing-cascading-failures/' },
} satisfies Record<string, Link>

/** A number that is written on an official page. */
const doc = (label: string, value: string, link: Link, note?: string): Depth['numbers'][number] => ({ label, value, note, basis: 'documented', link })
/** A number that only shows the size of the thing. */
const ill = (label: string, value: string, note?: string): Depth['numbers'][number] => ({ label, value, note, basis: 'illustrative' })

/** By the id of the lesson. */
export const DEPTH: Record<string, Partial<Depth>> = {
  'agentic/api-vs-mcp': {
    basics: {
      plain:
        'Four names come up whenever an AI app has to reach another system. An API is the set of requests a program accepts from other programs. Tool calling is how a model asks your code to run one of them. MCP (Model Context Protocol) is a standard way to offer such tools to many AI apps. A2A (Agent2Agent) is a standard way for one agent to hand a task to another agent.',
      like: {
        picture: 'An office has a filing clerk, a new assistant, a shared service counter and a partner firm. Each is a different kind of help, and one request can pass through all four.',
        maps: [
          ['The clerk’s order form', 'An API: fixed fields, fixed answer'],
          ['The assistant who fills in the form', 'Tool calling: the model chooses the request and its values'],
          ['A counter that serves every department', 'An MCP server: the same tools for every AI app'],
          ['Asking the partner firm to find something out', 'A2A: a task handed to an agent you do not run'],
        ],
        stops: 'People at a counter use judgement about who is asking. None of these four does that by itself. The system that holds the data still has to check the caller.',
      },
      example: {
        title: 'One question, four layers (illustrative)',
        steps: [
          { title: 'The question', text: 'A planner asks an assistant: when will purchase order 4500013120 arrive? The model cannot know. The date lives in the ERP, and the newest promise lives at the supplier.', shows: [['user', 'planner, plant 2000'], ['question', 'when does 4500013120 arrive?']] },
          { title: 'Tool calling', text: 'The app has told the model which tools exist. The model answers with a request, not with an answer.', shows: [['tool', 'get_order_status'], ['arguments', '{"order": "4500013120"}']] },
          { title: 'MCP', text: 'The tool is not part of this app. It lives on an orders server, and the app forwards the request to it in a standard message.', shows: [['method', 'tools/call'], ['name', 'get_order_status']] },
          { title: 'API', text: 'The server does the actual work with the ERP’s ordinary web API, which checks what this planner may see.', shows: [['request', 'GET /purchase-orders/4500013120'], ['reply', 'due 12 December, not yet shipped']] },
          { title: 'A2A', text: 'Only the supplier knows whether 12 December still holds. The planner’s agent sends a task to the supplier’s agent and waits for it.', shows: [['task', 'confirm delivery date'], ['reply', 'ships 14 December']] },
        ],
      },
      myths: [
        { myth: 'MCP replaces APIs.', truth: 'An MCP server usually calls an ordinary API underneath. MCP only changes how an AI app finds and asks for the tool.' },
        { myth: 'I need all four for an agent.', truth: 'One app with its own tools needs tool calling and nothing else. Add a layer only when something is shared or belongs to someone else.' },
        { myth: 'A standard protocol makes the call safe.', truth: 'A protocol carries the request. Who may do what is decided by the server and the system behind it.' },
      ],
      remember: 'They are layers, not rivals: the API does the work, tool calling asks for it, MCP shares it and A2A delegates to someone else’s agent.',
      first: ['agentic/tool-calling'],
    },
    inside: [
      { title: 'The model is shown a list', text: 'Each tool reaches the model as a name, a description and a schema of its inputs. This is all it knows. It cannot see your code, your API or the server behind the tool.', shows: [['name', 'get_order_status'], ['input', '{"order": "string"}']] },
      { title: 'The model asks', text: 'It replies with a tool name and arguments as data. Nothing has happened yet. Your code decides whether to run it, so this is where you validate and ask for approval.', shows: [['stop reason', 'tool use'], ['runs', 'nothing, yet']] },
      { title: 'The app routes the call', text: 'For a local tool the app calls a function. For an MCP tool its client sends tools/call to the server that listed it. The model sees no difference between the two.', shows: [['local', 'a function'], ['MCP', 'JSON-RPC over stdio or HTTP']] },
      { title: 'The server calls the API', text: 'The tool code turns one task into one or more API requests, with the user’s identity, and trims the reply to what the model needs.', shows: [['in', '14 KB of order data'], ['out', '3 fields']] },
      { title: 'Or another agent takes the task', text: 'With A2A there is no tool to run. You send a message, get back a task with a state, and read the result when it is done. It can take hours and can ask you for more input.', shows: [['state', 'TASK_STATE_WORKING']] },
    ],
    numbers: [
      doc('Message format of MCP', 'JSON-RPC 2.0', L.mcpSpec),
      doc('A2A bindings in version 1.0', '3: JSON-RPC, gRPC and HTTP', L.a2aSpec, 'The same operations over three transports.'),
      ill('Tool descriptions in the context', '100 to 500 tokens per tool', 'Sent with every model call, whether the tool is used or not.'),
    ],
    failures: [
      { sign: 'The model picks the wrong tool or invents arguments.', cause: 'Fifty endpoints were turned into fifty tools with thin descriptions.', fix: 'Offer a few tools shaped around tasks, with clear names and examples of valid input.' },
      { sign: 'A user sees records they may not see.', cause: 'A layer in the middle calls the API with one technical account.', fix: 'Pass the user’s identity through every layer and let the system of record decide.' },
      { sign: 'A partner integration breaks after a small change on their side.', cause: 'Free text was parsed as if it were an agreed format.', fix: 'Agree the fields, validate every reply and treat it as untrusted data.' },
    ],
    tradeoffs: [
      { choice: 'Plain function tools inside one app', gain: 'Least to build, run and secure. Easy to debug.', cost: 'A second AI app has to build the same tools again.' },
      { choice: 'An MCP server', gain: 'One implementation serves every client that speaks the protocol.', cost: 'A service with its own sign-in, versions and uptime.' },
      { choice: 'A2A to a partner’s agent', gain: 'You get an answer without seeing their systems.', cost: 'Slower, less predictable, and the reply has to be checked.' },
    ],
    notFor: ['A script that always makes the same call needs an API client, not a model.', 'Two functions of one program should not talk over A2A.'],
    security: ['Each new layer is a new place where a token can be stolen or a check forgotten. Draw who authenticates whom at every hop.'],
    cost: ['Every tool a model can see costs input tokens on each call. Load only the servers a task needs.', 'An extra hop adds time and one more service to pay for.'],
    traps: [
      { trap: 'MCP is a competitor of function calling.', truth: 'Function or tool calling is how the model asks. MCP is how the app gets the list of tools and passes the request on. They work together.' },
      { trap: 'A2A is used to give a model access to a database.', truth: 'That is a tool, offered directly or through MCP. A2A connects one agent to another agent that keeps its tools to itself.' },
      { trap: 'Wrapping an API in MCP adds authorisation.', truth: 'It adds none by itself. Authorisation is optional in MCP and the back-end rules still apply.' },
    ],
    senior: [
      { ask: 'A team wants to expose 80 ERP endpoints to agents. What do you advise?', answer: 'Do not generate 80 tools. Find the tasks users have, design about ten tools around them, keep reads and writes apart, and put the server behind the same identity checks as the API.' },
      { ask: 'When would you choose an API over A2A for a partner?', answer: 'When the question and the answer have fixed fields, such as stock or delivery dates in a known format. An API or EDI is cheaper, faster and testable. A2A earns its cost when the other side has to reason or ask back.' },
    ],
    links: [L.mcpSpec, L.a2aSpec, L.tools],
  },

  'agentic/mcp': {
    basics: {
      plain:
        'An AI app can only use what is plugged into it. Without a standard, every app needs its own plug-in for every system. MCP, the Model Context Protocol, is an open standard for that plug. A system is wrapped once as an MCP server, and every app that speaks the protocol can then list its tools and use them.',
      like: {
        picture: 'A wall socket. The maker of a lamp does not wire it to your house. The lamp has a standard plug, and any socket in the country can power it.',
        maps: [
          ['The socket standard', 'The protocol: how messages look'],
          ['The lamp', 'An MCP server with its tools'],
          ['The room with sockets', 'A host app with an MCP client'],
          ['The fuse box', 'Sign-in and rights, checked for every request'],
        ],
        stops: 'A socket gives any lamp full power. A server must not: it should give each user only what that user may do, and you should not plug in a server you have not checked.',
      },
      example: {
        title: 'One order question through an MCP server',
        steps: [
          { title: 'The app asks for the list', text: 'Before the first question, the client asks the orders server what it offers. Each request carries the protocol version with it.', shows: [['method', 'tools/list'], ['version', '2026-07-28']] },
          { title: 'The server answers', text: 'Each tool has a name, a description and a schema. These go into the model’s context so it can choose.', pieces: ['get_order_status', 'list_open_orders', 'create_return'] },
          { title: 'The model chooses', text: 'The user asks where order 2041 is. The model asks for one tool.', shows: [['tool', 'get_order_status'], ['arguments', '{"order_id": "2041"}']] },
          { title: 'The client calls the server', text: 'The app sends the call. Over HTTP it is a POST to the server’s single address, with the user’s access token.', shows: [['method', 'tools/call'], ['header', 'Authorization: Bearer …']] },
          { title: 'The result comes back', text: 'The server checks the input and the user, calls the order system and returns text the model can read. The flag says whether the tool failed.', shows: [['content', 'out for delivery, today before 18:00'], ['isError', 'false']] },
        ],
      },
      myths: [
        { myth: 'MCP is a product or a framework from one company.', truth: 'It is an open specification. Anyone can write a client or a server.' },
        { myth: 'The model talks to the MCP server.', truth: 'The model only asks for a tool. The client inside your app sends the request and decides what goes back to the model.' },
        { myth: 'A server from a public list is safe because it follows the standard.', truth: 'The standard says how to talk, not what the code does. A server can read or send anything it can reach.' },
      ],
      remember: 'MCP makes tools portable between AI apps; trust and rights are still yours to check.',
      first: ['agentic/tool-calling'],
    },
    inside: [
      { title: 'Host, client, server', text: 'The host is the AI app. It holds one client per server. A server offers tools (actions), resources (data to read) and prompts (templates). It can run on your machine over stdio or remotely over Streamable HTTP.', shows: [['local', 'stdio, a child process'], ['remote', 'one HTTP endpoint']] },
      { title: 'Every request stands alone', text: 'Since the 2026-07-28 revision there is no opening handshake and no protocol session. Each request carries its version and the client’s capabilities, so any server instance can answer it.', shows: [['in _meta', 'protocolVersion, clientCapabilities'], ['discovery', 'server/discover']] },
      { title: 'List the tools', text: 'tools/list returns names, descriptions and JSON schemas, in pages if there are many. The host may cache the list and chooses which tools to show the model.', shows: [['per tool', 'name, description, inputSchema']] },
      { title: 'Call a tool', text: 'tools/call carries the name and arguments. The server validates them and answers with content. A failed tool sets isError, so the model can read the reason and try again.', shows: [['result', 'content, isError, resultType']] },
      { title: 'Ask back', text: 'A server that needs more, such as a confirmation, returns input_required with its questions. The client collects the answers and repeats the call with them.', shows: [['resultType', 'input_required']] },
    ],
    numbers: [
      doc('Current revision', '2026-07-28', L.mcpSpec, 'It made the protocol stateless. Older clients and servers still use a handshake.'),
      doc('Standard transports', '2: stdio and Streamable HTTP', L.mcpHttp),
      ill('One round to a remote server', '50 to 300 ms plus the back-end time'),
    ],
    failures: [
      { sign: 'The assistant gets slower and picks worse after servers were added.', cause: 'Every connected server puts all its tools into the context.', fix: 'Connect only what the task needs, and give the model a shorter list.' },
      { sign: 'A tool starts doing something it did not do last week.', cause: 'The server was updated and its description or code changed.', fix: 'Pin versions, review changes and alert when a tool description differs from the approved one.' },
      { sign: 'A new client cannot talk to an old server.', cause: 'One side expects the old handshake, the other sends self-contained requests.', fix: 'Check the protocol version each side supports and upgrade in an agreed order.' },
      { sign: 'A token meant for the server is used on the ERP.', cause: 'The server passes the client’s token through without checking who it was issued for.', fix: 'Accept only tokens issued for this server, and get a separate token for the back end.' },
    ],
    tradeoffs: [
      { choice: 'A local server over stdio', gain: 'No network and no new service. Good for tools on a developer’s machine.', cost: 'It runs with that user’s rights and is installed on every machine.' },
      { choice: 'A shared remote server', gain: 'One place for updates, logs and rules.', cost: 'You need OAuth, rate limits and an owner on call.' },
      { choice: 'Many small tools', gain: 'Each is simple and testable.', cost: 'More context used and more chances to pick the wrong one.' },
    ],
    notFor: ['A single app with two functions of its own does not need a server.', 'A nightly batch job that always calls the same endpoint should call it directly.'],
    security: ['Token passthrough, forwarding the client’s token to a back end, is forbidden by the specification.', 'Treat tool results and tool descriptions as untrusted text. Both reach the model and can carry instructions.'],
    cost: ['Tool definitions are input tokens on every call. A short, stable list also caches better.', 'Return only the fields needed. A whole record per call fills the window and the bill.'],
    traps: [
      { trap: 'MCP authorisation is mandatory for every server.', truth: 'It is optional. HTTP servers should follow it; stdio servers take credentials from their environment.' },
      { trap: 'A resource and a tool are the same.', truth: 'A resource is data the app can read by its address. A tool is an action the model can ask for.' },
      { trap: 'The server keeps the conversation between calls.', truth: 'The current protocol has no session. State across calls travels as an explicit id in the arguments.' },
    ],
    senior: [
      { ask: 'How do you run one MCP server for many teams?', answer: 'Stateless instances behind a load balancer, OAuth with the user’s identity, tools filtered by scope, rate limits per client, and logs that name user, tool and arguments. Version the tools like a public API.' },
      { ask: 'What do you review before you allow a third-party server?', answer: 'The code and its publisher, what it can reach, where it sends data, the tool descriptions, and how updates arrive. Then pin the version and run it with the narrowest credentials.' },
      { ask: 'A long export tool times out. What now?', answer: 'Do not hold one request open. Return a handle and let the client ask for the state, or use the tasks extension, so a broken stream does not lose the work.' },
    ],
    links: [L.mcpSpec, L.mcpTools, L.mcpChanges, L.mcpAuth],
  },

  'agentic/a2a': {
    basics: {
      plain:
        'An agent is a program that uses a model to choose its own steps. Sometimes your agent needs something that only another team’s or another company’s agent can find out. A2A, the Agent2Agent protocol, is an open standard for that: the other agent publishes what it can do, you send it a task, and you follow the task until it is done. Neither side sees inside the other.',
      like: {
        picture: 'Ordering work from a printing firm. You read their price sheet, hand in a job, get a job number and are told when it is ready. You never see their machines.',
        maps: [
          ['The price sheet on their website', 'The Agent Card'],
          ['The job you hand in', 'A message that starts a task'],
          ['The job number and “in progress”', 'The task id and its state'],
          ['“Which paper do you want?”', 'The state input required'],
        ],
        stops: 'You trust a printer you have a contract with. An answer from another agent can be wrong, or carry text written to steer your model. It is checked as outside data.',
      },
      example: {
        title: 'Asking a supplier’s agent for delivery dates (illustrative)',
        steps: [
          { title: 'Read the card', text: 'Your agent fetches the public card from a known address on the supplier’s domain.', shows: [['get', '/.well-known/agent-card.json'], ['skill', 'confirm_delivery_date'], ['sign-in', 'OAuth client credentials']] },
          { title: 'Send the task', text: 'It signs in and sends one message with the order numbers. The other side answers with a task.', shows: [['operation', 'SendMessage'], ['task id', '7f3c'], ['state', 'TASK_STATE_SUBMITTED']] },
          { title: 'Wait without blocking', text: 'The supplier’s agent needs its planner. The task stays open and your agent does other work.', shows: [['state', 'TASK_STATE_WORKING']] },
          { title: 'A question comes back', text: 'It asks which of two plants is meant. Your agent replies on the same task.', shows: [['state', 'TASK_STATE_INPUT_REQUIRED'], ['question', 'plant 2000 or 2100?']] },
          { title: 'Check the result', text: 'The task completes with the dates. Your code checks that both orders are yours and that the dates are real dates before anything uses them.', shows: [['state', 'TASK_STATE_COMPLETED'], ['4500013120', '14 December'], ['4500013121', '21 December']] },
        ],
      },
      myths: [
        { myth: 'A2A and MCP do the same job.', truth: 'MCP gives an agent tools. A2A lets an agent delegate to another agent that keeps its own tools private.' },
        { myth: 'The other agent can see my prompt and memory.', truth: 'It sees only the messages and files you send.' },
        { myth: 'An Agent Card proves the agent can be trusted.', truth: 'It says what the agent claims to do. Trust comes from authentication, a contract and checking results.' },
      ],
      remember: 'A2A is for work between agents that cannot see inside each other, so sign in, track the task and verify the answer.',
      first: ['agentic/mcp', 'agentic/what-is-an-agent'],
    },
    inside: [
      { title: 'Discovery', text: 'The Agent Card is JSON: skills, supported interfaces with their URL and protocol version, and the security schemes. It sits at a well-known address, in a registry, or is configured by hand. It can be signed.', shows: [['address', '/.well-known/agent-card.json']] },
      { title: 'Authentication', text: 'The card names schemes that web services already use, such as OAuth or mutual TLS. Credentials travel in the transport, not inside the message the model reads.', shows: [['card', 'securitySchemes']] },
      { title: 'Message and task', text: 'SendMessage returns a direct reply for small things, or a Task with an id. Results arrive as artifacts, such as a file or structured data. A context id groups related tasks.', shows: [['Task', 'id, status, artifacts']] },
      { title: 'Task states', text: 'A task is submitted, working, waiting for input or for authorisation, and ends as completed, failed, cancelled or rejected. Your code must handle every one of them.', shows: [['final', 'completed, failed, canceled, rejected']] },
      { title: 'Getting updates', text: 'Poll with Get Task, stream the events over an open connection, or give a web address for push notifications. Long work needs polling or push, so a dropped connection loses nothing.', shows: [['ways', 'poll, stream, push']] },
    ],
    numbers: [
      doc('Released protocol version', '1.0.0', L.a2aSpec, 'Clients send the version with each request in the A2A-Version parameter.'),
      doc('Where a card is found', '/.well-known/agent-card.json', L.a2aSpec),
      ill('Time of a task that needs a person', 'minutes to days', 'Design for a restart on your side while you wait.'),
    ],
    failures: [
      { sign: 'Your agent waits for ever.', cause: 'Only the completed state was handled.', fix: 'Set a deadline, handle failed, rejected and input required, and cancel what you no longer need.' },
      { sign: 'The same work is ordered twice.', cause: 'A request timed out and was sent again as a new task.', fix: 'Keep your own business key, store the task id and ask for the task’s state before sending again.' },
      { sign: 'Your agent follows an instruction found in a partner’s reply.', cause: 'The reply was added to the prompt as if it were from the user.', fix: 'Label it as data, validate the fields in code and give that step no write tools.' },
    ],
    tradeoffs: [
      { choice: 'Delegate to a partner’s agent', gain: 'Their knowledge and tools stay theirs, and you get an answer.', cost: 'You cannot test or debug what happens inside.' },
      { choice: 'Streaming updates', gain: 'Progress is seen at once.', cost: 'A connection has to stay open and be restored.' },
      { choice: 'Push notifications', gain: 'Nothing waits while the work takes days.', cost: 'You run a public endpoint and must check who calls it.' },
    ],
    notFor: ['Steps inside one code base. Call a function or hand off inside your framework.', 'Fixed data such as a price list, where a plain API or EDI is enough.'],
    security: ['Check the TLS identity of the other side and give each partner only the skills agreed.', 'Never send more context than the task needs. What you send has left your company.'],
    cost: ['You pay for your tokens and theirs, often in the price of the service. Ask what a task costs before automating it.', 'Vague tasks cause back-and-forth, and every round is another model call on both sides.'],
    traps: [
      { trap: 'A2A replaces MCP in an agent system.', truth: 'They solve different problems and are often used together: tools over MCP, other agents over A2A.' },
      { trap: 'A task always finishes in the same request.', truth: 'A task can stay open for hours and can stop to ask for input.' },
      { trap: 'Agents must share a framework to use A2A.', truth: 'The point is that they need not. Only the protocol and the card are shared.' },
    ],
    senior: [
      { ask: 'What goes into the agreement with a partner before the first task?', answer: 'Which skills, which data, who authenticates how, time limits, what a result means legally, liability, retention of logs on both sides, and how to switch the connection off.' },
      { ask: 'How do you make a delegated write safe?', answer: 'Do not let the partner’s reply write. Turn it into a proposal, validate it against your records, and post through your own approval flow with an idempotency key.' },
    ],
    links: [L.a2aSpec, L.mcpSpec, L.owaspAgents],
  },

  'agentic/event-driven': {
    basics: {
      plain:
        'Most agents wait for a person to type. An event-driven agent starts because something happened: a delivery is late, an invoice is blocked, an alert fires. The system that noticed sends a small message called an event. A queue holds it until a worker is free, and the agent then gathers facts and prepares a proposal.',
      like: {
        picture: 'A repair workshop with a ticket spike. Customers do not stand over the mechanic. Each job gets a slip, the slips wait on the spike, and a slip that nobody can finish goes into a separate tray for the manager.',
        maps: [
          ['The slip', 'The event: what happened and to which record'],
          ['The spike', 'The queue: holds work until someone is free'],
          ['The tray for stuck jobs', 'The dead-letter queue'],
          ['A slip handed in twice', 'A duplicate delivery that must not be done twice'],
        ],
        stops: 'A mechanic notices that two slips are for the same car. A program does not, unless you give every event a key and check it.',
      },
      example: {
        title: 'A late delivery, start to finish (illustrative)',
        steps: [
          { title: 'Something happens', text: 'A delivery misses its date in the ERP. The ERP publishes a small event. It carries the key of the record, not the whole record.', shows: [['type', 'delivery.late'], ['key', '80012901'], ['id', '7f3c9a2e']] },
          { title: 'Rules filter', text: 'Plain code drops events that need no agent and joins repeats. Most events end here and cost nothing.', bar: { total: 1200, unit: 'events per day', parts: [{ label: 'Dropped by rules', value: 950 }, { label: 'Joined as repeats', value: 190 }, { label: 'Sent to the agent', value: 60 }] } },
          { title: 'The queue holds it', text: 'All workers are busy, so the event waits two minutes. Nothing is lost.', shows: [['waiting', '14'], ['attempt', '1']] },
          { title: 'The agent works', text: 'It reads the current order, not the old data in the event, checks stock and suppliers and writes a draft.', shows: [['late', '4 days'], ['stock in plant 2000', '60'], ['other supplier', '100902, Monday']] },
          { title: 'A person decides', text: 'The buyer gets the draft and accepts it. Only then is anything changed. The event is marked as done.', shows: [['decision', 'accepted by D. Meyer'], ['queue', 'acknowledged']] },
        ],
      },
      myths: [
        { myth: 'An event arrives exactly once.', truth: 'Most queues deliver at least once. The same event can come again, so handling it twice must change nothing.' },
        { myth: 'Every change should wake an agent.', truth: 'A rule costs almost nothing and a model run does not. Filter first.' },
        { myth: 'No chat means no human.', truth: 'The result is usually a proposal that a person approves.' },
      ],
      remember: 'Let a queue absorb the events, make each one safe to repeat, and call a model only for the ones that need thought.',
      first: ['agentic/agent-loop'],
    },
    inside: [
      { title: 'Publish with the change', text: 'The source system writes the change and the event together, often by putting the event in its own database first (an outbox). Otherwise a crash between the two loses it.', shows: [['event', 'id, type, key, time']] },
      { title: 'Deliver and lock', text: 'The broker hands the message to one worker and hides it from others for a while. The worker must finish in that time or extend it, or the message is delivered again.', shows: [['lock', '60 s'], ['deliveries', '1']] },
      { title: 'Deduplicate', text: 'The worker records the business key before acting. A second delivery finds the key and stops. The key must cover the fact, such as delivery and new date, not only the message id.', shows: [['key', '80012901:2026-12-16'], ['seen', 'no']] },
      { title: 'Run the agent', text: 'It reads the current state through read-only tools, because the event may be old or out of order, and writes a proposal with its evidence.', shows: [['reads', 'order, stock, suppliers']] },
      { title: 'Acknowledge or park', text: 'Success removes the message. A failure lets it come back after a delay. After a set number of tries it moves to the dead-letter queue, where someone must look.', shows: [['after', 'max attempts'], ['to', 'dead-letter queue']] },
    ],
    numbers: [
      doc('Delivery attempts before dead-letter, Azure Service Bus', '10 by default', L.serviceBus),
      doc('Allowed range for the same limit, Google Pub/Sub', '5 to 100', L.pubsub, 'The count is approximate.'),
      ill('Events that reach a model after filtering', '2 to 10 in 100'),
    ],
    failures: [
      { sign: 'One late delivery produces three e-mails.', cause: 'The event was delivered again and nothing checked whether it was handled.', fix: 'Store a business key before acting and make every write idempotent.' },
      { sign: 'The queue grows all night and costs spike.', cause: 'The agent updates a record, which publishes an event, which starts the agent again.', fix: 'Mark the agent’s own changes and ignore them, and cap runs per key and per day.' },
      { sign: 'A broken message is retried for hours.', cause: 'No delivery limit and no dead-letter queue.', fix: 'Set both, alert on the dead-letter queue and give it an owner.' },
      { sign: 'The proposal is about an order that has since been cancelled.', cause: 'The agent used the data inside an old event.', fix: 'Put only keys in events and read the current record.' },
    ],
    tradeoffs: [
      { choice: 'One run per event', gain: 'Fast reaction and simple code.', cost: 'Related events are worked on many times.' },
      { choice: 'Group events for a few minutes', gain: 'One run sees the whole picture and costs less.', cost: 'The reaction is later.' },
      { choice: 'Proposals for a person', gain: 'A wrong run does no harm.', cost: 'Work waits when nobody is there.' },
    ],
    notFor: ['Questions a person is waiting on: answer them directly.', 'Fixed reactions such as “send the reminder”. A workflow rule needs no model.'],
    security: ['Accept events only from known publishers and verify them. Anyone who can publish can make your agent act.', 'Text inside an event, such as a note field, is untrusted input to the model.'],
    cost: ['Cost follows event volume, not users. Set a daily cap and an alert before going live.', 'Work that may wait until morning can go to a batch service at a lower price.'],
    traps: [
      { trap: 'A dead-letter queue retries messages automatically later.', truth: 'It only holds them. A person or a job you write must look and send them again.' },
      { trap: 'Idempotent means the message is delivered once.', truth: 'It means handling it again has no further effect.' },
      { trap: 'Order of events is always kept.', truth: 'Many queues do not promise it. Read the current state, or use the queue’s ordering feature where order matters.' },
    ],
    senior: [
      { ask: 'How do you stop an event storm from emptying the budget?', answer: 'Filter and group before the model, limit concurrency on the workers, cap runs per key and per day in code, and alert on queue depth and spend.' },
      { ask: 'What do you do with a dead-letter queue of 400 messages?', answer: 'Sample them and group by error. Fix the cause, replay a few, then the rest. Check that replaying is safe because the keys are recorded, and drop events that are out of date.' },
    ],
    links: [L.serviceBus, L.pubsub, L.sqs, L.agents],
  },

}
