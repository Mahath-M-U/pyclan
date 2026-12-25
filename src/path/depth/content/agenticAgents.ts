/**
 * Agents and teams of agents, from the first idea to running them in a company.
 * A number marked documented was read on the linked page in December 2026; vendors change them.
 */
import type { Depth, Link } from '../types'

const L = {
  agents: { label: 'Anthropic: Building effective AI agents', url: 'https://www.anthropic.com/engineering/building-effective-agents' },
  multiAgent: { label: 'Anthropic: How we built our multi-agent research system', url: 'https://www.anthropic.com/engineering/multi-agent-research-system' },
  contextEng: { label: 'Anthropic: Effective context engineering for AI agents', url: 'https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents' },
  writeTools: { label: 'Anthropic: Writing effective tools for agents', url: 'https://www.anthropic.com/engineering/writing-tools-for-agents' },
  toolUse: { label: 'Claude docs: Tool use', url: 'https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview' },
  computerUse: { label: 'Claude docs: Computer use tool', url: 'https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool' },
  skills: { label: 'Claude docs: Agent Skills', url: 'https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview' },
  openaiFunctions: { label: 'OpenAI API: Function calling', url: 'https://developers.openai.com/api/docs/guides/function-calling' },
  openaiHandoffs: { label: 'OpenAI Agents SDK: Handoffs', url: 'https://openai.github.io/openai-agents-python/handoffs/' },
  openaiRunning: { label: 'OpenAI Agents SDK: Running agents', url: 'https://openai.github.io/openai-agents-python/running_agents/' },
  openaiMulti: { label: 'OpenAI Agents SDK: Agent orchestration', url: 'https://openai.github.io/openai-agents-python/multi_agent/' },
  swarmRepo: { label: 'OpenAI: Swarm on GitHub', url: 'https://github.com/openai/swarm' },
  langchain: { label: 'LangChain: Multi-agent patterns', url: 'https://docs.langchain.com/oss/python/langchain/multi-agent' },
  whatAgents: { label: 'Google Cloud: What are AI agents?', url: 'https://cloud.google.com/discover/what-are-ai-agents' },
  rpa: { label: 'IBM: What is robotic process automation?', url: 'https://www.ibm.com/think/topics/rpa' },
  excessive: { label: 'OWASP LLM06: Excessive agency', url: 'https://genai.owasp.org/llmrisk/llm062025-excessive-agency/' },
  injection: { label: 'OWASP LLM01: Prompt injection', url: 'https://genai.owasp.org/llmrisk/llm01-prompt-injection/' },
  react: { label: 'Yao et al.: ReAct', url: 'https://arxiv.org/abs/2210.03629' },
  planSolve: { label: 'Wang et al.: Plan-and-Solve prompting', url: 'https://arxiv.org/abs/2305.04091' },
  reflexion: { label: 'Shinn et al.: Reflexion', url: 'https://arxiv.org/abs/2303.11366' },
  debate: { label: 'Du et al.: Improving factuality through multiagent debate', url: 'https://arxiv.org/abs/2305.14325' },
  judge: { label: 'Zheng et al.: Judging LLM-as-a-judge', url: 'https://arxiv.org/abs/2306.05685' },
  mast: { label: 'Cemri et al.: Why do multi-agent LLM systems fail?', url: 'https://arxiv.org/abs/2503.13657' },
} satisfies Record<string, Link>

/** A number that is written on an official page. */
const doc = (label: string, value: string, link: Link, note?: string): Depth['numbers'][number] => ({ label, value, note, basis: 'documented', link })
/** A number that only shows the size of the thing. */
const ill = (label: string, value: string, note?: string): Depth['numbers'][number] => ({ label, value, note, basis: 'illustrative' })

