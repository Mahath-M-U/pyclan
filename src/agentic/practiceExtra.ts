import type { Practice } from './practice'

/** Diagrams and practice notes for the topics in topicsExtra.ts. */
export const EXTRA_PRACTICE: Record<string, Practice> = {
  hallucination: {
    flow: {
      start: [['user', 'Can I return a gift card?']],
      stages: [
        { name: 'Ground', what: 'Code finds the policy text and sends it with the question.', parts: [['search', 'Find the policy', 'rag'], ['doc', 'Returns policy']] },
        { name: 'Answer', what: 'The model answers only from the text, or says it is not there.', parts: [['model', 'Answer from the text']] },
        { name: 'Check', what: 'Code checks that the quoted line really is in the policy.', parts: [['gate', 'Quote is in the source?', 'guardrails']] },
        { name: 'Hand over', what: 'Anything not in the policy goes to a person.', parts: [['human', 'Support team']] },
      ],
      end: [['user', 'Answer with its source']],
      links: 'a1>1.a 1.a>1.b 1.b>2.a 2.a>3.a 3.a>4.a 3.a>z1 4.a>z1',
    },
    useCase: { title: 'Policy answers for a service desk', text: 'Agents answer staff questions about travel rules from the policy only. Each answer quotes its line, and questions the policy does not cover go to the HR inbox instead of getting a guess.' },
    optimise: [['Send the source', 'Grounded answers are wrong far less often than answers from memory.'], ['Reward “not in the source”', 'Score it as a pass, so prompts and models are not tuned to guess.'], ['Check quotes in code', 'A string match is cheap and catches invented sources.']],
    enterprise: ['Answers on policy, price or contract quote their source.', 'Evaluations include questions with no answer in the source.', 'Wrong answers reported by users go into the test set.'],
  },
  'tool-design': {
    flow: {
      start: [['user', 'Open orders over 5,000?']],
      stages: [
        { name: 'Choose', what: 'The model reads the tool descriptions and picks one.', parts: [['doc', 'Tool descriptions'], ['model', 'Pick a tool', 'tool-calling']] },
        { name: 'Check', what: 'Code checks the arguments and the user’s rights.', parts: [['gate', 'Validate arguments', 'guardrails'], ['key', 'User’s rights', 'identity']] },
        { name: 'Run', what: 'One task tool queries the system and returns a few fields.', parts: [['tool', 'find_open_orders'], ['erp', 'ERP']] },
        { name: 'Reply', what: 'The model answers, or reads the error and tries another way.', parts: [['model', 'Answer or retry']] },
      ],
      end: [['user', 'Sales rep']],
      links: 'a1>1.b 1.a>1.b 1.b>2.a 2.b>2.a 2.a>3.a 3.a>3.b 3.a>4.a 4.a>z1',
    },
    useCase: { title: 'Credit check before a quote', text: 'A sales agent had six tools that mirrored the finance tables and took five calls per answer. One tool, get_credit_position(customer_id), returning limit, used and overdue, cut it to one call and stopped mix-ups between customers with similar names.' },
    optimise: [['Merge into task tools', 'Fewer calls, fewer chances to go wrong.'], ['Trim the result', 'Every field is read again at each later step.'], ['Write errors as advice', '“Use an ID such as C-2041” lets the agent recover alone.']],
    enterprise: ['Each tool has an owner, a version and a risk level.', 'Write tools need approval rules; read tools are kept separate.', 'Tool changes are tested on recorded tasks before release.'],
  },
  'agent-traces': {
    flow: {
      start: [['user', 'Task']],
      stages: [
        { name: 'Decide', what: 'The model chooses an action; the decision and its arguments are recorded.', parts: [['model', 'Choose action'], ['log', 'Decision event', 'observability']] },
        { name: 'Act', what: 'The tool runs; start, end, result and errors are recorded as a span.', parts: [['tool', 'Tool call', 'tool-calling'], ['log', 'Tool span', 'observability']] },
        { name: 'Join', what: 'One trace ID ties every event of the task together.', parts: [['data', 'Trace store']] },
        { name: 'Read', what: 'A person or a test reads the trace to find where it went wrong.', parts: [['human', 'Engineer'], ['score', 'Evaluation', 'evaluation']] },
      ],
      end: [['doc', 'Cause and fix']],
      links: 'a1>1.a 1.a>1.b 1.a>2.a 2.a>2.b 1.b>3.a 2.b>3.a 3.a>4.a 3.a>4.b 4.a>z1 4.b>z1',
    },
    useCase: { title: 'Why did it refund twice?', text: 'A support agent refunded one order twice. The trace showed the refund tool timed out, the agent retried, and both calls went through. The fix was an idempotency key in the tool, found in ten minutes instead of a day of guessing.' },
    optimise: [['Record decisions, not only errors', 'The step before an error usually explains it.'], ['Use the standard span names', 'Your existing monitoring can read them.'], ['Sample the boring runs', 'Keep every failed run and a share of the good ones.']],
    enterprise: ['Every task has one trace ID across agents and tools.', 'Personal data is masked before traces are stored.', 'Retention follows the audit rules for the data involved.'],
  },
  'content-engine': {
    flow: {
      start: [['doc', 'Brief']],
      stages: [
        { name: 'Research', what: 'Gather sources and facts, with links.', parts: [['search', 'Find sources', 'rag'], ['doc', 'Research notes']] },
        { name: 'Outline', what: 'Fix the structure and the claims each part makes.', parts: [['model', 'Write outline', 'prompt-chaining']] },
        { name: 'Draft', what: 'Write from the outline and the style guide.', parts: [['doc', 'Style guide'], ['model', 'Write draft']] },
        { name: 'Review', what: 'Score against the checklist and send back with notes, up to a round limit.', parts: [['score', 'Checklist review', 'evaluator-optimizer'], ['gate', 'Facts match the notes?']] },
        { name: 'Sign off', what: 'A person approves before anything is published.', parts: [['human', 'Editor', 'guardrails']] },
      ],
      end: [['app', 'Published piece']],
      links: 'a1>1.a 1.a>1.b 1.b>2.a 2.a>3.b 3.a>3.b 3.b>4.a 4.a>4.b 4.a>3.b 4.b>5.a 5.a>z1',
    },
    useCase: { title: 'Launch posts in five languages', text: 'A marketing team turns one product brief into posts for five markets. Research and outline run once; drafts run per language with the same style guide; the checklist catches missing prices and banned words; a local editor signs off each post.' },
    optimise: [['Fix the checklist first', 'Clear criteria cut review rounds more than a bigger model.'], ['Reuse research', 'Run research once for all versions of a piece.'], ['Track send-backs', 'The editor’s reasons show which stage to improve.']],
    enterprise: ['Every published piece has a named human approver.', 'Claims and prices are checked against approved sources.', 'Brand and legal rules live in the style guide, under version control.'],
  },
}
