/**
 * Agents and teams of agents, from the first idea to senior level.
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
          { title: 'A person reads it', text: 'The pricing lead sees two things the agent could not know: 86 customers have contract prices, and the rise starts on 1 January.', shows: [['change', 'leave contract prices out'], ['change', 'valid from 2027-01-01']] },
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
}
