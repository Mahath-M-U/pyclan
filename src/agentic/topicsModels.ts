import { EX_BPE, EX_FUSION, EX_SAMPLE } from './examples'
import { SRC } from './sources'
import type { TopicText } from './topics'

/** How models work, how to talk to them, and the newer ways to give them knowledge and skills. */
export const MODEL_TOPICS: TopicText[] = [
  {
    id: 'big-picture',
    title: 'The whole system in one picture',
    summary: 'One request passes through a model, its knowledge, its tools, a team of agents and a set of controls. Every part in this picture has its own topic.',
    body: [
      'Read the path from top to bottom if you are new: how a model reads and writes text, how to instruct it, how to give it knowledge, how one agent works, how several work together, then how to make the system cheaper, faster and safe enough for a company.',
      'You rarely need all of it. Many useful systems stop at one model call with good context. Each part you add should fix a problem you have measured.',
    ],
    pitfalls: ['Starting at the end of the path. A swarm built on poor prompts and poor retrieval is a costly way to get poor answers.'],
    sources: [SRC.anthropicAgents, SRC.contextEngineering],
  },
  {
    id: 'tokenizer',
    title: 'The tokeniser: how text becomes numbers',
    summary: 'A model never sees letters or words. A tokeniser first cuts the text into pieces called tokens and swaps each for a number.',
    body: [
      'Most tokenisers learn their pieces with byte pair encoding (BPE). It starts from single characters or bytes, finds the pair that appears together most often, joins it into a new piece, and repeats thousands of times. Common words end up as one token; rare words, names and codes are spelled out in several. Sennrich et al. introduced this for translation, so that a fixed vocabulary could still write any word.',
      'The tokeniser is fixed before the model is trained, and each model family has its own. The same sentence can be 20 tokens in one model and 26 in another, so token counts and prices do not carry over. OpenAI’s tiktoken page gives about four bytes per token as an average for its tokenisers; text in many other languages, code, and long IDs usually takes more tokens.',
      'It also explains some odd mistakes. A model asked to count the letters in a word sees one or two numbers, not letters.',
    ],
    terms: [
      ['Tokeniser', 'The program that turns text into token numbers and back again.'],
      ['Vocabulary', 'The fixed list of tokens a model knows, each with its number.'],
      ['Byte pair encoding (BPE)', 'Building a vocabulary by joining the most frequent neighbouring pair again and again.'],
      ['Special token', 'A token that marks structure, such as the end of a message, rather than text.'],
    ],
    pitfalls: ['Estimating cost by counting words. Count tokens with the provider’s own counter for the model you will use.', 'Reusing token limits after changing model. Measure again: the Claude pricing page says its newer tokeniser makes about 30% more tokens from the same text.'],
    code: { label: 'Learn a tiny vocabulary with byte pair encoding', lines: EX_BPE, note: 'Real tokenisers learn from huge amounts of text and keep the merge rules, so the same text always splits the same way.' },
    sources: [SRC.bpePaper, SRC.sentencePiece, SRC.tiktoken, SRC.claudePricing],
  },
  {
    id: 'transformer',
    title: 'Inside the model: vectors, attention and layers',
    summary: 'Each token becomes a list of numbers, and layer after layer lets every token look at the others until the last one holds a good guess for what comes next.',
    body: [
      'The model looks up a vector for each token number and adds information about its position. Then come many identical layers. In each, attention lets a token gather information from other tokens, so “it” can pick up what “it” refers to, and a small network then processes each token on its own.',
      'The Transformer paper (Vaswani et al.) showed that attention alone was enough, without reading the text strictly one step after another. That made training far easier to run in parallel, and it is still the base of most language models.',
      'Attention compares tokens with each other, so the work grows quickly with length. This is one reason long prompts are slower and dearer. Some models use a mixture of experts: many small networks per layer, with only a few switched on for each token, which gives a bigger model for a similar cost per token.',
    ],
    terms: [
      ['Attention', 'The step where each token weighs up which other tokens matter to it.'],
      ['Layer', 'One round of attention and processing. Large models stack many.'],
      ['Parameters (weights)', 'The numbers learned in training. They stay fixed while you use the model.'],
      ['Mixture of experts (MoE)', 'A design where only some parts of the model run for each token.'],
    ],
    pitfalls: ['Thinking the model looks facts up. Its knowledge is spread through the weights, so it can be out of date or mixed up. Give it the facts.'],
    sources: [SRC.attentionPaper, SRC.switchPaper, SRC.contextEngineering],
  },
  {
    id: 'next-token',
    title: 'Writing the answer: one token at a time',
    summary: 'The model scores every token in its vocabulary, one is picked, it is added to the text, and the whole step runs again until the answer ends.',
    body: [
      'The scores become probabilities. Always taking the likeliest token gives safe but often flat and repetitive text, as Holtzman et al. showed, so systems usually sample. Temperature sharpens or flattens the probabilities; top-p keeps only the likeliest tokens that together reach a share such as 0.9.',
      'Because tokens come one after another, a long answer takes longer than a short one, whatever the question. Streaming shows the tokens as they arrive, which feels faster but is not.',
      'Sampling is also why the same question can give two different answers. A low temperature reduces the variation but does not promise the same text every time. Some newer models no longer let you set these values, so check the documentation.',
    ],
    terms: [
      ['Temperature', 'A setting that makes sampling more cautious (low) or more varied (high).'],
      ['Top-p (nucleus sampling)', 'Sampling only from the likeliest tokens that together reach a chosen probability.'],
      ['Inference', 'Running a trained model to get an answer.'],
      ['Hallucination', 'Fluent text that is not true. The model picks likely words; likely is not the same as correct.'],
    ],
    pitfalls: ['Using temperature 0 as a promise of correct or identical answers. It is neither: test, and check facts against a source.'],
    code: { label: 'Temperature and top-p by hand', lines: EX_SAMPLE },
    sources: [SRC.nucleusPaper, SRC.claudeLatency],
  },
  {
    id: 'training',
    title: 'How a model is trained',
    summary: 'First it learns to predict text from a huge collection, then people’s examples and preferences teach it to be a helpful assistant.',
    body: [
      'Pre-training is the long, costly part: the model reads an enormous amount of text and learns to predict the next token. The result knows a lot but only continues text.',
      'Post-training turns it into an assistant. In the InstructGPT work (Ouyang et al.), people wrote good answers for the model to copy, then ranked its answers, and the model was trained towards what people preferred. Reviewers preferred the small model trained this way to the original one more than 100 times its size.',
      'For you, two things follow. The model has a cut-off date after which it knows nothing, and its behaviour comes from training you did not control. Your levers are the prompt, the context, the tools and, sometimes, fine-tuning.',
    ],
    terms: [
      ['Pre-training', 'Learning to predict text from a very large collection.'],
      ['Post-training', 'Further training that teaches a model to follow instructions and behave well.'],
      ['RLHF (reinforcement learning from human feedback)', 'Training a model towards answers that people ranked higher.'],
      ['Knowledge cut-off', 'The date after which the model’s training data stops.'],
    ],
    pitfalls: ['Asking about recent events or your own company without giving sources.'],
    sources: [SRC.instructPaper],
  },
  {
    id: 'reasoning-models',
    title: 'Reasoning models: thinking before answering',
    summary: 'A reasoning model writes working-out tokens before its answer, which helps on hard problems and costs time and money on easy ones.',
    body: [
      'Wei et al. showed that models solve multi-step problems better when they write the steps first. Reasoning models build this in: they produce thinking tokens, then the answer.',
      'Most providers now let you say how hard to think, or let the model decide. The Claude docs, for example, describe adaptive thinking, where the model decides for each request, and an effort setting that trades thoroughness against tokens.',
      'Thinking is usually billed as output, the dearer kind of token. Use more of it for planning, analysis and code, and less for sorting, extraction and short replies.',
    ],
    terms: [
      ['Chain of thought', 'Intermediate steps a model writes on the way to an answer.'],
      ['Thinking tokens', 'Tokens a model spends on working out before it answers. They count towards cost and time.'],
      ['Effort', 'A setting for how many tokens a model may spend on a request.'],
    ],
    useWhen: ['The task has several steps, constraints or trade-offs.', 'A wrong answer costs far more than a slower one.'],
    avoidWhen: ['The task is a simple lookup, label or rewrite.', 'The user is waiting for a reply within a second.'],
    pitfalls: ['Treating the visible reasoning as proof. Check the answer itself.', 'Leaving the highest effort on for everything. Raise it only where your tests improve.'],
    sources: [SRC.cotPaper, SRC.claudeThinking, SRC.claudeEffort],
  },

  // Talking to models
  {
    id: 'prompting',
    title: 'Prompts that hold up in production',
    summary: 'A good prompt says who the reader is, what to do, what to use, what to return and what to do when unsure.',
    body: [
      'Write the prompt as you would brief a capable new colleague who cannot ask questions. Give the goal and the reason, the facts to use, the rules that matter, the format to return, and one or two examples of a good answer.',
      'Put lasting rules in the system prompt and the day’s data in the user message, and mark where the data starts and ends. That keeps instructions and content apart, which helps quality and makes hidden instructions in documents easier to resist.',
      'Always say what to do when the answer is not there. “If the policy does not cover it, say so and name the finance team” prevents more bad answers than any amount of “be accurate”.',
    ],
    terms: [
      ['System prompt', 'Instructions that apply to the whole conversation, set by the builder.'],
      ['Zero-shot', 'Asking without any worked example.'],
      ['Prompt template', 'A stored prompt with gaps that code fills in, kept under version control.'],
    ],
    pitfalls: ['Piling on rules after each mistake. Rewrite the prompt instead, and re-run your test cases.', 'Prompts kept in chat threads or people’s notes. Store them with the code and review changes.'],
    sources: [SRC.contextEngineering, SRC.cotPaper],
  },
  {
    id: 'structured-output',
    title: 'Structured output: answers code can read',
    summary: 'Give the model a schema and it returns JSON with your fields, so the next step is ordinary code instead of guesswork on free text.',
    body: [
      'Most business uses end in a system, not a chat: an invoice record, a ticket category, a risk score. Describe the fields as a JSON schema and use the provider’s structured output feature, which steers the model to match it.',
      'A valid shape is not a correct value. The total can be a number and still be the wrong number, so check the business rules in code: totals add up, the supplier exists, the date is possible.',
      'Allow for “not found”. If every field is required, the model has to put something there, and it will.',
    ],
    terms: [
      ['Schema validation', 'Checking that data has the expected fields and types.'],
      ['Enum', 'A field that may only hold one of a fixed list of values.'],
    ],
    useWhen: ['Another program reads the answer.', 'You extract fields, classify or route.'],
    avoidWhen: ['A person reads the answer as text.'],
    pitfalls: ['Trusting the shape and skipping the check of the value.', 'No field for “unknown”, which invites made-up values.', 'No plan for a refusal or an answer cut off at the token limit.'],
    sources: [SRC.claudeStructured],
  },
  {
    id: 'context-engineering',
    title: 'Context engineering',
    summary: 'Decide, for every call, the smallest set of information that lets the model do this step well.',
    body: [
      'Prompt writing is about wording; context engineering is about everything the model sees: instructions, tools, documents, history and notes. Anthropic’s guide calls context a finite resource, because recall gets worse as the window fills up. Liu et al. found that models used information at the start or end of a long input better than information in the middle.',
      'Three habits keep long tasks on track. Fetch details just in time through tools instead of loading everything first. Compact the history into a summary before the window fills. Keep notes outside the window, such as a task list the agent reads back.',
      'A fourth is to split the work: give a sub-task to a separate agent with a clean window, and take back only its short result.',
    ],
    terms: [
      ['Compaction', 'Replacing a long history with a summary so work can continue in a fresh window.'],
      ['Context rot', 'The drop in a model’s recall as its window fills up.'],
      ['Just-in-time retrieval', 'Keeping links or names in context and loading the content only when a step needs it.'],
    ],
    pitfalls: ['Compacting away the decisions and open questions. Test what the summary keeps.', 'Loading every tool for every task. Offer only the tools this task needs.'],
    sources: [SRC.contextEngineering, SRC.lostMiddle],
  },

  // Knowledge
  {
    id: 'hybrid-search',
    title: 'Hybrid search and re-ranking',
    summary: 'Search by exact words and by meaning at the same time, merge the two lists, then let a stronger model pick the best few.',
    body: [
      'Vector search finds text that means the same thing but can miss an exact code. Keyword search, usually BM25, finds “TS-999” at once but misses other wordings. Running both and merging the lists covers each one’s blind spot.',
      'A re-ranker then reads the question with each candidate and orders them again. It is too slow for millions of chunks but fine for the top 50 or so.',
      'Chunks also lose their setting: “revenue grew by 3%” does not say whose or when. Anthropic’s contextual retrieval adds a short explanation to each chunk before indexing. In its tests that cut failed retrievals by 49%, and by 67% with re-ranking.',
    ],
    terms: [
      ['BM25', 'A widely used keyword ranking method that rewards rare matching words.'],
      ['Reciprocal rank fusion', 'Merging ranked lists by position instead of score, so different scales do not matter.'],
      ['HNSW', 'A graph index that finds near vectors quickly without comparing against all of them.'],
      ['Recall at k', 'How often the right passage is among the top k results.'],
    ],
    useWhen: ['Questions contain part numbers, names, error codes or contract IDs.', 'Your tests show the right passage is found but ranked too low.'],
    pitfalls: ['Adding a re-ranker when the right chunk is not in the list at all. Fix chunking or search first.'],
    code: { label: 'Merge a keyword list and a meaning list', lines: EX_FUSION },
    sources: [SRC.contextualRetrieval, SRC.hnswPaper],
  },
  {
    id: 'graph-rag',
    title: 'GraphRAG: questions about the whole collection',
    summary: 'Build a graph of the people, things and links in your documents, summarise its clusters, and answer questions no single passage can.',
    body: [
      'Ordinary RAG finds passages. It fails on “what are the main themes in these 5,000 complaints?”, because the answer is not in any one of them. Edge et al. use a model to extract entities and links into a graph, write a summary for each cluster, and combine the summaries that help.',
      'A graph also helps with chains of links: which suppliers depend on this port, and which orders depend on those suppliers.',
      'It costs far more to build and keep up to date than a vector index, since a model reads every document. If the links already sit in your ERP, query the ERP.',
    ],
    terms: [
      ['Knowledge graph', 'Facts stored as things and the links between them.'],
      ['Entity', 'A thing the graph knows about, such as a supplier, a product or a person.'],
    ],
    useWhen: ['Questions ask for themes or overviews across many documents.', 'Answers need several links followed in turn.'],
    avoidWhen: ['Questions are answered by one or two passages.', 'The links are already in a database.'],
    pitfalls: ['The same company under three names. Clean up duplicates before you trust the graph.'],
    sources: [SRC.graphRag],
  },
  {
    id: 'agentic-rag',
    title: 'Agentic RAG',
    summary: 'The agent decides what to search, reads the results, and searches again if they do not answer the question.',
    body: [
      'Plain RAG searches once with the user’s words. Agentic RAG makes search a tool. The agent can split the question, choose between a document index, a database and the web, check whether the results are good enough, and try other words.',
      'It suits questions with several parts, such as comparing a contract’s terms with what was actually invoiced. Each extra round adds time and cost, so cap the rounds and send simple questions down the plain path.',
    ],
    terms: [
      ['Query rewriting', 'Turning the user’s words into better search terms.'],
      ['Multi-hop question', 'A question whose answer needs one fact to find the next.'],
    ],
    useWhen: ['One search often misses part of the answer.', 'The answer needs both documents and live records.'],
    avoidWhen: ['Most questions are simple lookups. Plain RAG is faster and cheaper.'],
    pitfalls: ['No limit on search rounds.', 'Answering anyway when nothing was found. Let the agent say it could not find it.'],
    sources: [SRC.agenticRagSurvey, SRC.multiAgentResearch],
  },

  // One agent
  {
    id: 'planning',
    title: 'Planning and reflection',
    summary: 'For longer tasks the agent writes a plan first, works through it, checks each result and changes the plan when reality differs.',
    body: [
      'Plan-and-solve prompting (Wang et al.) has the model divide a task into smaller ones before starting, which reduces missed steps. A written plan is also something a person can read and approve before any action.',
      'Reflection is the step after. In Reflexion (Shinn et al.), an agent that fails writes down what went wrong and reads that note on the next try. It works best when the feedback is real, such as a failing test or a rejected posting, and not just the model’s own opinion.',
    ],
    terms: [
      ['Plan', 'An ordered list of sub-tasks the agent keeps and updates.'],
      ['Reflection', 'The agent reviewing its own result and writing down what to change.'],
    ],
    useWhen: ['The task has more than a handful of steps.', 'A person should approve the approach before work starts.'],
    pitfalls: ['Following a stale plan. Tell the agent to update it after each result.', 'Endless self-criticism. Limit retries and stop when nothing improves.'],
    sources: [SRC.planSolve, SRC.reflexion],
  },
  {
    id: 'skills',
    title: 'Skills: know-how the agent loads when needed',
    summary: 'A skill is a folder of instructions, scripts and examples. The agent sees only its short description until a task calls for it.',
    body: [
      'Putting every procedure into the system prompt makes it long, costly and hard to follow. With skills, the agent starts with a one-line description of each and opens the full instructions only when they fit the task. The Claude docs call this progressive disclosure.',
      'For a company, a skill is a good home for “how we do it here”: how to write a purchase request, which report template to use, how to check a journal entry. The team that owns the process can own the skill.',
      'LangChain’s documentation lists skills as an alternative to several agents: one agent stays in control and loads the specialist knowledge it needs.',
    ],
    terms: [
      ['Agent skill', 'Packaged instructions and files an agent loads for a kind of task.'],
      ['Progressive disclosure', 'Showing a little first and loading more only when needed.'],
    ],
    useWhen: ['The agent needs many procedures but only one or two at a time.', 'Different teams own different procedures.'],
    pitfalls: ['A vague description, so the skill is never picked. Say what it does and when to use it.', 'Installing skills from unknown sources. They can contain code; review them like any other code.'],
    sources: [SRC.claudeSkills, SRC.langMulti],
  },
  {
    id: 'computer-use',
    title: 'Running code and using a computer',
    summary: 'An agent can write and run code in a sealed environment, or click through a screen the way a person does when there is no API.',
    body: [
      'Code is the better tool for sums, tables and file conversion: the model writes a short script, a sandbox runs it, and the model reads the output. It is more reliable than asking a model to add up 400 rows.',
      'Computer use lets the model see screenshots and send clicks and keystrokes. It helps with old systems that have no API. It is slower, breaks when screens change, and anything on the screen can try to instruct the agent.',
      'Prefer them in this order: an API, then code, then the screen.',
    ],
    terms: [
      ['Sandbox', 'A closed environment where code can run without reaching anything it should not.'],
      ['Computer use', 'A model working a screen through screenshots, mouse and keyboard.'],
    ],
    useWhen: ['The task needs exact calculation or file handling (code).', 'A system has no API and the steps are low risk (screen).'],
    avoidWhen: ['An API exists for the same action.', 'A wrong click could pay, delete or send something.'],
    pitfalls: ['A sandbox with open internet access and real credentials. Block the network by default and allow named hosts.'],
    sources: [SRC.claudeComputer],
  },
]