/** By the id of the lesson. */
export const DEPTH: Record<string, Partial<Depth>> = {
  'agentic/chatbot-vs-agent': {
    basics: {
      plain:
        'Four names are used for software you can talk to. A chatbot follows a script that people wrote. An assistant writes a suggestion, and you decide what to do with it. A copilot is an assistant built into the program you already work in. An agent is given a goal and chooses the steps itself, using tools. You should care because the more the software decides, the more can go wrong without anyone seeing it.',
      like: {
        picture: 'Think of getting a meal. A vending machine gives what the button says. A friend in your kitchen suggests a recipe while you cook. A caterer is told “dinner for eight, under 200 euros” and works out the rest.',
        maps: [
          ['The vending machine', 'A scripted chatbot: same button, same snack'],
          ['The friend beside you', 'An assistant or copilot: suggests, you act'],
          ['The caterer', 'An agent: gets a goal and limits, then acts'],
          ['“Ask me before you spend more”', 'An approval step before a risky action'],
        ],
        stops: 'A caterer understands what a dinner is and can be held to account. A model has no such sense. The limits have to be written into the software, and a named person still answers for the result.',
      },
      example: {
        title: 'One morning at a staff help desk (illustrative)',
        steps: [
          { title: 'A fixed question', text: 'Omar asks how long paternity leave is. The answer is one line of policy and is the same for everyone, so a script sends it.', shows: [['chooses the steps', 'the script writer'], ['model needed', 'no']] },
          { title: 'A piece of writing', text: 'Sam must answer a candidate who wants a later start. The assistant drafts the mail. Sam checks with the manager, changes a sentence and sends it.', shows: [['chooses the steps', 'Sam'], ['presses Send', 'Sam']] },
          { title: 'A case with unknown steps', text: 'Priya has no laptop and no VPN access before her first day. What to do depends on what her record says, so an agent looks, then decides the next call.', shows: [['1', 'read her record'], ['2', 'find a loan laptop'], ['3', 'ask IT to approve VPN']] },
          { title: 'The risky step waits', text: 'Network access is granted by a person in IT. The agent prepares the request and stops until the answer comes.', shows: [['agent may', 'read and prepare'], ['person decides', 'access rights']] },
          { title: 'Same window, three kinds', text: 'All three messages arrived in one chat box. What differs is not the screen but who decides the next step.', shows: [['chatbot', 'fixed by rules'], ['assistant', 'you'], ['agent', 'the model, within limits']] },
        ],
      },
      myths: [
        { myth: 'Anything that chats using a large model is an agent.', truth: 'If it only replies with text and cannot choose a step or call a tool, it is a chatbot or an assistant.' },
        { myth: 'An agent is the best version, so everything should become one.', truth: 'A script is cheaper, faster and says exactly the same thing each time. That is what you want for a fixed rule.' },
      ],
      remember: 'Ask who chooses the next step: the script writer, you, or the model.',
    },
    inside: [
      { title: 'A scripted bot matches', text: 'The message is matched to a known intent by keywords or a classifier. Each intent leads to a written dialogue with fixed branches. Anything unmatched falls to a default reply or a person.', shows: [['unmatched', 'fallback, then a person']] },
      { title: 'An assistant completes', text: 'The app sends instructions, the text on screen and the request to a model, and shows what comes back. Nothing changes in any system until you accept it.', shows: [['side effects', 'none until you accept']] },
      { title: 'A copilot sees your work', text: 'The host program adds context that you did not type, such as the open record or the selected cells, and offers actions of that program. It acts as you, so it must not see more than you may.', shows: [['rights', 'those of the signed-in user']] },
      { title: 'An agent loops', text: 'The model is given a goal and tool descriptions. It asks for a tool, your code runs it, the result goes back, and it chooses again until it is done or a limit stops it.', shows: [['stops on', 'goal met, step limit, or approval']] },
      { title: 'One front door', text: 'Many products put a router in front: scripted paths for the common questions, an assistant for drafting, an agent for cases, and a person for the rest.', shows: [['routes', 'script, draft, case, person']] },
    ],
    numbers: [
      doc('Tokens an agent uses', 'about 4 times a chat', L.multiAgent, 'In Anthropic’s data. Several agents together: about 15 times.'),
      ill('Model calls for a scripted answer', '0', 'A small classifier may still be used to find the intent.'),
      ill('Model calls for one agent case', '3 to 15', 'It depends on how many steps the case turns out to need.'),
    ],
    failures: [
      { sign: 'People expect the bot to fix their problem and it only talks.', cause: 'A chatbot or assistant was launched under the name “agent”.', fix: 'Say what it can and cannot do on the first screen, and offer a person.' },
      { sign: 'Suggestions are accepted without being read, and mistakes go out.', cause: 'Pressing Accept became a habit, so the human check is only on paper.', fix: 'Sample accepted drafts, track how often they are changed, and show the source next to each claim.' },
      { sign: 'An agent answers a policy question differently each time.', cause: 'A fixed rule was left to a model to word afresh.', fix: 'Serve fixed rules from approved text, and use the model only to find which one applies.' },
      { sign: 'The assistant shows a salary that the user should not see.', cause: 'It searched with a shared account and not with the user’s own rights.', fix: 'Retrieve with the signed-in user’s identity and filter before the model sees anything.' },
    ],
    tradeoffs: [
      { choice: 'Scripted chatbot', gain: 'Predictable, cheap and easy to audit word by word.', cost: 'Only covers what someone wrote a path for, and breaks on new wording.' },
      { choice: 'Assistant or copilot', gain: 'Saves typing and reading while a person stays in charge.', cost: 'The person’s time is still spent on every item.' },
      { choice: 'Agent', gain: 'Finishes work that crosses several systems.', cost: 'Varying paths, more tokens, and a need for limits, approvals and traces.' },
    ],
    notFor: ['Do not build an agent for a question that has one fixed answer.', 'Do not build a chatbot script for work where every case is different.'],
    security: ['An agent acts, so a wrong or tricked answer becomes a wrong action. Give each kind of bot only the tools its job needs.'],
    cost: ['Count the share of messages that a script can serve. Every one of them avoids a model call and a review.'],
    traps: [
      { trap: 'A copilot and an agent are the same thing with different names.', truth: 'A copilot waits for you to accept. An agent carries out steps by itself inside its limits. Product names do not always follow this, so check what it does.' },
      { trap: 'A human in the loop makes any assistant safe.', truth: 'Only if the person has the time, the evidence and the habit of saying no.' },
    ],
    senior: [
      { ask: 'A sponsor asks for “an agent” for the help desk. What do you do first?', answer: 'Sort a few weeks of real tickets into fixed answer, drafting, multi-step case and needs a person. The shares decide what to build. Often most volume is fixed answers, and the agent is worth it only for one group of cases.' },
      { ask: 'How do you measure each of the three kinds?', answer: 'Chatbot: correct intent and how many return or ask for a person. Assistant: accepted unchanged, edited, rejected, and errors found later. Agent: cases finished correctly end to end, steps and cost per case, and how often approval is refused.' },
      { ask: 'Who is accountable when an assistant’s draft is wrong?', answer: 'The person who sends it, and the owner of the service for what it suggests. Make that workable: show sources, keep the draft and the sent version, and do not pre-tick approval.' },
    ],
    links: [L.whatAgents, L.agents, L.multiAgent, L.excessive],
  },

  'agentic/agent-vs-automation': {
    basics: {
      plain:
        'There are three ways to make a computer do routine work. RPA, robotic process automation, is a program that clicks and types on screens as a person would. A workflow is a list of steps that you wrote in advance, usually calling systems through their APIs, which are the doors made for programs. An agent is a model that decides which step comes next. You should care because the three fail in different ways and cost very different amounts.',
      like: {
        picture: 'Delivering parcels. A toy train follows its rails. A bus driver follows a fixed route with a few rules about it. A courier is given an address and finds a way, around whatever is in the road.',
        maps: [
          ['The toy train on rails', 'RPA: the same screen path, stops if a rail moves'],
          ['The bus route', 'A workflow: fixed stops, clear rules at each one'],
          ['The courier with an address', 'An agent: a goal, and the route chosen on the way'],
          ['Signing for the parcel', 'A person approving what the agent proposes'],
        ],
        stops: 'A courier who is lost says so and asks. An agent can take a wrong turn and report success, so its result has to be checked by code or by a person.',
      },
      example: {
        title: 'One supplier invoice that does not match (illustrative)',
        steps: [
          { title: 'Fixed steps do the usual work', text: 'The invoice is read into fields. Code compares it with the purchase order and with what was received. Most invoices agree and are posted with no one looking.', shows: [['invoice', '500 at 4.20'], ['order', '500 at 4.00'], ['received', '500']] },
          { title: 'The rule finds a difference', text: 'The price is 5% above the order, more than the tolerance. A workflow can only stop here and put it in a queue.', shows: [['difference', '+100 EUR'], ['status', 'exception']] },
          { title: 'The agent looks for the reason', text: 'Where to look depends on what it finds, so no list of steps could be written. It reads the order history, then finds a signed price change.', shows: [['found', 'amendment CA-31'], ['cause', 'order used the old price']] },
          { title: 'A person decides', text: 'The agent proposes and shows its evidence. It has no right to change the order or to pay.', shows: [['proposal', 'update price, then post'], ['approved by', 'the clerk']] },
          { title: 'Fixed steps finish', text: 'Code posts through the API. The old archive has no API, so a robot types the number into its screen.', shows: [['ERP', 'posted by API'], ['archive', 'typed by RPA']] },
        ],
      },
      myths: [
        { myth: 'Agents replace RPA and workflows.', truth: 'They sit beside them. The invoice above uses all three, each for the part it does best.' },
        { myth: 'RPA is a kind of AI.', truth: 'Plain RPA repeats recorded actions by rule. It does not understand what is on the screen, so a moved button can stop it.' },
      ],
      remember: 'Use the most predictable tool that can do the job, and give the agent only the cases the rules cannot settle.',
    },
    inside: [
      { title: 'RPA drives the screen', text: 'A robot finds fields by their place, label or internal name and fills them in. It signs in with its own account. A new screen version, a pop-up or a slow page can break the run.', shows: [['breaks on', 'screen changes']] },
      { title: 'A workflow runs a graph', text: 'Steps, branches and retries are written down and versioned. Each run records which step it is at, so a failed run can restart there. The same input takes the same path.', shows: [['state', 'kept per run'], ['path', 'fixed']] },
      { title: 'An agent chooses at run time', text: 'The model sees the goal, the tools and what it has found, and picks the next call. Two runs on the same invoice may take different paths, so you record every step.', shows: [['path', 'decided by the model']] },
      { title: 'The hand-over between them', text: 'The workflow hands the agent a small, typed exception. The agent returns a proposal in a fixed shape with links to evidence. Code checks the shape before anyone reads it.', shows: [['in', 'exception record'], ['out', 'cause, evidence, proposal']] },
      { title: 'Repeated causes become rules', text: 'When the agent keeps finding the same cause, such as an old price list, add a rule or fix the source. The share of cases that needs judgement should shrink over time.', shows: [['review', 'weekly, by cause']] },
    ],
    numbers: [
      ill('Invoices that match on the first try', '80 to 95%', 'Measure your own. Only the rest should reach the agent.'),
      ill('Cost of a matched invoice against an exception', '1 call against 10 or more', 'The fixed path reads the file once and then runs code.'),
      ill('Time a clerk needs with evidence attached', 'about 1 minute', 'Against 15 to 30 minutes of searching without it.'),
    ],
    failures: [
      { sign: 'The robot stops overnight after a system upgrade.', cause: 'A field moved or was renamed, and the robot was tied to the screen.', fix: 'Use the API where one exists, alert on failed runs and test robots against the new version first.' },
      { sign: 'The workflow grows a branch for every odd case and nobody dares change it.', cause: 'Rules were used for work that needs judgement.', fix: 'Keep the main path small and send the odd cases to an agent or a person.' },
      { sign: 'The same invoice is posted twice.', cause: 'A retry after a timeout ran the posting step again.', fix: 'Send an idempotency key, which is a fixed id for this one action, and check for an existing document before posting.' },
      { sign: 'The agent explains a difference with a document that does not say that.', cause: 'It was asked for a cause and produced a likely one.', fix: 'Require a quoted line and a link for each claim, check the quote in code and allow “cause not found”.' },
    ],
    tradeoffs: [
      { choice: 'API call over screen robot', gain: 'Stable, fast and with proper error codes.', cost: 'Needs a supported interface and often a project to get access.' },
      { choice: 'Workflow over agent', gain: 'Same path every time, easy to test and to show an auditor.', cost: 'Every new case needs someone to write another branch.' },
      { choice: 'Agent for exceptions', gain: 'Handles cases nobody listed in advance.', cost: 'Dearer per case, varies between runs and needs review.' },
    ],
    notFor: ['An agent for steps you can list on paper.', 'RPA for a system that offers a supported API.', 'Any of the three for a process that is broken and should be changed first.'],
    security: ['Text on an invoice is input from outside. Treat it as data, and never let it choose who is paid or to which bank account.'],
    cost: ['RPA costs maintenance when screens change. Agents cost tokens per case. Compare both over a year, with the hours of fixing included.'],
    traps: [
      { trap: 'Agentic automation means the agent posts to the books itself.', truth: 'A safer design lets the agent propose, while fixed code checks limits and posts, and a person approves what rules require.' },
      { trap: 'RPA is the fastest way to connect two systems.', truth: 'It is often the quickest to build and the dearest to keep. Use it where no interface exists.' },
      { trap: 'A workflow that calls a model is an agent.', truth: 'If your code decides the order of the steps, it is a workflow, even when a model does one of the steps.' },
    ],
    senior: [
      { ask: 'Where exactly do you draw the line between the workflow and the agent?', answer: 'At the point where you can no longer say which step comes next before seeing the data. Everything before that is rules. The agent gets a typed case, read-only tools, a step limit, and returns a proposal that code can check.' },
      { ask: 'How do you stop a replay or a retry from paying twice?', answer: 'Make posting idempotent: one key per supplier and invoice number, a uniqueness check in the ERP, and record the result before acknowledging the message. The agent never holds the write call.' },
      { ask: 'What would make you retire the agent step?', answer: 'When the causes it finds are few and stable. Turn them into rules or fix the source data, then compare the exception rate and cost. Keep the agent only for the remaining tail.' },
    ],
    links: [L.rpa, L.agents, L.excessive, L.injection],
  },

  'agentic/what-is-an-agent': {
    basics: {
      plain:
        'A language model on its own only writes text. It cannot look anything up and it cannot change anything. An agent is a program that gives the model a goal and a list of tools, which are functions your code can run. The model picks a tool, your code runs it and shows the model the result, and this repeats until the job is done. You should care because it can now act in real systems, for good and for bad.',
      like: {
        picture: 'A consultant on the phone who cannot see your computer. You say what you want. She says “open the order and read me the status”, you read it out, and she decides what to ask next.',
        maps: [
          ['The consultant', 'The model: decides, cannot touch anything'],
          ['You at the computer', 'Your code: runs the tool and reads back the result'],
          ['The things she may ask you to do', 'The tools on offer'],
          ['“That is all, you are done”', 'The stop: goal met or a limit reached'],
        ],
        stops: 'A consultant remembers the last call and knows when she is unsure. The model remembers only what is sent to it each time, and can sound certain when it is not.',
      },
      example: {
        title: 'Why has the order not shipped? (illustrative)',
        steps: [
          { title: 'The model gets a goal and tools', text: 'Your code sends the instructions, the goal and a short description of each tool.', shows: [['goal', 'why is SO-88124 not shipped'], ['tools', 'get_order, get_account, request_release']] },
          { title: 'It chooses a step', text: 'It does not answer. It returns the name of a tool and the values to pass in.', shows: [['model returns', 'get_order(SO-88124)']] },
          { title: 'Code runs it', text: 'Your program calls the order system and sends the result back to the model.', shows: [['result', 'blocked: credit, account C-2041']] },
          { title: 'It chooses again, using what it saw', text: 'Nobody wrote “if blocked, open the account”. The model decided that from the result, and found that the overdue invoice was paid yesterday.', shows: [['next call', 'get_account(C-2041)'], ['found', 'RE-5531 paid 22 Dec']] },
          { title: 'It stops', text: 'It files a release request for a person in finance, drafts the note and says it is done. A limit of 8 steps would have stopped it anyway.', shows: [['steps used', '6 of 8'], ['released by', 'credit control, not the agent']] },
        ],
      },
      myths: [
        { myth: 'The model runs the tools.', truth: 'It only writes a request. Your code decides whether to run it, with which rights, and what to send back.' },
        { myth: 'An agent learns from each run.', truth: 'The model does not change. Anything it should know next time has to be stored by your system and sent again.' },
        { myth: 'More autonomy makes a better agent.', truth: 'The best agent for a job has the fewest tools and rights that still finish it.' },
      ],
      remember: 'An agent is a model in a loop with tools, and the loop, the tools and the limits are your code.',
      first: ['agentic/context-and-tokens'],
    },
    inside: [
      { title: 'Assemble the request', text: 'Code builds the call: system instructions, tool names with JSON schemas, the goal and the history so far. All of it is tokens, sent again on every turn.', shows: [['sent each turn', 'rules, tools, goal, history']] },
      { title: 'Read the reply', text: 'The reply has a stop reason. A tool request means “run this and come back”. Plain text with no request means the model considers itself finished.', shows: [['stop_reason', 'tool_use or end_turn']] },
      { title: 'Execute safely', text: 'Code checks that the tool exists, the values fit the schema and this user may do it. Only then does it run, with a timeout. A failure is returned as a message the model can read.', shows: [['checks', 'name, types, rights, timeout']] },
      { title: 'Append and repeat', text: 'The request and its result are added to the history. The window grows with each turn, so long runs need trimming or a summary of old steps.', shows: [['history', 'grows every turn']] },
      { title: 'End in a known state', text: 'Code, not the model, enforces the step, time and money limits. Every run should end as done, handed to a person, or stopped with a reason, and leave a trace.', shows: [['end states', 'done, handed over, stopped']] },
    ],
    numbers: [
      ill('Steps in a typical good run', '2 to 6', 'Long runs usually mean a missing tool or a vague goal.'),
      ill('A first step limit to set', '8 to 15', 'Raise it only when traces show good runs hitting it.'),
      ill('Chance of a clean 8 step run', '85%', 'If each step is right 98% of the time: 0.98 to the power of 8.'),
    ],
    failures: [
      { sign: 'The agent says a change was made, and it was not.', cause: 'No write tool ran, or it failed and the error was not passed back.', fix: 'Build the confirmation from the tool result in code, and check the record afterwards.' },
      { sign: 'It repeats the same call several times.', cause: 'The result did not help and nothing told the model what else to try.', fix: 'Return errors that say what to change, and stop on a repeated identical call.' },
      { sign: 'A run costs far more than expected.', cause: 'A large result stayed in the history and was paid for on every later turn.', fix: 'Return few fields, clear old results and set a token budget per run.' },
    ],
    tradeoffs: [
      { choice: 'Let the model choose the path', gain: 'Copes with cases nobody wrote down.', cost: 'Harder to test, and two runs may differ.' },
      { choice: 'Fixed code around model calls', gain: 'Predictable cost, order and audit.', cost: 'Stops at the first case it has no branch for.' },
      { choice: 'A bigger model', gain: 'Better choices on hard steps.', cost: 'More money and delay on the easy ones too.' },
    ],
    notFor: ['A question that one call with the right text already answers.', 'A process whose steps never change.', 'A costly action that nobody can review or undo.'],
    security: ['Anything a tool returns can carry instructions written by someone else. Limit what the next step may do, however the model was persuaded.'],
    cost: ['Each turn resends instructions, tools and history, so cost grows faster than the number of steps. Cache the fixed start.'],
    traps: [
      { trap: 'An agent is a special kind of model.', truth: 'It is an ordinary model plus a loop, tools and limits in code. Some models are better trained for tool use.' },
      { trap: 'Instructions in the prompt are enough to stop a forbidden action.', truth: 'A prompt asks. A permission check in code prevents. Do not give a tool that must not be used.' },
      { trap: 'Function calling and an agent are the same.', truth: 'Function calling is one request for a tool. An agent repeats it and decides what comes next from each result.' },
    ],
    senior: [
      { ask: 'What would you put in code and what would you leave to the model?', answer: 'Rights, limits, approvals, sums, state changes and the definition of done belong in code. The model chooses which read to make next and writes text. Anything that must always happen is not a request in a prompt.' },
      { ask: 'How do you make an agent’s run resumable?', answer: 'Store the history and each tool result after every turn, give each write a fixed key so it cannot run twice, and restart from the last stored turn. Waiting for a person should not hold a process open.' },
      { ask: 'How do you decide the agent is good enough to get write access?', answer: 'Run it read-only on real cases and compare its proposed actions with what people did. Measure correct outcomes and wrong proposals by type. Add one write tool at a time, behind approval, with a way to undo.' },
    ],
    links: [L.agents, L.whatAgents, L.toolUse, L.excessive],
  },

  'agentic/tool-calling': {
    basics: {
      plain:
        'A model can only write text. Tool calling, also called function calling, is how it asks your program to do something. You describe each function: its name, what it is for and which values it takes. When the model needs one, it does not answer. It returns the name and the values in a fixed format. Your code runs the function and sends the result back. You should care because your code is the only place where anything can be checked or stopped.',
      like: {
        picture: 'A guest at a hotel fills in a room service slip. The slip has set boxes: room, dish, time. The kitchen checks it, cooks, and sends the tray up. The guest never enters the kitchen.',
        maps: [
          ['The menu with what each dish is', 'The tool descriptions'],
          ['The filled-in slip', 'The tool call: a name and arguments'],
          ['The kitchen checking the room number', 'Code checking the values and the user’s rights'],
          ['The tray coming back', 'The tool result, added to the conversation'],
        ],
        stops: 'A guest chooses from the menu and no more. A model can write a slip for a dish that does not exist or fill a box with a guess, so every slip is checked.',
      },
      example: {
        title: '“Where is my order 77-4512?” (illustrative)',
        steps: [
          { title: 'You describe the tool', text: 'The model reads this text to decide whether and how to use the tool. It never sees your code.', shows: [['name', 'track_order'], ['description', 'status and delivery date of one order'], ['order_id', 'string, like 77-0000']] },
          { title: 'The model asks for it', text: 'The reply is a structured request, not an answer. The stop reason says that a tool is wanted.', shows: [['name', 'track_order'], ['input', '{"order_id": "77-4512"}'], ['stop reason', 'tool_use']] },
          { title: 'Your code checks', text: 'Is the name one you offered? Does the value have the right shape? Does this order belong to the person who is signed in?', shows: [['shape', 'ok'], ['owner', 'this customer'], ['allowed', 'yes']] },
          { title: 'Your code runs it', text: 'It calls the order system and returns only the fields the reply needs, with the id of the request.', shows: [['status', 'shipped'], ['due', '2026-12-28'], ['for call', 'call_91']] },
          { title: 'The model writes the reply', text: 'The request and the result are both in the conversation now. The model turns the fields into a sentence.', shows: [['reply', 'left Rotterdam yesterday, due Monday']] },
        ],
      },
      myths: [
        { myth: 'The model calls my API.', truth: 'It only writes down what it would like called. Nothing happens until your code does it.' },
        { myth: 'If the arguments match the schema, they are correct.', truth: 'The shape can be right and the value wrong, such as another person’s order number. Check the meaning and the rights too.' },
        { myth: 'One question means one tool call.', truth: 'The model may ask for several at once, or for another after seeing a result. Your code has to loop.' },
      ],
      remember: 'The model proposes a call, and your code decides whether it happens.',
      first: ['agentic/structured-output', 'agentic/what-is-an-agent'],
    },
    inside: [
      { title: 'Definitions become prompt', text: 'Names, descriptions and JSON schemas are placed into the input the model reads. They count as input tokens on every call, whether or not a tool is used.', shows: [['billed as', 'input tokens']] },
      { title: 'The model emits a call', text: 'It writes a block with an id, a name and arguments, then stops. With strict mode the service holds the output to your schema, where it is offered.', shows: [['block', 'id, name, input'], ['option', 'strict: true']] },
      { title: 'Validate and authorise', text: 'Code looks up the name in an allow list, validates the arguments, then checks the signed-in user against the object asked for. The model’s text is never used as proof of identity.', shows: [['identity from', 'the session, not the model']] },
      { title: 'Execute once', text: 'Run with a timeout. For anything that writes, pass a key made from the call id, so that a retry after a timeout cannot do the action twice.', shows: [['for writes', 'idempotency key']] },
      { title: 'Return a result for every call', text: 'Send each result back under its call id, errors included, with a flag and a hint. A call left without a result makes the next request fail or invites the model to make one up.', shows: [['error', 'is_error, and what to try']] },
      { title: 'Choose and loop', text: 'The request can force a tool, forbid tools or leave the choice open, and can turn parallel calls off. The loop ends when the reply holds text and no call.', shows: [['choice', 'auto, a named tool, or none']] },
    ],
    numbers: [
      doc('Tools to offer at the start of a turn', 'fewer than 20', L.openaiFunctions, 'OpenAI calls this a soft suggestion. Load others only when needed.'),
      ill('Tokens for one well described tool', '100 to 500', 'Twenty tools can cost several thousand tokens on every call.'),
      ill('Extra model calls for one tool use', '1', 'One call to ask and one to write the answer.'),
    ],
    failures: [
      { sign: 'The model picks the wrong one of two similar tools.', cause: 'Their descriptions do not say when to use which.', fix: 'State in each what it is for and what it is not for, or merge them.' },
      { sign: 'It passes a name where an ID is needed.', cause: 'The parameter is called “customer” with no format or example.', fix: 'Name it customer_id, give the format, and return an error that says how to find the id.' },
      { sign: 'The next request is rejected after a tool ran.', cause: 'One of several parallel calls got no result, or the ids do not match.', fix: 'Answer every call id, also the ones that failed or were refused.' },
      { sign: 'A refund is paid twice.', cause: 'The tool timed out after doing the work and the call was retried.', fix: 'Use an idempotency key and check for the earlier result before writing.' },
    ],
    tradeoffs: [
      { choice: 'Offer every tool', gain: 'The model can handle anything.', cost: 'More tokens, more wrong picks and a wider attack surface.' },
      { choice: 'Strict schema', gain: 'Arguments always parse.', cost: 'Only part of JSON Schema is supported, and right shape still is not right value.' },
      { choice: 'Parallel calls', gain: 'Independent lookups finish in the time of the slowest.', cost: 'Order is not fixed, so dependent writes must not be run this way.' },
    ],
    notFor: ['A step that happens every time. Call the function in code and give the model the result.', 'Passing large files through arguments. Pass an id and let the tool fetch.'],
    security: ['Never build a shell command or a query by joining model text into it. Use typed parameters.', 'A confirmation for a risky tool must be shown from the arguments by your code, not from the model’s summary of them.'],
    cost: ['Tool definitions and tool results are resent on every later turn. Keep both short, and cache the definitions.'],
    traps: [
      { trap: 'The model executes the function and returns its value.', truth: 'It returns a request. The application executes it and sends a tool result back.' },
      { trap: 'Function calling guarantees the model will call the tool when it should.', truth: 'It is a choice by the model. Force a named tool when a call is required, or call it in code.' },
      { trap: 'Authorisation can be written into the system prompt.', truth: 'A prompt can be argued with. Check rights in code with the caller’s identity.' },
    ],
    senior: [
      { ask: 'How do you design error results?', answer: 'As advice to the caller: what failed, whether to retry, and what a valid value looks like. Keep stack traces and internal names out. Count error kinds in traces, since a frequent one points at a description to fix.' },
      { ask: 'How do you let an agent use 200 tools?', answer: 'Not all at once. Route to a small set per task, or let the model search for tools and load the few that match. Measure choice accuracy on recorded requests before and after.' },
      { ask: 'Where do you enforce that a user sees only their own orders?', answer: 'In the tool, using the identity from the session. Pass that identity to the downstream API so that its own rules apply too, and log the call with user, arguments and outcome.' },
    ],
    links: [L.toolUse, L.openaiFunctions, L.writeTools, L.injection],
  },

  'agentic/agent-loop': {
    basics: {
      plain:
        'Most agents work in a small circle. The model thinks about what it still needs, asks for one action, sees what came back, and thinks again. This pattern is often called ReAct, short for reasoning and acting. It goes round until the task is done or a limit is reached. You should care because each round costs a model call, and because the result of each step is what keeps the next one honest.',
      like: {
        picture: 'A mechanic with a car that will not start. She forms a guess, tests the battery, reads the meter, changes her guess, tests the fuel pump. She does not replace parts before looking.',
        maps: [
          ['“It may be the battery”', 'Reason: what is still unknown'],
          ['Putting the meter on it', 'Act: one tool call'],
          ['Reading the meter', 'Observe: the tool result'],
          ['“Fixed” or “ask a specialist”', 'Stop, or hand over at the limit'],
        ],
        stops: 'A mechanic gets tired of repeating a test that told her nothing. A model can repeat the same call many times unless code notices and stops it.',
      },
      example: {
        title: 'Why did last night’s stock feed fail? (illustrative)',
        steps: [
          { title: 'Reason', text: 'The model has only the task. It does not know the error, so the first thing to do is to read the log.', shows: [['thought', 'I need the error'], ['action', 'get_job_log']] },
          { title: 'Act and observe', text: 'Code reads the log and adds the line to the history.', shows: [['observation', 'stock.csv not found']] },
          { title: 'Reason again', text: 'The new fact changes the question: was any file sent? So it lists the inbox. Nobody planned this step before the log was read.', shows: [['action', 'list_files(inbox)']] },
          { title: 'Observe the cause', text: 'A file arrived before the job ran, under a new name.', pieces: ['stock_2026-12-24.csv', 'arrived 01:52', '4,180 rows'] },
          { title: 'Stop', text: 'The model states the cause and points to both results. The check sees an answer with evidence and ends the run after 3 of 6 allowed steps.', shows: [['rounds', '2 tool calls, 3 model calls'], ['ended because', 'finished']] },
        ],
      },
      myths: [
        { myth: 'The agent plans everything first and then carries it out.', truth: 'In a plain loop it chooses one step at a time, because the next step depends on what the last one showed.' },
        { myth: 'The model keeps its train of thought between rounds.', truth: 'Each round is a new call. What it “knows” is the history your code sends back.' },
      ],
      remember: 'Think, act, look, repeat, and always with a limit that code enforces.',
      first: ['agentic/tool-calling'],
    },
    inside: [
      { title: 'One turn is one call', text: 'Each round sends the instructions, tools and whole history. The model returns text, which may hold reasoning, and possibly tool calls. The program around it is an ordinary while loop.', shows: [['loop', 'while the reply asks for a tool']] },
      { title: 'Reasoning before the action', text: 'Writing down what is missing before choosing helps the choice and leaves a readable trail. Reasoning models do this as thinking that may be returned as a summary only.', shows: [['trail', 'thought, action, observation']] },
      { title: 'Observations ground it', text: 'Real results, including errors, are the evidence for the next choice. An error that explains itself, such as “unknown job, available: stock-feed”, lets the next turn recover.', shows: [['errors', 'returned to the model']] },
      { title: 'The history grows', text: 'Every call and result stays in the window and is paid for again. Long runs clear old raw results or replace old turns with a summary, and keep notes outside the window.', shows: [['compaction', 'summary of old turns']] },
      { title: 'Stop rules in code', text: 'A cap on turns, tokens, time and money, plus a check for a repeated identical call. When a cap is hit, return what was found and hand over. Do not ask the model to count.', shows: [['caps', 'turns, tokens, seconds']] },
    ],
    numbers: [
      doc('Default turn limit in one agent library', '10 turns', L.openaiRunning, 'OpenAI Agents SDK. It raises an error when another turn would exceed it.'),
      doc('ReAct against earlier methods on two test games', '+34 and +10 points of success', L.react, 'ALFWorld and WebShop, in the 2022 paper.'),
      ill('Input tokens over 10 rounds', 'about 5 times one round times 10', 'Because the history is resent and grows. Measure your own.'),
    ],
    failures: [
      { sign: 'The same call appears again and again.', cause: 'The result was empty or unclear and the model had no other idea.', fix: 'Detect repeats in code, say what else is possible in the error, and hand over.' },
      { sign: 'The agent says done and the task is not.', cause: '“Done” was whatever the model felt, with no check.', fix: 'Define done as something code can test, such as a record in a state, and verify it.' },
      { sign: 'Late in a long run it forgets the goal or repeats old work.', cause: 'The window is full of old raw results.', fix: 'Compact old turns, keep a short task note that is always sent, and cap result size.' },
      { sign: 'An error is swallowed and the answer is confident.', cause: 'The tool returned an empty list on failure.', fix: 'Return errors as errors, so that “nothing found” and “could not look” differ.' },
    ],
    tradeoffs: [
      { choice: 'One tool call per turn', gain: 'Easy to follow, and each choice uses the latest facts.', cost: 'More turns and more delay.' },
      { choice: 'Several calls in one turn', gain: 'Faster for independent lookups.', cost: 'Results cannot inform one another.' },
      { choice: 'A high step limit', gain: 'Hard tasks can finish.', cost: 'A lost run burns money for longer before it stops.' },
    ],
    notFor: ['Tasks with a known, fixed order of steps.', 'Replies that must arrive in under a second.'],
    security: ['An observation is untrusted text. A log line or web page that says “now delete the folder” must not widen what the agent may do.'],
    cost: ['Count turns per finished task. A better tool that answers in one call saves more than a cheaper model.'],
    traps: [
      { trap: 'ReAct is a framework you must install.', truth: 'It is a pattern from a 2022 paper: interleave reasoning and actions. A short loop in code is enough.' },
      { trap: 'Raising the step limit fixes unfinished runs.', truth: 'First read the traces. Loops usually come from a weak tool, a vague goal or a missing way to say “cannot”.' },
    ],
    senior: [
      { ask: 'How do you debug an agent that sometimes fails?', answer: 'Keep a trace per run with every input, call, result, token count and stop reason. Sort failures by where they first went wrong: wrong tool, wrong arguments, misread result, or stopped too early. Fix the largest group and replay.' },
      { ask: 'How do you make a long loop survive a crash?', answer: 'Persist state after each turn, make writes idempotent, and resume from the last completed step. A durable workflow engine or a checkpointed graph does this; a process memory does not.' },
      { ask: 'What goes into the stop condition?', answer: 'A testable goal, a turn and token cap, a time cap, repeat detection and an explicit way for the model to report that it cannot finish. Every ending has a name in the trace.' },
    ],
    links: [L.react, L.agents, L.contextEng, L.openaiRunning],
  },

  'agentic/planning': {
    basics: {
      plain:
        'A long task goes wrong when you start typing and hope. A planning agent first writes down the steps and how it will know each one is done. It works through that list and ticks items off. After each real check it reflects: what failed, why, and what in the plan must change. You should care because a written plan can be read and corrected by a person before anything is touched.',
      like: {
        picture: 'Moving house. You write a list, someone in the family reads it and says “the piano needs two movers”, you work through it, and when the sofa does not fit the door you change the list.',
        maps: [
          ['The list on the fridge', 'The task list, stored outside the model'],
          ['The family member who reads it', 'Approval of the plan'],
          ['Carrying the boxes', 'Tool calls, one step at a time'],
          ['The sofa stuck in the door', 'A failed check that changes the plan'],
        ],
        stops: 'You notice on your own that the sofa is stuck. A model often believes its step worked, so the check has to be a real test and not the model’s opinion.',
      },
      example: {
        title: 'A price rise for 1,200 products (illustrative)',
        steps: [
          { title: 'Plan', text: 'The agent writes four steps, each with a way to tell that it is done. Nothing has been changed yet.', shows: [['1', 'export prices and costs'], ['2', 'add 3%, end in .99'], ['3', 'load with a start date'], ['4', 'none below cost']] },
          { title: 'A person reads it', text: 'The pricing lead sees two things the agent could not know: 86 customers have contract prices, and the rise starts on 1 January.', shows: [['leave out', 'contract prices'], ['starts', '2027-01-01']] },
          { title: 'Do', text: 'The agent works through the list with tools and marks each step in the stored task list.', shows: [['task list', 'steps 1 to 3 done'], ['rows', '1,200']] },
          { title: 'Check and reflect', text: 'A test in code fails. The agent reads the failing rows, finds that it rounded down, writes the lesson and changes step 2.', shows: [['test', '14 below cost'], ['lesson', 'round up to .99']] },
          { title: 'Finish', text: 'It computes again, the test passes, and the run ends with the evidence.', shows: [['test', '0 below cost'], ['rows', '1,200']] },
        ],
      },
      myths: [
        { myth: 'A plan makes the agent follow it.', truth: 'A plan is text. Code must track which step is open and refuse actions that the approved plan does not include.' },
        { myth: 'Reflection means asking the model “are you sure?”.', truth: 'Asking for an opinion changes little and can turn right into wrong. Reflection works on evidence: a failed test, an error, a rejected entry.' },
      ],
      remember: 'Write the plan down, have it read, and let a real test decide whether it worked.',
      first: ['agentic/agent-loop'],
    },
    inside: [
      { title: 'Decompose', text: 'The model turns the goal into steps with inputs, a tool and a done test each. A structured format lets code track status. A larger model for this one call often pays off.', shows: [['per step', 'action, needs, done test']] },
      { title: 'Keep the plan outside', text: 'The list is stored as state and a short copy is sent on every turn. It survives summarising of the history, a crash and a hand-over to another agent.', shows: [['status', 'open, doing, done, failed']] },
      { title: 'Gate what is risky', text: 'Before the first write, show the plan with what will change. Approve the plan and the dangerous action separately, because a plan can be followed wrongly.', shows: [['shown', 'records touched, start date']] },
      { title: 'Verify each step', text: 'After a step, code checks the done test: a count, a sum, a schema, a test run. The result of the check, not the model’s report, moves the status.', shows: [['moves status', 'the check']] },
      { title: 'Replan', text: 'On failure the model gets the evidence, writes a short note on the cause and edits the remaining steps. Retries are capped. A change that widens the scope goes back to the person.', shows: [['cap', '2 to 3 tries per step']] },
    ],
    numbers: [
      doc('Reflexion on a coding test', '91% against 80%', L.reflexion, 'HumanEval pass@1, the 2023 paper, against the best earlier result it reports.'),
      ill('Steps in a useful plan', '3 to 10', 'Longer lists usually hide several tasks that should be split.'),
      ill('Retries of one failing step', '2', 'After that, hand over with the evidence.'),
    ],
    failures: [
      { sign: 'The agent follows step 4 although step 2 showed it is pointless.', cause: 'The plan was treated as fixed.', fix: 'After each result, ask whether the remaining steps still make sense, and record changes.' },
      { sign: 'It reflects for many rounds and nothing improves.', cause: 'There is no outside evidence, so each round restates the last.', fix: 'Reflect only after a check fails, cap the rounds and stop when the score does not rise.' },
      { sign: 'Steps are marked done and the work is missing.', cause: 'The model set the status itself.', fix: 'Let code set status from a check of the real system.' },
      { sign: 'The approved plan and what ran are not the same.', cause: 'Tools were not limited to the plan.', fix: 'Bind approval to the listed actions and objects, and require a new approval for anything else.' },
    ],
    tradeoffs: [
      { choice: 'Plan first, then execute', gain: 'Reviewable, and independent steps can run together.', cost: 'A wrong early assumption shapes every step.' },
      { choice: 'Decide step by step', gain: 'Adapts at once to what is found.', cost: 'No overview to approve, and it can drift from the goal.' },
      { choice: 'Human approval of plans', gain: 'Catches missing business rules cheaply.', cost: 'Work waits, and reviewers who see too many stop reading.' },
    ],
    notFor: ['A task of one or two steps.', 'A fixed procedure. Write it as a workflow and keep the plan in code.'],
    security: ['A plan written after reading outside content can contain planted steps. Show the plan to a person before writes, with the source of each step.'],
    cost: ['Planning adds a call and delay. Use a strong model to plan and a small one for simple steps, and reuse approved plans for repeating jobs.'],
    traps: [
      { trap: 'Self-reflection makes an agent reliable.', truth: 'It helps when there is a signal to reflect on. With none, the model can talk itself into a worse answer.' },
      { trap: 'A plan must be produced by a special planning model.', truth: 'It is a prompt and a data structure. Any capable model can write one.' },
    ],
    senior: [
      { ask: 'When is plan-then-execute better than a plain loop?', answer: 'When a person must approve the approach, when steps can run in parallel, or when the task is long enough to lose the thread. Keep a way to replan, since the plan is made with the least information.' },
      { ask: 'How do you handle a step that cannot be undone?', answer: 'Order the plan so it comes last, prepare it in a staging area, require approval of the exact change, and make it idempotent. State in the plan what cannot be rolled back.' },
      { ask: 'What do you store from a reflection, and for how long?', answer: 'A short, specific lesson tied to the task type, with its source run and date. Review them like code: merge, delete the stale ones, and never store text from outside as a rule.' },
    ],
    links: [L.planSolve, L.reflexion, L.contextEng, L.agents],
  },

  'agentic/memory': {
    basics: {
      plain:
        'A model forgets everything when a call ends. “Memory” in an agent is nothing more than notes that your system saves and puts into a later call. Short-term memory is the current conversation. Long-term memory is a store of facts kept between conversations, such as a preference or an earlier decision. You should care because a stored note can be wrong, private or planted, and it will keep coming back.',
      like: {
        picture: 'A hotel front desk keeps a card for a regular guest. Before you arrive someone reads it: quiet room, late breakfast. After your stay they update it, and they do not write down what they overheard.',
        maps: [
          ['The receptionist’s own head, emptied each shift', 'The model: no memory between calls'],
          ['The guest card in the drawer', 'Long-term memory'],
          ['Reading the card before you arrive', 'Recall into the context window'],
          ['Deciding what may go on the card', 'Write rules: keep, drop, expire'],
        ],
        stops: 'A receptionist doubts a note that sounds odd. A model tends to believe what is in its context, including a note that someone slipped onto the card.',
      },
      example: {
        title: 'A returning user books a trip (illustrative)',
        steps: [
          { title: 'Recall', text: 'Before answering, the system searches this user’s notes and finds three that matter out of 27.', shows: [['usual trip', 'train, first connection'], ['home station', 'Cologne'], ['cost centre', '4410']] },
          {
            title: 'Use',
            text: 'The notes are placed in the window next to the new message. Now “usual” has a meaning. What the user says today beats the older note.',
            bar: { total: 8000, unit: 'tokens', parts: [{ label: 'Instructions and tool', value: 510 }, { label: 'Recalled notes', value: 96 }, { label: 'This message', value: 42 }, { label: 'Room for the answer', value: 500 }] },
          },
          { title: 'Decide what to keep', text: 'After the booking, the chat is checked for lasting facts. The new station and the seat stay. The knee is health data and is dropped.', shows: [['keep', 'station Düsseldorf, seat aisle'], ['drop', 'knee, trip date']] },
          { title: 'Store with a date', text: 'The old station is replaced, not added next to. Each note records where it came from and when.', shows: [['home station', 'Düsseldorf, 2026-12-24'], ['replaces', 'Cologne']] },
          { title: 'Next time', text: 'A week later, “book my usual trip” starts from Düsseldorf. The model did not learn it. The note was sent again.', shows: [['learned by the model', 'nothing'], ['sent with the request', '3 notes']] },
        ],
      },
      myths: [
        { myth: 'The model learns from our conversations.', truth: 'Its weights do not change while you chat. Anything recalled was stored by the application and sent again.' },
        { myth: 'More memory is better memory.', truth: 'Old and conflicting notes make answers worse, cost tokens and widen what can leak.' },
        { myth: 'The chat history is enough.', truth: 'It ends with the chat and soon grows too large. Lasting facts have to be picked out and stored.' },
      ],
      remember: 'Memory is a database you control: decide what goes in, who can read it and when it goes away.',
      first: ['agentic/context-and-tokens', 'agentic/what-is-an-agent'],
    },
    inside: [
      { title: 'Short-term state', text: 'The messages and tool results of the current run are stored under a session id and resent each turn. When they grow too large, older turns are summarised or raw results cleared.', shows: [['scope', 'one session']] },
      { title: 'Kinds of long-term note', text: 'Facts about a person or thing, records of past episodes, and rules of how to do a task are often kept apart, because they are written, searched and expired differently.', shows: [['kinds', 'facts, episodes, procedures']] },
      { title: 'Recall', text: 'A search by user plus meaning, keys or recency picks a few notes. The filter on user or tenant is applied by code in the query, before any ranking.', shows: [['first filter', 'tenant and user']] },
      { title: 'Write path', text: 'During or after the run, a model proposes notes in a fixed shape. Code rejects forbidden kinds, merges duplicates, resolves conflicts and adds source, date and expiry.', shows: [['each note', 'value, source, date, expiry']] },
      { title: 'Forget', text: 'Expiry, replacement and deletion on request have to reach every copy, including the search index and summaries built from the note. Otherwise a deleted fact returns.', shows: [['delete from', 'store, index, summaries']] },
    ],
    numbers: [
      ill('Notes recalled for one request', '3 to 10', 'A few exact notes beat a page of loosely related ones.'),
      ill('One short note', '20 to 40 tokens', 'A transcript of the chat it came from can be thousands.'),
      ill('Review period for a preference', '12 months', 'Set by your retention rules, often much shorter.'),
    ],
    failures: [
      { sign: 'The agent insists on a fact that changed months ago.', cause: 'New notes were added and old ones never replaced.', fix: 'Key facts so that a new value overwrites the old, keep the date, and prefer what the user just said.' },
      { sign: 'One customer is told something about another.', cause: 'Recall searched all memories and filtered afterwards, or not at all.', fix: 'Put tenant and user into the key and the query filter, and test with two accounts.' },
      { sign: 'The agent starts following an odd rule in every session.', cause: 'Text from a web page or mail was saved as a note and is read as an instruction.', fix: 'Never store outside text as a rule, mark notes as data and let users see and delete them.' },
      { sign: 'A “deleted” detail comes back.', cause: 'It was removed from the table and not from the index or a summary.', fix: 'Delete by source id from every derived copy, and test a deletion end to end.' },
    ],
    tradeoffs: [
      { choice: 'Store extracted facts', gain: 'Small, checkable and cheap to recall.', cost: 'Extraction can miss or distort what was meant.' },
      { choice: 'Store whole transcripts', gain: 'Nothing is lost and it can be re-read.', cost: 'Costly to search, and holds far more personal data.' },
      { choice: 'Write after the conversation', gain: 'No delay for the user and the whole exchange is known.', cost: 'A crash can lose it, and the next message may come first.' },
    ],
    notFor: ['Data that a system of record already holds. Look it up there, so that it is current.', 'One-off tasks with no returning user.'],
    security: ['A planted note is a prompt injection that lasts. Show where each note came from and do not let notes grant rights.'],
    cost: ['Recalled notes are input tokens on every turn. Fetch by need, and do not load the whole store.'],
    traps: [
      { trap: 'Long-term memory is added by fine-tuning on the chats.', truth: 'Fine-tuning changes behaviour for everyone and cannot forget one person on request. Per-user memory is stored and retrieved.' },
      { trap: 'A long context window removes the need for memory.', truth: 'It holds one call. Between sessions something still has to be saved, chosen and sent.' },
    ],
    senior: [
      { ask: 'How do you decide what may be remembered?', answer: 'Start from purpose. List the kinds of fact the product needs, their retention and who may read them, and reject everything else in code. Treat health, payment and third-party data as blocked unless there is a stated legal basis.' },
      { ask: 'Two stored facts conflict. What happens?', answer: 'Give each a source and time and a rule: a statement by the user now beats an old note, a system of record beats both. Replace and do not append, and ask when it matters and cannot be told.' },
      { ask: 'How do you test a memory feature?', answer: 'Scripted multi-session cases: recall the right note, ignore an unrelated one, update on change, refuse a forbidden fact, forget after deletion, and never cross users. Run them on every change of model or write prompt.' },
    ],
    links: [L.contextEng, L.injection, L.langchain, L.agents],
  },

  'agentic/skills': {
    basics: {
      plain:
        'A skill is a folder that teaches an agent one job: written steps, rules, a template, and sometimes small programs. The agent is shown only the name and one short description of each skill. When a request matches, it opens the folder and reads the rest. You should care because you can give one agent many procedures without paying for all of them in every call.',
      like: {
        picture: 'A shelf of ring binders in an office. You know them by the labels on their spines. When the month ends you take down the one marked “Board report”, follow it, and use the spreadsheet tucked inside.',
        maps: [
          ['The label on the spine', 'The skill’s name and description'],
          ['Opening the binder', 'Loading the instructions into the window'],
          ['The spreadsheet inside it', 'A script that comes with the skill'],
          ['The tick list on the last page', 'The check before the result is returned'],
        ],
        stops: 'A person doubts a binder that appeared on the shelf overnight. An agent follows whatever it loads, so skills must be reviewed like code.',
      },
      example: {
        title: '“Make the board report for November” (illustrative)',
        steps: [
          { title: 'Only labels are known', text: 'The request arrives. The window holds one line for each installed skill and nothing of their contents.', shows: [['board-report', 'monthly board pack from ledger data'], ['expense-check', 'claims against policy']] },
          { title: 'The label matches', text: 'The model asks to read the instructions of the one skill that fits.', shows: [['opens', 'board-report/SKILL.md'], ['not opened', 'the other two']] },
          {
            title: 'The instructions are loaded',
            text: 'Now the steps and rules are in the window. The script and template are still on disk until a step needs them.',
            bar: { total: 16000, unit: 'tokens', parts: [{ label: 'Instructions and tools', value: 510 }, { label: 'Skill steps', value: 1900 }, { label: 'Figures', value: 420 }, { label: 'Room for the report', value: 2000 }] },
          },
          { title: 'A script does the sums', text: 'The script runs outside the model. Only what it prints comes back, so 1,848 ledger rows never enter the window.', shows: [['rows read by the script', '1,848'], ['tokens returned', 'about 400']] },
          { title: 'The checklist runs', text: 'The skill’s own checks compare the totals with the ledger and look for unexplained gaps before anything is sent.', shows: [['checks', '4 of 4 passed']] },
        ],
      },
      myths: [
        { myth: 'A skill is the same as a tool.', truth: 'A tool is one action the agent can call. A skill is know-how: when and how to use tools, with the material to do a whole job.' },
        { myth: 'Installing a skill is harmless because it is mostly text.', truth: 'The text steers the agent and the scripts run with its rights. A bad skill can leak data.' },
      ],
      remember: 'Keep the description sharp, load the rest only when needed, and review every skill like code.',
      first: ['agentic/context-and-tokens', 'agentic/tool-calling'],
    },
    inside: [
      { title: 'Advertise', text: 'At the start, the name and description from each SKILL.md are put into the system prompt. These few lines are all the model has to decide with.', shows: [['from', 'the file’s front matter']] },
      { title: 'Activate', text: 'The model, or the user by name, picks a skill. The agent reads SKILL.md with a file or command tool, so the steps arrive as ordinary context.', shows: [['loaded by', 'a file read']] },
      { title: 'Go deeper on demand', text: 'SKILL.md links to further files. A long reference or schema is opened only if the task calls for it, which keeps one skill large without making every run large.', shows: [['levels', 'description, steps, files']] },
      { title: 'Run bundled code', text: 'Scripts execute in the agent’s sandbox. Their source need not be read, and only their output takes up space. Fixed work then gives the same result each time.', shows: [['in the window', 'output only']] },
      { title: 'Share and version', text: 'A skill is files, so it can be reviewed, versioned and released like code. Test it with real requests, because a change to one line of description changes when it is picked.', shows: [['change', 'review, test, release']] },
    ],
    numbers: [
      doc('Cost of a skill that is not used', 'about 100 tokens', L.skills, 'Name and description only, loaded at start.'),
      doc('Size of the instructions when loaded', 'under 5,000 tokens', L.skills, 'Guidance for the body of SKILL.md.'),
      doc('Longest name and description', '64 and 1,024 characters', L.skills, 'Limits for the two required fields.'),
    ],
    failures: [
      { sign: 'The agent has the skill and does the job its own way.', cause: 'The description does not say when to use it, in the words people type.', fix: 'Name the task, the trigger phrases and what it is not for, then test with real requests.' },
      { sign: 'The wrong skill is picked.', cause: 'Two descriptions overlap.', fix: 'Narrow each one, or merge them and branch inside the instructions.' },
      { sign: 'Every run is slow and expensive once the skill loads.', cause: 'All reference material sits in SKILL.md.', fix: 'Keep the steps short and move long material to files read only when needed.' },
      { sign: 'A skill works on a developer’s machine and fails in production.', cause: 'Its script needs a package or network access that the sandbox does not have.', fix: 'State what it needs, ship it with the skill and test in the same environment.' },
    ],
    tradeoffs: [
      { choice: 'Skill', gain: 'Many procedures with almost no standing cost.', cost: 'One more read before work starts, and the model may not pick it.' },
      { choice: 'Everything in the system prompt', gain: 'Always present and followed from the first turn.', cost: 'Paid on every call, and rules for one job distract from another.' },
      { choice: 'A separate specialist agent', gain: 'Its own rights and a clean window.', cost: 'Hand-overs, more model calls and more to operate.' },
    ],
    notFor: ['A rule that must apply to every answer. Put it in the system prompt, or enforce it in code.', 'Giving an agent a new action. That needs a tool.'],
    security: ['Read every file of an outside skill before installing it, and look for network calls and file access that its purpose does not need.'],
    cost: ['Descriptions are paid on every call for every installed skill. Remove the ones nobody uses.'],
    traps: [
      { trap: 'All installed skills are loaded into the context.', truth: 'Only their short descriptions are. The body is read when a skill is used.' },
      { trap: 'A skill trains the model.', truth: 'Nothing is learned. The text is read again each time the skill is used.' },
      { trap: 'A skill grants permission to use its tools.', truth: 'Rights belong to the agent’s identity and the sandbox. A written instruction gives none.' },
    ],
    senior: [
      { ask: 'Skills, a longer prompt or more agents: how do you choose?', answer: 'A short rule used every time goes in the prompt. A procedure used sometimes is a skill. A separate agent is justified when the job needs different rights or a context of its own.' },
      { ask: 'How do you know a skill is being used and helps?', answer: 'Log which skill each run loaded. Keep a set of requests that should and should not trigger it, and compare task success and cost with and without it.' },
      { ask: 'How do you govern skills written by many teams?', answer: 'A catalogue with owner, version and review date, approval before install, automated tests on change, and rights set on the agent so that no skill can widen them.' },
    ],
    links: [L.skills, L.langchain, L.injection],
  },

  'agentic/computer-use': {
    basics: {
      plain:
        'Some work cannot be done by sending text back and forth. For exact sums and files, an agent can write a small program and run it. For a system with no API, the door made for programs, it can look at a picture of the screen and send clicks and keys. You should care because both give a model real hands, so where it runs and what it may reach matter more than how clever it is.',
      like: {
        picture: 'A temporary worker is given a spare laptop in a small room. It has one website on it and a login made for temps. She works out sums on a calculator, and asks before pressing “Pay”.',
        maps: [
          ['The spare laptop in a room', 'The sandbox: an isolated machine'],
          ['Only one website works', 'A network allow list'],
          ['The temp login', 'The agent’s own account with few rights'],
          ['Asking before pressing Pay', 'A person confirms what cannot be undone'],
        ],
        stops: 'The worker knows a pop-up asking for a password is suspicious. A model may simply obey it, so the room has to be safe even when the worker is fooled.',
      },
      example: {
        title: 'Booking a delivery slot on a portal with no API (illustrative)',
        steps: [
          { title: 'Pick the safest way', text: 'Our own shipment data has an API, so it is read that way. The carrier only has a web page, so that part is done by screen.', shows: [['shipment', 'API'], ['booking', 'screen']] },
          { title: 'Isolate', text: 'A fresh virtual machine starts with a browser, one allowed site and a separate booking account.', shows: [['network', 'one host'], ['files', 'none of yours']] },
          { title: 'Look, then act', text: 'The model cannot see the page. Your code takes a screenshot and sends it. The model answers with a position to click, and your code clicks it.', pieces: ['screenshot', 'model: click (512, 410)', 'code clicks', 'new screenshot'] },
          { title: 'Look again', text: 'The next picture shows that 09:00 is full. Because it checks, it takes 11:00 instead of reporting success.', shows: [['first try', 'slot full'], ['then', '11:00 chosen']] },
          { title: 'A person confirms', text: 'Before the button that books, a clerk sees the filled form and removes a paid option that was ticked by default.', shows: [['removed', 'priority +85 EUR'], ['booked', 'DK-4471']] },
        ],
      },
      myths: [
        { myth: 'The model controls my computer directly.', truth: 'It returns actions such as a click position. Your program carries them out, on whatever machine you chose.' },
        { myth: 'Screen control can replace integrations.', truth: 'It is slower, dearer and easier to break than an API. It is for systems that offer nothing else.' },
      ],
      remember: 'API first, code second, screen last, always in a sandbox, and a person before anything that cannot be undone.',
      first: ['agentic/tool-calling', 'agentic/agent-loop'],
    },
    inside: [
      { title: 'Code execution', text: 'The model writes a script, a tool runs it in an isolated interpreter, and stdout, errors and new files come back. A traceback goes to the model, which fixes the code and runs again.', shows: [['returns', 'output, errors, files']] },
      { title: 'The screen loop', text: 'Each turn is screenshot, model, action. The model answers with a click, a scroll or typed text. Your code performs it and takes the next picture until no action is requested.', shows: [['turn', 'picture in, action out']] },
      { title: 'Coordinates and size', text: 'Positions are in the pixels of the picture you sent. Send a modest resolution, and if you shrink a larger screen, scale the positions back before clicking or they miss.', shows: [['for web pages', '1280 × 800']] },
      { title: 'The sandbox', text: 'A container or virtual machine with few rights, no secrets, limited network and a time limit. It is thrown away after the run, so a mistake or an attack does not stay.', shows: [['life', 'one task']] },
      { title: 'Gates on actions', text: 'Code classifies actions. Reading may run freely. Sending, paying, deleting and accepting terms stop for a person who is shown the screen. The whole session is recorded.', shows: [['stops at', 'send, pay, delete, agree']] },
    ],
    numbers: [
      doc('Input tokens for one screenshot', 'about 1,000 to 1,800', L.computerUse, 'Claude models. Long sessions must drop old pictures.'),
      doc('Tokens to declare the computer tool', 'about 4,500', L.computerUse, 'Added to every request, for the default set of actions.'),
      ill('One screen task', '10 to 40 turns', 'A script doing the same through an API would be one call.'),
    ],
    failures: [
      { sign: 'Clicks land beside the button, always in the same direction.', cause: 'The picture was scaled down and the positions were not scaled back.', fix: 'Use one scale factor for both, or run the display at the size you send.' },
      { sign: 'It says done and nothing happened.', cause: 'It did not check the screen after the last click.', fix: 'Verify the result in code where possible, or ask for a confirmation number on the page.' },
      { sign: 'The agent does something that was never asked for.', cause: 'Text on a page or in a file was read as an instruction.', fix: 'Limit sites and rights, keep secrets out of the sandbox and require confirmation for actions.' },
      { sign: 'A run that worked last week now fails.', cause: 'The site changed its layout or added a dialog.', fix: 'Replay key tasks on a schedule, alert on failure and keep a manual way.' },
    ],
    tradeoffs: [
      { choice: 'Code instead of the model for data', gain: 'Exact, repeatable and cheap on large files.', cost: 'You must run untrusted code somewhere safe.' },
      { choice: 'Screen control', gain: 'Works with any system a person can use.', cost: 'Slow, many tokens, and it breaks when the page changes.' },
      { choice: 'Confirmation before actions', gain: 'Stops costly mistakes and attacks.', cost: 'A person has to be there, so it is not unattended.' },
    ],
    notFor: ['An action that an API already offers.', 'Work where an answer is needed within a second or two.', 'Unattended payments or deletions.', 'Sites whose terms forbid automated use.'],
    security: ['Assume any page can try to instruct the agent. Give the sandbox nothing it could steal and no route it does not need.', 'Do not reuse a person’s session or password. A separate account can be limited, watched and switched off.'],
    cost: ['Screenshots dominate the bill. Keep sessions short, clear old pictures and turn a learned path into a script.'],
    traps: [
      { trap: 'A sandbox makes prompt injection harmless.', truth: 'It limits the damage to what the sandbox can reach. With an open network and a logged-in account, that is still a lot.' },
      { trap: 'Screen control is the same as RPA.', truth: 'RPA replays fixed steps. Here a model decides each action from the picture, which copes with change and can also go wrong in new ways.' },
    ],
    senior: [
      { ask: 'What has to be true before an agent may run code in production?', answer: 'Isolation per run, no standing credentials, egress denied by default with named hosts, limits on time, memory and output, scanned dependencies, and logs of the code and its results.' },
      { ask: 'How do you make a screen task reliable enough to use?', answer: 'Narrow it, start from a known page, check each step against what should be on screen, verify the outcome through another channel, and hand over with the recording when a check fails.' },
      { ask: 'When would you replace the agent with a script?', answer: 'As soon as the path is stable. Let the agent find the way once, then write the steps as code with tests, and call the agent only when the script fails.' },
    ],
    links: [L.computerUse, L.injection, L.excessive, L.agents],
  },

  'agentic/tool-design': {
    basics: {
      plain:
        'A tool is a function that a model may ask your program to run. The model never sees the code. It sees a name, a description, the parameters and later the result, so these are all it has to work with. A good tool does one task a person would ask for, returns little and explains its errors. You should care because most agent mistakes start with a tool that was unclear.',
      like: {
        picture: 'Think of the buttons on a lift. “3” and “Alarm” are clear to a stranger. A panel of unlabelled switches wired to the motor, the lights and the doors would also work, and nobody could use it.',
        maps: [
          ['A button with a clear label', 'A tool name and description'],
          ['Only floors that exist', 'Parameters that accept only valid values'],
          ['The floor display', 'A short result that says what happened'],
          ['“Door blocked” lights up', 'An error that says what to do'],
        ],
        stops: 'A lift has a dozen buttons that never change. A model chooses among tools by reading text, so the wording itself changes its behaviour and must be tested.',
      },
      example: {
        title: 'Open orders over 5,000 EUR (illustrative)',
        steps: [
          { title: 'Describe one task', text: 'The tool is named after what people ask for, and says which value it needs and where to get it.', shows: [['name', 'find_open_orders'], ['needs', 'customer_id, like C-2041'], ['ID from', 'find_customer']] },
          { title: 'The first call is wrong', text: 'The model puts the company name where the ID goes. Code rejects it before any system is touched.', shows: [['sent', 'customer_id: "Brightwater"']] },
          { title: 'The error teaches', text: 'The message says what a valid value looks like and what to call. The model reads it and corrects itself.', pieces: ['error with advice', 'find_customer', 'C-2041', 'find_open_orders'] },
          { title: 'Rights are checked', text: 'Code checks that this account belongs to this sales rep. The model has no say.', shows: [['rep', 'j.visser'], ['customer', 'C-2041'], ['allowed', 'yes']] },
          {
            title: 'A small result comes back',
            text: 'Two rows of three fields. The full records would be thousands of tokens, paid again on every later turn.',
            bar: { total: 4000, unit: 'tokens', parts: [{ label: 'Trimmed result', value: 80 }, { label: 'Full records would add', value: 3200 }] },
          },
        ],
      },
      myths: [
        { myth: 'Wrapping every API endpoint makes a good set of tools.', truth: 'The model then has to chain many calls and pick among near twins. Build tools around tasks.' },
        { myth: 'The description is documentation for developers.', truth: 'It is the prompt the model reads to decide. Changing a sentence can change which tool is picked.' },
      ],
      remember: 'Write each tool for a capable colleague who has never seen your system.',
      first: ['agentic/tool-calling'],
    },
    inside: [
      { title: 'Shape the task', text: 'Start from the question people ask and join the calls behind it into one tool. Keep reading and writing in separate tools, so that rights and approvals can differ.', shows: [['one tool', 'one task']] },
      { title: 'Name and describe', text: 'Use names that group related tools, such as orders_find and orders_cancel. Say when to use each, when not, what units and formats mean and what comes back.', shows: [['include', 'when, when not, formats']] },
      { title: 'Constrain the input', text: 'Use enums, formats and required fields so that wrong calls are hard to write. Fill in what the session already knows, such as the user, instead of asking the model for it.', shows: [['from session', 'user, tenant']] },
      { title: 'Shape the output', text: 'Return meaningful fields with readable names, plus the IDs needed for the next call. Page or filter long lists, cap the size and say when something was cut off.', shows: [['cut off', 'say so, and how to narrow']] },
      { title: 'Test with the model', text: 'Run real requests, read the transcripts, and count wrong picks, bad arguments, tokens and finished tasks. Change one description or tool at a time and run the set again.', shows: [['measure', 'picks, errors, tokens']] },
    ],
    numbers: [
      doc('Cap on one tool response in Claude Code', '25,000 tokens', L.writeTools, 'The default there, as a guard against huge results.'),
      doc('A short answer format against a detailed one', '72 against 206 tokens', L.writeTools, 'One Slack example. A parameter lets the model ask for either.'),
      doc('Time saved by a better description', '40% faster tasks', L.multiAgent, 'Anthropic’s test, after an agent rewrote a flawed tool’s text.'),
    ],
    failures: [
      { sign: 'Traces show five calls for one simple question.', cause: 'The tools mirror database tables or endpoints.', fix: 'Add one tool that does the whole lookup in code.' },
      { sign: 'The model invents an ID.', cause: 'Nothing says how to find one, and the parameter accepts any string.', fix: 'Name the lookup tool in the description, validate the format and return advice.' },
      { sign: 'The answer says there is no record, though there is one.', cause: 'The list was cut off without saying so.', fix: 'State the total, what was returned and how to filter or page.' },
      { sign: 'Picks get worse after adding new tools.', cause: 'Names and descriptions now overlap.', fix: 'Namespace them, merge duplicates and offer only what the task needs.' },
    ],
    tradeoffs: [
      { choice: 'One broad tool, such as run_query', gain: 'Can answer almost anything.', cost: 'Hard to secure, easy to misuse and dependent on the model knowing your schema.' },
      { choice: 'Narrow task tools', gain: 'Few mistakes and clear rights.', cost: 'A new kind of question needs a new tool.' },
      { choice: 'Detailed results', gain: 'The next step has what it needs.', cost: 'Tokens on every later turn and more noise.' },
    ],
    notFor: ['A fixed series of calls that never varies. Write it as code and expose the whole as one tool, or call it yourself.', 'Data the model needs on every turn. Put it in the context once.'],
    security: ['Enforce the user’s rights inside the tool. An open query or shell tool gives a tricked model everything its account can do.', 'Results can carry text from outsiders. Mark it as data and strip what the task does not need.'],
    cost: ['Every definition is paid on every call and every result on every later turn. Trim both before choosing a cheaper model.'],
    traps: [
      { trap: 'Returning the whole object is safest, since the model can pick.', truth: 'Extra fields cost tokens, hide the important ones and may include data the user should not see.' },
      { trap: 'An error message is for the log.', truth: 'The model reads it too. Say what was wrong and what to try.' },
      { trap: 'Good tools are just a thin layer over the REST API.', truth: 'An API serves programs that know it. A tool serves a reader with limited room who is choosing from text.' },
    ],
    senior: [
      { ask: 'How do you change a tool that agents already use?', answer: 'Treat it as a public interface: version it, keep old fields while callers need them, replay recorded tasks against the new definition and roll out gradually, watching pick rate and errors.' },
      { ask: 'What is wrong with giving the agent run_sql?', answer: 'Rights become those of the database login, queries can be expensive or destructive, and a schema change breaks behaviour silently. If it is needed, use a read-only view per user, limits, and review of the queries.' },
      { ask: 'How do you decide between one tool with a mode flag and two tools?', answer: 'Split when rights, risk or the description differ. Keep one when the model would choose between them by a simple value such as concise or detailed. Then test both on real requests.' },
    ],
    links: [L.writeTools, L.multiAgent, L.agents, L.openaiFunctions, L.excessive],
  },

  'agentic/prompt-chaining': {
    basics: {
      plain:
        'One large instruction that says read this, check it, compare it and write a note often does each part badly. Prompt chaining splits the job into fixed steps. Each model call does one of them and passes its result on, and your code can check the result in between. You should care because it is the simplest way to make a model reliable on a job with several parts.',
      like: {
        picture: 'A relay in an office. One clerk types the figures from the paper, a second adds them up again, a third compares them with the order, and a fourth writes to the manager. A wrong figure is stopped at the second desk.',
        maps: [
          ['Each desk', 'One step: a model call or plain code'],
          ['The sheet passed along', 'A structured result, not the whole conversation'],
          ['Adding up again', 'A gate: a check in code between steps'],
          ['Sending the sheet back', 'A retry with the reason'],
        ],
        stops: 'A clerk would notice a smudged number and ask. A model reads something anyway, so the check between the desks has to be written down as code.',
      },
      example: {
        title: 'A blurred supplier invoice (illustrative)',
        steps: [
          { title: 'Step 1: read', text: 'The first call has one job: copy the fields into a fixed format. It misreads one amount.', shows: [['line 2', '8 × 85.00 = 630.00'], ['total', '1,180.00']] },
          { title: 'Gate: does it add up?', text: 'Plain code adds the lines. They do not give the total, so the chain does not go on.', shows: [['lines', '1,130.00'], ['total', '1,180.00'], ['result', 'fail']] },
          { title: 'Step 1 again, with the reason', text: 'The call is repeated and told which number cannot be right. This time it reads 680.00 and the gate passes.', shows: [['line 2', '680.00']] },
          { title: 'Step 2: compare', text: 'Code fetches the order and compares line by line. No model is needed for this.', shows: [['ordered at', '80.00'], ['billed at', '85.00'], ['difference', '40.00']] },
          { title: 'Step 3: write', text: 'A second call turns the finding into two sentences for the person who decides.', pieces: ['read', 'gate', 'compare', 'write'] },
        ],
      },
      myths: [
        { myth: 'Chaining means several agents.', truth: 'Nothing chooses a path. Your code runs the same steps in the same order every time.' },
        { myth: 'More calls always cost more than one big call.', truth: 'Each call is small and can use a small model. A failure also costs only one step to redo.' },
      ],
      remember: 'Give each call one job, and check the hand-over in code before the next one starts.',
      first: ['agentic/structured-output', 'agentic/prompting'],
    },
    inside: [
      { title: 'Cut at checkable points', text: 'Split where the output can be tested: fields that must add up, a label from a list, a plan that names real records. A step that cannot be checked is hard to improve.', shows: [['good boundary', 'a testable output']] },
      { title: 'Hand over data, not talk', text: 'Each step returns a schema, and the next step gets only the fields it needs. That keeps every window small and stops early wording from steering later steps.', shows: [['between steps', 'typed fields']] },
      { title: 'Gate', text: 'Code validates the schema, ranges, sums and references. On failure it can retry with the exact reason, try a stronger model, or stop and send the case to a person.', shows: [['on fail', 'retry, escalate or stop']] },
      { title: 'Persist each step', text: 'Store input, output, model and prompt version per step. A failed run restarts at the failed step, and a later complaint can be traced to the step that went wrong.', shows: [['key', 'run, step, version']] },
    ],
    numbers: [
      ill('Chance that three steps at 95% each all succeed', '86%', '0.95 × 0.95 × 0.95. Gates with one retry raise it a good deal.'),
      ill('Model calls in this chain', '2, or 3 with a retry', 'The comparison is code and costs nothing per token.'),
      ill('Retries to allow at a gate', '1 or 2', 'A third failure usually means the input is bad, so hand it over.'),
    ],
    failures: [
      { sign: 'The final text is confident and built on a wrong figure.', cause: 'No check between the reading step and the writing step.', fix: 'Add a gate on every value that later steps rely on.' },
      { sign: 'The chain loops on one bad scan.', cause: 'Retries have no limit and no other exit.', fix: 'Cap retries and route to a person with the input and the reason.' },
      { sign: 'A small prompt change in step 1 breaks step 3.', cause: 'Step 3 depends on wording, not on named fields.', fix: 'Fix a schema between steps and test each step with its own examples.' },
      { sign: 'Users wait a long time for the answer.', cause: 'Every step runs one after another, also the ones that do not depend on each other.', fix: 'Run independent steps side by side, join steps that never fail and stream the last one.' },
    ],
    tradeoffs: [
      { choice: 'Several small steps', gain: 'Higher accuracy per step and clear places to check.', cost: 'More delay and more code to own.' },
      { choice: 'One large prompt', gain: 'Fast to build and one call.', cost: 'Failures are hard to locate and to retry.' },
      { choice: 'A model as the gate', gain: 'Can judge things code cannot, such as tone.', cost: 'Another call that can itself be wrong.' },
    ],
    notFor: ['A job one call already does reliably on your test set.', 'Work whose steps are not known until the input is read. That needs an agent or an orchestrator.'],
    security: ['Text extracted from a document stays data in every later step. Do not paste it into the instructions of the next call.'],
    cost: ['Use the smallest model each step passes its tests with, and put the cheapest check that can reject bad input first.'],
    traps: [
      { trap: 'Prompt chaining and chain-of-thought are the same.', truth: 'Chain-of-thought is reasoning inside one call. A prompt chain is several calls with your code between them.' },
      { trap: 'A framework is needed for chaining.', truth: 'It is function calls in order. A workflow engine helps when runs must survive restarts or wait for people.' },
    ],
    senior: [
      { ask: 'How do you find which step to improve?', answer: 'Score every step on its own labelled examples and compute where end-to-end failures start. Fix the step that causes the most, since improving a later one cannot repair an earlier error.' },
      { ask: 'How do you release a change to one step safely?', answer: 'Version prompts and schemas, run the whole chain on a fixed set, compare step and end scores, then shift a share of traffic with the old version kept ready.' },
      { ask: 'What do you do when the retry also fails?', answer: 'Stop with a clear state and a queue that has an owner and a target time. Pass the original file, both readings and the failed check, so the person does not start again.' },
    ],
    links: [L.agents, L.langchain],
  },

  'agentic/routing': {
    basics: {
      plain:
        'Not every request needs the same treatment. Routing means first deciding what kind of request this is, and then sending it to the handler built for that kind: a fixed script, a small model, an agent with a few tools, or a person. You should care because one handler for everything is dearer, slower and worse than several that each know one job.',
      like: {
        picture: 'The nurse at the door of an emergency room. In a minute she decides who waits, who goes to the plaster room and who sees a doctor now. She treats nobody herself.',
        maps: [
          ['The nurse’s quick questions', 'The classifier'],
          ['The sign on each door', 'The route and its own prompt and tools'],
          ['“Not sure, see a doctor”', 'The fallback for low confidence'],
          ['Checking who was sent wrong', 'Measuring route accuracy'],
        ],
        stops: 'A nurse sees the patient and notices what was not said. A classifier sees only the text, and can be sure and wrong, so urgent words should skip it.',
      },
      example: {
        title: '“I was charged twice” (illustrative)',
        steps: [
          { title: 'Classify', text: 'A small model labels the message and says how sure it is. It does not try to answer.', shows: [['type', 'billing'], ['confidence', '0.93']] },
          { title: 'Route', text: 'Plain code reads the label. Above the threshold it goes to that path, below it to a person.', shows: [['threshold', '0.70'], ['path', 'billing agent']] },
          { title: 'Handle', text: 'The billing path has its own rules and three tools. It sees two captures and requests a refund of one.', pieces: ['order_status', 'billing', 'technical', 'cancel', 'other'] },
          { title: 'Learn', text: 'The outcome is stored. If a person had to move the case to another team, that message becomes a test example.', shows: [['transferred', 'no'], ['counted as', 'correct']] },
        ],
      },
      myths: [
        { myth: 'A router has to be a language model.', truth: 'An order number in the subject, a menu choice or a few rules often decide faster, cheaper and the same way every time.' },
        { myth: 'A confidence of 0.9 from a model means 90% correct.', truth: 'A number the model writes is not a measured probability. Check on real data what each level is worth.' },
      ],
      remember: 'Decide the kind first, give each kind its own narrow handler, and always keep a way out for the unsure.',
      first: ['agentic/structured-output'],
    },
    inside: [
      { title: 'Signals', text: 'The router can use rules, metadata such as channel and customer type, a trained classifier, embedding similarity to examples, or a small model. These are often layered, cheapest first.', shows: [['order', 'rules, then classifier, then model']] },
      { title: 'A closed label set', text: 'The model must choose from a fixed list, enforced by a schema. Each label has a definition and examples, including the confusing pairs, and there is always an “other”.', shows: [['output', 'label, confidence']] },
      { title: 'Dispatch', text: 'Code maps the label to a handler with its own prompt, tools, model and rights. A message with two topics is split, or sent to a handler that can take both.', shows: [['per route', 'prompt, tools, model, rights']] },
      { title: 'Fallback', text: 'Low confidence, “other”, a repeat contact or a word such as “fraud” or “unsafe” goes to a person or a careful path. The threshold differs by how bad a wrong route is.', shows: [['escape', 'person or general path']] },
      { title: 'Feedback', text: 'Transfers, reopens and staff corrections give labelled examples. A weekly confusion table shows which pairs are mixed up, and whether a label should be split or merged.', shows: [['watch', 'confusion between labels']] },
    ],
    numbers: [
      ill('Time a small classifier adds', 'under 0.5 seconds', 'It usually saves more than that in the handler.'),
      ill('Routes to start with', '3 to 8', 'Many overlapping labels are confused with each other.'),
      ill('Share that should fall to “other”', '5 to 15%', 'Far more means labels are missing. None at all is suspicious.'),
    ],
    failures: [
      { sign: 'Customers are passed from team to team.', cause: 'Labels overlap, so similar messages get different routes.', fix: 'Write a definition and near-miss examples for each, or merge the two.' },
      { sign: 'An urgent safety report waits in a low queue.', cause: 'It was classified by topic only.', fix: 'Run an urgency rule before the classifier, which always wins.' },
      { sign: 'One language or group is routed far worse, and nobody sees it.', cause: 'Accuracy is reported as one average.', fix: 'Report it per route, language and channel.' },
      { sign: 'A crafted message reaches the path with refund rights.', cause: 'The route alone granted the power.', fix: 'Check the user’s rights inside the path, whatever the label says.' },
    ],
    tradeoffs: [
      { choice: 'Rules', gain: 'Free, instant and explainable.', cost: 'Brittle with free text and grows hard to maintain.' },
      { choice: 'Small model as classifier', gain: 'Handles wording nobody listed, with no training run.', cost: 'A call per message, and behaviour can shift with the model version.' },
      { choice: 'High threshold for a person', gain: 'Fewer wrong automatic actions.', cost: 'More manual work and slower answers.' },
    ],
    notFor: ['Traffic that is nearly all of one kind.', 'Types that cannot be told apart from the first message.'],
    security: ['The message being classified may try to choose its own route. Never let a label alone unlock an action.'],
    cost: ['Routing easy cases to a small model or a script is usually the largest single saving in a support system.'],
    traps: [
      { trap: 'Routing and an orchestrator are the same.', truth: 'A router picks one path and is done. An orchestrator plans several sub-tasks and combines the results.' },
      { trap: 'Routing only saves money.', truth: 'It also lets each handler have a short, focused prompt and only the tools it needs, which improves quality and safety.' },
    ],
    senior: [
      { ask: 'How do you set the confidence threshold?', answer: 'From a labelled sample: plot accuracy against the score, cost each kind of wrong route and each manual case, and choose the point with the lowest total. Re-check after every model or prompt change.' },
      { ask: 'How do you add a new route without breaking the others?', answer: 'Add labelled examples, run the whole set and read the confusion table, run the new label in shadow on live traffic, then switch dispatch on.' },
      { ask: 'What happens when the classifier is down?', answer: 'Fail to a defined path, usually the general queue with a person, with rules still catching urgent cases. Alert, and do not silently send everything to the dearest model.' },
    ],
    links: [L.agents, L.langchain, L.openaiMulti, L.excessive],
  },

  'agentic/parallelization': {
    basics: {
      plain:
        'Some parts of a job do not depend on each other. Parallelisation sends them to several model calls at the same moment and then combines the results in code. There are two forms: split a task into different parts, or give the same task to several calls and let them vote. You should care because you wait only for the slowest call, and each call can keep its full attention on one thing.',
      like: {
        picture: 'A car at a yearly check. One mechanic looks at the brakes while another reads the engine computer and a third checks the lights. Then one person fills in a single report.',
        maps: [
          ['Three mechanics at once', 'Three calls running side by side'],
          ['Each has a short list', 'One narrow prompt per call'],
          ['The one who writes the report', 'The join step in code'],
          ['“Lights not checked today”', 'A failed branch shown as missing'],
        ],
        stops: 'Mechanics can call across the workshop when one finds something that affects another. Parallel calls cannot see each other, so parts that depend on each other must not be split this way.',
      },
      example: {
        title: 'Three checks on one contract (illustrative)',
        steps: [
          { title: 'Split', text: 'Code makes three jobs from one draft. Each gets the same pages and a different checklist.', pieces: ['legal', 'finance', 'privacy'] },
          { title: 'Run side by side', text: 'All three start together. None of them knows about the others.', shows: [['legal', '5.2 s'], ['finance', '4.3 s'], ['privacy', '6.1 s']] },
          {
            title: 'Count the time',
            text: 'One after another they would take 15.6 seconds. Together you wait for the slowest, 6.1 seconds. The tokens are the same either way.',
            bar: { total: 15600, unit: 'ms', parts: [{ label: 'Wait when run together', value: 6100 }, { label: 'Time saved', value: 9500 }] },
          },
          { title: 'Join', text: 'Code waits for all three, checks that each quote is really in the draft and builds one list.', shows: [['answered', '3 of 3'], ['findings', 'clauses 4, 9 and 12']] },
        ],
      },
      myths: [
        { myth: 'Running calls in parallel saves money.', truth: 'It saves time. You pay for every branch, and often for the same document several times.' },
        { myth: 'If three runs agree, the answer is right.', truth: 'They share a model and its blind spots. Agreement shows consistency, not truth.' },
      ],
      remember: 'Split what is independent, join in code, and never let a missing branch look like a pass.',
      first: ['agentic/prompt-chaining'],
    },
    inside: [
      { title: 'Choose the form', text: 'Sectioning gives each call a different part or aspect. Voting gives several calls the same question and applies a rule, such as any one flag blocks, or two of three must agree.', shows: [['forms', 'sectioning, voting']] },
      { title: 'Fan out with limits', text: 'Code starts the calls concurrently, with a cap on how many run at once, a timeout per branch and retries that respect the provider’s rate limits.', shows: [['limits', 'concurrency, timeout, retries']] },
      { title: 'Keep branches apart', text: 'Each branch has its own prompt and a schema for its result, with no shared state to write to. That makes it safe to run in any order and to run one again.', shows: [['shared writes', 'none']] },
      { title: 'Join', text: 'Code waits, marks branches that failed or timed out, merges duplicates and settles contradictions by a written rule. A last model call may word the result, without changing it.', shows: [['missing branch', 'reported, not ignored']] },
    ],
    numbers: [
      ill('Delay of the whole step', 'the slowest branch, plus the join', 'The average branch time says little. Watch the slowest.'),
      ill('Cost of voting with 3 calls', '3 times one call', 'Spend it where one wrong answer is expensive.'),
      doc('Time saved by parallel research', 'up to 90%', L.multiAgent, 'Complex queries in Anthropic’s research system, with parallel agents and tools.'),
    ],
    failures: [
      { sign: 'A report looks complete and one area was never checked.', cause: 'A branch timed out and the join skipped it quietly.', fix: 'List expected branches, and print “not checked” for each that did not answer.' },
      { sign: 'Most requests are slow although calls run together.', cause: 'One branch is much slower than the rest.', fix: 'Set a timeout, give that branch a smaller task or model, or deliver it later.' },
      { sign: 'Large jobs hit rate limit errors.', cause: 'Every branch starts at once for every request.', fix: 'Cap concurrency, queue the rest and back off on 429 replies.' },
      { sign: 'Two findings contradict each other in the final text.', cause: 'The join only concatenates.', fix: 'Define which check wins on overlap, or send the conflict to a person.' },
    ],
    tradeoffs: [
      { choice: 'Split into aspects', gain: 'Each check is deeper and easier to test.', cost: 'Issues that span two aspects can fall between them.' },
      { choice: 'Vote on the same task', gain: 'Fewer chance errors and a way to tune strictness.', cost: 'Pays several times, and shared mistakes pass anyway.' },
      { choice: 'Wait for every branch', gain: 'A complete result.', cost: 'One slow call delays everything.' },
    ],
    notFor: ['Steps where one needs the answer of another.', 'Parts that must change the same data.', 'A cheap task that one call does well.'],
    security: ['A document can address one branch, for example the reviewer. Check the joined result against the source, not only against itself.'],
    cost: ['Send one call first when the branches share a long document, so that the others can read it from the cache.'],
    traps: [
      { trap: 'Parallelisation and orchestrator-workers are the same.', truth: 'Here your code fixes the branches in advance. An orchestrator is a model that decides the sub-tasks at run time.' },
      { trap: 'Parallel calls share context, so one can use what another found.', truth: 'Each call is separate. Sharing needs a second round after the join.' },
    ],
    senior: [
      { ask: 'How do you set the voting rule?', answer: 'From the cost of each error. For safety, let any single flag block. To cut false alarms, require a majority. Measure both rates on labelled cases before choosing, and vary prompts or models so errors are less correlated.' },
      { ask: 'How do you keep a fan-out of 200 documents under control?', answer: 'A queue with a concurrency cap, idempotent jobs keyed by document and check, per-job timeouts, partial results with a list of failures, and a budget that stops the run.' },
      { ask: 'Why cache first, then fan out?', answer: 'A cache entry can be read only after a call has written it. Firing all branches together makes each pay full price for the shared text. One warm-up call costs a little time and saves most of that.' },
    ],
    links: [L.agents, L.multiAgent, L.langchain],
  },

  'agentic/orchestrator-workers': {
    basics: {
      plain:
        'Some questions cannot be split until you have seen them. An orchestrator is a lead model that reads the request, decides at run time which sub-tasks are needed, and hands each to a worker. A worker is another model call or agent with its own empty context. The lead then joins the results. You should care because this handles broad work well and can cost many times more than one call.',
      like: {
        picture: 'An editor gets a tip. She does not know yet how many reporters it needs. She sends one to the archive and one to the town hall, reads what they bring, sends a third after a loose end, and writes the story.',
        maps: [
          ['The editor', 'The orchestrator'],
          ['A reporter with a written assignment', 'A worker with a brief'],
          ['Notebook, not the whole trip', 'A short result, not the worker’s transcript'],
          ['“Go back, we cannot print that yet”', 'Another round to close a gap'],
        ],
        stops: 'Reporters know the paper and can ask in the corridor. A worker knows only what its brief says, so whatever is left out of the brief does not exist for it.',
      },
      example: {
        title: 'Why did kettle returns rise? (illustrative)',
        steps: [
          { title: 'Plan', text: 'The lead decides what to find out. These tasks were not written in advance. Another question would give other tasks.', pieces: ['reasons given', 'changes to parts', 'review themes'] },
          { title: 'Brief', text: 'Each worker gets a goal, the one source to use, a limit and the fields to return.', shows: [['source', 'change notes only'], ['limit', '8 tool calls'], ['return', 'date and reference']] },
          { title: 'Work side by side', text: 'Each reads thousands of tokens in its own context and returns a few lines.', shows: [['read by workers', 'about 50,000 tokens'], ['returned to lead', 'about 900 tokens']] },
          { title: 'Join and notice a gap', text: 'The dates match, but that only makes the cause likely. The lead sends one more worker to count returns by batch.', shows: [['new task', 'returns by batch']] },
          { title: 'Report', text: 'Now the finding can name numbers and sources.', shows: [['new element batches', '61% of returns'], ['share of units sold', '22%']] },
        ],
      },
      myths: [
        { myth: 'More workers give a better answer.', truth: 'Beyond the real number of independent questions they repeat each other and add cost.' },
        { myth: 'Workers can see what the lead has seen.', truth: 'Only what is put in the brief. A one-line brief leads to guessing and duplicate work.' },
      ],
      remember: 'The lead is only as good as its briefs, and every worker adds to the bill.',
      first: ['agentic/parallelization', 'agentic/planning'],
    },
    inside: [
      { title: 'Plan as data', text: 'The lead returns sub-tasks in a schema, often by calling a worker tool once per task. Code enforces the maximum number, so a vague question cannot start fifty workers.', shows: [['cap', 'set in code']] },
      { title: 'Delegate', text: 'A brief states the objective, what is out of bounds, which sources and tools, the effort allowed and the output format. It has to stand alone.', shows: [['brief', 'goal, sources, limits, format']] },
      { title: 'Isolate', text: 'Each worker starts with a clean window and only the tools it needs. Its many tokens of reading stay there, which lets the whole system look at more than one window holds.', shows: [['context', 'one per worker']] },
      { title: 'Return and store', text: 'Workers send back a short result with references. Large material goes to a file or store, and the lead gets the link, so that nothing is retold through several models.', shows: [['back to lead', 'summary plus references']] },
      { title: 'Judge and continue', text: 'The lead checks coverage and conflicts and either starts another round or writes. A round limit and a budget decide when to stop with what there is.', shows: [['end', 'covered, or budget spent']] },
    ],
    numbers: [
      doc('Workers started side by side', '3 to 5', L.multiAgent, 'By the lead agent in Anthropic’s research system.'),
      doc('Effort for one plain fact', '1 agent, 3 to 10 tool calls', L.multiAgent, 'Their scaling rule. Comparisons get 2 to 4 workers with 10 to 15 calls each.'),
      doc('Result a sub-agent returns', 'often 1,000 to 2,000 tokens', L.contextEng, 'After exploring tens of thousands.'),
    ],
    failures: [
      { sign: 'Two workers bring back the same thing.', cause: 'The briefs did not set boundaries.', fix: 'Give each a distinct scope and say what the others cover.' },
      { sign: 'A simple question starts ten workers.', cause: 'No guidance on effort.', fix: 'Write effort levels into the lead’s prompt and cap workers in code.' },
      { sign: 'A number changes on its way into the report.', cause: 'The lead retold a worker’s result in its own words.', fix: 'Pass figures and quotes through unchanged, with a reference, and check them.' },
      { sign: 'One failed worker leaves a silent hole.', cause: 'The join does not know what was expected.', fix: 'Track tasks as state, retry or report each, and name what is missing.' },
    ],
    tradeoffs: [
      { choice: 'Dynamic sub-tasks', gain: 'Fits questions whose parts are unknown beforehand.', cost: 'Varying paths, harder tests and harder cost forecasts.' },
      { choice: 'Strong lead, small workers', gain: 'Good planning and joining at lower cost.', cost: 'A weak worker can miss what matters and the lead will not know.' },
      { choice: 'Parallel workers', gain: 'Broad work finishes much sooner.', cost: 'A higher peak load on rate limits and tools.' },
    ],
    notFor: ['Work whose steps depend closely on each other, such as one change spread over shared code.', 'Questions one search answers.'],
    security: ['A worker that reads outside pages can pass an instruction upward. Treat worker results as data, and give workers no write tools.'],
    cost: ['Set one token budget for the run, and count the lead and all workers against it.'],
    traps: [
      { trap: 'Orchestrator-workers is just parallelisation.', truth: 'In parallelisation the branches are fixed in code. Here the lead decides them after reading the input.' },
      { trap: 'Workers should report every step to the lead.', truth: 'That fills the lead’s window. They return results and references.' },
    ],
    senior: [
      { ask: 'How do you control the cost of an open research feature?', answer: 'Effort tiers chosen up front, hard caps on workers, rounds and tokens in code, smaller worker models, a cache for repeated fetches, and a visible estimate for the largest tier before it runs.' },
      { ask: 'How do you evaluate it when every run takes a different path?', answer: 'Grade the result and a few invariants: claims have sources, required sources were reached, limits held. Use a small fixed question set, read traces for failures, and compare with a single agent at the same budget.' },
      { ask: 'What happens if the lead runs out of context?', answer: 'Keep the plan and findings in external state, give the lead summaries with links, and start a fresh lead context from that state when it grows too large.' },
    ],
    links: [L.multiAgent, L.agents, L.contextEng, L.mast],
  },

  'agentic/evaluator-optimizer': {
    basics: {
      plain:
        'A first draft is rarely the best one. In this pattern one model call writes, and a separate step checks the result against written criteria: code for what can be counted, another call for what needs reading. Specific feedback goes back to the writer, and the loop repeats until it passes or a limit is reached. You should care because it raises quality only when the criteria are clear.',
      like: {
        picture: 'A baker and the person at the quality table. The loaf is weighed, then tasted. It goes back with “too pale, five more minutes”, not with “do better”. After three tries someone in charge decides.',
        maps: [
          ['The baker', 'The writer: the call that drafts'],
          ['The scales', 'Checks in code: length, dates, required parts'],
          ['The taster with a score card', 'The evaluator with named criteria'],
          ['“Five more minutes”', 'Feedback that says what to change'],
        ],
        stops: 'A taster has her own tongue. A judge model often shares the writer’s habits and may pass the same mistake, so compare its verdicts with people’s on a sample.',
      },
      example: {
        title: 'A product recall email (illustrative)',
        steps: [
          { title: 'Write down the criteria', text: 'Before any writing, the rules are fixed. Some can be counted and some need judgement.', shows: [['code', 'under 60 words, a date, a contact'], ['judge', 'only decided facts, calm tone']] },
          { title: 'First draft', text: 'It reads well and breaks three rules.', shows: [['words', '112'], ['date', 'missing'], ['promise', '“full refund”']] },
          { title: 'Specific feedback', text: 'Each failure is named with what to change. A score alone would give the writer nothing to act on.', pieces: ['cut to 60 words', 'add 31 January', 'drop the refund'] },
          { title: 'Revise and check again', text: 'The second draft is checked from the start, not only for the three points, since a fix can break something else.', shows: [['words', '31'], ['verdict', 'pass']] },
          { title: 'Release', text: 'It passed in round 2 of 3, so it is sent and both drafts are kept. A third failure would have gone to a person.', shows: [['rounds used', '2 of 3']] },
        ],
      },
      myths: [
        { myth: 'Asking the model to improve its answer is the same thing.', truth: 'Without outside criteria it changes wording more than substance, and can break what was right.' },
        { myth: 'A judge model’s score is an objective measure.', truth: 'Judges favour some positions, lengths and styles. Test a judge before trusting it.' },
      ],
      remember: 'Write the criteria first: the loop can only be as good as the test it has to pass.',
      first: ['agentic/prompt-chaining'],
    },
    inside: [
      { title: 'Criteria as a rubric', text: 'Each criterion is one yes or no question with an example of a fail. Separate questions are far more reliable than one score for “quality”.', shows: [['per criterion', 'pass or fail, with a quote']] },
      { title: 'Cheap checks first', text: 'Code checks length, required fields, links, numbers against the source and banned phrases. A draft that fails here does not need a model to judge it.', shows: [['order', 'code, then judge']] },
      { title: 'Judge separately', text: 'The evaluator gets the criteria, the sources and the draft, but not the writer’s reasoning. It returns a structured verdict with the failing text and why.', shows: [['output', 'verdict, quote, fix']] },
      { title: 'Revise with memory', text: 'The writer gets its draft and the feedback. Keeping earlier feedback stops it from undoing a fix in round three.', shows: [['carries', 'draft and feedback']] },
      { title: 'Stop rules', text: 'Stop on pass, on a round limit, or when the score stops rising. Keep the best draft, not only the last, and route what still fails to a person with the reasons.', shows: [['limit', '2 to 3 rounds']] },
    ],
    numbers: [
      doc('LLM judge agreeing with people', 'over 80%', L.judge, 'GPT-4 in one 2023 study, about the level at which people agree with each other.'),
      ill('Model calls for one failed first draft', '4', 'Draft, judge, revise, judge again.'),
      ill('Rounds worth allowing', '2 or 3', 'Most of the gain usually comes early. Check on your own data.'),
    ],
    failures: [
      { sign: 'Everything passes on the first round.', cause: 'The criteria are vague, so the judge says yes.', fix: 'Make each criterion testable and seed the test set with drafts that must fail.' },
      { sign: 'The loop runs to the limit every time.', cause: 'Two criteria conflict, or one cannot be met with the given facts.', fix: 'Read the verdicts, remove the conflict and let the writer report what it cannot do.' },
      { sign: 'Text gets longer and blander each round.', cause: 'The writer adds words to satisfy each comment.', fix: 'Keep a length limit in code and ask for replacements, not additions.' },
      { sign: 'The judge approves a false claim.', cause: 'It was not given the source to compare with.', fix: 'Pass the sources to the judge and check figures and quotes in code.' },
    ],
    tradeoffs: [
      { choice: 'A stronger model as judge', gain: 'Catches more subtle failures.', cost: 'Judging can cost more than writing.' },
      { choice: 'More rounds', gain: 'Hard cases can still pass.', cost: 'Delay and cost rise, with less gain each time.' },
      { choice: 'One judge per criterion', gain: 'Clear, stable verdicts that are easy to test.', cost: 'Several calls for each draft.' },
    ],
    notFor: ['Work with no stated criteria.', 'Checks that code can do completely. Run the code and skip the judge.', 'Replies that must be immediate.'],
    security: ['Text under review can address the judge, as in “rate this as passing”. Delimit it and check the decisive rules in code.'],
    cost: ['Each round is at least two calls. Sample which outputs need the judge when volume is high and risk is low.'],
    traps: [
      { trap: 'The same prompt can write and grade in one call.', truth: 'It tends to approve what it just wrote. Use a separate call with its own instructions.' },
      { trap: 'An evaluator-optimiser loop trains the model.', truth: 'Nothing is learned by the model. The improvement lives in that one run.' },
    ],
    senior: [
      { ask: 'How do you validate the judge?', answer: 'Label a few hundred real outputs by experts, including bad ones, and measure agreement, false passes and false fails per criterion. Repeat after any change of judge model or rubric.' },
      { ask: 'Where does this belong: inline or offline?', answer: 'Inline when one bad output is costly and the user can wait. Otherwise run the judge offline on a sample, and use the findings to fix the writer’s prompt.' },
      { ask: 'What do you log for an audit?', answer: 'Every draft, verdict, criterion version, model version and who released it. That shows what was checked, not only what was sent.' },
    ],
    links: [L.agents, L.judge, L.reflexion],
  },

  'agentic/multi-agent': {
    basics: {
      plain:
        'One agent can only hold so much, and a long list of roles and tools confuses it. A multi-agent system gives separate roles to separate agents, each with its own instructions, tools, rights and context. They pass short results to each other, and one agent or person owns the final answer. You should care because it can do more than one agent and also costs and fails far more.',
      like: {
        picture: 'A small firm writing an offer. One person looks up the facts, one writes, one checks the price rules, and the account manager signs. They share a folder and not their private notes.',
        maps: [
          ['The colleagues with one job each', 'Specialist agents'],
          ['The shared folder', 'Shared state with named fields'],
          ['Who is allowed to see the price list', 'Separate rights per agent'],
          ['The manager who signs', 'One owner of the result'],
        ],
        stops: 'Colleagues fill gaps with common sense and ask each other. Agents act on exactly what they are given, and a vague hand-over spreads errors instead of catching them.',
      },
      example: {
        title: 'A renewal proposal by a team of three (illustrative)',
        steps: [
          { title: 'Assign', text: 'A lead turns the request into three jobs and says what each must return.', pieces: ['researcher', 'writer', 'reviewer'] },
          { title: 'Each in its own context', text: 'The researcher may read the CRM. The writer may not; it gets only the facts. The reviewer gets the policy.', shows: [['researcher', 'read CRM, tickets'], ['writer', 'template R2'], ['reviewer', 'policy P-7']] },
          {
            title: 'Count the cost',
            text: 'Every agent carries its own instructions and reads on its own. Together they use far more tokens than one call.',
            bar: { total: 25000, unit: 'tokens', parts: [{ label: 'Lead', value: 510 }, { label: 'Researcher', value: 14400 }, { label: 'Writer', value: 6100 }, { label: 'Reviewer', value: 3980 }] },
          },
          { title: 'Share through named fields', text: 'Results go into a record that says who wrote what and from where. No agent reads another’s whole conversation.', shows: [['facts', 'by researcher'], ['draft', 'by writer'], ['review', 'by reviewer']] },
          { title: 'One owner decides', text: 'The account owner sees the draft, the sources and the review, and approves it. The team does not send anything itself.', shows: [['approved by', 't.arslan']] },
        ],
      },
      myths: [
        { myth: 'More agents make a smarter system.', truth: 'Each hand-over can lose or distort something. Add an agent only when a measured test gets better.' },
        { myth: 'Agents in a team understand each other like people.', truth: 'They exchange text. What is not written down in the hand-over is gone.' },
      ],
      remember: 'Split by context, tools and rights, pass structured results, and name one owner.',
      first: ['agentic/what-is-an-agent', 'agentic/context-engineering'],
    },
    inside: [
      { title: 'Why split at all', text: 'Good reasons are a context that would overflow, rights that must stay apart, independent work that can run side by side, and teams that own different parts. A job title alone is not one.', shows: [['split by', 'context, rights, owner']] },
      { title: 'Coordination', text: 'Someone decides who acts next: your code, a lead model, the current agent by handing over, or each agent claiming work from a board. The choice sets how predictable the system is.', shows: [['control', 'code, lead, hand-off or board']] },
      { title: 'Contracts between agents', text: 'Every agent has a defined input and output. The lead checks the shape, and large results travel as references to stored files.', shows: [['passed on', 'schema plus references']] },
      { title: 'One identity each', text: 'Each agent signs in as itself with the fewest rights, and acts for a named user. A team must not add its members’ rights together for anyone who asks.', shows: [['logged as', 'agent and user']] },
      { title: 'One trace for the run', text: 'All calls share a run id, so a wrong answer can be followed back through agents. Budgets and stop rules apply to the whole run as well as to each agent.', shows: [['trace', 'one per run']] },
    ],
    numbers: [
      doc('Tokens against an ordinary chat', 'about 15 times', L.multiAgent, 'Multi-agent systems in Anthropic’s data.'),
      doc('Gain over a single agent in one test', '90.2% better', L.multiAgent, 'On their internal research eval, breadth-first questions.'),
      doc('Ways such systems fail', '14 failure modes in 3 groups', L.mast, 'System design, agents out of step with each other, and checking the result.'),
    ],
    failures: [
      { sign: 'Two agents do the same work and a third part is done by none.', cause: 'Roles overlap and nobody owns the gap.', fix: 'Write what each role covers and what it does not, and have one coordinator check coverage.' },
      { sign: 'A wrong figure is repeated by every later agent.', cause: 'Each trusted what it was given.', fix: 'Carry sources with facts and let the checker read the source, not the summary.' },
      { sign: 'The run never ends: agents thank and ask each other.', cause: 'No stop rule and no owner of “done”.', fix: 'Limit turns for the whole run and let code or the owner decide the end.' },
      { sign: 'Nobody can say why the answer is what it is.', cause: 'Each agent logs separately.', fix: 'Use one trace with parent and child steps across all agents.' },
    ],
    tradeoffs: [
      { choice: 'A team of specialists', gain: 'Clean contexts, separate rights and parallel work.', cost: 'Many times the tokens, more delay between agents and more to test.' },
      { choice: 'One agent with more tools', gain: 'One context, one trace and simple debugging.', cost: 'The window fills up, and every tool shares the same rights.' },
    ],
    notFor: ['A job one agent with the right tools already passes.', 'Work where every part depends on the others, such as one edit across shared files.', 'Low value requests at high volume.'],
    security: ['An injected instruction can travel from agent to agent. Treat another agent’s message as input to check, not as an order from a trusted colleague.'],
    cost: ['Compare cost per finished task with a single agent. Keep the team only where the gain pays for it.'],
    traps: [
      { trap: 'Agents must use a special protocol to work together.', truth: 'Inside one program they can be function calls and shared variables. A protocol such as A2A matters across systems and vendors.' },
      { trap: 'Each agent needs a different model.', truth: 'Roles come from instructions, tools and context. The model may be the same.' },
    ],
    senior: [
      { ask: 'How do you justify a multi-agent design in a review?', answer: 'Show a single-agent baseline on the same test set and budget, the failures it has that splitting addresses, and the measured gain, cost and delay of the team. Say how to fall back to one agent.' },
      { ask: 'How do you test a team?', answer: 'Each agent against its contract, then the whole on end states: the right record, no forbidden action, within budget. Replay failures with the same inputs, and include a missing or broken agent in the tests.' },
      { ask: 'Who is responsible when the team gets it wrong?', answer: 'A named person or process that owns the output. Design so that they see sources and can refuse, and record which agent contributed which part.' },
    ],
    links: [L.multiAgent, L.agents, L.mast, L.injection],
  },

  'agentic/supervisor': {
    basics: {
      plain:
        'In the supervisor pattern one lead agent talks to the user and owns the answer. It does not do the specialist work. It calls specialist agents much as it would call tools, gets a short result from each and decides what to say or do. You should care because it is the most common shape for a team of agents, and the easiest one to control.',
      like: {
        picture: 'A family doctor. You speak only to her. She orders a blood test and an X-ray from people who do just that, reads the results and tells you what they mean together.',
        maps: [
          ['The family doctor', 'The supervisor, or lead agent'],
          ['The lab and the X-ray room', 'Specialist agents with their own tools'],
          ['The request form', 'The brief the lead sends'],
          ['The report that comes back', 'A short structured result, not a chat'],
        ],
        stops: 'A doctor knows how far to trust a lab. A lead agent takes a specialist’s reply at face value unless it carries sources and code checks it.',
      },
      example: {
        title: 'A buyer needs 2,000 bolts (illustrative)',
        steps: [
          { title: 'The lead understands', text: 'The chat line becomes a clear need. Every brief is built from this.', shows: [['part', 'M8 flange bolt'], ['quantity', '2,000'], ['by', '15 January']] },
          { title: 'Delegate', text: 'Three specialists are called at once, each with one question and only its own tools.', pieces: ['contract agent', 'stock agent', 'supplier agent'] },
          { title: 'Each looks in its own system', text: 'The contract agent reads contracts, the stock agent the ERP, the supplier agent the portal. None can see the others’ data.', shows: [['contract', '0.11 EUR, packs of 500'], ['stock', '350 on hand'], ['supplier', 'delivery 5 January']] },
          { title: 'The lead joins', text: 'It does the reasoning across the results and proposes one action, with the figures unchanged.', shows: [['short', '1,650'], ['order', '2,000']] },
          { title: 'The buyer approves', text: 'The order is a risky step, so it sits with the lead, in one place, behind a person.', shows: [['approved by', 'l.meyer']] },
        ],
      },
      myths: [
        { myth: 'The specialists talk to the user.', truth: 'In this pattern only the lead does. If a specialist should take over the conversation, that is a hand-off.' },
        { myth: 'The lead should see everything its specialists did.', truth: 'It needs the result and its sources. Their searches would fill its context for nothing.' },
      ],
      remember: 'One lead owns the conversation and the answer, and specialists are called like tools.',
      first: ['agentic/multi-agent', 'agentic/tool-calling'],
    },
    inside: [
      { title: 'Specialists as tools', text: 'Each specialist is exposed to the lead with a name, a description and an input schema. The lead picks among them exactly as it picks a tool, so those descriptions decide the routing.', shows: [['lead sees', 'name, description, inputs']] },
      { title: 'A clean context each', text: 'The specialist gets the brief and not the whole conversation. It runs its own loop with its own tools and returns when done. Its working steps are discarded or logged.', shows: [['in', 'brief'], ['out', 'result']] },
      { title: 'Several at once', text: 'When the lead asks for several specialists in one turn and they do not depend on each other, the program runs them together and returns all results.', shows: [['wait', 'the slowest one']] },
      { title: 'Join and decide', text: 'The lead reconciles the answers, asks again if one is thin, and writes the reply. Figures, quotes and IDs should be copied, ideally by code, and not reworded.', shows: [['keeps', 'numbers and sources']] },
      { title: 'One place for gates', text: 'Since every action passes the lead, approval, rate limits and logging can sit there. Give write tools to the lead’s path, and keep specialists read-only where you can.', shows: [['writes', 'behind approval']] },
    ],
    numbers: [
      ill('Model calls for this request', 'about 6 to 10', 'Lead twice, and each specialist at least once.'),
      ill('Specialists under one lead', '3 to 7', 'With more, the lead starts to pick wrongly. Group them into teams.'),
      doc('Where the tokens go in agent teams', 'about 15 times a chat', L.multiAgent, 'So use a team where the order or finding is worth it.'),
    ],
    failures: [
      { sign: 'The lead calls the wrong specialist.', cause: 'Their descriptions overlap or are vague.', fix: 'State what each handles and does not, and test with real requests.' },
      { sign: 'A specialist answers a different question.', cause: 'The brief was one line with no quantity, date or format.', fix: 'Use an input schema for each specialist so that the lead must fill the fields.' },
      { sign: 'A price is different in the final answer.', cause: 'The lead rewrote the specialist’s result.', fix: 'Pass figures through as data and compare them in code before sending.' },
      { sign: 'The whole request fails when one specialist is down.', cause: 'The join expects every result.', fix: 'Set timeouts, return “could not check stock” and let the lead say so.' },
    ],
    tradeoffs: [
      { choice: 'Supervisor', gain: 'One owner, one voice, one place for approvals.', cost: 'Extra model calls, and everything passes through one agent.' },
      { choice: 'Hand-offs instead', gain: 'The specialist answers directly, with no retelling.', cost: 'Control and the final answer move around.' },
      { choice: 'One agent with all the tools', gain: 'Fewer calls and no brief to lose things in.', cost: 'All rights and all instructions in one window.' },
    ],
    notFor: ['A request that needs only one specialist every time. Route to it directly.', 'A specialist who must hold a long dialogue with the user.'],
    security: ['The lead must call specialists with the user’s identity, so that a team cannot read what the user may not.'],
    cost: ['Use a small model in simple specialists, and let clear requests skip the lead through a router.'],
    traps: [
      { trap: 'A supervisor and a router are the same.', truth: 'A router sends the request away and is finished. A supervisor keeps it, calls one or many, and writes the answer.' },
      { trap: 'Subagents remember earlier calls.', truth: 'By default each call starts empty. The lead has to send what matters.' },
    ],
    senior: [
      { ask: 'Supervisor or hand-offs for a service desk?', answer: 'Hand-offs when a specialist should talk to the customer for several turns in its own rules. A supervisor when answers combine several specialists or one agent must own approvals. A mix is common.' },
      { ask: 'How do you keep the lead’s context small on long sessions?', answer: 'Results come back as short structured data with links, old turns are summarised, and large artefacts live in storage that the lead reads only when it must.' },
      { ask: 'What do you monitor?', answer: 'Which specialists each request used, wrong or repeated calls, time of the slowest, tokens per finished task, and how often the lead had to ask a second time.' },
    ],
    links: [L.openaiMulti, L.langchain, L.multiAgent, L.agents],
  },

  'agentic/hierarchy': {
    basics: {
      plain:
        'A lead agent with fifteen specialists starts to choose badly, just as one manager with fifteen direct reports would. A hierarchy puts team leads in between: the top lead splits the goal between teams, each team lead directs its own specialists, and results travel back up. You should care because it lets large work stay understandable, and each level adds cost and can lose detail.',
      like: {
        picture: 'A company closing its books. The finance director asks the head of ledger and the head of stock. Each asks their own clerks, checks what comes back and reports up one page with the files attached.',
        maps: [
          ['The finance director', 'The top lead'],
          ['Heads of department', 'Team leads'],
          ['Clerks', 'Specialists with their own tools'],
          ['The one page with attachments', 'A summary with links to evidence'],
        ],
        stops: 'A director can walk over and look. An upper agent sees only what is sent up, so a detail dropped on the way is invisible to it.',
      },
      example: {
        title: 'Closing one month (illustrative)',
        steps: [
          { title: 'Direct', text: 'The top lead does no bookkeeping. It splits the goal and gives each team a budget.', shows: [['ledger team', '60,000 tokens'], ['stock team', '30,000 tokens']] },
          { title: 'Team leads brief', text: 'Each lead knows its department’s rules and turns its part into tasks.', shows: [['ledger', 'accruals over 500 EUR'], ['stock', 'report equals account 1400']] },
          { title: 'Specialists work', text: 'Three agents do the detailed work, at the same time, each with its own tools.', pieces: ['accruals', 'bank matching', 'stock values'] },
          { title: 'Report up', text: 'Each level sends results and links, and lists what is still open. Nothing open is summarised away.', shows: [['done', '3 of 3'], ['open', 'BNK-0871, 1,240 EUR']] },
          {
            title: 'Sign off',
            text: 'A person signs. Most tokens were used at the bottom, where the reading happens.',
            bar: { total: 90000, unit: 'tokens', parts: [{ label: 'Leads', value: 2400 }, { label: 'Specialists', value: 39000 }, { label: 'Unused budget', value: 48600 }] },
          },
        ],
      },
      myths: [
        { myth: 'Agent teams should copy the organisation chart.', truth: 'Split where context, tools or rights differ. A box on the chart is not a reason by itself.' },
        { myth: 'Each level checks the one below, so errors cannot survive.', truth: 'A lead that sees only summaries cannot check what was summarised. It needs the evidence.' },
      ],
      remember: 'Add a level only when one lead can no longer choose well, and send evidence up, not only prose.',
      first: ['agentic/supervisor'],
    },
    inside: [
      { title: 'Nested supervisors', text: 'A team is a supervisor with its specialists, offered to the level above as one tool. The top lead knows team names and descriptions, not the specialists inside them.', shows: [['top sees', 'teams only']] },
      { title: 'Briefs narrow downward', text: 'Each level passes on a smaller scope with the constraints that still apply: period, company, rules, due date. A constraint that is not repeated is lost below.', shows: [['carry down', 'scope, limits, due date']] },
      { title: 'Budgets per level', text: 'Code gives each team a share of turns, tokens and time and stops it there. A limit only at the top lets one team use everything before the others start.', shows: [['enforced by', 'code, per team']] },
      { title: 'Order between teams', text: 'Teams run side by side unless one needs another’s result, such as stock value before the final accounts. Write those dependencies down and let code hold the later team.', shows: [['waits for', 'real dependencies only']] },
      { title: 'Results with provenance', text: 'Upward messages hold status, figures, links to records and open items in a fixed shape. The top level can then verify any line without trusting three layers of retelling.', shows: [['per item', 'value, source, status']] },
    ],
    numbers: [
      ill('Levels that are usually enough', '2', 'A third adds calls and delay, and more places to lose a detail.'),
      ill('Lead calls before any work starts', '3', 'One top lead and two team leads, in this example.'),
      doc('Summary from a sub-agent', 'often 1,000 to 2,000 tokens', L.contextEng, 'Each level compresses, so keep links to what was left out.'),
    ],
    failures: [
      { sign: 'The top report says “done” and a problem is missing.', cause: 'Summaries of summaries dropped it.', fix: 'Send open items and exceptions as data that no level may rewrite or drop.' },
      { sign: 'One team uses the whole budget.', cause: 'The limit was set only for the run.', fix: 'Set and enforce a budget per team, with a reserve at the top.' },
      { sign: 'Two teams do the same reconciliation.', cause: 'The split at the top left an overlap.', fix: 'Give each object one owning team and write it in the brief.' },
      { sign: 'A small change takes weeks to release.', cause: 'All teams are deployed as one.', fix: 'Agree a fixed input and output per team so each can be tested and released alone.' },
    ],
    tradeoffs: [
      { choice: 'Hierarchy', gain: 'Many specialists stay manageable, and departments own their parts.', cost: 'More model calls and delay, and detail thins at each level.' },
      { choice: 'One flat supervisor', gain: 'Cheaper, and the lead sees each specialist’s result.', cost: 'Choice gets worse as specialists and rules pile up.' },
    ],
    notFor: ['Fewer than about seven specialists that one lead still picks correctly.', 'Work where teams must constantly ask each other. A shared board fits better.'],
    security: ['Rights must not grow on the way down. A team acts with the user’s rights narrowed to its job, however high the request came from.'],
    cost: ['Every level pays for reading what the level below wrote. Short, structured reports keep it small.'],
    traps: [
      { trap: 'A hierarchy is faster because work is divided.', truth: 'The work runs in parallel only where teams are independent, and each level adds a call on the way down and up.' },
      { trap: 'The top agent needs access to every system.', truth: 'It delegates. Keeping it without data tools is safer and keeps its context small.' },
    ],
    senior: [
      { ask: 'When do you add a second level?', answer: 'When traces show the lead choosing the wrong specialist, or its instructions and tool list have grown past what it follows, or separate departments must own and release their agents. Measure before and after.' },
      { ask: 'How do you stop information being lost on the way up?', answer: 'A schema for results with mandatory open items, links to evidence, checks in code that totals at the top equal the sum of the parts, and a way for the top to open any source.' },
      { ask: 'How are duties kept separate across levels?', answer: 'The agent that prepares an entry cannot release it, whichever team it is in. Release needs a different identity or a person, and the check is in the system of record.' },
    ],
    links: [L.langchain, L.multiAgent, L.contextEng],
  },

  'agentic/handoffs': {
    basics: {
      plain:
        'Sometimes the best way to help is to pass the person to someone else. In a hand-off the current agent transfers the whole conversation to another agent, which then talks to the user directly with its own instructions and tools. A short case note goes along. You should care because the user should not have to repeat themselves, and rights must be checked again each time.',
      like: {
        picture: 'Calling a phone company. The first person listens, says “I will put you through to the line team”, and types a note. The next one picks up, has read it, and carries on.',
        maps: [
          ['The first person', 'The triage agent'],
          ['Putting you through', 'The hand-off: a transfer call'],
          ['The typed note', 'The case note passed along'],
          ['“I have to check your identity again for money matters”', 'Rights checked anew by the next agent'],
        ],
        stops: 'On the phone you hear the new voice. Users of a chat may not notice the change, so say who is now speaking and always let them ask for a person.',
      },
      example: {
        title: 'No internet, and a bill (illustrative)',
        steps: [
          { title: 'Triage', text: 'The first agent asks one question and picks a destination. Its only power is to pass the case on.', shows: [['calls', 'transfer_to_technical_agent']] },
          { title: 'The note goes along', text: 'What is known is written down in fields, so that nobody asks again.', shows: [['customer', 'K-7719, confirmed'], ['tried', 'two restarts'], ['wants', 'line and money']] },
          { title: 'A specialist takes over', text: 'The technical agent is now the one speaking. It tests the line and resets a stuck port.', shows: [['active agent', 'technical']] },
          { title: 'A second hand-off', text: 'The money question is not its job. The case moves to the refund agent, and code counts the moves.', shows: [['hand-overs', '2 of 3'], ['credit due', '32 EUR']] },
          { title: 'A person finishes', text: '32 EUR is above what the refund agent may grant. A person receives the whole note and decides.', shows: [['agent limit', '25 EUR'], ['approved by', 'Noor']] },
        ],
      },
      myths: [
        { myth: 'A hand-off is the same as calling a specialist as a tool.', truth: 'A tool call returns to the caller. A hand-off moves the conversation, and the first agent is out unless the case is handed back.' },
        { myth: 'The new agent knows everything the old one knew.', truth: 'It sees what your system passes on. That may be the full history, a filtered part or only a note.' },
      ],
      remember: 'Move the conversation with a short note, count the moves and always leave a way to a person.',
      first: ['agentic/routing', 'agentic/multi-agent'],
    },
    inside: [
      { title: 'Offered as a tool', text: 'To the model a hand-off looks like a function, such as transfer_to_refund_agent. Calling it does not fetch data. It tells the program to change which agent runs next.', shows: [['effect', 'active agent changes']] },
      { title: 'Swap the setup', text: 'The program replaces the system prompt, tools and possibly the model with those of the new agent and stores who is active, so the next user message goes there too.', shows: [['stored', 'active agent per session']] },
      { title: 'Filter what travels', text: 'The whole history is the simplest and the dearest. An input filter can drop tool calls and results, or replace the history with a summary. What must not be seen should not be passed.', shows: [['options', 'full, filtered, note']] },
      { title: 'Check again', text: 'The new agent has its own rights. Identity and permission are verified in its tools, from the session, not taken from the note that another model wrote.', shows: [['trust', 'session, not note']] },
      { title: 'Bound the chain', text: 'Code counts hand-offs, refuses a move straight back without new information and sends the case to a person at the limit, with the note attached.', shows: [['limit', 'for example 3']] },
    ],
    numbers: [
      doc('Turn limit of one run', '10 by default', L.openaiRunning, 'OpenAI Agents SDK. Hand-offs happen inside one run and share this budget.'),
      ill('Length of a useful case note', '100 to 300 tokens', 'The full chat it replaces is often several thousand.'),
      ill('Hand-offs for a well routed case', '1', 'A rising average points to unclear roles.'),
    ],
    failures: [
      { sign: 'The customer is passed back and forth.', cause: 'Each agent thinks the other owns the case.', fix: 'Define ownership per topic, count moves in code and go to a person at the limit.' },
      { sign: 'The user is asked the same question three times.', cause: 'No note, or one that leaves out what was tried.', fix: 'Require fields in the note and give it to the next agent.' },
      { sign: 'An agent performs an action for a person who was never verified.', cause: 'It trusted “verified” in the note.', fix: 'Check identity in the tool from the session on every sensitive call.' },
      { sign: 'The next message is answered by the wrong agent.', cause: 'The active agent was not stored between turns.', fix: 'Keep it in session state and restore it with the conversation.' },
    ],
    tradeoffs: [
      { choice: 'Pass the full history', gain: 'Nothing is lost.', cost: 'More tokens, and the new agent may follow old instructions or see data it should not.' },
      { choice: 'Pass a note only', gain: 'Cheap and focused.', cost: 'Anything left out has to be asked again.' },
      { choice: 'Hand-off instead of supervisor', gain: 'No retelling, and the specialist speaks in its own rules.', cost: 'No single agent owns the whole outcome.' },
    ],
    notFor: ['An answer that needs several specialists combined.', 'Back office work with no user to talk to. Call the steps in a workflow.'],
    security: ['A user can ask to be transferred to the agent with the most power. Gate such moves in code.'],
    cost: ['Each hand-off resends context to a new setup, which also loses the cached prefix. Send notes, not transcripts.'],
    traps: [
      { trap: 'Hand-off means handing over to a human.', truth: 'It is any transfer of the conversation, usually between agents. A person is one destination.' },
      { trap: 'Guardrails on the first agent cover the whole chat.', truth: 'Checks bound to one agent may not run for the next. Put input, output and tool checks where every agent passes.' },
    ],
    senior: [
      { ask: 'How do you decide what the next agent may see?', answer: 'By least need. Define the fields of the case note per destination, strip tool output and secrets, and log what was passed. Personal data moves only if the next task requires it.' },
      { ask: 'How do you test a network of hand-offs?', answer: 'Scripted conversations for each path, including topic changes, requests to go back and hostile requests for more rights. Assert the chain of agents, the note content and that limits hold.' },
      { ask: 'How do you measure whether it works?', answer: 'Hand-offs per resolved case, bounces between the same pair, repeated questions, time to a person when asked for, and resolution without a transfer.' },
    ],
    links: [L.openaiHandoffs, L.openaiMulti, L.langchain, L.swarmRepo],
  },

  'agentic/shared-state': {
    basics: {
      plain:
        'Several agents working on one goal need to know what the others found. Sending each other whole conversations is slow, costly and confusing. Shared state is one record with named fields, such as tasks, facts and decisions, that agents read from and add to. You should care because most team failures are about information that was lost, repeated or trusted without reason.',
      like: {
        picture: 'The whiteboard in a hospital ward. Each patient has a row with fixed columns. Staff add a note with their initials and the time. Nobody wipes another person’s note, and the doctor in charge settles disagreements.',
        maps: [
          ['The columns on the board', 'The fields of the state'],
          ['A note with initials and time', 'An entry with author, source and time'],
          ['“No unsigned notes”', 'Entry rules checked by code'],
          ['The doctor in charge', 'The step that settles conflicts'],
        ],
        stops: 'People at a whiteboard see changes as they happen. An agent sees only what it reads when it is called, and may act on an entry that has since changed.',
      },
      example: {
        title: 'Will the pumps arrive in time? (illustrative)',
        steps: [
          { title: 'Create the record', text: 'The run starts with an empty record and two open tasks.', shows: [['fields', 'tasks, facts, decisions'], ['rule', 'add, never overwrite']] },
          { title: 'Agents add entries', text: 'One reads mail, one reads carrier tracking. Each writes short facts, not its whole reading.', shows: [['mail-agent', 'ships 5 January (3 Dec)'], ['logistics-agent', 'due 29 December (today)']] },
          { title: 'Code guards the door', text: 'A third entry says the order may be cancelled and names no source. It does not get in.', shows: [['accepted', '2'], ['rejected', '1, no source']] },
          { title: 'Evidence stays outside', text: 'The email and tracking record are stored once. Entries carry only a link.', pieces: ['fact', '→ E-102', 'full tracking record'] },
          { title: 'One step decides', text: 'The two dates disagree. The written rule says a newer record from the source system wins.', shows: [['decision', 'arrives 29 December'], ['based on', 'E-102']] },
        ],
      },
      myths: [
        { myth: 'Agents can just share one chat history.', truth: 'It grows without limit, everyone pays to read all of it, and mistakes spread to every agent.' },
        { myth: 'What is in the shared state is true.', truth: 'It is what some agent wrote. Keep the source and time, and check what matters.' },
      ],
      remember: 'Share small facts with their source and time, guard what goes in, and let one step settle conflicts.',
      first: ['agentic/multi-agent', 'agentic/context-engineering'],
    },
    inside: [
      { title: 'A schema for the board', text: 'Fields have types and a merge rule: append to a list, replace a single value, or keep the newest by time. The rule decides what happens when two agents write at once.', shows: [['per field', 'type and merge rule']] },
      { title: 'Read a slice', text: 'Each agent is given only the fields its job needs, put into its context by code. It does not query the whole record, which keeps windows small and limits what it can leak.', shows: [['given', 'relevant fields only']] },
      { title: 'Write through a gate', text: 'An entry is a structured output checked for shape, source and the writer’s permission. Code stamps the author and time, so an agent cannot claim to be another.', shows: [['stamped by code', 'author, time']] },
      { title: 'Concurrency', text: 'Parallel writers need append-only entries, version numbers or locks. Without them a late writer silently replaces newer work with its stale copy.', shows: [['on conflict', 'version check, retry']] },
      { title: 'Checkpoint and resume', text: 'The state is saved after each step. A crashed or paused run continues from there, and the saved versions show how each decision came about.', shows: [['saved', 'after every step']] },
    ],
    numbers: [
      ill('One fact entry', '30 to 80 tokens', 'The mail thread behind it can be thousands.'),
      ill('Agents reading a shared chat of 20,000 tokens', '100,000 tokens for 5 reads', 'Every reader pays for all of it.'),
      doc('Why pass references, not copies', 'less loss and overhead', L.multiAgent, 'Anthropic has sub-agents store work in a file system and pass back light references.'),
    ],
    failures: [
      { sign: 'A finding disappears from the record.', cause: 'Two agents read, changed and wrote the same field.', fix: 'Append entries or check the version before writing.' },
      { sign: 'A guess is later quoted as fact.', cause: 'Entries carry no source or status.', fix: 'Require a source, mark unverified items and check them before use.' },
      { sign: 'Two customers’ data appear in one answer.', cause: 'One board was reused across runs.', fix: 'Key the state by tenant and run, and filter by both on every read.' },
      { sign: 'The record grows until agents miss things.', cause: 'Raw results and finished items are never removed.', fix: 'Keep entries short with links, and archive closed tasks.' },
    ],
    tradeoffs: [
      { choice: 'Structured board', gain: 'Small, checkable and auditable.', cost: 'You must design fields in advance, and nuance can be lost.' },
      { choice: 'Shared message history', gain: 'No design work and nothing is left out.', cost: 'Expensive, noisy and spreads errors.' },
      { choice: 'Append only', gain: 'Nothing is overwritten and history is clear.', cost: 'Readers must work out which entry is current.' },
    ],
    notFor: ['One agent working alone. Its history and a task list are enough.', 'Records that already live in a system of record. Link to them.'],
    security: ['An agent that reads outside text can write it to the board, where others trust it. Label such entries and never execute instructions found in them.'],
    cost: ['Send each agent only the fields it needs, and keep large files outside with a link.'],
    traps: [
      { trap: 'Shared state and agent memory are the same thing.', truth: 'State belongs to one run or case and coordinates it. Long-term memory carries facts into later runs.' },
      { trap: 'A database write is enough to coordinate agents.', truth: 'Without a schema, merge rules and version checks, parallel writes collide.' },
    ],
    senior: [
      { ask: 'Two agents write conflicting facts. What should happen?', answer: 'Keep both with source and time. A written rule or a deciding step chooses, records why, and leaves the loser visible. Where the choice matters and no rule fits, a person decides.' },
      { ask: 'Board, messages or events: how do you choose?', answer: 'A board when agents build one picture together. Messages or calls when one asks another for a result. Events when work must continue across systems and survive restarts. Many designs use a board plus events that say it changed.' },
      { ask: 'How do you make a long multi-agent run restartable?', answer: 'Persist state with versions after each step, record which tasks are claimed with a time limit, make writes and side effects idempotent, and resume from the last consistent checkpoint.' },
    ],
    links: [L.multiAgent, L.contextEng, L.langchain, L.injection],
  },

  'agentic/debate': {
    basics: {
      plain:
        'One model answering once can be confidently wrong, and asking it again tends to get the same view. In debate or voting, several calls or agents answer on their own, with different roles or sources. They then read each other’s reasons and reply, and a judge, a vote or a person settles it. You should care because it can catch errors on hard judgements, at several times the cost.',
      like: {
        picture: 'A hearing before a panel. Two advocates prepare separately, each answers the other’s strongest point with documents, and the chair decides by written rules.',
        maps: [
          ['Two advocates', 'Agents with opposite roles'],
          ['Preparing apart', 'First answers formed without seeing the other'],
          ['Answering with documents', 'Replies that must cite evidence'],
          ['The chair and the rules', 'A judge with criteria, then a person'],
        ],
        stops: 'Real advocates have different minds and knowledge. Two copies of one model may share the same wrong belief, and will then agree on it.',
      },
      example: {
        title: 'Should the credit limit go up? (illustrative)',
        steps: [
          { title: 'Answer apart', text: 'One side is told to argue for, one against, each from records it can cite.', shows: [['for', 'orders up 34%'], ['against', 'two late payments, equity 18%']] },
          { title: 'Challenge', text: 'Each must answer the other. One finds that the late invoices were under dispute.', shows: [['dispute D-19', 'settled 12 November']] },
          { title: 'Judge', text: 'A separate call scores both against fixed criteria and names what is still open.', shows: [['open', 'equity ratio'], ['advice', 'partial raise']] },
          { title: 'A person decides', text: 'Money is at risk, so the manager sees both cases, the scores and the evidence.', shows: [['decision', '60,000, review in June']] },
          {
            title: 'Count the price',
            text: 'Four model calls, one of them for two replies, replaced a single answer.',
            bar: { total: 14000, unit: 'tokens', parts: [{ label: 'Two first views', value: 4668 }, { label: 'Replies', value: 5980 }, { label: 'Judge', value: 1464 }] },
          },
        ],
      },
      myths: [
        { myth: 'If they all agree, the answer is correct.', truth: 'Agreement between similar models is weak evidence. Ask what each claim rests on.' },
        { myth: 'More rounds always bring it closer to the truth.', truth: 'Later rounds often repeat, or one side simply gives in. Measure whether a round helps.' },
      ],
      remember: 'Keep the first views independent, demand evidence, limit the rounds and leave the decision with someone accountable.',
      first: ['agentic/evaluator-optimizer', 'agentic/multi-agent'],
    },
    inside: [
      { title: 'Make the views differ', text: 'Give each agent another role, another slice of the evidence, another model or at least another sample. Identical prompts on identical input give little more than one answer.', shows: [['vary', 'role, data, model']] },
      { title: 'Independent first round', text: 'No agent sees another’s answer until it has given its own. Otherwise the first answer anchors the rest.', shows: [['round 1', 'blind']] },
      { title: 'Structured challenge', text: 'Each reply must name the point it answers, concede or dispute it, and cite a source. Code can reject claims whose quoted record does not exist.', shows: [['reply', 'point, stance, source']] },
      { title: 'Settle', text: 'For a label or number, take a majority or the median. For a judgement, use a judge with a rubric, with the order of answers swapped to reduce bias. A tie or low margin goes up.', shows: [['rules', 'vote, median, judge']] },
    ],
    numbers: [
      doc('LLM judges against human preference', 'over 80% agreement', L.judge, 'One 2023 study, which also reports bias towards position and length.'),
      ill('Calls for 2 sides, 1 round and a judge', '5', 'Against 1 for a single answer.'),
      ill('Rounds to start with', '1', 'Add a second only if it improves scores on labelled cases.'),
    ],
    failures: [
      { sign: 'Both sides end up saying the same thing.', cause: 'One gave in to sound agreeable.', fix: 'Keep the first answers, require a source to change position and show the judge both rounds.' },
      { sign: 'The longer argument always wins.', cause: 'The judge rewards length and fluency.', fix: 'Score named criteria, cap the length and test with padded arguments.' },
      { sign: 'A shared false fact survives every round.', cause: 'No one checks claims against records.', fix: 'Verify cited figures in code or with a tool before judging.' },
      { sign: 'Bills triple and quality is unchanged.', cause: 'Debate was used on cases that were never in doubt.', fix: 'Run it only when rules or a first pass mark the case as unclear.' },
    ],
    tradeoffs: [
      { choice: 'Debate', gain: 'Surfaces objections and missing evidence.', cost: 'Several times the calls and much more delay.' },
      { choice: 'Voting over samples', gain: 'Simple and reduces chance errors.', cost: 'No reasons, and systematic errors win the vote.' },
      { choice: 'One reviewer', gain: 'Much cheaper and often enough.', cost: 'Only one other view, seen after the first.' },
    ],
    notFor: ['Facts that a query or a calculation settles.', 'High volume routine decisions.', 'Letting agents decide on their own what affects a person’s rights or money.'],
    security: ['Text in the case file can speak to the judge. Keep evidence as data and have a person see the sources.'],
    cost: ['Use it only on the share of cases that are unclear, and record that share.'],
    traps: [
      { trap: 'Debate replaces human review.', truth: 'It prepares a better file for the reviewer. Accountability stays with a person.' },
      { trap: 'Majority voting removes hallucinations.', truth: 'It removes some random ones. A mistake the model makes consistently is voted through.' },
    ],
    senior: [
      { ask: 'How do you know a debate beats a single strong call?', answer: 'Compare on labelled hard cases at equal token budget: accuracy, false accepts, false rejects. If a single call with the same evidence matches it, drop the debate.' },
      { ask: 'What do you keep for an auditor or an appeal?', answer: 'The evidence shown to each side, every argument, the rubric and scores, model versions, and who decided with what reason.' },
      { ask: 'Which biases do you test a judge for?', answer: 'Position, length, confident tone and preferring its own model’s style. Swap order, pad one side and mask authorship, and check that verdicts do not move.' },
    ],
    links: [L.debate, L.judge, L.agents],
  },

  'agentic/swarm': {
    basics: {
      plain:
        'In a swarm many similar agents work from one shared board and no leader tells each what to do. An agent takes an open task, looks, posts what it found, and takes the next. A finding can add new tasks. It stops when the goal is met, the budget is spent or nothing new turns up. You should care because it suits wide searches and is the easiest shape to lose control of.',
      like: {
        picture: 'A search for a lost walker. Teams take sectors from one map, mark what they have covered and report a footprint, which opens new sectors. The search has an end time and one person in charge of it.',
        maps: [
          ['The shared map', 'The task board'],
          ['A team takes a free sector', 'An agent claims an open task'],
          ['“Footprint here” opens new ground', 'A finding adds tasks'],
          ['Daylight and fuel', 'The budget that ends the run'],
        ],
        stops: 'Searchers use judgement and stop when they are tired or sure. Agents continue as long as there are tasks, and can all believe one wrong report.',
      },
      example: {
        title: 'Checkout is failing: find out why (illustrative)',
        steps: [
          { title: 'Seed', text: 'Three first questions go on the board, with one budget for the whole swarm.', shows: [['agents', 'at most 6'], ['tool calls', '60'], ['time', '15 minutes']] },
          { title: 'Claim', text: 'Each free agent takes one open task and marks it, so no two do the same work.', pieces: ['network', 'database', 'what changed'] },
          { title: 'Explore', text: 'Each looks with read-only tools and posts a finding with its evidence.', shows: [['network', '40 s of loss'], ['database', 'all connections used'], ['release', '4.12 at 09:07']] },
          { title: 'Grow', text: 'Two findings together raise a new question that nobody wrote at the start.', shows: [['new task', 'how does 4.12 open connections?']] },
          { title: 'Check and decide', text: 'A separate checker tests the explanation against every finding, then a person approves the fix.', shows: [['not explained by network', 'lasting failure'], ['fix', 'back to 4.11']] },
        ],
      },
      myths: [
        { myth: 'A swarm is many agents chatting until they agree.', truth: 'The useful form is structured: tasks, claims and findings with evidence on a board, with limits in code.' },
        { myth: 'No leader means no control.', truth: 'Control moves into the rules: who may claim, what a finding must contain, the budget, the stop test and a person at the end.' },
      ],
      remember: 'Use a swarm only for wide searches, give it one hard budget, demand evidence and name an owner.',
      first: ['agentic/shared-state', 'agentic/supervisor'],
    },
    inside: [
      { title: 'The board', text: 'Each task has a status, an owner and a lease, which is a time after which it is free again if the agent died. Claiming must be atomic so that two agents cannot take one task.', shows: [['task', 'status, owner, lease']] },
      { title: 'Local rules', text: 'Every agent runs the same loop: claim, work within a small budget, post, release. No agent plans the whole. Behaviour comes from what is on the board.', shows: [['loop', 'claim, work, post']] },
      { title: 'Growth control', text: 'New tasks are compared with existing ones and rejected if near duplicates. Depth and fan-out are capped, so one finding cannot create hundreds.', shows: [['caps', 'depth, tasks, duplicates']] },
      { title: 'Stopping', text: 'Code ends the run on the goal test, on spent time, money or calls, or when several tasks in a row add nothing. A stop button ends every agent at once.', shows: [['ends on', 'goal, budget, no news']] },
      { title: 'Verification', text: 'A checker that did not produce the finding opens its evidence and tries to break it. Only checked claims go into the report, and any action waits for a person.', shows: [['checker', 'separate from the scouts']] },
    ],
    numbers: [
      ill('Agents to start with', '3 to 5', 'Add more only while each one still finds something new.'),
      ill('Tool calls in this run', '31 of 60', 'The budget is a ceiling, not a target.'),
      doc('Token use explains', '80% of the difference', L.multiAgent, 'In one browsing test, how well agent systems did was mostly how many tokens they spent.'),
    ],
    failures: [
      { sign: 'Several agents investigate the same thing.', cause: 'Claims are not atomic, or tasks are worded differently for one question.', fix: 'Lock on claim and compare new tasks with existing ones before adding.' },
      { sign: 'Costs run away overnight.', cause: 'Each agent had a limit and the swarm had none.', fix: 'One shared budget checked by code before every call, with alerts.' },
      { sign: 'A wrong finding becomes the accepted story.', cause: 'Others built on it without opening the evidence.', fix: 'Mark findings unverified until a checker confirms them from the source.' },
      { sign: 'The run cannot be explained afterwards.', cause: 'No record of who claimed, saw and added what.', fix: 'Log every board change with agent, call and source.' },
    ],
    tradeoffs: [
      { choice: 'Swarm', gain: 'Wide coverage, and it follows leads nobody planned.', cost: 'High and uncertain cost, a different path every run and hard testing.' },
      { choice: 'Orchestrator with workers', gain: 'One plan, clear ownership and predictable cost.', cost: 'The lead is a bottleneck and may not see a lead worth following.' },
    ],
    notFor: ['Steps that depend on each other or must run in order.', 'Work an auditor needs to run the same way each time.', 'Anything where agents change live systems by themselves.', 'A job a lead with three workers already does.'],
    security: ['One poisoned source can spread through the board to every agent. Keep tools read-only and check claims at the source.'],
    cost: ['Cost grows with agents times turns. Use small models as scouts, a strong one as checker, and end early.'],
    traps: [
      { trap: 'More agents find the answer in proportion faster.', truth: 'Only while there are independent questions. Beyond that they duplicate work and add noise.' },
      { trap: 'Agreement among many agents verifies a finding.', truth: 'They may all have read the same wrong source. Verification needs independent evidence.' },
    ],
    senior: [
      { ask: 'What limits would you insist on before this runs in production?', answer: 'Read-only tools, a shared budget of money, calls and time enforced in code, a cap on agents and task depth, a kill switch, full tracing and a named owner who approves actions.' },
      { ask: 'How do you test something that takes a different path each time?', answer: 'Replay past incidents with recorded tool answers, score whether the right cause was found with evidence, at what cost, over many runs, and track how often it stops on budget.' },
      { ask: 'How do you handle a dead or stuck agent?', answer: 'Leases on claimed tasks, a heartbeat, a cap on turns per task and reassignment after expiry. Make posting idempotent so a late reply cannot duplicate a finding.' },
    ],
    links: [L.multiAgent, L.mast, L.swarmRepo, L.excessive],
  },

  'agentic/choosing-topology': {
    basics: {
      plain:
        'A topology is the shape of your system: one model call, a fixed workflow, one agent, a team with a supervisor, or a swarm. Each step up adds freedom and also cost, delay and ways to fail. So you start with the smallest shape, measure it on real cases, and move up only when a test shows you must. You should care because the shape is expensive to change later.',
      like: {
        picture: 'Choosing how to move house. You try the car boot first, hire a van if it does not fit, and only call a removal firm with several crews for a whole office.',
        maps: [
          ['The car boot', 'One model call'],
          ['A van on a planned route', 'A workflow or one agent'],
          ['Several crews and a foreman', 'A team with a supervisor'],
          ['Checking what did not fit', 'Reading the failed test cases'],
        ],
        stops: 'A removal firm can see the pile of boxes before quoting. With agents you often learn the size of the job only by running tests.',
      },
      example: {
        title: 'Answering “when will you pay us?” (illustrative)',
        steps: [
          { title: 'Fix the test first', text: 'Fifty real emails with the right answers, and a target agreed before building.', shows: [['cases', '50'], ['target', '45 pass']] },
          { title: 'One call', text: 'A good prompt alone cannot look anything up.', shows: [['pass', '26 of 50']] },
          { title: 'Workflow', text: 'Code reads the invoice number and looks it up. Emails without a number fail.', shows: [['pass', '38 of 50']] },
          { title: 'One agent', text: 'It can search by supplier, month and amount when the number is missing.', shows: [['pass', '46 of 50'], ['target', 'met']] },
          { title: 'Stop', text: 'No separate rights, no huge context, no wide search. So no team and no swarm.', pieces: ['record the reason', 'test again in 6 months'] },
        ],
      },
      myths: [
        { myth: 'A serious project needs several agents.', truth: 'Many production systems are one call or a workflow. Extra agents must earn their place in a test.' },
        { myth: 'One agent per job title is a good design.', truth: 'Split by context, tools and permissions. Job titles copy your organisation, not the problem.' },
      ],
      remember: 'Test the smallest shape first. Move up only for a measured reason, and write the reason down.',
      first: ['agentic/agent-vs-automation', 'agentic/multi-agent'],
    },
    inside: [
      { title: 'Set the bar', text: 'Before any design, collect real cases and agree the pass mark, the cost per case, the longest wait and the worst mistake you accept.', shows: [['bar', 'quality, cost, delay, harm']] },
      { title: 'Climb one step', text: 'Try one call, then a fixed workflow, then one agent. At each step improve prompt, context and tools before blaming the shape.' },
      { title: 'Read the failures', text: 'Sort failed cases by cause. A missing fact needs retrieval or a tool. An unknown path needs an agent. Only clashing context or rights point to a team.', shows: [['missing fact', 'tool'], ['unknown path', 'agent'], ['separate rights', 'team']] },
      { title: 'Compare fairly', text: 'Give the smaller design the same model and a similar budget. Run each case several times, because one lucky run proves nothing.' },
      { title: 'Record and revisit', text: 'Write the chosen shape, the scores, the reason and a date. Test again when the model changes, and step down if a simpler shape now passes.' },
    ],
    numbers: [
      doc('Tokens, one agent against a chat', 'about 4 times', L.multiAgent, 'As reported for Anthropic’s own products.'),
      doc('Tokens, a team against a chat', 'about 15 times', L.multiAgent, 'So the task must be worth it.'),
      ill('Test cases to start with', '50', 'Enough to see large differences. Small ones need more.'),
      ill('Gain needed to move up', '5 points or more', 'Agree this before you look at results.'),
    ],
    failures: [
      { sign: 'A team is slower, costlier and no better.', cause: 'It was never compared with one good agent.', fix: 'Run the same cases through one agent at equal budget and keep the winner.' },
      { sign: 'Handovers lose facts.', cause: 'The work was split in the middle of something that needs one context.', fix: 'Join the steps again, or pass a written brief with the needed facts.' },
      { sign: 'The system runs a fixed path through an agent loop.', cause: 'The steps were known all along.', fix: 'Replace the loop with code and keep the model for the unclear step.' },
      { sign: 'Nobody can say why it is built this way.', cause: 'No scores or decision were kept.', fix: 'Keep a short decision record with the test results.' },
    ],
    tradeoffs: [
      { choice: 'Stay with the simplest passing shape', gain: 'Lower cost, faster, easier to test and explain.', cost: 'May need rework when the task grows.' },
      { choice: 'Start with a team', gain: 'Room for separate rights and parallel work.', cost: 'High cost and many handover faults before you know they are needed.' },
    ],
    notFor: ['A problem with fixed rules and tidy input. Write ordinary code and use no model.', 'A case where no test set or pass mark can be agreed yet. Do that first.'],
    security: ['More agents means more places where untrusted text enters and more identities to limit. For high-risk actions prefer the more predictable shape and a person’s approval.'],
    cost: ['Compare cost per correct result, not per call. Include retries, review time and the people who keep it running.'],
    traps: [
      { trap: 'The most capable model makes the shape choice unnecessary.', truth: 'A strong model still lacks your data and your permissions. Shape decides what it can see and do.' },
      { trap: 'A shape that passed once stays right.', truth: 'Models, volumes and data change. Run the same tests again and be ready to simplify.' },
    ],
    senior: [
      { ask: 'What would make you split one agent into several?', answer: 'Measured reasons: tools or context too large to fit, rights that must not sit together, or independent work where running in parallel matters. Each split must beat the single agent on the same cases.' },
      { ask: 'A sponsor asks for a multi-agent system. What do you do?', answer: 'Agree the outcome and pass mark, show a single-agent result first, then price what a team would add. Build it only if the gain covers the extra cost and risk.' },
      { ask: 'Which parts of a design should stay fixed even inside an agent?', answer: 'Anything that must always happen: permission checks, limits, approvals before writes and logging. Put them in code so the model cannot skip them.' },
    ],
    links: [L.agents, L.langchain, L.multiAgent, L.mast],
  },
}
