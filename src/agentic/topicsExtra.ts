import { SRC } from './sources'
import type { TopicText } from './topics'

/** Topics asked for after the first path: why a model can be sure and wrong, tools, a content engine, and reading an agent's trace. */
export const EXTRA_TOPICS: TopicText[] = [
  {
    id: 'hallucination',
    title: 'Confident but wrong (hallucination)',
    summary: 'A model writes the most likely next words, not checked facts, so it can give a fluent, confident answer that is false.',
    body: [
      'A language model learns which words tend to follow which. When a question has a clear answer in what it learned or in what you sent, the likely words are usually the right ones. When it does not, the likely words still come out, in the same calm tone. Nothing inside the model marks the difference, so confidence in the wording tells you nothing about accuracy.',
      'Kalai and colleagues (2025) argue that training and testing make this worse: most benchmarks give a guess some chance of points and “I don’t know” none, so models learn to guess. They suggest scoring abstentions fairly instead of adding more hallucination tests.',
      'In your own systems you reduce it in three ways. Ground the model: send the document that holds the answer. Let it abstain: say in the instructions that “not in the source” is a good answer, and score it as a pass in your evaluations. Make it checkable: ask for the line it used, and check in code that the line really is in the source.',
    ],
    terms: [
      ['Hallucination', 'A fluent answer that is not supported by the facts or the sources the model was given.'],
      ['Grounding', 'Giving the model the source text it must answer from, so it does not rely on memory.'],
      ['Abstain', 'To answer “I don’t know” or “not in the source” instead of guessing.'],
    ],
    useWhen: ['Answers about your policies, prices or contracts, where a wrong answer costs money.', 'Any answer a customer or a colleague will act on without checking.'],
    avoidWhen: ['Brainstorming names or first drafts, where an invented idea is the point. Ground the answer for open questions too, then let people judge.'],
    pitfalls: ['Trusting a confident tone. Check the source line, not the wording.', 'Evaluations that fail every “I don’t know”. Score a correct abstention as a pass.'],
    sources: [SRC.hallucinatePaper],
  },
  {
    id: 'tool-design',
    title: 'Create a tool for an agent',
    summary: 'A good tool does one task the way a person would ask for it, says in its description when to use it, returns only what is needed and checks its inputs.',
    body: [
      'An agent is only as good as its tools. The model chooses a tool by reading its name and description, fills in the arguments from its schema, and reads every field you return. So a tool is a small product with a reader you cannot see: write it for that reader.',
      'Build tools around tasks, not around your tables. One find_open_orders(customer_id, min_value) beats four tools that mirror the database, because each extra call is another step that can go wrong and more text the model must carry. Anthropic’s guidance on writing tools adds: return meaningful fields such as names rather than internal codes, offer a short and a detailed response format, and make error messages say what to do next.',
      'Treat the arguments as untrusted. Check types, ranges and the caller’s rights in code before the tool touches a real system, and keep tools that change data separate from tools that only read. Then test the tool the way you test a prompt: give an agent real tasks and read the traces to see where it picked the wrong tool or misread a field.',
    ],
    terms: [
      ['Tool description', 'The text the model reads to decide when to use a tool: what it does, when to use it and what it returns.'],
      ['Argument validation', 'Code that checks what the model passed before the tool runs, the same way you check a web form.'],
      ['Read and write tools', 'Tools that only look things up, and tools that change data or send something. Write tools need stricter rules.'],
    ],
    useWhen: ['The agent keeps calling several tools in a row for one simple question.', 'Traces show it picking the wrong tool or passing names where IDs belong.'],
    avoidWhen: ['A fixed sequence of calls that never changes. Write it as plain code and expose one tool for the whole sequence.'],
    pitfalls: ['Tools that mirror every database table. Design one tool for each task people actually ask for.', 'Returning whole records. Return only the fields the next step needs.'],
    sources: [SRC.toolWriting, SRC.anthropicAgents],
  },
  {
    id: 'agent-traces',
    title: 'Agent events, traces and action decisions',
    summary: 'Every step of an agent is an event; a trace joins them into one story, so you can see what it decided, why, and what that cost.',
    body: [
      'While an agent works, things happen: a model call starts and ends, the model decides to call a tool, the tool returns or fails, a guardrail blocks something, a person approves. Each of these is an event with a time, inputs, outputs and a status. A trace links all the events of one task under one ID, as spans inside spans, so the whole run can be read in order.',
      'The most useful events are the action decisions: the moment the model chose a tool, which arguments it gave and what it had read just before. When an agent goes wrong, the cause is almost always visible there: a vague tool description, a result it misread, or a step limit that ended the run early. Reading traces is how you debug agents, and the habit that separates a demo from a system people can rely on.',
      'Record traces in a standard shape. The OpenTelemetry GenAI conventions name the spans and fields for model, agent and tool calls, so the trace can go to the monitoring tool your company already runs. They are still marked as in development, so expect changes. Mask personal data before it is stored, and keep traces only as long as your audit rules ask.',
    ],
    terms: [
      ['Event', 'One thing that happened in a run, such as a tool call or a guardrail block, with its time and data.'],
      ['Span', 'One timed step of a trace, which can hold smaller steps inside it.'],
      ['Action decision', 'The point where the model chose what to do next, with the arguments it chose and what it had read.'],
    ],
    useWhen: ['Any agent that runs without a person watching each step.', 'Finding why an answer was wrong, slow or expensive.'],
    avoidWhen: ['Storing raw prompts with personal data unmasked. Record what you need, masked, for a set time.'],
    pitfalls: ['Logs with no shared ID, so the steps of one task cannot be joined. Give every task one trace ID.', 'Recording only errors. The decisions before an error usually explain it.'],
    sources: [SRC.otelGenAi, SRC.reactPaper],
  },
  {
    id: 'content-engine',
    title: 'Design a content engine',
    summary: 'A content engine turns a brief into published pieces through fixed stages, research, outline, draft, review and a human sign-off, instead of one big prompt.',
    body: [
      'A content engine is prompt chaining applied to writing: each stage has one job and a check before the next. Research gathers the sources and facts. The outline fixes the structure and the claims. The draft writes from the outline and cites the sources. A review step scores the draft against a written checklist, such as tone, length, facts with sources and words to avoid, and sends it back with notes until it passes or a round limit is reached.',
      'The parts that make it reliable are not the prompts. A brand and style guide sent with every call keeps the voice steady. A fact check compares each claim with the research notes, because a reviewing model can be confident and wrong too. And a person signs off before anything is published, because a published piece speaks for the company.',
      'Measure it like any system: how many rounds a piece needs, how often the person sends it back and why, and what each piece costs. Those numbers tell you which stage to improve: research when facts fail, the outline when structure fails, the checklist when reviews disagree with the human.',
    ],
    terms: [
      ['Brief', 'What the piece is for: audience, goal, key message, length and deadline.'],
      ['Style guide', 'The rules for voice, words and format, sent with every call so all pieces sound alike.'],
      ['Review checklist', 'Criteria a reviewer can check one by one, such as “every number has a source”.'],
    ],
    useWhen: ['Many similar pieces, such as product pages, release notes or campaign posts in several languages.', 'Teams that need every piece to follow the same voice and approval steps.'],
    avoidWhen: ['A single important piece, such as a keynote. Write it with a person and use the model as an editor.'],
    pitfalls: ['A reviewer with no checklist. “Make it better” cannot be checked, so drafts only change.', 'Publishing without a person. Keep a sign-off for anything public.'],
    sources: [SRC.anthropicAgents, SRC.judgePaper],
  },
]
