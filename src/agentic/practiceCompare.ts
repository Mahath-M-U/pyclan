import type { Practice } from './practice'

/** Diagrams and practice notes for the topics that set similar words side by side. */
export const COMPARE_PRACTICE: Record<string, Practice> = {
  'ai-family': {
    flow: {
      start: [['doc', 'Incoming email']],
      stages: [
        { name: 'AI with rules', what: 'A hand-written rule blocks known bad senders. Nothing is learned.', parts: [['code', 'Block list']] },
        { name: 'Machine learning', what: 'A small model learned from past emails gives a spam score.', parts: [['score', 'Spam score']] },
        { name: 'Deep learning', what: 'A neural network reads the attached photo and names the damaged part.', parts: [['score', 'Image classifier']] },
        { name: 'Generative AI', what: 'A language model writes a reply from the email and the finding.', parts: [['model', 'Draft reply', 'next-token']] },
      ],
      end: [['human', 'Service agent'], ['doc', 'Spam folder']],
      links: 'a1>1.a 1.a>2.a 2.a>3.a 3.a>4.a 4.a>z1 1.a>z2 2.a>z2',
    },
    useCase: { title: 'One warranty mailbox, four kinds of AI', text: 'A pump maker sorts warranty emails. Rules drop known junk, a small model scores the rest, an image model recognises the broken part, and a language model drafts the reply. Only the last step is generative AI, and it is the only one billed per token.' },
    optimise: [['Use the simplest kind that works', 'A rule costs almost nothing to run and is easy to explain.'], ['Filter before you generate', 'Every email stopped early saves a model call.'], ['Test each part alone', 'You see which kind of AI made the mistake.']],
    enterprise: ['The list of AI systems says which kind each one is and what data it learned from.', 'Trained models have an owner and a date for the next check.', 'Legal or compliance staff decide which rules apply to each use.'],
  },
  'generative-vs-predictive': {
    flow: {
      start: [['data', 'Payment history']],
      stages: [
        { name: 'Predict', what: 'A trained model scores each open invoice for the risk of late payment.', parts: [['score', 'Late-payment score']] },
        { name: 'Select', what: 'Code keeps the invoices above the limit the team agreed.', parts: [['code', 'Pick top cases']] },
        { name: 'Generate', what: 'A language model drafts a reminder that fits the customer and the invoice.', parts: [['model', 'Draft reminder'], ['doc', 'Invoice facts']] },
        { name: 'Approve and learn', what: 'A person sends it. The real payment date later shows whether the score was right.', parts: [['human', 'Credit controller'], ['score', 'Compare with outcome', 'evaluation']] },
      ],
      end: [['user', 'Customer']],
      links: 'a1>1.a 1.a>2.a 2.a>3.a 3.b>3.a 3.a>4.a 4.a>z1 4.a>4.b',
    },
    useCase: { title: 'Spare parts for wind turbines', text: 'A predictive model estimates which gearboxes may fail next month from vibration data. A language model turns each alert into a work order with the likely cause and the right manual page. Engineers trust the pair because the number comes from a tested model.' },
    optimise: [['Send only top cases to the language model', 'You pay for text where it matters.'], ['Pass the score and its reasons', 'The text can then explain the number instead of guessing.'], ['Retrain on a schedule', 'Forecasts fade as customers and markets change.']],
    enterprise: ['Scores about people are checked for unfair results and reviewed by legal or compliance staff.', 'The two parts have separate tests and separate owners.', 'Numbers in the text are checked in code against the model’s output.'],
  },
  'generative-vs-agentic': {
    flow: {
      start: [['user', 'Supplier is late']],
      stages: [
        { name: 'Generative AI', what: 'One call writes an email. You find the facts and send it.', parts: [['model', 'Write email', 'next-token']] },
        { name: 'AI agent', what: 'One agent looks up the order and the contract, then prepares the email and the new date.', parts: [['agent', 'One agent', 'what-is-an-agent'], ['tool', 'Order and contract tools', 'tool-calling']] },
        { name: 'Agentic AI', what: 'A coordinator splits the goal between agents that share what they find.', parts: [['lead', 'Coordinator', 'supervisor'], ['agent', 'Stock agent', 'multi-agent'], ['agent', 'Sourcing agent', 'multi-agent'], ['memory', 'Shared state', 'shared-state']] },
        { name: 'Person decides', what: 'In all three, a buyer approves before anything reaches the supplier or the ERP.', parts: [['human', 'Approval', 'guardrails']] },
      ],
      end: [['doc', 'Problem solved']],
      links: 'a1>1.a a1>2.a a1>3.a 2.a>2.b 3.a>3.b 3.b>3.c 3.c>3.d 1.a>4.a 2.b>4.a 3.d>4.a 4.a>z1',
    },
    useCase: { title: 'A purchasing team grows step by step', text: 'In spring the buyers use a chat tool to write supplier emails. In summer one agent looks up late orders and drafts the emails itself. In autumn a second agent checks stock, because the first agent’s tool list had grown too long. Each step starts only after the last one has been measured.' },
    optimise: [['Stay on the lowest level that works', 'Each level adds model calls, waiting time and places to fail.'], ['Add tools before agents', 'One agent with better tools often removes the need for a second.'], ['Measure per finished task', 'It lets you compare all three fairly.']],
    enterprise: ['Every system is recorded with what it may do without a person.', 'Rights grow with proof: read, then propose, then act.', 'Contracts with vendors describe behaviour and limits, not only the word “agentic”.'],
  },
  'chatbot-vs-agent': {
    flow: {
      start: [['user', 'Employee question']],
      stages: [
        { name: 'Sort', what: 'A simple check decides which kind of help fits.', parts: [['router', 'Which kind?', 'routing']] },
        { name: 'Chatbot', what: 'A script answers standard questions the same way every time.', parts: [['code', 'Scripted answer']] },
        { name: 'Assistant', what: 'The assistant drafts and the employee decides what to keep.', parts: [['model', 'Suggest text'], ['human', 'Employee decides']] },
        { name: 'Agent', what: 'The agent works through the case with tools and asks before risky steps.', parts: [['agent', 'Case agent', 'what-is-an-agent'], ['tool', 'HR and IT tools', 'tool-calling'], ['human', 'Approval', 'guardrails']] },
      ],
      end: [['doc', 'Answer or action']],
      links: 'a1>1.a 1.a>2.a 1.a>3.a 1.a>4.a 3.a>3.b 4.a>4.b 4.b>4.c 2.a>z1 3.b>z1 4.c>z1',
    },
    useCase: { title: 'An IT help desk uses all three', text: 'Password resets go to a scripted bot. Technicians have an assistant that suggests replies. New-starter requests go to an agent that orders the laptop, creates the accounts and waits for the manager’s approval.' },
    optimise: [['Script the top questions', 'The most common questions rarely need a model.'], ['Show the evidence', 'People accept or reject a suggestion faster when they see its source.'], ['Make the way to a person short', 'One button beats three failed attempts.']],
    enterprise: ['Users can tell that they are talking to a machine and can reach a person.', 'The team records how often suggestions are accepted without change.', 'Agent actions are logged under the agent’s own identity.'],
  },
  'agent-vs-automation': {
    flow: {
      start: [['doc', 'Supplier invoice']],
      stages: [
        { name: 'Workflow', what: 'Fixed steps read the invoice and compare it with the order and the receipt.', parts: [['code', 'Match invoice', 'prompt-chaining'], ['gate', 'All match?']] },
        { name: 'Agent', what: 'Only the exceptions come here. The agent looks for the reason and proposes a fix.', parts: [['agent', 'Exception agent', 'agent-loop'], ['tool', 'Read-only tools', 'tool-calling']] },
        { name: 'Person', what: 'A clerk accepts, changes or rejects the proposal.', parts: [['human', 'Approval', 'guardrails']] },
        { name: 'Post', what: 'The workflow posts through the API. A robot types into the old archive, which has none.', parts: [['code', 'Post by API'], ['tool', 'RPA robot']] },
      ],
      end: [['erp', 'ERP'], ['data', 'Old archive']],
      links: 'a1>1.a 1.a>1.b 1.b>4.a 1.b>2.a 2.a>2.b 2.b>3.a 3.a>4.a 4.a>4.b 4.a>z1 4.b>z2',
    },
    useCase: { title: 'Accounts payable with three helpers', text: 'Of 1,000 invoices a day, a workflow posts 850 without help. An agent studies the other 150 and explains each mismatch to a clerk. One robot copies the results into a 20-year-old archive until that archive is retired.' },
    optimise: [['Move repeated exceptions into rules', 'When the agent finds the same cause every week, add a workflow step for it.'], ['Replace robots with APIs over time', 'Each one removed is one less thing that breaks when a screen changes.'], ['Limit the agent to exceptions', 'You pay for judgement only where it is needed.']],
    enterprise: ['Robots and agents have their own accounts, never a person’s login.', 'The posting step checks the rules again, whoever proposed the entry.', 'Someone is told when a screen used by a robot is about to change.'],
  },
  'api-vs-mcp': {
    flow: {
      start: [['user', 'When will it arrive?']],
      stages: [
        { name: 'Tool calling', what: 'The model asks for a tool by name, with arguments.', parts: [['agent', 'Planning agent'], ['code', 'Tool request', 'tool-calling']] },
        { name: 'MCP', what: 'The app passes the request to a server that offers order tools to every AI app.', parts: [['server', 'Orders server', 'mcp']] },
        { name: 'API', what: 'The server calls the ERP’s ordinary API, which checks the user’s rights.', parts: [['code', 'Orders API'], ['erp', 'ERP']] },
        { name: 'A2A', what: 'For a date only the supplier knows, the agent sends a task to the supplier’s agent.', parts: [['queue', 'Task and status', 'a2a'], ['agent', 'Supplier’s agent']] },
      ],
      end: [['doc', 'Delivery date']],
      links: 'a1>1.a 1.a>1.b 1.b>2.a 2.a>3.a 3.a>3.b 1.a>4.a 4.a>4.b 3.b>z1 4.b>z1',
    },
    useCase: { title: 'One question crosses four layers', text: 'A planner asks when a motor will arrive. The agent calls an order tool, the MCP server behind it calls the ERP’s API, and the ERP shows the order as unconfirmed. The agent then asks the supplier’s agent over A2A and reports both answers with their times.' },
    optimise: [['Skip layers you do not need', 'Each layer is one more thing to run, secure and wait for.'], ['Shape tools around tasks', 'One tool may call three API endpoints and return one short answer.'], ['Keep the API as the base', 'Then the same rules hold for people, programs and agents.']],
    enterprise: ['Rights are checked in the system behind the API, for every layer above it.', 'One request number follows the call through all layers.', 'Replies from outside agents are treated as untrusted data.'],
  },
}
