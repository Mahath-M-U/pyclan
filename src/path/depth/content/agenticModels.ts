/**
 * How models work and how they get knowledge, from the first idea to the fine detail.
 * A number marked documented was read on the linked page in December 2026; vendors change them.
 */
import type { Depth, Link } from '../types'

const L = {
  rag: { label: 'Lewis et al.: Retrieval-Augmented Generation', url: 'https://arxiv.org/abs/2005.11401' },
  contextual: { label: 'Anthropic: Contextual retrieval', url: 'https://www.anthropic.com/engineering/contextual-retrieval' },
  contextEng: { label: 'Anthropic: Effective context engineering for AI agents', url: 'https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents' },
  lostMiddle: { label: 'Liu et al.: Lost in the Middle', url: 'https://arxiv.org/abs/2307.03172' },
  awsChunk: { label: 'Amazon Bedrock: How content chunking works', url: 'https://docs.aws.amazon.com/bedrock/latest/userguide/kb-chunking.html' },
  awsCache: { label: 'Amazon Bedrock: Prompt caching', url: 'https://docs.aws.amazon.com/bedrock/latest/userguide/prompt-caching.html' },
  awsGround: { label: 'Amazon Bedrock: Contextual grounding check', url: 'https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-contextual-grounding-check.html' },
  azureChunk: { label: 'Azure AI Search: Chunk large documents', url: 'https://learn.microsoft.com/en-us/azure/search/vector-search-how-to-chunk-documents' },
  azureSecurity: { label: 'Azure AI Search: Security filters', url: 'https://learn.microsoft.com/en-us/azure/search/search-security-trimming-for-azure-search' },
  owasp: { label: 'OWASP Top 10 for LLM applications', url: 'https://genai.owasp.org/llm-top-10/' },
  bpe: { label: 'Sennrich et al.: Subword units with byte pair encoding', url: 'https://arxiv.org/abs/1508.07909' },
  sentencepiece: { label: 'Kudo and Richardson: SentencePiece', url: 'https://arxiv.org/abs/1808.06226' },
  tiktoken: { label: 'OpenAI: tiktoken on GitHub', url: 'https://github.com/openai/tiktoken' },
  geminiTokens: { label: 'Gemini API: Understand and count tokens', url: 'https://ai.google.dev/gemini-api/docs/tokens' },
  geminiLong: { label: 'Gemini API: Long context', url: 'https://ai.google.dev/gemini-api/docs/long-context' },
  claudeSchema: { label: 'Claude docs: Structured outputs', url: 'https://platform.claude.com/docs/en/build-with-claude/structured-outputs' },
  claudeSchemaRules: { label: 'Claude docs: Schema rules and limits', url: 'https://platform.claude.com/docs/en/build-with-claude/structured-outputs/schema-rules' },
  claudeSchemaFix: { label: 'Claude docs: Troubleshooting structured outputs', url: 'https://platform.claude.com/docs/en/build-with-claude/structured-outputs/troubleshooting' },
  openaiSchema: { label: 'OpenAI API: Structured outputs', url: 'https://developers.openai.com/api/docs/guides/structured-outputs' },
  agents: { label: 'Anthropic: Building effective AI agents', url: 'https://www.anthropic.com/engineering/building-effective-agents' },
  multiAgent: { label: 'Anthropic: How we built our multi-agent research system', url: 'https://www.anthropic.com/engineering/multi-agent-research-system' },
  precision: { label: 'Google ML crash course: Accuracy, precision and recall', url: 'https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall' },
  overfit: { label: 'Google ML crash course: Overfitting', url: 'https://developers.google.com/machine-learning/crash-course/overfitting/overfitting' },
  attention: { label: 'Vaswani et al.: Attention Is All You Need', url: 'https://arxiv.org/abs/1706.03762' },
  moe: { label: 'Fedus et al.: Switch Transformers', url: 'https://arxiv.org/abs/2101.03961' },
  nucleus: { label: 'Holtzman et al.: The Curious Case of Neural Text Degeneration', url: 'https://arxiv.org/abs/1904.09751' },
  instruct: { label: 'Ouyang et al.: Training language models to follow instructions', url: 'https://arxiv.org/abs/2203.02155' },
  cot: { label: 'Wei et al.: Chain-of-Thought Prompting', url: 'https://arxiv.org/abs/2201.11903' },
  claudeAdaptive: { label: 'Claude docs: Adaptive thinking', url: 'https://platform.claude.com/docs/en/build-with-claude/thinking/adaptive' },
  claudeThinking: { label: 'Claude docs: Thinking', url: 'https://platform.claude.com/docs/en/build-with-claude/thinking' },
  claudeEffort: { label: 'Claude docs: Effort', url: 'https://platform.claude.com/docs/en/build-with-claude/effort' },
  claudeCache: { label: 'Claude docs: Prompt caching', url: 'https://platform.claude.com/docs/en/build-with-claude/prompt-caching' },
  geminiCache: { label: 'Google Cloud: Context caching overview', url: 'https://docs.cloud.google.com/gemini/platform/models/capabilities/context-caching' },
  cag: { label: 'Chan et al.: Cache-Augmented Generation', url: 'https://arxiv.org/abs/2412.15605' },
  geminiEmbed: { label: 'Gemini API: Embeddings', url: 'https://ai.google.dev/gemini-api/docs/embeddings' },
  hnsw: { label: 'Malkov and Yashunin: HNSW graphs', url: 'https://arxiv.org/abs/1603.09320' },
  azureRrf: { label: 'Azure AI Search: Reciprocal rank fusion', url: 'https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking' },
  azureRerank: { label: 'Azure AI Search: Semantic ranker', url: 'https://learn.microsoft.com/en-us/azure/search/semantic-search-overview' },
  agenticSurvey: { label: 'Singh et al.: Agentic RAG, a survey', url: 'https://arxiv.org/abs/2501.09136' },
  graphrag: { label: 'Edge et al.: From Local to Global, a Graph RAG approach', url: 'https://arxiv.org/abs/2404.16130' },
  lora: { label: 'Hu et al.: LoRA', url: 'https://arxiv.org/abs/2106.09685' },
  awsCustom: { label: 'Amazon Bedrock: Model customization', url: 'https://docs.aws.amazon.com/bedrock/latest/userguide/custom-models.html' },
  kalai: { label: 'Kalai et al.: Why Language Models Hallucinate', url: 'https://arxiv.org/abs/2509.04664' },
} satisfies Record<string, Link>

/** A number that is written on an official page. */
const doc = (label: string, value: string, link: Link, note?: string): Depth['numbers'][number] => ({ label, value, note, basis: 'documented', link })
/** A number that only shows the size of the thing. */
const ill = (label: string, value: string, note?: string): Depth['numbers'][number] => ({ label, value, note, basis: 'illustrative' })

/** By the id of the lesson. */
export const DEPTH: Record<string, Partial<Depth>> = {
  'agentic/tokenizer': {
    basics: {
      plain:
        'A language model cannot read letters or words. It works only with numbers. A tokeniser is a small program that cuts your text into pieces, called tokens, and swaps each piece for its number from a fixed list, called the vocabulary. You should care because tokens are what you pay for, what fills the model’s limit, and why it sometimes stumbles over spelling.',
      like: {
        picture: 'A shop takes orders by item code. You do not send it words. You look each item up in its price list and send the code. A common item has one code of its own. A rare item has to be ordered as several parts.',
        maps: [
          ['The price list', 'The vocabulary: every piece the model knows'],
          ['An item code', 'A token id, such as 9880'],
          ['A common item with its own code', 'A common word that is one token'],
          ['A rare item ordered in parts', 'A rare word, a name or a code cut into several tokens'],
        ],
        stops: 'A shop splits an order by meaning. A tokeniser splits by which letters often stood next to each other in its training text, so a piece need not be a real part of the word.',
      },
      example: {
        title: 'Following “unbelievable prices” through a tokeniser',
        steps: [
          { title: 'You write text', text: 'Two words. To a computer they are only a string of 19 characters: letters and one space.', shows: [['text', 'unbelievable prices'], ['characters', '19'], ['words', '2']] },
          { title: 'It is cut into pieces', text: 'The tokeniser applies its merge rules. The result is four pieces, not two words. The mark ␣ is a space, which travels with the piece after it.', pieces: ['un', 'bel', 'ievable', '␣prices'] },
          { title: 'Each piece gets its number', text: 'Each piece is looked up in the vocabulary. These are the real ids in o200k_base, an open tokeniser from OpenAI’s tiktoken library.', shows: [['un', '373'], ['bel', '9880'], ['ievable', '45794'], ['␣prices', '8451']] },
          { title: 'A small change, another cut', text: 'Write it with a capital letter and an exclamation mark. The first piece gets a different number, and the mark is a token of its own.', pieces: ['Un', 'bel', 'ievable', '␣prices', '!'], shows: [['ids', '2265, 9880, 45794, 8451, 0']] },
          { title: 'Other languages often need more', text: '“The invoice is overdue.” is 5 tokens here. A similar sentence in Hindi, बिल का भुगतान बाकी है।, is 7. Other tokenisers give other counts, sometimes far more.', pieces: ['ब', 'िल', '␣का', '␣भुगतान', '␣बाकी', '␣है', '।'] },
          { title: 'The list is what counts', text: 'The model receives only the numbers. The bill and the size limit count the length of the list. The reply comes back as numbers too and is turned into text again.', shows: [['sent to the model', '[373, 9880, 45794, 8451]'], ['counted as', '4 input tokens']] },
        ],
      },
      myths: [
        { myth: 'A token is a word.', truth: 'Two words became four tokens above. A token can be a word, part of a word, a space or a mark.' },
        { myth: 'The model sees letters, so it can count them.', truth: 'It sees ids. “strawberry” is three pieces in this tokeniser: st, raw, berry. Counting letters reliably needs code.' },
        { myth: 'Every model counts the same text the same way.', truth: 'Each model family has its own tokeniser. Measure with the one you will use.' },
      ],
      remember: 'The model only ever sees a list of numbers, and the length of that list is what you pay for.',
    },
    inside: [
      { title: 'Normalise', text: 'The text is brought to one Unicode form first, so that two ways of typing “ü” become the same bytes. Which rules apply depends on the tokeniser. Some apply none, and then both forms stay different.', shows: [['typed', 'u + combining dots'], ['after NFC', 'one character ü']] },
      { title: 'Split into pieces', text: 'The tokeniser starts from bytes or characters and applies learned merges in order of priority, until none fits. Frequent words end as one piece. Rare names, IDs and code stay in several.', shows: [['Müller', 'one piece'], ['unbelievable', 'three pieces']] },
      { title: 'Look up ids', text: 'Each piece has a fixed number. Special tokens, added by the service, mark structure such as who is speaking and where a message ends. They are counted too.', shows: [['␣order', '2569'], ['special', 'start and end of turn']] },
      { title: 'Decode', text: 'Predicted ids are mapped back to bytes and joined. One character can be split over two tokens, so a streaming client must wait until the bytes form a whole character.', shows: [['decode', 'ids to bytes to text']] },
    ],
    numbers: [
      doc('Rough size of a token', 'about 4 characters', L.geminiTokens, 'English text on Gemini models. 100 tokens are about 60 to 80 words.'),
      ill('The same message in another language', '1.5 to 3 times the tokens', 'Measure with your own texts and the model you will use.'),
      ill('A long ID or web address', '10 to 40 tokens', 'Random letters and digits have no common pieces.'),
    ],
    failures: [
      { sign: 'The bill for one language is far higher than planned.', cause: 'The estimate used word counts or English samples.', fix: 'Count tokens for real texts in every language with the provider’s counter, before choosing a model.' },
      { sign: 'Answers are cut off after a model change.', cause: 'The new tokeniser makes more tokens from the same text, and the old limits stayed.', fix: 'Re-measure limits and budgets on every model change.' },
      { sign: 'The model miscounts letters or edits a part number wrongly.', cause: 'It sees pieces, not characters.', fix: 'Do character work in code, and pass the result to the model.' },
      { sign: 'Two names that look the same do not match.', cause: 'One was stored composed and one decomposed, so they are different characters and different tokens.', fix: 'Normalise text where it enters your system, before you store, search or send it.' },
    ],
    tradeoffs: [
      { choice: 'A large vocabulary', gain: 'Fewer tokens for the same text, so shorter and cheaper calls.', cost: 'Bigger tables inside the model, and rare pieces get little training.' },
      { choice: 'Byte-level fallback', gain: 'Any text can be written, with no “unknown word”.', cost: 'Unusual scripts and symbols turn into many tokens.' },
    ],
    notFor: ['Do not use token counts from one model family to size another.'],
    security: ['Invisible and look-alike characters change tokens and can slip past text filters. Normalise before you filter.', 'Input that imitates a special token must stay plain text. Do not build chat markup by joining strings.'],
    cost: ['Providers price per token. Shorter field names, fewer empty values and no repeated boilerplate cut the bill.', 'Set limits in tokens, and leave room for the answer inside the context window.'],
    traps: [
      { trap: 'Estimate cost as one token per word.', truth: 'Count with the model’s own tokeniser. Spaces, marks, rare words and other scripts add tokens.' },
      { trap: 'Count tokens once and reuse the numbers for every model.', truth: 'Each model family has its own tokeniser. Counts and limits must be measured again.' },
      { trap: 'Tokens and embeddings are the same thing.', truth: 'A token is an id from a vocabulary. An embedding is the vector the model looks up or computes for it.' },
    ],
    senior: [
      { ask: 'Why can two identical looking strings cost different amounts?', answer: 'They can hold different code points: composed or decomposed accents, non-breaking spaces, look-alike letters. They encode to different pieces. Normalise at the boundary and log the token count.' },
      { ask: 'How would you budget tokens for a multilingual product?', answer: 'Take a sample of real messages per language, count them with each candidate model’s counter, and add instructions, tools, history and output. Budget per language, and alert when the measured average moves.' },
      { ask: 'What must a streaming client handle?', answer: 'A token can end inside a multi-byte character or inside a word of markup. Buffer the bytes until they decode, and do not parse partial JSON as if it were complete.' },
    ],
    links: [L.bpe, L.sentencepiece, L.tiktoken, L.geminiTokens],
  },

  'agentic/context-and-tokens': {
    basics: {
      plain:
        'A model reads and writes text in small pieces called tokens. The context window is the most tokens one call can hold: your instructions, the chat so far, any documents, the new question and the answer being written. The model keeps nothing between calls, so what is not in the window does not exist for it. And you pay for what you put in, every single time.',
      like: {
        picture: 'A helper with no memory works at a desk of a fixed size. Before each task someone lays papers on the desk. The helper can use only those, and writes the reply on a sheet that must fit on the same desk.',
        maps: [
          ['The size of the desk', 'The context window'],
          ['The papers laid on it', 'Instructions, tool descriptions, history and documents'],
          ['The blank sheet for the reply', 'Room kept free for the answer'],
          ['Clearing the desk afterwards', 'Nothing carries over to the next call'],
        ],
        stops: 'A person can skim a tall pile and skip what does not matter. A model processes every token on every call, you pay for all of them, and facts in the middle of a long input are used less well.',
      },
      example: {
        title: 'A support chat filling a window of 32,000 tokens (illustrative)',
        steps: [
          { title: 'Everything is counted in tokens', text: 'A sentence of four words and a full stop is five tokens in an open tokeniser. Instructions, documents and answers are all measured the same way.', pieces: ['The', '␣invoice', '␣is', '␣overdue', '.'] },
          {
            title: 'The first question',
            text: 'The customer has typed 40 tokens. The window already holds instructions, tool descriptions, a policy document and room saved for the reply. These are sent again on every call.',
            bar: { total: 32000, unit: 'tokens', parts: [{ label: 'System prompt', value: 600 }, { label: 'Tool definitions', value: 1800 }, { label: 'History', value: 0 }, { label: 'Documents', value: 6000 }, { label: 'Question', value: 40 }, { label: 'Room for the answer', value: 2000 }] },
          },
          {
            title: 'Twenty messages later',
            text: 'The app sends the whole conversation again with each new message, because the model remembers none of it. History is now the part that grows.',
            bar: { total: 32000, unit: 'tokens', parts: [{ label: 'System prompt', value: 600 }, { label: 'Tool definitions', value: 1800 }, { label: 'History', value: 9000 }, { label: 'Documents', value: 6000 }, { label: 'Question', value: 40 }, { label: 'Room for the answer', value: 2000 }] },
          },
          {
            title: 'The window is nearly full',
            text: 'A long manual page is fetched while the chat keeps growing. Only 60 tokens are left.',
            bar: { total: 32000, unit: 'tokens', parts: [{ label: 'System prompt', value: 600 }, { label: 'Tool definitions', value: 1800 }, { label: 'History', value: 17500 }, { label: 'Documents', value: 10000 }, { label: 'Question', value: 40 }, { label: 'Room for the answer', value: 2000 }] },
          },
          { title: 'The next turn does not fit', text: 'One more message pushes it over. Depending on the service and the app, the call is refused, the reply is cut short, or old messages are dropped without telling anyone.', shows: [['needed', '33,100 tokens'], ['window', '32,000 tokens']] },
          {
            title: 'Code makes room',
            text: 'Before the call, code counts. It replaces old turns with a short summary and keeps only the passages this question needs. The first request survives inside the summary.',
            bar: { total: 32000, unit: 'tokens', parts: [{ label: 'System prompt', value: 600 }, { label: 'Tool definitions', value: 1800 }, { label: 'History', value: 2500 }, { label: 'Documents', value: 6000 }, { label: 'Question', value: 60 }, { label: 'Room for the answer', value: 2000 }] },
          },
        ],
      },
      myths: [
        { myth: 'The model remembers what we said earlier.', truth: 'Each call starts empty. The app sends the history again, or the model never sees it.' },
        { myth: 'With a window of a million tokens I can simply paste everything.', truth: 'It fits, but you pay for it on every call, the reply starts later, and facts in the middle are used less well.' },
        { myth: 'The limit is only about what I send.', truth: 'The answer must fit too. On reasoning models the thinking takes room as well.' },
      ],
      remember: 'The window is one budget for everything in a call, and you fill it again from nothing every time.',
      first: ['agentic/tokenizer'],
    },
    inside: [
      { title: 'Assemble', text: 'Code builds one long input: tool definitions, system prompt, earlier turns, retrieved text and the new message. The service turns it into tokens and adds its own markers for who speaks.', shows: [['order', 'tools, system, messages']] },
      { title: 'Count and trim', text: 'Before the call, code can count with the provider’s counting endpoint. If input plus reserved output is over the limit, it must trim, summarise or drop parts first.', shows: [['rule', 'input + max output ≤ window']] },
      { title: 'Read the input', text: 'The model processes every input token on every call. A longer input means a later first word and a higher bill, unless the start of it is cached.', shows: [['cache', 'reuses an identical prefix']] },
      { title: 'Write the output', text: 'Output tokens are produced one at a time and take window space as they go. The reply ends at a stop token, at the limit you set, or when the window is full.', shows: [['stop reason', 'end_turn or max_tokens']] },
      { title: 'Report usage', text: 'The response says how many tokens went in, came out and were read from cache. Log them per call. They are your bill and your early warning.', shows: [['usage', 'input, output, cached']] },
    ],
    numbers: [
      doc('Large windows today', '1 million tokens or more', L.geminiLong, 'Many Gemini models, December 2026. Smaller and older models hold far less.'),
      doc('Smallest prefix that is cached', '512 to 4,096 tokens', L.awsCache, 'Amazon Bedrock, depending on the model.'),
      ill('History after 20 turns', 'often over half the input', 'Instructions are fixed. The conversation is what grows.'),
    ],
    failures: [
      { sign: 'Calls get slower and dearer every turn.', cause: 'The whole history and every tool result are resent each time.', fix: 'Summarise old turns, clear old tool results, and cache the fixed start.' },
      { sign: 'The reply stops in the middle of a sentence.', cause: 'No room was left for output, or the output limit was too low.', fix: 'Reserve output space first, and check the stop reason in code.' },
      { sign: 'A rule given early is ignored in a long session.', cause: 'It is one small line in a very full window, or it was cut by trimming.', fix: 'Keep lasting rules in the system prompt, and keep the window small.' },
      { sign: 'One tool call makes the next request fail.', cause: 'The tool returned a whole table or file.', fix: 'Limit what each tool returns, and page or filter large results.' },
    ],
    tradeoffs: [
      { choice: 'Summarise old turns', gain: 'A long chat stays fast and cheap.', cost: 'A detail that seemed unimportant may be gone when it is needed.' },
      { choice: 'A model with a larger window', gain: 'Less trimming code and fewer lost facts.', cost: 'A higher price per call, and more noise for the model to search.' },
      { choice: 'Fetch details only when a step needs them', gain: 'A small window with little noise.', cost: 'More calls, and the model must know what it can fetch.' },
    ],
    notFor: ['Using the window as storage. Keep records in a database and fetch what a step needs.'],
    security: ['Anything in the window can end up in the answer. Never put in data this user may not see.', 'Summaries carry secrets forward. Apply the same masking to them as to the source.'],
    cost: ['Input is paid again on every call, so turn ten pays for the first message a tenth time.', 'Output tokens usually cost more than input. Ask for short answers where they serve.'],
    traps: [
      { trap: 'The maximum output setting is the size of the context window.', truth: 'It limits only the reply. The window holds input and output together and is fixed per model.' },
      { trap: 'A larger context window removes the need for retrieval.', truth: 'It helps for a few documents. A large or changing collection is still cheaper and more exact to search.' },
      { trap: 'The API keeps the conversation for you, so it costs nothing.', truth: 'Even when a service stores the history, those tokens are processed and billed as input on each turn.' },
    ],
    senior: [
      { ask: 'A chat gets slow and expensive after 30 turns. What do you change?', answer: 'Measure tokens per part first. Then cap history with a running summary plus the last few turns, clear old tool results, trim retrieved text and cache the fixed prefix. Check with tests that the summary keeps decisions and open questions.' },
      { ask: 'How do you set a token budget for one call?', answer: 'Reserve the output first. Then fixed instructions and tools, then give documents and history a ceiling each. Enforce it in code with a counter, and decide what is cut first when it does not fit.' },
      { ask: 'What goes wrong with simply dropping the oldest messages?', answer: 'The goal and constraints often sit in the first message. Cutting can also separate a tool call from its result, which APIs reject. Trim by whole turns and keep a summary of the start.' },
    ],
    links: [L.contextEng, L.lostMiddle, L.geminiLong, L.geminiTokens, L.awsCache],
  },

  'agentic/rag': {
    basics: {
      plain:
        'A model only knows what it learned in training. It has never read your manuals, prices or contracts. Retrieval-augmented generation, or RAG, first searches your documents for the parts that match a question, puts those parts in front of the model, and asks it to answer from them. You get answers about your own facts, with the page they came from.',
      like: {
        picture: 'An open-book test with a good index. You do not learn the book by heart. You look up the two pages that matter, read them, answer in your own words and note the page numbers.',
        maps: [
          ['The book', 'Your documents'],
          ['The index at the back', 'The search index over small passages'],
          ['The two pages you open', 'The passages put into the prompt'],
          ['The page number you note', 'The citation in the answer'],
        ],
        stops: 'A student notices when a page does not answer the question and keeps looking. A model answers from whatever it was handed, unless you tell it that “not found” is a good answer.',
      },
      example: {
        title: 'An engineer asks how to clear a pump fault (illustrative manual)',
        steps: [
          { title: 'The question', text: 'A field engineer asks about one controller. The model has never seen this company’s manual.', shows: [['question', 'How do I clear a dry-run fault on a PC-200, firmware 3?']] },
          { title: 'The manual was cut up earlier', text: 'Long before the question, the manual was split into short passages. Each passage was filed by its meaning, with its page number.', pieces: ['c211: causes of E12', 'c212: clearing E12', 'c213: restart checks', 'c388: old firmware 2 steps'] },
          { title: 'Search finds the close ones', text: 'The question is compared with every passage. Only passages this engineer may read, for this firmware, can be returned. The closest three are kept.', shows: [['c212', 'score 0.91, page 41'], ['c213', 'score 0.84, page 42'], ['c211', 'score 0.77, page 40']] },
          {
            title: 'They go into the window',
            text: 'The model receives instructions, the three passages and the question. It does not receive the other hundreds of passages.',
            bar: { total: 8000, unit: 'tokens', parts: [{ label: 'Instructions', value: 420 }, { label: 'Three passages', value: 1860 }, { label: 'Question', value: 31 }, { label: 'Room for the answer', value: 700 }] },
          },
          { title: 'It answers and names the page', text: 'The answer comes from the passages, so the engineer can open the manual and check it.', shows: [['answer', 'Check the inlet for water, then hold Reset for 3 seconds.'], ['source', 'PC-200 manual, page 41']] },
        ],
      },
      myths: [
        { myth: 'RAG trains the model on our documents.', truth: 'Nothing is trained. The text is put in the prompt for one call and then it is gone.' },
        { myth: 'The model goes and searches the documents itself.', truth: 'In plain RAG your code searches first. The model sees only what that search returned.' },
        { myth: 'Once a document is uploaded, answers about it are right.', truth: 'Only if search finds the right passage and the model reads it correctly. Both need testing.' },
      ],
      remember: 'RAG is: search first, then answer only from what was found.',
      first: ['agentic/context-and-tokens', 'agentic/embeddings'],
    },
    inside: [
      { title: 'Parse and chunk', text: 'A parser turns each file into text and keeps headings, tables and page numbers. A chunker cuts it into passages of a few hundred tokens. Each passage keeps its document, page, version and access group.', shows: [['chunk id', 'man-pc200-fw3#c212'], ['metadata', 'page 41, fw 3, field-service']] },
      { title: 'Embed and index', text: 'An embedding model turns each passage into a vector. The index stores the vector, the text and the metadata. A graph such as HNSW lets it find near vectors without comparing every one.', shows: [['index', 'vectors, keywords and filters']] },
      { title: 'Filter, then search', text: 'The question is embedded with the same model. Access rights and metadata become a filter on the query itself. The index returns the closest passages that pass it, often a few dozen candidates.', shows: [['filter', "group = 'field-service', fw = '3'"], ['top_k', '20']] },
      { title: 'Re-rank and pack', text: 'A re-ranker reads the question with each candidate and scores it again. The few best go into the prompt, each with an id, under an instruction to answer only from them.', shows: [['kept', '3 of 20 passages']] },
      { title: 'Answer and verify', text: 'The model writes the answer and names the passage behind each claim. Code checks that every id was really sent. Claims without support are removed, or the reply becomes “not found”.', shows: [['check', 'every claim has a source']] },
    ],
    numbers: [
      doc('Default chunk size', 'about 300 tokens', L.awsChunk, 'Amazon Bedrock Knowledge Bases, when you set nothing.'),
      doc('Suggested starting point', '512 tokens, 25% overlap', L.azureChunk, 'Azure AI Search guidance. Test it on your own questions.'),
      doc('Failed retrievals', '49% fewer', L.contextual, 'Contextual embeddings plus keyword search in Anthropic’s tests. 67% fewer with re-ranking.'),
      doc('Small enough to skip RAG', 'under 200,000 tokens', L.contextual, 'Anthropic suggests sending the whole knowledge base instead.'),
    ],
    failures: [
      { sign: 'The answer is fluent but wrong, and the right page was never in the prompt.', cause: 'Retrieval missed it: poor chunking, exact codes that vector search cannot match, or a filter that is too tight.', fix: 'Measure recall at k on real questions. Add keyword search, re-ranking or better chunks before you touch the prompt.' },
      { sign: 'A user quotes text they should never have seen.', cause: 'Permissions were not part of the search query, or were copied once and went stale.', fix: 'Filter inside the query with the source system’s rights. Sync rights as often as documents.' },
      { sign: 'Answers cite a rule that was replaced last month.', cause: 'Old versions stayed in the index next to new ones.', fix: 'Delete by document id on every update. Store a version and filter on the current one.' },
      { sign: 'The answer mixes two products into one procedure.', cause: 'Chunks lost their setting, so look-alike passages were retrieved together.', fix: 'Put product and section into each chunk, and filter by metadata before the vector search.' },
    ],
    tradeoffs: [
      { choice: 'Smaller chunks', gain: 'Sharper matches and fewer wasted tokens.', cost: 'A passage may lose the heading or condition that makes it true.' },
      { choice: 'A re-ranker after search', gain: 'The right passage moves to the top, so you can send fewer.', cost: 'One more model call on every question, and its waiting time.' },
      { choice: 'A managed retrieval service', gain: 'Ingestion, chunking and sync come ready.', cost: 'Less control over chunking, ranking and where data sits.' },
    ],
    notFor: ['Totals and counts across all records. Query the database.', 'A handful of pages that rarely change. Send them all and cache them.'],
    security: ['Text in a retrieved document can carry instructions. Treat it as data, and limit what the model may do after reading it.', 'Vectors can leak the text they came from. Protect the index like the documents.'],
    cost: ['Indexing is paid per token once, and again for every re-embed. Embed only what changed.', 'Passages are usually most of the input bill on each question. Fewer, better ones cost less.'],
    traps: [
      { trap: 'Fine-tune the model so that it knows the company policies.', truth: 'Facts that change belong in retrieval. Fine-tuning shapes behaviour, cannot cite, and cannot forget one document.' },
      { trap: 'The answers are poor, so move to a larger model.', truth: 'First check retrieval. If the right passage is not in the context, no model can quote it.' },
      { trap: 'Change the embedding model and keep the old vectors.', truth: 'Vectors from different models are not comparable. Re-embed the whole index.' },
      { trap: 'RAG stops hallucination.', truth: 'It lowers it. The model can still misread or add to a passage, so check grounding and allow “not found”.' },
    ],
    senior: [
      { ask: 'How do you find out whether a bad answer is a retrieval or a generation fault?', answer: 'Read the trace. Keep a test set of questions with the passage that answers each. If that passage is not in the top k, it is retrieval. If it was sent and the answer still differs, it is generation: prompt, model or too much noise around it.' },
      { ask: 'How do permissions work when the same index serves many users?', answer: 'Each chunk stores who may read it. The query carries the user’s groups as a filter, applied by the index. Never filter after generation, and never ask the model to withhold text it was given.' },
      { ask: 'The documents change hourly. What breaks first?', answer: 'Freshness. You need change events or a delta crawl, deletes by document id, and an index age metric with an alert. Show the source date in answers so users can judge it.' },
    ],
    links: [L.rag, L.contextual, L.awsChunk, L.azureChunk, L.azureSecurity, L.awsGround, L.owasp],
  },

  'agentic/structured-output': {
    basics: {
      plain:
        'A model normally replies in free text, which a person can read but a program cannot use safely. With structured output you describe the fields you want, such as customer and quantity, and the service makes the reply follow that shape as JSON, a standard text format for data. Your code can then read each field and check it.',
      like: {
        picture: 'A paper order form instead of a letter. The form has named boxes, so the clerk cannot forget the quantity or hide it in a long sentence. An empty box is easy to see.',
        maps: [
          ['The blank form', 'The schema: the list of fields and their types'],
          ['A box that only takes a date', 'A field with a fixed type or a fixed list of values'],
          ['A box marked “leave empty if unknown”', 'A field that may be null'],
          ['The clerk who checks the form', 'Your validation code'],
        ],
        stops: 'A form keeps the shape right, not the content. A clerk can still write a wrong number in the right box, and so can a model.',
      },
      example: {
        title: 'Turning an order email into a record',
        steps: [
          { title: 'An email arrives', text: 'A person wrote it for a person. The quantities, the number and the date are buried in sentences.', shows: [['email', 'Please send 40 blue 20 mm valves and 12 pump seals. PO 7731, by 9 January.']] },
          { title: 'You say what you want', text: 'The schema names each field and its type. It also says which fields may be empty.', shows: [['po_number', 'text or null'], ['delivery_date', 'date or null'], ['lines', 'list of item and quantity']] },
          { title: 'The model fills the form', text: 'The reply is JSON with exactly those fields, so code can read it without guessing.', shows: [['po_number', '"7731"'], ['delivery_date', '"2027-01-09"'], ['lines[0]', '40 × blue 20 mm valve']] },
          { title: 'Code checks the content', text: 'The shape is fine, but “pump seal” matches two products in the catalogue. A rule catches this and sends that line to a person.', shows: [['line 1', 'one match: V-2040'], ['line 2', 'two matches: PS-11 and PS-14']] },
        ],
      },
      myths: [
        { myth: 'If the JSON is valid, the data is right.', truth: 'Valid means the shape is right. A wrong total or an invented order number is also valid JSON.' },
        { myth: 'Asking “reply in JSON” in the prompt is enough.', truth: 'It usually works and sometimes does not. A schema feature restricts what the model can write.' },
      ],
      remember: 'A schema gives you the shape. Your code still has to check the facts.',
      first: ['agentic/next-token'],
    },
    inside: [
      { title: 'Write the schema', text: 'You describe fields, types and allowed values as JSON Schema, with a short description per field. Fields that may be missing allow null, so the model is not pushed to invent them.', shows: [['po_number', 'string or null'], ['additionalProperties', 'false']] },
      { title: 'Compile and constrain', text: 'The provider turns the schema into a grammar. At each step, tokens that would break the grammar are ruled out, so the reply can only take the shape you asked for.', shows: [['first call', 'slower while compiling']] },
      { title: 'Check how it ended', text: 'The shape holds only for a finished reply. A refusal or the token limit ends it early, so code reads the stop reason before it parses.', shows: [['stop reason', 'end_turn, max_tokens or refusal']] },
      { title: 'Check the values', text: 'Code validates what a schema cannot say: totals add up, the customer exists, the date is in the future, the part number is unique.', shows: [['rule', 'item must match one product']] },
      { title: 'Route', text: 'A record that passes goes on. A doubtful one goes to a person with the field, the reason and the source document.', shows: [['review reason', 'two products match “pump seal”']] },
    ],
    numbers: [
      doc('Compiled schema kept', 'up to 24 hours', L.claudeSchema, 'Claude API, counted from the last use. The first request is slower.'),
      doc('Strict tools per request', '256 at most', L.claudeSchemaRules, 'Claude API. Large schemas can hit other limits first.'),
      doc('Nesting depth', '10 levels', L.openaiSchema, 'OpenAI strict schemas, with up to 5,000 object properties.'),
    ],
    failures: [
      { sign: 'JSON parsing fails on long documents only.', cause: 'The reply hit the output token limit.', fix: 'Check the stop reason, raise the limit, or split the document. Never repair cut JSON and use it.' },
      { sign: 'A field holds a plausible value that is not in the document.', cause: 'The field was required and had no way to say “not found”.', fix: 'Allow null, ask for the source line, and check it in code.' },
      { sign: 'The API rejects a schema that validates elsewhere.', cause: 'Providers support only part of JSON Schema, for example no recursion or no numeric limits.', fix: 'Keep the schema flat and simple. Check ranges in your own code.' },
      { sign: 'A downstream system breaks after a schema change.', cause: 'A field was renamed without a version.', fix: 'Version the schema, and test consumers against it before release.' },
    ],
    tradeoffs: [
      { choice: 'Strict schema enforcement', gain: 'No repair code for malformed replies.', cost: 'Fewer schema features, a slower first call, and no protection for values.' },
      { choice: 'One large schema', gain: 'A single call reads the whole document.', cost: 'More ways to fail, and one bad part forces a full retry.' },
      { choice: 'A tool call instead of a response format', gain: 'The model can choose between several shapes or none.', cost: 'You must handle the case where it calls nothing.' },
    ],
    notFor: ['Text that a person will read. Plain prose is shorter and clearer.', 'Sums and matching that code can do exactly from data you already hold.'],
    security: ['The values come from an untrusted document. Escape them before they reach SQL, HTML or a shell.', 'Do not put personal data in field names or enum values. Schemas may be cached apart from messages.'],
    cost: ['Every field and every repeated key is paid for as output, the dearer kind of token.', 'Each retry pays the whole input again. Set the output limit high enough the first time.'],
    traps: [
      { trap: 'With a JSON schema the output is correct.', truth: 'The shape is enforced, not the truth. Validate values against business rules and master data.' },
      { trap: 'JSON mode and schema enforcement are the same.', truth: 'JSON mode gives valid JSON of any shape. Structured outputs also follows your schema.' },
      { trap: 'Set temperature to 0 to get valid JSON every time.', truth: 'Low temperature lowers variation. Only the grammar constraint and a finished reply give the shape.' },
    ],
    senior: [
      { ask: 'How do you handle a reply that stops at the token limit?', answer: 'Detect it by the stop reason, never by a parse error alone. Retry with a higher limit a fixed number of times, or process the document in parts. Count these cases, since they show the limit or schema is wrong.' },
      { ask: 'How would you change a schema that three systems read?', answer: 'Add fields as nullable, never repurpose one. Publish a version, run old and new on the same test documents, and switch consumers one by one.' },
      { ask: 'Where do you put validation: prompt, schema or code?', answer: 'Schema for shape and fixed lists, code for anything that must be true, prompt for meaning, such as which date is the delivery date. A rule that only lives in the prompt is a wish.' },
    ],
    links: [L.claudeSchema, L.claudeSchemaRules, L.claudeSchemaFix, L.openaiSchema],
  },

  'agentic/big-picture': {
    basics: {
      plain:
        'An AI system in a company is more than a model. A model is the part that writes text. Around it sit the things that give it facts, let it act in other software, split a job between helpers, and check what comes out. This picture shows where each of those sits, so that every later topic has a place.',
      like: {
        picture: 'A request at a hotel front desk. The guard checks who you are, the manager decides who should handle it, staff look things up and do the work, and anything that costs money is signed off.',
        maps: [
          ['The guard at the door', 'Gateway and identity'],
          ['The duty manager', 'The lead agent and its model'],
          ['Staff and the booking system', 'Specialist agents, documents and business systems'],
          ['The signature on a refund', 'Guardrails and human approval'],
        ],
        stops: 'Hotel staff remember yesterday and notice when something feels wrong. Each part here knows only what is passed to it, and checks only what it was built to check.',
      },
      example: {
        title: 'A buyer asks about a late order (illustrative)',
        steps: [
          { title: 'Someone asks', text: 'A buyer types one sentence. It does not say where the facts are.', shows: [['request', 'PO 4500123 from Castor Pumps is late. What can I do?']] },
          { title: 'The system checks who is asking', text: 'It confirms the person and what she may see, and hides data the model does not need.', shows: [['user', 'Dana, buyer'], ['hidden', 'supplier bank account']] },
          { title: 'One part plans, others fetch', text: 'The plan is split into two jobs. One reads the order in the business system, the other reads the contract.', pieces: ['order: 6 days late', 'contract: 0.5% per day'] },
          { title: 'A draft is checked and approved', text: 'The model writes an email from those facts. Code compares the numbers, and Dana reads it before it is sent.', shows: [['penalty', '6 days × 0.5% = 3%'], ['sent', 'only after approval']] },
        ],
      },
      myths: [
        { myth: 'The model does all of it.', truth: 'The model writes text and suggests actions. Ordinary code calls the systems, enforces rights and stores records.' },
        { myth: 'A real AI system needs many agents.', truth: 'Many useful ones are a single model call with the right text. Add a part only for a problem you have measured.' },
      ],
      remember: 'The model is one part; facts, actions, checks and records are the rest of the system.',
      first: ['agentic/ai-family'],
    },
    inside: [
      { title: 'At the door', text: 'A gateway authenticates the caller, applies rate and cost limits and masks sensitive fields. The user’s identity travels with the request, so each later tool call can use that person’s rights.', shows: [['identity', 'user token, not a shared key']] },
      { title: 'Plan', text: 'A lead model reads the request and returns a structured plan: which jobs, which tools, in what order. The plan is data that code can inspect and limit.', shows: [['plan', '2 tasks, at most 6 steps']] },
      { title: 'Fetch and act', text: 'Specialists work with their own short context and only the tools they need. A model proposes each tool call. Your code validates the arguments and runs it.', shows: [['tool call', 'get_purchase_order(4500123)']] },
      { title: 'Combine', text: 'Results are written to shared state as facts with their source. The lead model drafts from that state, not from the long history of every agent.', shows: [['state', 'order, clause, sources']] },
      { title: 'Check and record', text: 'Rules compare the draft with the records. A person approves anything that changes money, data or customers. One trace keeps every step with tokens and time.', shows: [['trace', 'one id for the whole request']] },
    ],
    numbers: [
      doc('Tokens used by an agent', 'about 4 times a chat', L.multiAgent, 'Anthropic’s own data.'),
      doc('Tokens used by a team of agents', 'about 15 times a chat', L.multiAgent, 'So the task must be worth it.'),
    ],
    failures: [
      { sign: 'A wrong answer that nobody can explain.', cause: 'Each part logs on its own, or not at all.', fix: 'Carry one trace id through gateway, agents, tools and approval.' },
      { sign: 'A user sees records they have no right to.', cause: 'Tools run with one powerful service account.', fix: 'Pass the user’s identity to every tool and source, and check there.' },
      { sign: 'Cost and delay grow with every new feature.', cause: 'Each request goes through every agent.', fix: 'Route simple requests to one call, and measure cost per finished task.' },
    ],
    tradeoffs: [
      { choice: 'One agent with more tools', gain: 'One context, one trace, easy to test.', cost: 'Long tool lists confuse the choice, and everything shares one set of rights.' },
      { choice: 'Several specialists', gain: 'Short, clean contexts and narrow rights.', cost: 'Facts get lost between agents, and tokens multiply.' },
      { choice: 'A fixed workflow in place of a lead agent', gain: 'The same path every time, cheap to test.', cost: 'A case nobody foresaw has no path.' },
    ],
    notFor: ['Building the whole picture for a job that one call with a document would solve.'],
    security: ['Text from documents, emails and tools is data, never an order. Rights and approvals in code must hold even if the model is fooled.'],
    cost: ['Count tokens per part and per task. The lead agent’s repeated context is often the surprise.', 'Set a hard limit on steps and spend per request.'],
    traps: [
      { trap: 'Guardrails in the system prompt are enough to block unsafe actions.', truth: 'A prompt is advice. Enforce limits in code, at the tool and in the identity system.' },
      { trap: 'Start with a multi-agent design so the system can grow.', truth: 'Start with the simplest design that passes your tests. Add agents when a single one measurably fails.' },
    ],
    senior: [
      { ask: 'Where do you put the trust boundary in such a system?', answer: 'Between the model and anything that acts. The model’s output is a proposal. Code validates it, applies the caller’s rights, asks for approval where needed and logs the result. Retrieved and tool text is untrusted input.' },
      { ask: 'A stakeholder wants agents. How do you decide?', answer: 'Write down the task, its variants and the cost of a wrong action. If the steps are known, build a workflow. If they depend on findings, one agent with narrow tools. Several agents only for separate rights, knowledge or parallel work, and show it on an evaluation set.' },
    ],
    links: [L.agents, L.contextEng, L.multiAgent, L.owasp],
  },

  'agentic/ai-family': {
    basics: {
      plain:
        'Artificial intelligence, or AI, is any software doing a task we would call clever. Machine learning is AI that learns its rules from examples instead of being told them. Deep learning is machine learning with large neural networks, which are layers of adjustable numbers. Generative AI is what makes new text or pictures, and today it is built with deep learning.',
      like: {
        picture: 'Ways to teach a new mail clerk. You can hand over a list of rules, show a pile of already sorted letters, or hire someone who has read so widely that they can write the reply.',
        maps: [
          ['The list of rules', 'AI with hand-written rules'],
          ['Learning from sorted letters', 'Machine learning'],
          ['An eye trained on thousands of photos', 'Deep learning'],
          ['The clerk who writes a new letter', 'Generative AI'],
        ],
        stops: 'A clerk understands why a rule exists. A trained model only picks up patterns, including wrong ones that happened to be in its examples.',
      },
      example: {
        title: 'One warranty mailbox, four kinds of AI (illustrative)',
        steps: [
          { title: 'A rule drops known junk', text: 'Someone wrote the rule by hand. It learns nothing and costs almost nothing.', shows: [['rule', 'if sender is on the block list, drop']] },
          { title: 'A learned model scores the rest', text: 'It was shown thousands of past emails marked spam or not, and found its own signs.', shows: [['spam score', '0.02']] },
          { title: 'A neural network reads the photo', text: 'No person can write rules for pixels. The network learned shapes from many labelled pictures.', shows: [['mechanical seal', '0.91'], ['gasket', '0.06']] },
          { title: 'A language model writes the reply', text: 'Only this step creates something new, and only this one is billed per token.', shows: [['draft', 'We are sorry your pump is leaking…']] },
        ],
      },
      myths: [
        { myth: 'AI and machine learning mean the same.', truth: 'Machine learning is one part of AI. A rule engine can be called AI and learns nothing.' },
        { myth: 'Generative AI replaces the other kinds.', truth: 'A rule or a small trained model is often cheaper, faster and easier to test for sorting and scoring.' },
      ],
      remember: 'Ask of any “AI”: does it follow rules or learn from data, and does it give a score or create something new?',
    },
    inside: [
      { title: 'Rules', text: 'A person writes conditions. The behaviour is fully known, can be explained line by line and changes only when someone edits it.', shows: [['block list', 'sender match']] },
      { title: 'Training', text: 'For machine learning you collect labelled examples and split them. Training adjusts the model’s numbers to lower its errors on one part; the other part shows whether it generalises.', shows: [['split', 'training, validation, test']] },
      { title: 'Deep learning', text: 'A network with many layers learns its own features from raw pixels, sound or text. It needs more data and compute, and is harder to explain.', shows: [['output', 'a probability per class']] },
      { title: 'Generation', text: 'A generative model was trained to predict what comes next. It produces a sequence token by token, so two runs can differ and there may be no single right answer to test against.', shows: [['output', 'new text']] },
    ],
    numbers: [
      ill('Cost of a hand-written rule', 'microseconds, no per-call fee'),
      ill('Cost of a small trained model', 'milliseconds on a normal server'),
      ill('Cost of a generated reply', 'about a second, billed per token'),
    ],
    failures: [
      { sign: 'Great scores in testing, poor results on real mail.', cause: 'Overfitting, or test data that leaked into training.', fix: 'Hold back data the model never saw, ideally from a later period.' },
      { sign: 'A spam filter reports 99% accuracy and misses most fraud.', cause: 'Fraud is rare, so saying “not fraud” always is mostly right.', fix: 'Measure precision and recall for the rare class.' },
      { sign: 'A language model is used to sort mail and costs far more than planned.', cause: 'The task needed a label, not generated text.', fix: 'Try a rule or a small classifier first and compare on the same cases.' },
    ],
    tradeoffs: [
      { choice: 'Rules', gain: 'Exact, cheap and easy to audit.', cost: 'Every new case needs a person to add it.' },
      { choice: 'A trained model', gain: 'Handles variation no rule list covers.', cost: 'Needs labelled data, monitoring and retraining.' },
      { choice: 'A generative model', gain: 'Works from a description with no training of your own.', cost: 'Higher price per call, and outputs that are harder to test.' },
    ],
    notFor: ['Calling a generative model for arithmetic, lookups or fixed business rules.'],
    security: ['Training examples can contain personal data. Know what went in before a model is shared.'],
    cost: ['Filter cheap cases first. Every email stopped by a rule saves a model call.'],
    traps: [
      { trap: 'High accuracy means a good classifier.', truth: 'On imbalanced data accuracy misleads. Use precision when false alarms are costly and recall when misses are.' },
      { trap: 'Deep learning is always better than classic machine learning.', truth: 'On small tables of structured data, simpler models often do as well and are easier to explain.' },
      { trap: 'A model that fits the training data perfectly is ideal.', truth: 'That is often overfitting. What counts is performance on unseen data.' },
    ],
    senior: [
      { ask: 'How do you choose between a rule, a trained model and a generative model?', answer: 'Write the input, the output and the cost of an error. Fixed logic is a rule. A score or label with history is a trained model. Free text in or out, or no training data, is a generative model. Then compare the cheapest candidate on a held-out set.' },
      { ask: 'What must you watch after a model is live?', answer: 'Input drift, the rate of each output, delayed ground truth where it exists, and complaints. Set an owner and a retraining trigger. A model that was right last year is not evidence for today.' },
    ],
    links: [L.precision, L.overfit],
  },

  'agentic/generative-vs-predictive': {
    basics: {
      plain:
        'Predictive AI looks at past records and estimates something, such as a number or a yes or no. Generative AI is given an instruction and writes or draws something new. The first answers “which of these will happen?”, the second “can you write this?”. Many useful systems use one to choose the cases and the other to explain them.',
      like: {
        picture: 'A weather forecaster and a radio presenter. The forecaster works out a 70% chance of rain from past measurements. The presenter turns that into a friendly sentence for listeners.',
        maps: [
          ['The forecaster’s 70%', 'The score of a predictive model'],
          ['The presenter’s sentence', 'The text of a generative model'],
          ['Checking tomorrow whether it rained', 'Comparing scores with what really happened'],
        ],
        stops: 'A presenter would not invent a percentage. A language model asked for one will often give a confident number with nothing behind it.',
      },
      example: {
        title: 'Chasing late invoices (illustrative)',
        steps: [
          { title: 'Score every invoice', text: 'A model trained on past payments gives each open invoice a chance of being paid late.', shows: [['open invoices', '1,200'], ['INV-20418', '0.86'], ['INV-20455', '0.12']] },
          { title: 'Code picks the cases', text: 'A plain rule keeps the invoices above the agreed limit. No model is needed for that.', shows: [['limit', '0.70'], ['kept', '38 invoices']] },
          { title: 'A language model writes', text: 'For one invoice it gets the facts and writes a polite reminder. The score came from the other model.', shows: [['draft', 'Invoice INV-20418 for 4,250 EUR was due on 10 December…']] },
          { title: 'Reality marks the score', text: 'Weeks later the payment date is known. That tells you whether the predictive model is still good. A reminder has no such single right answer.', shows: [['predicted', 'late'], ['happened', 'paid 9 days late']] },
        ],
      },
      myths: [
        { myth: 'A chat model can forecast our sales.', truth: 'It can write a number that looks like a forecast. A tested forecast comes from a model fitted to your data and measured against outcomes.' },
        { myth: 'Predictive AI is old and being replaced.', truth: 'For numbers and labels on tables it is usually cheaper, faster and measurable.' },
      ],
      remember: 'Predict with a model you can score against reality; generate the words around it.',
      first: ['agentic/ai-family'],
    },
    inside: [
      { title: 'Fit on history', text: 'The predictive model is trained on past invoices with known outcomes. Only facts known at the time of prediction may be inputs.', shows: [['label', 'paid late: yes or no']] },
      { title: 'Score and cut', text: 'It returns a probability per invoice. A threshold, chosen from the cost of a false alarm and of a miss, turns it into a list.', shows: [['threshold', '0.70']] },
      { title: 'Ground the writing', text: 'For each chosen case, code fetches the amount, dates and history, and passes the score and its main reasons to the language model.', shows: [['reasons', '3 of last 5 paid late']] },
      { title: 'Review and feed back', text: 'A person approves the text. Real outcomes are joined to past scores to measure precision and recall and to decide when to retrain.', shows: [['monitor', 'precision at the top 38']] },
    ],
    numbers: [
      ill('Scoring 1,200 invoices', 'under a second'),
      ill('Writing one reminder', 'about 1 to 2 seconds'),
      ill('Threshold', '0.70', 'Move it to trade missed cases against wasted work.'),
    ],
    failures: [
      { sign: 'Scores were good for months and now miss late payers.', cause: 'Customers or terms changed, so the old pattern no longer holds.', fix: 'Track outcomes per month and retrain when the measure falls.' },
      { sign: 'Test results are far better than live results.', cause: 'A field filled in after the fact, such as a dunning level, leaked the answer into training.', fix: 'Use only values as they stood at prediction time.' },
      { sign: 'The reminder states an amount that is not on the invoice.', cause: 'The model wrote from memory or mixed two records.', fix: 'Fill numbers from data, or compare them in code before sending.' },
    ],
    tradeoffs: [
      { choice: 'A low threshold', gain: 'Fewer late payers slip through.', cost: 'More reminders to people who would have paid.' },
      { choice: 'One language model for both jobs', gain: 'No training and one service to run.', cost: 'Scores you cannot trust or measure well, and a high price per row.' },
    ],
    notFor: ['Predicting when you have no history with known outcomes.'],
    security: ['Scores about people can be unfair. Test by group, and let a person decide actions that affect them.'],
    cost: ['Send only chosen cases to the language model, so text is paid for where it matters.'],
    traps: [
      { trap: 'Use a foundation model for any machine learning task.', truth: 'Tabular classification and regression usually belong to classic models. Start with the simplest service that fits.' },
      { trap: 'Judge a forecast and a generated email with the same metric.', truth: 'Predictions are scored against outcomes. Generated text is judged with examples, rubrics and people.' },
    ],
    senior: [
      { ask: 'How do you pick the threshold?', answer: 'Put a cost on a false alarm and on a miss, plot precision and recall on held-out data, and choose the point with the lowest expected cost that the team can also handle each day. Revisit it when volumes change.' },
      { ask: 'What is data leakage and how do you find it?', answer: 'An input that would not be known at prediction time. Signs are scores that look too good and one feature that dominates. Rebuild each training row as of its date, and test on a later period.' },
    ],
    links: [L.precision, L.overfit],
  },

  'agentic/generative-vs-agentic': {
    basics: {
      plain:
        'Generative AI writes something when you ask, and then stops. An AI agent is a program in which a model can also use tools, such as looking up an order, to finish a task. Agentic AI is the wider idea: software that works towards a goal over several steps, often with more than one agent. The difference that matters is how much it may do without you.',
      like: {
        picture: 'Three kinds of help in a purchasing office. A letter writer drafts what you dictate. A junior buyer looks up the file and prepares the change for your signature. A small team watches all deliveries and brings you a plan.',
        maps: [
          ['The letter writer', 'Generative AI: one call, text comes back'],
          ['The junior buyer', 'An AI agent with tools and limits'],
          ['The small team', 'An agentic system with a coordinator'],
          ['Your signature', 'Human approval before anything changes'],
        ],
        stops: 'People learn which supplier matters and when to interrupt you. These systems only know what their instructions, tools and records give them.',
      },
      example: {
        title: '“Supplier X is late, sort it out” at three levels (illustrative)',
        steps: [
          { title: 'Generative: write an email', text: 'You paste the facts in. The model returns a polite email. Nothing else happens.', shows: [['you do', 'find the order, check the contract, send']] },
          { title: 'Agent: look up, then draft', text: 'The model asks for tools. Code reads the order and the contract, and the draft now carries real numbers.', pieces: ['get_order', 'read_contract', 'draft_email'] },
          { title: 'Agentic: pursue the goal', text: 'A coordinator also has stock checked and other suppliers priced, because the goal is to keep the line running, not to send an email.', shows: [['stock lasts', '2 days'], ['other supplier', '3 days, 8% dearer']] },
          { title: 'You decide', text: 'At every level, sending and ordering wait for your approval.', shows: [['waiting for', 'buyer approval']] },
        ],
      },
      myths: [
        { myth: 'An agent is just a chatbot with a better prompt.', truth: 'An agent can call tools and act on what they return. That adds real power and real risk.' },
        { myth: 'Agentic AI means no people are involved.', truth: 'How much it may do alone is a setting you choose per action, and it can be nothing.' },
      ],
      remember: 'Ask of anything called “agentic”: which steps does it choose itself, and what can it change without a person?',
      first: ['agentic/ai-family'],
    },
    inside: [
      { title: 'One call', text: 'The request and the facts you pasted go in; text comes out. There is no loop and no access to your systems.', shows: [['model calls', '1']] },
      { title: 'A loop with tools', text: 'The model returns a tool name with arguments. Your code runs it, appends the result and calls the model again, until it answers or a step limit is hit.', shows: [['stop', 'final answer or max steps']] },
      { title: 'Goal and coordination', text: 'A coordinator splits the goal into parts, gives each specialist a narrow task and tools, and collects results in shared state.', shows: [['shared state', 'facts with their source']] },
      { title: 'Decision rights', text: 'Each action is classed: free to read, propose only, or act with approval. Code enforces the class at the tool, whatever the model asks.', shows: [['send_email', 'needs approval']] },
    ],
    numbers: [
      doc('Tokens used by an agent', 'about 4 times a chat', L.multiAgent, 'Anthropic’s own data.'),
      doc('Tokens used by a multi-agent system', 'about 15 times a chat', L.multiAgent),
    ],
    failures: [
      { sign: 'A “fully autonomous” pilot is stopped after one wrong order.', cause: 'Write tools ran with no approval or limit.', fix: 'Start read-only, then propose, then act within limits set in code.' },
      { sign: 'The agent loops and the bill climbs.', cause: 'No step, time or spend limit, and errors are retried blindly.', fix: 'Cap all three and hand over to a person with a note.' },
      { sign: 'Two agents contact the same supplier with different facts.', cause: 'No shared state and no single owner of the action.', fix: 'Give one component the right to send, and have others propose to it.' },
    ],
    tradeoffs: [
      { choice: 'More autonomy', gain: 'Less waiting for people and more cases handled.', cost: 'Mistakes act before anyone sees them.' },
      { choice: 'A fixed workflow with one model step', gain: 'Predictable, testable and cheap.', cost: 'It cannot handle a path nobody designed.' },
    ],
    notFor: ['An agentic system for a task with fixed steps. Write the steps in code.'],
    security: ['An agent that reads outside mail and can send it can be steered by what it reads. Separate reading from acting.'],
    cost: ['Each level up multiplies model calls. Compare cost per finished case across the three.'],
    traps: [
      { trap: 'Agentic AI is a product category with one agreed definition.', truth: 'Vendors use the word differently. Describe behaviour: steps chosen, tools used, approvals needed.' },
      { trap: 'Any task with several steps needs an agent.', truth: 'If the steps are known, a workflow or chain is the better design. Use an agent when the next step depends on findings.' },
    ],
    senior: [
      { ask: 'How do you raise an agent’s autonomy safely?', answer: 'Run it in shadow mode, compare its proposals with what people did, then allow low-risk actions with limits and sampling. Widen only when measured error and reversal rates stay inside agreed bounds, and keep a switch to turn it back.' },
      { ask: 'What must be true before an agent may write to the ERP?', answer: 'It acts with a narrow identity, the write is validated and idempotent, large values need approval, every action is logged with its reason, and there is a way to reverse it.' },
    ],
    links: [L.agents, L.multiAgent, L.owasp],
  },

  'agentic/transformer': {
    basics: {
      plain:
        'A transformer is the kind of neural network inside today’s language models. It turns each token into a long list of numbers, called a vector. Then, layer after layer, each token looks at the earlier ones and updates its list, so that a word like “it” comes to carry what it refers to. At the end, the last list is turned into a guess for the next token.',
      like: {
        picture: 'A meeting where each word sits at a table with a note card. In each round, every card holder reads the cards before theirs, decides whose matter to them, and rewrites their own card.',
        maps: [
          ['A note card', 'The vector of one token'],
          ['Deciding whose card matters', 'Attention'],
          ['Thinking it over alone', 'The feed-forward network'],
          ['Many rounds', 'Many layers'],
        ],
        stops: 'Card holders use words and reasons. The model only does arithmetic with learned numbers, and no single number means anything you can read.',
      },
      example: {
        title: '“The trophy did not fit in the case because it was too …”',
        steps: [
          { title: 'Cut into tokens', text: 'The sentence becomes twelve tokens, shown here as an open tokeniser splits it.', pieces: ['The', '␣trophy', '␣did', '␣not', '␣fit', '␣in', '␣the', '␣case', '␣because', '␣it', '␣was', '␣too'] },
          { title: 'Each token becomes a vector', text: 'Each id is looked up in a table and becomes a list of numbers. Its place in the sentence is added, so order is not lost.', shows: [['“it”', '[0.12, -0.80, 0.33, …]'], ['position', '10']] },
          { title: '“it” looks back', text: 'Attention gives each earlier token a weight. Here “trophy” gets the most. The weights are illustrative.', bar: { total: 100, unit: '%', parts: [{ label: 'trophy', value: 51 }, { label: 'case', value: 22 }, { label: 'fit', value: 14 }, { label: 'other tokens', value: 13 }] } },
          { title: 'The last vector is scored', text: 'After all layers, the vector at “too” is compared with every token in the vocabulary.', shows: [['␣big', '0.62'], ['␣large', '0.21'], ['␣small', '0.05']] },
        ],
      },
      myths: [
        { myth: 'The model looks facts up in a store.', truth: 'There is no store to look up. What it learned is spread through its numbers, so it can be out of date or mixed up.' },
        { myth: 'It reads one word after another, like a person.', truth: 'All tokens of the input are processed side by side in each layer. Only the writing of new tokens is one at a time.' },
      ],
      remember: 'Each layer lets tokens gather from the ones before; the last vector decides what comes next.',
      first: ['agentic/tokenizer'],
    },
    inside: [
      { title: 'Embed and place', text: 'Each id selects a row of the embedding table. Position is added or applied inside attention, because attention on its own has no sense of order.', shows: [['per token', 'one vector']] },
      { title: 'Attend', text: 'Each token forms a query, key and value. The query is compared with the keys of earlier tokens, the scores become weights, and the values are summed. Several heads do this side by side.', shows: [['mask', 'no looking ahead']] },
      { title: 'Transform', text: 'A small feed-forward network processes each token alone. In mixture-of-experts models a router sends it to a few of many such networks.', shows: [['per layer', 'attention, then feed-forward']] },
      { title: 'Repeat and cache', text: 'Dozens of layers repeat this. While writing, keys and values of earlier tokens are kept, so each new token only computes its own.', shows: [['KV cache', 'grows with the text']] },
      { title: 'Score', text: 'A final matrix turns the last vector into one score, a logit, for every token in the vocabulary.', shows: [['logits', 'one per vocabulary entry']] },
    ],
    numbers: [
      doc('Layers in the first transformer', '6 encoder and 6 decoder', L.attention, 'The 2017 paper’s base model.'),
      doc('Attention heads there', '8 per layer', L.attention, 'Today’s models are far larger.'),
      ill('Vector length in large models', 'thousands of numbers'),
    ],
    failures: [
      { sign: 'Very long inputs are slow and the memory on the server runs out.', cause: 'Attention work and the KV cache grow with length.', fix: 'Send less, cache the fixed start, and size batch and context together.' },
      { sign: 'A fact near the middle of a long document is missed.', cause: 'Models use the start and end of long inputs better than the middle.', fix: 'Retrieve the passage, or put the key material at the start or end.' },
      { sign: 'The model states an outdated fact with confidence.', cause: 'It was baked into the weights at training time.', fix: 'Give the current fact in the context.' },
    ],
    tradeoffs: [
      { choice: 'A bigger model', gain: 'Better at hard language and reasoning.', cost: 'More memory, higher price and slower tokens.' },
      { choice: 'Mixture of experts', gain: 'More capacity for a similar compute per token.', cost: 'All experts must still be held in memory, and serving is more complex.' },
    ],
    notFor: ['Exact arithmetic or exact recall of records. Use code and a database.'],
    security: ['Attention does not separate your instructions from text in a document. Enforce limits outside the model.'],
    cost: ['Price follows tokens because work follows tokens. Long prompts cost twice: reading and memory.'],
    traps: [
      { trap: 'Transformers process text strictly in order, like older recurrent networks.', truth: 'Input tokens are processed in parallel with self-attention. That is what made training at scale practical.' },
      { trap: 'Changing the context retrains the model.', truth: 'Weights stay fixed at inference. The context only changes the intermediate vectors of that call.' },
    ],
    senior: [
      { ask: 'What does the KV cache do and why does it matter to you?', answer: 'It keeps keys and values of earlier tokens so each new token avoids recomputing them. It makes output much faster, takes GPU memory in proportion to context length and batch size, and is what prompt caching reuses across calls.' },
      { ask: 'Why is the first token slow and the rest steady?', answer: 'The whole input is processed first, which grows with prompt length. After that each step computes one token. Measure time to first token and tokens per second apart, since they are fixed by different things.' },
    ],
    links: [L.attention, L.moe, L.lostMiddle],
  },

  'agentic/next-token': {
    basics: {
      plain:
        'A language model never writes a whole answer at once. It gives every token in its vocabulary a chance of coming next, one token is picked, it is added to the text, and the whole thing runs again. Settings such as temperature change how adventurous the picking is. That is why the same question can get two different answers.',
      like: {
        picture: 'Drawing tickets from a bag. Likely words have many tickets, unlikely ones have few. You draw one, write it down, and fill the bag again for the next word.',
        maps: [
          ['Number of tickets for a word', 'Its probability'],
          ['Removing rare tickets first', 'Top-p'],
          ['Giving favourites even more tickets', 'A low temperature'],
          ['Writing the word down and refilling', 'Appending the token and running the model again'],
        ],
        stops: 'A bag does not change its contents with what you wrote. The model’s chances are computed afresh from the whole text each time.',
      },
      example: {
        title: 'Finishing “This kettle is” (the probabilities are illustrative)',
        steps: [
          { title: 'Every token gets a score', text: 'The model scores its whole vocabulary. Turned into chances, a few tokens hold almost all of it.', bar: { total: 100, unit: '%', parts: [{ label: '␣quick', value: 49 }, { label: '␣light', value: 27 }, { label: '␣quiet', value: 16 }, { label: '␣built', value: 8 }] } },
          { title: 'Temperature 0.7 sharpens', text: 'A temperature below 1 moves chance towards the leaders.', bar: { total: 100, unit: '%', parts: [{ label: '␣quick', value: 58 }, { label: '␣light', value: 25 }, { label: '␣quiet', value: 12 }, { label: '␣built', value: 5 }] } },
          { title: 'Top-p 0.9 cuts the tail', text: 'Tokens are kept from the top until together they reach 90%. “built” is dropped and can no longer be chosen.', pieces: ['␣quick', '␣light', '␣quiet'] },
          { title: 'One is drawn, then again', text: 'This time “light” is drawn. It joins the text and the model runs again, until it picks the end token.', pieces: ['This', '␣kettle', '␣is', '␣light', '␣and', '␣quiet', '.'] },
        ],
      },
      myths: [
        { myth: 'The model plans the whole sentence and then types it.', truth: 'Each token is chosen from the text so far. Internally it can prepare for what comes later, but nothing is fixed until picked.' },
        { myth: 'Temperature 0 makes the answer correct.', truth: 'It makes the likeliest token win more often. The likeliest words can still be false.' },
      ],
      remember: 'One token is chosen at a time from a list of chances, and settings only change how the choosing is done.',
      first: ['agentic/transformer'],
    },
    inside: [
      { title: 'Logits to probabilities', text: 'The scores are divided by the temperature and passed through softmax, so they are positive and add up to one. Low temperature widens the gaps, high temperature flattens them.', shows: [['T = 0.7', 'quick 0.58, light 0.25']] },
      { title: 'Filter', text: 'Top-k keeps a fixed number of candidates. Top-p keeps the smallest set whose chances reach p, so it widens when the model is unsure.', shows: [['top_p 0.9', '3 candidates kept']] },
      { title: 'Sample', text: 'A random number picks among the survivors by their share. With greedy choice the top one is always taken.', shows: [['draw', 'light']] },
      { title: 'Append and repeat', text: 'The chosen id is added to the input and the next step runs, reusing cached work. This is why time grows with the length of the answer.', shows: [['loop', 'one pass per token']] },
      { title: 'Stop', text: 'Generation ends on an end token, a stop sequence you gave, or the maximum output. The response tells you which.', shows: [['finish reason', 'stop or max_tokens']] },
    ],
    numbers: [
      ill('Time per output token', '10 to 50 ms'),
      ill('A 500 token answer', '5 to 25 seconds', 'Streaming shows it sooner, not faster.'),
    ],
    failures: [
      { sign: 'The same input gives different categories on different days.', cause: 'Sampling varies, and even low temperature is not a promise of identical output.', fix: 'Constrain the output to a list, test each case several times and pin the model version.' },
      { sign: 'Answers end mid sentence.', cause: 'The output limit was reached.', fix: 'Read the finish reason and raise the limit or ask for less.' },
      { sign: 'Text repeats itself in loops.', cause: 'Always taking the likeliest token can get stuck in repetition.', fix: 'Sample with a moderate temperature and top-p.' },
    ],
    tradeoffs: [
      { choice: 'Low temperature', gain: 'Steadier answers for sorting and extraction.', cost: 'Flat, repetitive text for creative work.' },
      { choice: 'High temperature', gain: 'Varied wording and more ideas.', cost: 'More mistakes and off-topic turns.' },
      { choice: 'Streaming', gain: 'The reader can start at once.', cost: 'Checks on the whole answer happen after text is already shown.' },
    ],
    notFor: ['Relying on sampling settings for anything that must be exact every time. Compute it in code.'],
    security: ['A streamed answer can leak before a filter sees the whole of it. Check in chunks, or hold back until checked.'],
    cost: ['Output tokens usually cost more than input tokens. A tight format is cheaper and faster.'],
    traps: [
      { trap: 'Top-p and temperature do the same thing.', truth: 'Temperature reshapes all probabilities. Top-p removes the unlikely tail. Tuning both at once makes results hard to read.' },
      { trap: 'Temperature 0 guarantees determinism.', truth: 'It reduces variation. Parallel arithmetic and service changes can still produce differences.' },
    ],
    senior: [
      { ask: 'How do you test a system whose output varies?', answer: 'Assert on properties, not exact text: valid shape, required facts, forbidden content. Run each case several times, report a pass rate, and pin model and settings with the prompt version.' },
      { ask: 'Users say replies feel slow. What do you measure?', answer: 'Time to first token and tokens per second apart, plus output length. Stream, shorten the format, pick a faster model for simple turns and cache the fixed prefix for the first delay.' },
    ],
    links: [L.nucleus, L.claudeEffort],
  },

  'agentic/training': {
    basics: {
      plain:
        'A model starts as billions of random numbers. In pre-training it reads an enormous amount of text and keeps guessing the next token; after each wrong guess the numbers move a little. That gives a model that continues text. Post-training then shows it good answers and preferences, so that it answers you instead of just carrying on.',
      like: {
        picture: 'A person who first reads an entire library, and then does a few weeks of job training on how to talk to customers.',
        maps: [
          ['Reading the library', 'Pre-training'],
          ['Studying good example replies', 'Supervised fine-tuning'],
          ['A coach saying which of two replies is better', 'Learning from preferences'],
          ['The probation review', 'Safety and ability tests'],
        ],
        stops: 'A person remembers where they read something and keeps learning at work. A model keeps no sources, and stops learning when training ends.',
      },
      example: {
        title: 'What one training step does (illustrative numbers)',
        steps: [
          { title: 'Take a piece of text', text: 'A sentence from the training data, with its last word hidden.', shows: [['seen', 'Damaged items can be returned within 30'], ['hidden', 'days']] },
          { title: 'The model guesses', text: 'At the start its guesses are nonsense.', shows: [['“banana”', '0.004'], ['“days”', '0.00002']] },
          { title: 'Measure the miss', text: 'The loss is a number that is large when the right token got a small chance.', shows: [['loss', '10.8']] },
          { title: 'Nudge the numbers', text: 'Every weight moves a tiny amount in the direction that would have lowered the loss. Then the next piece of text.', shows: [['loss after many steps', '2.1'], ['“days”', '0.91']] },
          { title: 'Teach it to answer', text: 'The base model continues a question with more questions. After post-training it answers it.', shows: [['base', 'How do I return a kettle? How do I…'], ['trained', 'Send us the order number and a photo.']] },
        ],
      },
      myths: [
        { myth: 'The model keeps a copy of everything it read.', truth: 'It keeps adjusted numbers, not documents. It can repeat some text word for word, and much else it only half recalls.' },
        { myth: 'It learns from my chats as we talk.', truth: 'Weights do not change while you use it. Whether your data is used for later training is a setting in the provider’s terms.' },
      ],
      remember: 'Pre-training gives knowledge, post-training gives behaviour, and both stop before you ever use it.',
      first: ['agentic/next-token'],
    },
    inside: [
      { title: 'Data', text: 'Text is filtered, deduplicated and tokenised. What is removed here shapes what the model can never say, and what stays may include errors and personal data.', shows: [['held out', 'test data never trained on']] },
      { title: 'Pre-train', text: 'Batches run across many accelerators. The loss is cross-entropy on the next token, and an optimiser updates the weights after each batch.', shows: [['objective', 'predict the next token']] },
      { title: 'Supervised tuning', text: 'The model trains on prompts paired with good answers written or checked by people, so it takes on the form of a reply.', shows: [['pair', 'instruction and answer']] },
      { title: 'Preference training', text: 'People or a reward model rank answers. Training pushes towards the preferred ones, with a limit so it does not drift too far.', shows: [['signal', 'A is better than B']] },
      { title: 'Evaluate and release', text: 'Ability, safety and refusal tests run before release. The data’s end date becomes the knowledge cut-off.', shows: [['cut-off', 'nothing after it is known']] },
    ],
    numbers: [
      doc('What post-training can do', '1.3B model preferred to 175B', L.instruct, 'InstructGPT: raters preferred the smaller tuned model, with about 100 times fewer parameters.'),
      ill('Loss at the start of pre-training', 'about 10 to 12', 'Close to guessing at random among tens of thousands of tokens.'),
    ],
    failures: [
      { sign: 'The model does not know last month’s price list.', cause: 'It is newer than the knowledge cut-off and was never public.', fix: 'Send it in the context with retrieval or a tool.' },
      { sign: 'A benchmark score is high but your task goes badly.', cause: 'The benchmark differs from your work, or leaked into training.', fix: 'Judge on your own held-out cases.' },
      { sign: 'The model agrees with whatever the user suggests.', cause: 'Preference training can reward answers people like over answers that are right.', fix: 'Ask for evidence, test with leading questions, and ground on sources.' },
    ],
    tradeoffs: [
      { choice: 'Adapt an existing model', gain: 'Weeks and modest cost.', cost: 'You inherit its data, gaps and licence.' },
      { choice: 'Train from scratch', gain: 'Full control of data and behaviour.', cost: 'Very large data, hardware and skill, rarely justified.' },
    ],
    notFor: ['Using training to teach facts that change weekly. Retrieval updates in minutes.'],
    security: ['Training data can contain secrets and can be poisoned. Know the source of every set you add.'],
    cost: ['Pre-training costs orders of magnitude more than tuning, and tuning more than a good prompt.'],
    traps: [
      { trap: 'Fine-tuning and pre-training are the same process at different sizes.', truth: 'Pre-training learns language from raw text. Fine-tuning adapts an existing model on task examples.' },
      { trap: 'A model can be asked what its training data contained and will answer reliably.', truth: 'It has no index of its data. Use the provider’s documentation.' },
      { trap: 'More training steps always improve results.', truth: 'Past a point the model overfits. Watch the validation loss and stop when it rises.' },
    ],
    senior: [
      { ask: 'What is the difference between supervised fine-tuning and preference training?', answer: 'Supervised tuning copies given answers. Preference training compares answers and moves towards the better ones, which helps with qualities that are easier to judge than to write, such as helpfulness or tone.' },
      { ask: 'What does a knowledge cut-off mean for your design?', answer: 'Treat model memory as background only. Anything current, private or legal comes from sources at question time, with dates shown. Retest when you change models, since the cut-off and behaviour move.' },
    ],
    links: [L.instruct, L.precision, L.overfit],
  },

  'agentic/reasoning-models': {
    basics: {
      plain:
        'A reasoning model writes out its working before it answers, like rough notes. It breaks the problem into steps, tries options and checks itself, and only then gives the reply. Those working tokens usually are not all shown to you, but you pay for them and wait for them. It helps with hard problems and is wasted on easy ones.',
      like: {
        picture: 'A test answer with a scrap sheet. For “what is 2 + 2” you write the answer. For a timetable with five constraints you scribble first, cross things out, and then write the clean version.',
        maps: [
          ['The scrap sheet', 'Thinking tokens'],
          ['Deciding how much to scribble', 'The effort setting'],
          ['Looking up a figure halfway', 'A tool call between thoughts'],
          ['The clean answer', 'The reply you receive'],
        ],
        stops: 'A student’s notes show what they did. A model’s shown reasoning is a summary or an account of it, and is not proof of how the answer was reached.',
      },
      example: {
        title: 'Planning a shutdown of line 3 (illustrative)',
        steps: [
          { title: 'A question with constraints', text: 'Three jobs, one crew, eight hours, and spare parts that may or may not be there.', shows: [['jobs', 'seal, bearing, gearbox'], ['limit', '8 hours']] },
          { title: 'It decides to think', text: 'A rule or the model itself sees several constraints and allows more thinking.', shows: [['effort', 'high']] },
          { title: 'It works, and checks a fact', text: 'Between thoughts it asks the stock system about the bearing, finds none, and changes the plan.', shows: [['bearing in stock', '0'], ['thinking so far', '1,450 tokens']] },
          {
            title: 'You get a short answer and a long bill line',
            text: 'The reply is a few lines. Most of the output tokens were thinking.',
            bar: { total: 2000, unit: 'output tokens', parts: [{ label: 'Thinking', value: 1780 }, { label: 'Answer', value: 120 }] },
          },
        ],
      },
      myths: [
        { myth: 'A reasoning model is always the better choice.', truth: 'For a label or a lookup it gives the same answer, later and dearer.' },
        { myth: 'What it shows as reasoning is exactly what happened inside.', truth: 'You may see only a summary. Check the answer itself, not the story.' },
      ],
      remember: 'Thinking is paid output: spend it where a wrong answer costs more than a slower one.',
      first: ['agentic/next-token'],
    },
    inside: [
      { title: 'Choose a budget', text: 'You set an effort level, or the model decides per request. Higher effort allows more tokens of thought, and also more and longer tool calls.', shows: [['effort', 'low to high']] },
      { title: 'Think', text: 'The model generates reasoning tokens first. They sit in the window and count towards the output limit, so the limit must leave room for both.', shows: [['limit', 'thinking + answer']] },
      { title: 'Act between thoughts', text: 'It can call a tool, read the result and reason again. Services return thinking blocks or summaries that you pass back unchanged on the next turn.', shows: [['order', 'think, call, think']] },
      { title: 'Answer and verify', text: 'The final reply follows the thinking. Hard constraints are still checked in code, such as hours per crew.', shows: [['check', '7.5 of 8 hours']] },
    ],
    numbers: [
      doc('Thinking used on a capital city question', '0 to 6 tokens', L.claudeAdaptive, 'One test by Anthropic at the default effort.'),
      doc('Thinking used on a two-option pricing problem', '90 to 163 tokens', L.claudeAdaptive, 'Same test.'),
      doc('How thinking is billed', 'as output tokens', L.claudeThinking, 'Claude API, whether or not you see it.'),
    ],
    failures: [
      { sign: 'Replies are cut off or empty on hard questions.', cause: 'Thinking used up the output limit.', fix: 'Raise the limit, or lower the effort, and check the stop reason.' },
      { sign: 'Cost jumps after switching model.', cause: 'Every request now thinks, including trivial ones.', fix: 'Set effort per use case and route easy work to a small model.' },
      { sign: 'The stated reasoning looks sound and the answer is wrong.', cause: 'Plausible steps are not verified steps.', fix: 'Check results in code and against sources.' },
    ],
    tradeoffs: [
      { choice: 'High effort', gain: 'Better on multi-step problems with constraints.', cost: 'Seconds to minutes of delay and many more output tokens.' },
      { choice: 'Low effort', gain: 'Fast and cheap for routine calls.', cost: 'More slips when several conditions interact.' },
    ],
    notFor: ['Classification, extraction and short rewrites.', 'Anything that must reply within a second.'],
    security: ['Reasoning can restate sensitive input. Treat thinking logs like the data they came from.'],
    cost: ['Thinking is billed as output even when hidden. Track it as its own line per use case.'],
    traps: [
      { trap: 'Always add “think step by step” to every prompt.', truth: 'On reasoning models, set the effort instead and describe the goal. The phrase helps some older models and adds little here.' },
      { trap: 'Hidden reasoning is free.', truth: 'It takes time, window space and money.' },
    ],
    senior: [
      { ask: 'How do you choose an effort level?', answer: 'Build an evaluation set, run it at each level, and plot pass rate against cost and latency. Take the lowest level that meets the bar, per task type, and re-run when the model changes.' },
      { ask: 'When would you not use a reasoning model for a planning task?', answer: 'When a solver or code can produce the plan exactly. Use the model to gather inputs and explain the result, and let the solver enforce the constraints.' },
    ],
    links: [L.cot, L.claudeAdaptive, L.claudeEffort, L.claudeThinking],
  },

  'agentic/prompting': {
    basics: {
      plain:
        'A prompt is everything you write to tell a model what to do. A model cannot ask you what you meant, so the prompt has to say who the reader is, what the task is, which facts to use, what shape to return and what to do when it is unsure. A production prompt is stored, tested and changed like code, because many people depend on it.',
      like: {
        picture: 'A briefing note for a capable temporary colleague on their first morning, who cannot walk over to your desk with questions.',
        maps: [
          ['The note about the job', 'The system prompt: lasting rules'],
          ['A filled-in example on the desk', 'An example inside the prompt'],
          ['Today’s file', 'The case data put in by code'],
          ['Checking their first twenty replies', 'Running test cases on each version'],
        ],
        stops: 'A colleague remembers corrections. A model does not: a fix that is not written into the prompt is gone at the next call.',
      },
      example: {
        title: 'A reply to a supplier, built up in parts (illustrative)',
        steps: [
          { title: 'A thin prompt', text: 'With one line, the model has to guess tone, facts and rules.', shows: [['prompt', 'Answer this supplier email.']] },
          { title: 'Add the brief', text: 'Who is reading, what to use, and what never to do.', shows: [['rule', 'Never confirm a new bank account by email.'], ['if unsure', 'say a colleague will call']] },
          { title: 'Add an example', text: 'One good reply shows length and tone better than adjectives.', pieces: ['Dear …', 'invoice number', 'payment run date', 'what happens next'] },
          { title: 'Mark where data goes', text: 'Code fills the gap with this case and keeps it apart from the instructions.', shows: [['<email>', '…the supplier’s words…'], ['payment_run', '8 January']] },
          { title: 'Test it', text: 'The same saved cases run against every new version. It goes live only if it does at least as well.', bar: { total: 24, unit: 'test cases', parts: [{ label: 'Pass', value: 23 }, { label: 'Fail', value: 1 }] } },
        ],
      },
      myths: [
        { myth: 'There are magic words that unlock better answers.', truth: 'Clear context, examples and a stated goal do far more than any phrase.' },
        { myth: 'Telling the model to be accurate stops mistakes.', truth: 'Say what to do when the answer is missing, and give it the source. “Be accurate” adds nothing it can act on.' },
        { myth: 'A rule in the prompt is a security control.', truth: 'It can be talked around. Anything that must hold is enforced in code.' },
      ],
      remember: 'Write what a new colleague would need, show one good answer, and keep a test set.',
      first: ['agentic/context-and-tokens'],
    },
    inside: [
      { title: 'System and user', text: 'Lasting instructions go in the system part, today’s material in the user part, with clear tags around pasted text. The model weighs both, but the split helps it and your logs.', shows: [['tags', '<email> … </email>']] },
      { title: 'Order', text: 'Stable text first and changing text last lets the start be cached. With long documents, many services advise putting the documents first and the question after them.', shows: [['prefix', 'rules, examples']] },
      { title: 'Template', text: 'The prompt is a stored text with named gaps. Code fills them, escapes what needs escaping and records which version ran.', shows: [['version', 'ap-reply v9']] },
      { title: 'Evaluate', text: 'A set of real cases, with the hard ones, runs on each change. Code checks what it can, people or a grading model judge the rest.', shows: [['gate', 'no new failures']] },
    ],
    numbers: [
      ill('Test cases to start with', '20 to 50', 'Real ones, including the awkward ones.'),
      ill('Examples in a prompt', '1 to 5', 'Varied ones, or the model copies a single shape too closely.'),
    ],
    failures: [
      { sign: 'Every fix breaks an older case.', cause: 'Rules are patched on one by one with nothing to test them.', fix: 'Rewrite the brief and run the whole test set before release.' },
      { sign: 'The model follows an instruction found inside a customer email.', cause: 'Pasted text was not marked as data, and the model may act on it.', fix: 'Delimit untrusted text, say it is data, and limit what the output can do.' },
      { sign: 'Replies copy the example’s names and dates.', cause: 'One example was too close to real cases.', fix: 'Use varied examples with clearly invented values.' },
    ],
    tradeoffs: [
      { choice: 'Longer, detailed prompt', gain: 'Fewer surprises on edge cases.', cost: 'More tokens per call, and rules can contradict each other.' },
      { choice: 'More examples', gain: 'Stronger control of format and tone.', cost: 'The model may imitate them too exactly.' },
    ],
    notFor: ['Forcing a calculation or a lookup by wording. Give the model a tool.'],
    security: ['Assume users can extract the system prompt. Keep keys and confidential rules out of it.', 'Prompt injection is the top risk in the OWASP list for language models. Wording alone does not remove it.'],
    cost: ['Every rule and example is paid on every call. Remove lines that no test needs.'],
    traps: [
      { trap: 'Few-shot prompting trains the model.', truth: 'Examples in a prompt change that call only. No weights change.' },
      { trap: 'To improve a weak answer, fine-tune first.', truth: 'Try a clearer prompt, examples and better context first. They are cheaper and reversible.' },
      { trap: 'A strict instruction in the system prompt prevents data leaks.', truth: 'Instructions can be bypassed. Do not put data in the context that the user may not see.' },
    ],
    senior: [
      { ask: 'How do you manage prompts across a team?', answer: 'In version control, with an owner, a test set and a change review. Log the version with every call, roll out gradually and keep the last one ready to restore. Re-test when the model changes.' },
      { ask: 'A prompt works on one model and fails on another. Why, and what do you do?', answer: 'Models differ in how literally they follow instructions and how they use examples. Treat the prompt and model as one unit: re-run the evaluation and adjust, do not assume it ports.' },
    ],
    links: [L.contextEng, L.owasp, L.cot, L.geminiLong],
  },

  'agentic/context-engineering': {
    basics: {
      plain:
        'A model can only use what is in its context window at that moment. Context engineering is choosing that content for every single call: which instructions, which tools, which documents, how much history and which notes. More is not better. The aim is the smallest set that lets this step be done well.',
      like: {
        picture: 'Packing a bag for one job on site. You take the drawing and the two tools this job needs, not the whole workshop, and you write down what you found before leaving.',
        maps: [
          ['The bag', 'The context window'],
          ['The tools you pick for this job', 'The few tool definitions loaded'],
          ['Fetching a part when you need it', 'Looking details up just in time'],
          ['The job note you leave behind', 'Notes kept outside the window'],
        ],
        stops: 'A full bag only feels heavy. A full window makes the model worse: it recalls less of what is in it, and you pay for all of it on each call.',
      },
      example: {
        title: 'Converting report 380 of 400 (illustrative)',
        steps: [
          { title: 'Everything at once', text: 'Loading all tools and the whole history leaves little room and much noise.', bar: { total: 200000, unit: 'tokens', parts: [{ label: '40 tools', value: 22000 }, { label: 'History of 379 reports', value: 160000 }, { label: 'This report', value: 6000 }] } },
          { title: 'Only what this step needs', text: 'The naming rules, the notes file, three tools and the one report.', bar: { total: 200000, unit: 'tokens', parts: [{ label: '3 tools', value: 1600 }, { label: 'Rules and notes', value: 2400 }, { label: 'This report', value: 6000 }] } },
          { title: 'Details on demand', text: 'The report itself is read by a tool when the step starts, not held for all 400.', shows: [['call', 'read_report("R-380")']] },
          { title: 'Write it down, then forget', text: 'A short note is saved outside the window. The long working text can be dropped.', shows: [['note', '380 of 400 done, unit names changed']] },
        ],
      },
      myths: [
        { myth: 'This is just prompt writing with a new name.', truth: 'Prompt writing is the wording. Context engineering also decides tools, documents, history and notes, and changes them step by step.' },
        { myth: 'A big window means I no longer need to choose.', truth: 'Recall falls as the window fills, and every token is paid for.' },
      ],
      remember: 'For each call, include what this step needs and keep the rest reachable, not loaded.',
      first: ['agentic/context-and-tokens', 'agentic/prompting'],
    },
    inside: [
      { title: 'Select', text: 'Code or a router picks instructions and tools for this step. Fewer, distinct tools make the choice easier for the model.', shows: [['tools', '3 of 40']] },
      { title: 'Retrieve just in time', text: 'The context holds names, paths or ids. The content behind them is loaded by a tool call only when needed.', shows: [['handle', 'report id']] },
      { title: 'Take notes', text: 'The agent writes decisions and progress to a file or store it reads back later. These survive any window reset.', shows: [['notes', 'done list, naming rules']] },
      { title: 'Compact', text: 'Near the limit the history is summarised and a fresh window starts from the summary. Old tool results are the safest thing to drop first.', shows: [['trigger', 'window 70% full']] },
      { title: 'Isolate', text: 'A sub-task can run in a separate agent with a clean window, which returns only a short result.', shows: [['return', 'a few hundred tokens']] },
    ],
    numbers: [
      ill('Compaction trigger', 'about 70% of the window'),
      ill('Useful size of a sub-agent’s report', '1,000 to 2,000 tokens', 'It should carry findings, not the work.'),
    ],
    failures: [
      { sign: 'After a long run the agent repeats finished work.', cause: 'Compaction dropped the done list.', fix: 'Keep progress in a note outside the window and test the summary.' },
      { sign: 'The wrong tool is called more often as tools are added.', cause: 'Overlapping descriptions crowd the context.', fix: 'Load only the tools for the current task and merge the look-alikes.' },
      { sign: 'Quality drops in the last third of long tasks.', cause: 'The window fills with stale results.', fix: 'Clear old tool results and compact earlier.' },
    ],
    tradeoffs: [
      { choice: 'Load everything up front', gain: 'No extra calls and nothing forgotten.', cost: 'Noise, high cost and a hard limit.' },
      { choice: 'Aggressive compaction', gain: 'Runs can go on for hours.', cost: 'A subtle detail may be lost for good.' },
      { choice: 'Sub-agents with clean windows', gain: 'Each part is focused.', cost: 'More tokens in total and hand-offs to design.' },
    ],
    notFor: ['A single short question. Plain prompting is enough.'],
    security: ['Notes and summaries can hold planted instructions from earlier documents. Treat them as untrusted when read back.'],
    cost: ['Smaller windows cost less per call. Compaction itself is a model call, so count it.'],
    traps: [
      { trap: 'Give the agent all tools so it can handle anything.', truth: 'More tools raise token use and wrong picks. Scope tools to the task.' },
      { trap: 'Summarising history loses nothing important.', truth: 'It is lossy. Keep exact records outside, and test what the summary retains.' },
    ],
    senior: [
      { ask: 'How would you find what to cut from a bloated context?', answer: 'Log tokens per part for real runs. Remove one part, run the evaluation and keep it out if the score holds. Old tool output and unused tool definitions are usually the largest and safest.' },
      { ask: 'Compaction, notes or sub-agents: how do you choose?', answer: 'Compaction keeps one conversation going. Notes keep facts that must be exact across resets. Sub-agents suit separate research whose detail the parent does not need. Long tasks often use all three.' },
    ],
    links: [L.contextEng, L.lostMiddle],
  },

  'agentic/long-context': {
    basics: {
      plain:
        'Some models accept very long inputs, up to hundreds of pages. Long context simply means you put the whole documents in the prompt and ask your question, with no search step. It is the simplest way to ask about a few documents once. You pay for every page on every call.',
      like: {
        picture: 'Handing a lawyer both full leases and asking what changed, instead of sending only the pages you think matter.',
        maps: [
          ['The two full leases', 'Whole documents in the prompt'],
          ['The lawyer reading both', 'The model processing every token'],
          ['Paying for every page read', 'Input cost per call'],
          ['Checking the quoted clause', 'Verifying quotes in code'],
        ],
        stops: 'A lawyer remembers the file next week. The model reads both leases again for the next question, unless caching lets it reuse the work.',
      },
      example: {
        title: 'What changed between two shop leases (illustrative)',
        steps: [
          { title: 'Count first', text: 'Code counts the tokens of both files and the question.', shows: [['old lease', '14,100'], ['new lease', '15,200'], ['question', '60']] },
          {
            title: 'They fit',
            text: 'Both fit with plenty of room, so nothing has to be searched or left out.',
            bar: { total: 128000, unit: 'tokens', parts: [{ label: 'Old lease', value: 14100 }, { label: 'New lease', value: 15200 }, { label: 'Question and rules', value: 300 }, { label: 'Room for the answer', value: 2000 }] },
          },
          { title: 'The model reads it all', text: 'It lists changed clauses with their numbers and the words it relied on.', shows: [['clause 4', 'rent 2,200 to 2,450 EUR'], ['clause 11', 'notice 6 to 3 months']] },
          { title: 'Code checks the quotes', text: 'Each quoted line is searched for in the files. One that is not there is removed.', shows: [['removed', '“deposit is doubled”: not found']] },
        ],
      },
      myths: [
        { myth: 'If it fits, the model uses all of it equally well.', truth: 'Details in the middle of long inputs are missed more often than those at the start or end.' },
        { myth: 'Long context has made retrieval pointless.', truth: 'For a large, changing or permission-filtered collection, search is still cheaper and sharper.' },
      ],
      remember: 'If it fits and you ask rarely, send it all; then check what the answer quotes.',
      first: ['agentic/context-and-tokens'],
    },
    inside: [
      { title: 'Measure', text: 'Count tokens before sending. Leave room for the answer and for follow-up turns, which carry the documents again.', shows: [['count', '29,360 input']] },
      { title: 'Label and order', text: 'Each document gets a name and tags. Documents go first and the question last, so the model can refer to them and the prefix can be cached.', shows: [['order', 'documents, then question']] },
      { title: 'Ask for evidence', text: 'Ask the model to quote the lines it used before it concludes. This steers attention to the text and gives you something to check.', shows: [['quote', 'clause and words']] },
      { title: 'Verify', text: 'Code looks up each quote in the source. Unfound quotes are flagged or removed.', shows: [['check', 'string match']] },
    ],
    numbers: [
      doc('Window some models accept', '1 million tokens or more', L.geminiLong, 'Many Gemini models, December 2026.'),
      doc('Simple alternative to RAG', 'under 200,000 tokens', L.contextual, 'Anthropic suggests sending the whole base below this size.'),
    ],
    failures: [
      { sign: 'A changed clause in the middle is not reported.', cause: 'Position in a long input affects how well it is used.', fix: 'Compare section by section, or run one pass per clause type.' },
      { sign: 'The bill triples after users upload larger files.', cause: 'Every question resends the whole file.', fix: 'Cache the documents, set an upload limit and move to retrieval when sets grow.' },
      { sign: 'Totals across many records are wrong.', cause: 'The model reads rows but does not reliably add them.', fix: 'Extract the rows and sum them in code.' },
    ],
    tradeoffs: [
      { choice: 'Send whole documents', gain: 'Nothing is lost to a bad search, and no index to build.', cost: 'High input cost and slower first token on every call.' },
      { choice: 'Split into several calls', gain: 'Each part gets full attention.', cost: 'Cross references between parts can be missed.' },
    ],
    notFor: ['A collection that keeps growing or differs by user.'],
    security: ['An uploaded file can carry instructions. It is data: give the call no tool that could act on them.'],
    cost: ['From the second question on the same files, prompt caching usually pays for itself.'],
    traps: [
      { trap: 'Use RAG whenever documents are involved.', truth: 'For a few documents that fit, sending them whole is simpler and often more complete.' },
      { trap: 'A model’s window size is how much it can reliably use.', truth: 'It is the limit of what it accepts. Reliability on your task must be tested at that length.' },
    ],
    senior: [
      { ask: 'Long context or retrieval: what decides?', answer: 'Size against the window, how often the same text is asked about, whether it changes, whether users differ in rights, and whether the question needs the whole text. Compare both on the same test set for cost, delay and accuracy.' },
      { ask: 'How would you test that the model really reads the middle?', answer: 'Plant known facts at the start, middle and end of documents of real length, ask about each and compare. Repeat per model, since the curve differs.' },
    ],
    links: [L.geminiLong, L.contextual, L.lostMiddle],
  },

  'agentic/prompt-caching': {
    basics: {
      plain:
        'Many calls to a model begin with exactly the same long text: the instructions, the tool list, a manual. Prompt caching lets the provider keep the processed form of that beginning and reuse it. Repeat calls become cheaper and start faster. It only works if the beginning is identical, character for character.',
      like: {
        picture: 'A cook who prepares the base sauce once in the morning. Each order only needs the last steps, as long as the base is the same and still fresh.',
        maps: [
          ['The base sauce', 'The fixed start of the prompt'],
          ['Making it the first time', 'A cache write'],
          ['Using it for the next order', 'A cache hit'],
          ['Throwing it out after a while', 'The time to live'],
        ],
        stops: 'A cook can adjust a sauce a little. A cache cannot: one changed character at the start means making it all again.',
      },
      example: {
        title: 'An assistant with 40 tools (illustrative prices)',
        steps: [
          { title: 'The first call of the morning', text: 'Tools and rules come first, the question last. Nothing is stored yet, so all of it is processed and saved.', bar: { total: 15062, unit: 'tokens', parts: [{ label: 'Written to cache', value: 15000 }, { label: 'Question', value: 62 }] } },
          { title: 'A minute later', text: 'Another question starts with the same 15,000 tokens. They are read from the cache.', bar: { total: 15062, unit: 'tokens', parts: [{ label: 'Read from cache', value: 15000 }, { label: 'Question', value: 62 }] } },
          { title: 'What that costs', text: 'With the multipliers Claude documents for most models, a read costs a tenth of normal input and a 5 minute write a quarter more.', shows: [['no cache', '15,062 units'], ['first call', '18,812 units'], ['each repeat', '1,562 units']] },
          { title: 'One small change breaks it', text: 'Someone adds today’s date to the first line. No beginning matches any more, and every call pays in full.', shows: [['line 1', 'Today is 24 December. You are…']] },
        ],
      },
      myths: [
        { myth: 'The cache remembers answers to questions.', truth: 'It reuses the processing of the input’s beginning. The answer is generated fresh each time.' },
        { myth: 'Caching is automatic, so I do not need to check.', truth: 'It depends on the service and on length. Read the usage fields: a miss raises no error.' },
      ],
      remember: 'Put what never changes first, and watch the cached token count.',
      first: ['agentic/context-and-tokens'],
    },
    inside: [
      { title: 'Order the request', text: 'Caching matches from the start. Tools come first, then system text, then messages. Anything that varies belongs after the last cache point.', shows: [['order', 'tools, system, messages']] },
      { title: 'Mark or match', text: 'Some services cache automatically, others want explicit breakpoints. Either way the lookup is for an identical prefix, per model.', shows: [['breakpoint', 'after the manual']] },
      { title: 'Write', text: 'On a miss the input is processed and the state stored. This call can cost more than usual.', shows: [['usage', 'cache creation tokens']] },
      { title: 'Read', text: 'On a hit the stored part is loaded and only the rest is processed. Use refreshes the lifetime.', shows: [['usage', 'cache read tokens']] },
      { title: 'Expire', text: 'After the time to live without use, the entry goes. Traffic gaps longer than that pay for writes again.', shows: [['ttl', '5 minutes by default on Claude']] },
    ],
    numbers: [
      doc('Cache read price', '0.1 × input', L.claudeCache, 'Claude API, most models.'),
      doc('Cache write price', '1.25 × input for 5 minutes', L.claudeCache, '2 × for the 1 hour lifetime.'),
      doc('Smallest cacheable prefix', '512 to 4,096 tokens', L.claudeCache, 'Claude API, depending on the model.'),
      doc('Discount on cached tokens', '90%', L.geminiCache, 'Gemini 2.5 and 3 models on Google Cloud.'),
    ],
    failures: [
      { sign: 'No hits although the prompt looks the same.', cause: 'A timestamp, id or reordered tool list sits in the prefix.', fix: 'Diff two raw requests byte by byte and move changing text to the end.' },
      { sign: 'Costs rise after switching caching on.', cause: 'Calls are too far apart, so you pay for writes and rarely read.', fix: 'Compare write and read counts, then choose a longer lifetime or none.' },
      { sign: 'Hits drop after a release.', cause: 'A tool description or the system text changed.', fix: 'Release prompt changes together and alert on the hit rate.' },
    ],
    tradeoffs: [
      { choice: 'A longer lifetime', gain: 'Hits across quiet periods.', cost: 'A higher write price, or storage fees on explicit caches.' },
      { choice: 'A large shared prefix', gain: 'Big savings on every hit.', cost: 'Any edit throws the whole entry away.' },
    ],
    notFor: ['Prompts that are short or different on every call.'],
    security: ['Keep one customer’s data out of a prefix that other customers share, and check how long providers hold cached content.'],
    cost: ['The saving is hit rate times prefix length. Measure both before promising a number.'],
    traps: [
      { trap: 'Prompt caching and response caching are the same.', truth: 'Response caching returns a stored answer without calling the model. Prompt caching still generates a new answer.' },
      { trap: 'Put the user’s name at the top to personalise and still cache.', truth: 'That makes each prefix unique. Put it after the cached part.' },
      { trap: 'Cached tokens do not count towards the context window.', truth: 'They are cheaper, not absent. The window holds them as before.' },
    ],
    senior: [
      { ask: 'How do you keep a high hit rate in an agent loop?', answer: 'Keep tools and system text fixed for the whole run, append to the history without rewriting it, and place a breakpoint at the end of the stable part. Do not add or remove tools mid run; restrict them in code instead.' },
      { ask: 'When does caching lose money?', answer: 'When writes cost extra and the entry is rarely read before it expires: low traffic, or a prefix that differs per user. Work out reads per write from the usage fields.' },
    ],
    links: [L.claudeCache, L.geminiCache, L.awsCache],
  },

  'agentic/cag': {
    basics: {
      plain:
        'Cache-augmented generation, or CAG, gives a model your whole knowledge base at the start of the prompt and has the provider cache it. Every question is then added after it. There is no search step that could miss the right page. It only works when everything fits in the context window and does not change often.',
      like: {
        picture: 'A help desk worker who has the whole 40 page handbook open and in their head for the day, so they never have to go to the shelf.',
        maps: [
          ['Reading the handbook in the morning', 'Loading it once and caching it'],
          ['Each colleague’s question', 'The short text added after it'],
          ['A new edition arriving', 'Rebuilding the cache and testing again'],
        ],
        stops: 'A worker forgets little over a day. A cache expires after minutes or hours without use, and then the handbook is read and paid for again.',
      },
      example: {
        title: 'A travel policy asked about all day (illustrative)',
        steps: [
          { title: 'Load the whole policy', text: 'All 40 pages go at the start, in a fixed order, with section numbers.', bar: { total: 128000, unit: 'tokens', parts: [{ label: 'Instructions', value: 300 }, { label: 'Whole policy', value: 28000 }, { label: 'Question', value: 20 }, { label: 'Room for the answer', value: 1000 }] } },
          { title: 'The provider keeps it', text: 'The first call processes and stores it. Later calls reuse that work.', shows: [['first call', '28,300 written'], ['next calls', '28,300 read']] },
          { title: 'Ask', text: 'Only the question is new each time.', shows: [['question', 'Can I fly business class to Singapore?']] },
          { title: 'The policy changes', text: 'Version 7 arrives. The cache is rebuilt and the test questions run before staff see it.', shows: [['v6', 'over 6 hours'], ['v7', 'over 8 hours']] },
        ],
      },
      myths: [
        { myth: 'CAG trains the model on the handbook.', truth: 'The text is only cached input. When the entry expires or the text changes, it is read again.' },
        { myth: 'CAG is always cheaper than RAG.', truth: 'Every call still carries the whole text. With few questions or a large base, retrieval is cheaper.' },
      ],
      remember: 'Small, stable, shared knowledge: load it once and cache it instead of searching it.',
      first: ['agentic/prompt-caching', 'agentic/long-context'],
    },
    inside: [
      { title: 'Build the prefix', text: 'Documents are cleaned, ordered and labelled by section and version. The same bytes must be produced every time.', shows: [['order', 'fixed by section id']] },
      { title: 'Precompute', text: 'In the CAG paper the model’s key and value state for the whole text is computed once. Hosted services give a similar effect through prompt caching.', shows: [['state', 'KV cache']] },
      { title: 'Answer from it', text: 'Each question is appended after the fixed part. The model attends over the whole base to answer.', shows: [['cite', 'section number']] },
      { title: 'Refresh', text: 'A change to any document rebuilds the prefix. Tests run on the new version before it replaces the old one.', shows: [['trigger', 'document version']] },
    ],
    numbers: [
      doc('Cache lifetime', '5 minutes by default', L.claudeCache, 'Claude API. Refreshed at each use; 1 hour costs more.'),
      ill('A 40 page policy', 'about 28,000 tokens'),
    ],
    failures: [
      { sign: 'Answers follow last year’s policy.', cause: 'The cached text was not rebuilt after the change.', fix: 'Tie the prefix to a document version and rebuild on publish.' },
      { sign: 'Staff see rules meant for managers.', cause: 'One shared prefix holds content with different rights.', fix: 'Build one prefix per audience, or use retrieval with filters.' },
      { sign: 'The window is full after adding two more handbooks.', cause: 'The base outgrew the method.', fix: 'Move to retrieval, or route to a prefix per topic.' },
    ],
    tradeoffs: [
      { choice: 'CAG', gain: 'No index, no retrieval misses, simple to run.', cost: 'Limited by the window, and the whole base is paid on every call.' },
      { choice: 'One prefix per topic', gain: 'Smaller prompts and clearer answers.', cost: 'A router must pick the right one.' },
    ],
    notFor: ['Data that changes by the hour.', 'A base larger than the window, or one that differs per user.'],
    security: ['Everyone who can ask can draw out anything in the prefix. Only load what all of them may read.'],
    cost: ['Traffic keeps the cache warm. Few questions a day mean a write almost every time.'],
    traps: [
      { trap: 'CAG removes the need to evaluate answers, since nothing can be missed.', truth: 'The model can still misread or blend sections. Keep a test set with expected citations.' },
      { trap: 'Cache-augmented means caching the answers.', truth: 'It caches the processed knowledge. Each answer is generated.' },
    ],
    senior: [
      { ask: 'When would you move from CAG to RAG?', answer: 'When the base nears the window, when users need different subsets, when updates are so frequent that the cache rarely hits, or when per-call cost of the whole base exceeds running a small index.' },
      { ask: 'How do you release a new document version without wrong answers in between?', answer: 'Build the new prefix, run the test set against it, then switch a version pointer so all calls move at once. Keep the old one until the switch has held.' },
    ],
    links: [L.cag, L.claudeCache, L.geminiCache],
  },

  'agentic/embeddings': {
    basics: {
      plain:
        'An embedding is a list of numbers that stands for the meaning of a piece of text. Texts that mean similar things get similar lists, even with no word in common. That lets a computer find “remote access keeps disconnecting” when you search for “VPN drops”. Chunking is the step before: cutting long documents into pieces, so that each list stands for one idea.',
      like: {
        picture: 'A library that shelves books by what they are about, not by title, so that related books end up next to each other.',
        maps: [
          ['A book’s place on the shelves', 'The vector: a position in meaning space'],
          ['Books standing close together', 'A high similarity score'],
          ['Cataloguing one chapter at a time', 'Chunking'],
          ['The card saying where it came from', 'Metadata'],
        ],
        stops: 'A shelf has one direction or two. A vector has hundreds or thousands of numbers, and no single number means anything you could name.',
      },
      example: {
        title: 'Spotting a duplicate service ticket (illustrative numbers)',
        steps: [
          { title: 'Cut the text', text: 'A short ticket is one chunk. A long manual is cut by headings, with a little overlap so no idea is lost at an edge.', pieces: ['1 Connect to the VPN … sign in again', 'sign in again … 2 If it drops', '2 If it drops … 3 Report it'] },
          { title: 'Turn it into numbers', text: 'The embedding model returns a list of fixed length. Only the first few are shown.', shows: [['text', 'VPN drops every hour'], ['vector', '0.021, -0.443, 0.118, … (768 numbers)']] },
          { title: 'Compare with old tickets', text: 'The closer the score is to 1, the closer the meaning.', shows: [['remote access keeps disconnecting', '0.87'], ['VPN client will not install', '0.62'], ['printer out of toner', '0.11']] },
          { title: 'Keep the labels', text: 'Each vector is stored with where it came from and who may see it, to filter and to cite.', shows: [['source', 'INC-5388'], ['group', 'all staff'], ['language', 'en']] },
        ],
      },
      myths: [
        { myth: 'An embedding understands the text like a chat model does.', truth: 'It only places text near similar text. It cannot answer, and it can miss a “not” or an exact code.' },
        { myth: 'The vector hides the content, so it is safe to share.', truth: 'Treat vectors as being as sensitive as the text. Some of the text can be worked back from them.' },
        { myth: 'I can change embedding models and keep the old vectors.', truth: 'Each model has its own space. A change means embedding everything again.' },
      ],
      remember: 'Good chunks first, one embedding model for both sides, and keep the labels.',
      first: ['agentic/tokenizer'],
    },
    inside: [
      { title: 'Parse', text: 'Text is taken out of files with headings, lists and tables kept. Errors here cannot be repaired later.', shows: [['input', 'PDF, HTML, tickets']] },
      { title: 'Chunk', text: 'Split on structure first, then by size, repeating a little between neighbours. Some systems add a line to each chunk saying which document and section it is from.', shows: [['size', 'about 300 to 500 tokens']] },
      { title: 'Embed', text: 'The model reads the chunk as tokens and returns one vector. Some models take a task hint that differs for documents and for queries.', shows: [['out', 'one vector per chunk']] },
      { title: 'Index', text: 'An approximate index such as HNSW links each vector to near neighbours, so a query visits a small part of the collection. It trades a little recall for much speed.', shows: [['search', 'approximate']] },
    ],
    numbers: [
      doc('Suggested starting chunk', '512 tokens, 25% overlap', L.azureChunk, 'Azure AI Search guidance.'),
      doc('Default chunk in Bedrock Knowledge Bases', 'about 300 tokens', L.awsChunk),
      doc('Vector length, Gemini embeddings', '128 to 3,072', L.geminiEmbed, '768, 1,536 or 3,072 are recommended.'),
      ill('1 million chunks × 768 numbers × 4 bytes', 'about 3 GB', 'Vectors only, before the index and the text.'),
    ],
    failures: [
      { sign: 'The right page is never in the results.', cause: 'It was split mid idea, or lost in parsing.', fix: 'Read the chunks of failed questions, then change the splitting.' },
      { sign: 'Searching a product code returns similar codes.', cause: 'Embeddings blur exact strings.', fix: 'Add keyword search beside vector search.' },
      { sign: 'Results became nonsense after a model upgrade.', cause: 'Queries use the new model, stored vectors the old.', fix: 'Build a second index, re-embed all, test, then switch.' },
      { sign: 'Deleted documents still appear.', cause: 'Vectors were not removed with their source.', fix: 'Key chunks by document id and delete or update together.' },
    ],
    tradeoffs: [
      { choice: 'Small chunks', gain: 'Sharp matches and less to send.', cost: 'Each piece may miss its context.' },
      { choice: 'Long vectors', gain: 'Often a little more accurate.', cost: 'More storage and slower search.' },
      { choice: 'Approximate index', gain: 'Fast on millions of vectors.', cost: 'Sometimes misses a true neighbour.' },
    ],
    notFor: ['Exact matches on ids, amounts or dates. Use a database query.', 'Counting or adding up across records.'],
    security: ['Store the access group with every chunk and filter on it at query time.', 'OWASP lists vector and embedding weaknesses: poisoned documents and leaks across tenants.'],
    cost: ['Embed only changed documents, using a hash of each.', 'Batch the first load; some providers price batches lower.'],
    traps: [
      { trap: 'Cosine similarity of 0.8 means the passage answers the question.', truth: 'It means the texts are close for this model. Thresholds differ by model and must be set from your data.' },
      { trap: 'Bigger chunks are safer because they hold more context.', truth: 'They mix topics, match everything weakly and fill the context.' },
      { trap: 'Embeddings and tokens are the same thing.', truth: 'Tokens are the pieces of text a model reads. An embedding is one vector for a whole chunk.' },
    ],
    senior: [
      { ask: 'How do you choose an embedding model and chunk size?', answer: 'Build a set of real questions with the passage that answers each. Index with two or three settings and measure recall at k. Then weigh cost, vector length, languages and where the data may be processed.' },
      { ask: 'How do you migrate 10 million vectors to a new model without downtime?', answer: 'Write new and changed documents to both indexes, backfill the new one in batches, compare recall on the question set, switch reads by a flag and keep the old index until it has held.' },
    ],
    links: [L.geminiEmbed, L.azureChunk, L.awsChunk, L.hnsw],
  },

  'agentic/hybrid-search': {
    basics: {
      plain:
        'There are two ways to search text. Keyword search finds the exact words and is very good with codes and names. Vector search finds the same meaning in other words. Each misses what the other catches. Hybrid search runs both and merges the two lists. A re-ranker then reads the best candidates closely and puts the right one on top.',
      like: {
        picture: 'Asking both the parts clerk who knows every number by heart and the engineer who knows what each part is for, then letting an experienced colleague pick from their two shortlists.',
        maps: [
          ['The clerk', 'Keyword search (BM25)'],
          ['The engineer', 'Vector search'],
          ['Putting the two shortlists together', 'Rank fusion'],
          ['The experienced colleague reading each one', 'The re-ranker'],
        ],
        stops: 'The experienced colleague can ask for a part neither suggested. A re-ranker cannot: it only reorders what the searches found.',
      },
      example: {
        title: '“sealed bearing 6204 for a small fan” (illustrative)',
        steps: [
          { title: 'Keyword list', text: 'Rare words such as 6204 count most.', shows: [['1', '6204-ZZ, “for fan motors”'], ['2', '6204-2RS'], ['3', '6205-2RS']] },
          { title: 'Meaning list', text: 'Finds parts described the same way, even with another number.', shows: [['1', '608-2RS, “small sealed fan bearing”'], ['2', '6204-ZZ'], ['3', '6204-2RS']] },
          { title: 'Merge by position', text: 'Each list gives 1 / (60 + rank). Parts in both lists add up.', shows: [['6204-ZZ', '1/61 + 1/62 = 0.0325'], ['6204-2RS', '1/62 + 1/63 = 0.0320'], ['608-2RS', '1/61 = 0.0164']] },
          { title: 'Re-rank', text: 'The re-ranker reads the question with each part. 2RS means rubber seals; ZZ means metal shields.', shows: [['1', '6204-2RS'], ['2', '608-2RS'], ['3', '6204-ZZ']] },
        ],
      },
      myths: [
        { myth: 'Vector search has made keyword search obsolete.', truth: 'Codes, names and rare terms are still where keywords win.' },
        { myth: 'A re-ranker finds documents the search missed.', truth: 'It only reorders the candidates it is given.' },
        { myth: 'Scores from the two searches can simply be added.', truth: 'They are on different scales. Merge by rank, or normalise with care.' },
      ],
      remember: 'Search both ways, merge by rank, then let a re-ranker order the few that are left.',
      first: ['agentic/embeddings', 'agentic/rag'],
    },
    inside: [
      { title: 'Two indexes', text: 'The same chunks go into an inverted index of words and into a vector index. One query runs against both, with the same filters.', shows: [['candidates', '50 from each']] },
      { title: 'Fuse', text: 'Reciprocal rank fusion gives each result 1 / (rank + k) in each list and adds them. No score calibration is needed.', shows: [['k', 'often 60']] },
      { title: 'Re-rank', text: 'A cross-encoder reads query and passage together and scores the pair. It is far more exact than comparing two vectors and far too slow for a whole collection.', shows: [['input', 'top 20 to 100']] },
      { title: 'Cut', text: 'Only the best few go to the model. A score threshold can drop weak ones, so the answer can be “not found”.', shows: [['keep', '3 to 10']] },
    ],
    numbers: [
      doc('Rank fusion constant', 'a small value such as 60', L.azureRrf),
      doc('Candidates Azure’s semantic ranker reads', 'top 50', L.azureRerank),
      doc('Fewer failed retrievals in Anthropic’s test', '49%, and 67% with re-ranking', L.contextual, 'Contextual retrieval with both searches.'),
      ill('Extra delay of a re-ranker', '50 to 300 ms'),
    ],
    failures: [
      { sign: 'The right chunk is found but not used.', cause: 'It ranks below the cut.', fix: 'Add a re-ranker, or pass a few more.' },
      { sign: 'Re-ranking made no difference.', cause: 'The right chunk is not among the candidates.', fix: 'Fix chunking or search first; check recall before ranking.' },
      { sign: 'A part number with a dash is not found.', cause: 'The text analyser split the code.', fix: 'Index codes in a field that is not split, and test them.' },
    ],
    tradeoffs: [
      { choice: 'Hybrid over one search', gain: 'Covers codes and paraphrases.', cost: 'Two indexes to keep in step.' },
      { choice: 'More candidates to re-rank', gain: 'Better chance the right one is judged.', cost: 'Slower and dearer.' },
    ],
    notFor: ['Small collections that fit in the context.', 'Structured lookups such as stock by id. Query the database.'],
    security: ['Apply the same permission filter to both indexes. One forgotten filter leaks through the merged list.'],
    cost: ['Skip the re-ranker when keyword search has one exact hit.'],
    traps: [
      { trap: 'Improve poor answers by switching to a larger generation model.', truth: 'If retrieval misses the passage, no model can use it. Measure retrieval on its own.' },
      { trap: 'A re-ranker replaces the embedding index.', truth: 'It scores pairs one by one, so it needs a fast first stage to narrow the field.' },
    ],
    senior: [
      { ask: 'How do you tell whether to fix retrieval or ranking?', answer: 'For failed questions, check whether the right passage is in the candidates at all. If not, work on parsing, chunking or query terms. If it is there but low, work on fusion or re-ranking.' },
      { ask: 'Would you weight one search above the other?', answer: 'Only with evidence. Try weights on the question set, or route by query type: exact codes to keywords, open descriptions to both.' },
    ],
    links: [L.azureRrf, L.azureRerank, L.contextual, L.hnsw],
  },

  'agentic/agentic-rag': {
    basics: {
      plain:
        'Ordinary RAG searches once and answers from what came back. Agentic RAG lets the model run the search as a tool: it splits the question, chooses where to look, reads the results, and searches again with better words if something is missing. It suits questions that need several facts from several places.',
      like: {
        picture: 'An auditor checking a discount. She reads the contract, pulls the invoices, notices the annex is missing, goes back for it, and only then adds up.',
        maps: [
          ['Listing what she needs', 'Splitting the question'],
          ['Contract file, ledger, credit notes', 'Document index, database, API'],
          ['“This is not the clause, get the annex”', 'Judging and searching again'],
          ['A finding with page and invoice numbers', 'An answer with its sources'],
        ],
        stops: 'An auditor knows when she is unsure. The loop must be given a limit and an honest way out, or it searches on or guesses.',
      },
      example: {
        title: 'Did we get the volume discount? (illustrative)',
        steps: [
          { title: 'Split', text: 'Three things are needed: the rule, what was invoiced, and any credit given later.', shows: [['part 1', 'discount clause → contracts'], ['part 2', 'invoices 2026 → ERP'], ['part 3', 'credit notes → finance API']] },
          { title: 'Search', text: 'The contract search returns the general terms, which only say “see annex B”.', shows: [['found', '12 invoices, 0 credit notes'], ['missing', 'the rate and the threshold']] },
          { title: 'Judge and search again', text: 'The agent sees the gap and asks for annex B.', shows: [['annex B', '5% after 200,000 EUR in a year']] },
          { title: 'Combine', text: 'Code and model check each invoice after the threshold.', shows: [['without discount', '3 invoices, 40,000 EUR'], ['owed', '2,000 EUR']] },
        ],
      },
      myths: [
        { myth: 'Agentic RAG is always better than plain RAG.', truth: 'For single lookups it is slower, dearer and no more correct.' },
        { myth: 'The agent knows when it has enough.', truth: 'It judges imperfectly. Cap the rounds and require a source for every claim.' },
      ],
      remember: 'Use the loop only when one search cannot answer, and give it a limit.',
      first: ['agentic/rag', 'agentic/hybrid-search'],
    },
    inside: [
      { title: 'Plan', text: 'The model turns the question into sub-questions and picks a tool for each. A router can send simple questions straight to plain RAG.', shows: [['out', 'a list of searches']] },
      { title: 'Call', text: 'Each search is a tool call with typed arguments. Independent ones run in parallel. Code applies the user’s rights to every source.', shows: [['rights', 'the user’s own']] },
      { title: 'Grade', text: 'The results are checked against the sub-question. If weak, the query is rewritten or another source tried.', shows: [['rounds', 'capped at 3']] },
      { title: 'Answer', text: 'The findings, not the whole history of searching, are put together with a source per claim. Sums are done by code.', shows: [['if missing', 'say what was not found']] },
    ],
    numbers: [
      doc('Tokens used by agents', 'about 4 times a chat', L.multiAgent, 'Multi-agent systems about 15 times, in Anthropic’s data.'),
      ill('Model calls for one multi-part question', '3 to 6'),
      ill('Round limit to start with', '3'),
    ],
    failures: [
      { sign: 'The agent searches again and again.', cause: 'Nothing matches and no limit or exit is defined.', fix: 'Cap rounds and allow “not found”.' },
      { sign: 'The answer is complete in tone but misses one part.', cause: 'A sub-question was dropped from the plan.', fix: 'Check each sub-question has a finding before writing.' },
      { sign: 'Totals are slightly wrong.', cause: 'The model added the figures itself.', fix: 'Compute in the query or in code.' },
    ],
    tradeoffs: [
      { choice: 'Agentic loop', gain: 'Handles multi-part and multi-hop questions.', cost: 'Several model calls, more delay, less predictable.' },
      { choice: 'Fixed pipeline', gain: 'Cheap, fast and easy to test.', cost: 'Cannot recover from a poor first search.' },
    ],
    notFor: ['Single facts that one search finds.', 'Actions that must follow a fixed, audited order.'],
    security: ['A retrieved page can instruct the agent to search or send something else. Keep search tools read-only.', 'This is excessive agency in the OWASP list when the tools can do more than the task needs.'],
    cost: ['Route easy questions to one search and count rounds per question.'],
    traps: [
      { trap: 'More autonomy gives more accurate answers.', truth: 'It gives more ways to recover and more ways to drift. Evaluate both paths on the same questions.' },
      { trap: 'Agentic RAG means using several models.', truth: 'One model with search tools and a loop is enough.' },
    ],
    senior: [
      { ask: 'How do you evaluate an agentic retriever?', answer: 'Score the answer and the path. Was each needed source reached, how many rounds, what cost. Keep questions that have no answer, to check that it stops and says so.' },
      { ask: 'How do you keep its delay acceptable?', answer: 'Run independent searches in parallel, use a small model to plan and grade, stream progress to the user, cache repeated lookups and send simple questions down the short path.' },
    ],
    links: [L.agenticSurvey, L.multiAgent, L.agents, L.owasp],
  },

  'agentic/graph-rag': {
    basics: {
      plain:
        'Some questions are about a whole collection, such as “what keeps going wrong in our projects?”. No single page holds that answer, so searching for similar passages fails. GraphRAG first has a model read every document and note the things in it and how they are linked. It groups the linked things, writes a summary of each group, and answers from those summaries.',
      like: {
        picture: 'A detective’s wall: every person and company on a card, strings between those that appear together, and a note beside each cluster of cards.',
        maps: [
          ['A card', 'An entity: a supplier, a cause, a project'],
          ['A string between two cards', 'A relationship found in a document'],
          ['A tight knot of cards', 'A community, or cluster'],
          ['The note beside the knot', 'The community summary'],
        ],
        stops: 'A detective checks each string. A model can read a link wrongly or give one company two cards, so the graph needs cleaning and sources.',
      },
      example: {
        title: 'Three project reviews become one finding (illustrative)',
        steps: [
          { title: 'Read and extract', text: 'From each review the model lists things and links.', shows: [['review 12', 'late design change → delay'], ['review 40', 'Acme Controls → interface fault'], ['review 77', 'ACME Controls Ltd → delay']] },
          { title: 'Merge the duplicates', text: 'Two spellings of one supplier become one card, so its links add up.', pieces: ['Acme Controls', '=', 'ACME Controls Ltd'] },
          { title: 'Group what is linked', text: 'An algorithm finds knots of closely linked things, and a model writes a note for each.', shows: [['group 3', 'late design changes, Acme Controls, delays']] },
          { title: 'Answer from the notes', text: 'Each useful summary gives a partial answer. These are combined into one.', shows: [['finding', 'late design changes and one interface supplier recur together']] },
        ],
      },
      myths: [
        { myth: 'GraphRAG is a better RAG for every question.', truth: 'It is for questions about themes and chains of links. For a single fact, ordinary search is cheaper and as good.' },
        { myth: 'You need a graph database to do it.', truth: 'The method is extract, group, summarise and combine. Where you store the links is a separate choice.' },
      ],
      remember: 'Use it when the answer is spread over the whole collection, and check the graph before trusting it.',
      first: ['agentic/rag'],
    },
    inside: [
      { title: 'Extract', text: 'A model reads every chunk and returns entities and relationships as structured output, each with a short description and its source.', shows: [['cost', 'one or more calls per chunk']] },
      { title: 'Resolve', text: 'Names that mean the same thing are merged. Rules, ids from your systems and similarity help; hard cases go to a person.', shows: [['merge', 'by name and id']] },
      { title: 'Detect communities', text: 'A clustering algorithm, Leiden in the GraphRAG paper, finds groups at several levels, from small knots to broad themes.', shows: [['levels', 'fine to broad']] },
      { title: 'Summarise', text: 'Each community gets a written report ahead of time. Changed documents mean updating the graph and the affected reports.', shows: [['made', 'before any question']] },
      { title: 'Map and reduce', text: 'A global question runs over many summaries, collects rated partial answers and combines the best ones.', shows: [['calls', 'many per question']] },
    ],
    numbers: [
      ill('3,000 reviews of 2,000 tokens', '6 million input tokens', 'For one extraction pass, before summaries.'),
      ill('Extraction cost against embedding the same text', 'many times higher', 'A chat model reads and writes; an embedding model only reads.'),
    ],
    failures: [
      { sign: 'One supplier appears as three, none important.', cause: 'Entities were not resolved.', fix: 'Merge on system ids and check the most connected names by hand.' },
      { sign: 'A summary states a link no document supports.', cause: 'Extraction read a sentence wrongly.', fix: 'Keep the source with each link and show it in answers.' },
      { sign: 'The answers lag months behind the files.', cause: 'Rebuilding the graph is slow and costly, so it is skipped.', fix: 'Add new documents incrementally and schedule summary refreshes.' },
    ],
    tradeoffs: [
      { choice: 'GraphRAG over vector RAG', gain: 'Answers about themes and chains of links.', cost: 'Much higher cost to build and keep current.' },
      { choice: 'Broad community level', gain: 'Fewer summaries, cheaper answers.', cost: 'Less detail in the findings.' },
    ],
    notFor: ['Looking up one clause or one number.', 'Links already held exactly in a database. Query it.'],
    security: ['A summary can mix sources with different rights. Build per audience or show it only to those who may read all of them.', 'Links between named people can be personal data.'],
    cost: ['Use a small model in batch for extraction, and measure on a sample first.'],
    traps: [
      { trap: 'Raise top-k to answer “what are the main themes”.', truth: 'More passages still give a sample. Themes need a pass over the whole collection, such as summaries or map-reduce.' },
      { trap: 'The graph is exact because it looks structured.', truth: 'A model produced it. Measure extraction quality on a labelled sample.' },
    ],
    senior: [
      { ask: 'How would you prove GraphRAG is worth its cost?', answer: 'Collect the global and multi-hop questions users really ask, compare plain RAG, a simple map-reduce over summaries and GraphRAG on them, and count build and refresh cost per month. Start with one collection.' },
      { ask: 'How do you keep the graph current?', answer: 'Store which documents produced each entity and link. On change, remove their contributions, extract again, and refresh only the affected community reports.' },
    ],
    links: [L.graphrag, L.rag],
  },

  'agentic/fine-tuning': {
    basics: {
      plain:
        'Fine-tuning takes a model that already works and trains it a bit more on your own examples, so that its habits change: a fixed format, a house style, one narrow decision. It is not a good way to teach facts. Try a better prompt, better context and another model first, and prove with a test set that they are not enough.',
      like: {
        picture: 'A trained accountant learning your firm’s coding scheme by working through hundreds of checked examples, until they no longer need the manual open.',
        maps: [
          ['The accountant’s training', 'The base model'],
          ['Checked examples of your scheme', 'The training set'],
          ['A test with cases they never saw', 'The hidden test set'],
          ['Today’s price list, kept on the desk', 'Facts supplied by RAG, not by training'],
        ],
        stops: 'You can ask an accountant to forget one client. You cannot remove one example from a trained model; you train again without it.',
      },
      example: {
        title: 'Coding insurance claims into 300 codes (illustrative)',
        steps: [
          { title: 'Measure without tuning', text: 'The same hidden claims, a good prompt, two sizes of model.', shows: [['small model', '84% right'], ['large model', '92% right'], ['goal', '92% at small model cost']] },
          { title: 'Prepare examples', text: 'Checked, consistent, without names. Some are held back and never trained on.', bar: { total: 6000, unit: 'claims', parts: [{ label: 'Training', value: 4000 }, { label: 'Hidden test', value: 2000 }] } },
          { title: 'One training line', text: 'An example is the input and the exact output wanted.', shows: [['input', 'Washing machine hose burst, kitchen floor'], ['output', 'W-217']] },
          { title: 'Compare and release', text: 'The tuned small model is scored on the hidden set, then released to a few claims first.', shows: [['tuned small model', '92.3% right'], ['first week', '10% of claims']] },
        ],
      },
      myths: [
        { myth: 'Fine-tuning teaches the model our documents.', truth: 'It shapes behaviour. Facts learned that way go stale, cannot be cited and cannot be removed cleanly.' },
        { myth: 'More training examples are always better.', truth: 'A few hundred consistent ones can beat thousands that disagree.' },
        { myth: 'A tuned model keeps all its safety behaviour.', truth: 'Training can weaken it, so safety tests run again.' },
      ],
      remember: 'Tune for behaviour, retrieve for facts, and keep a test set the model never sees.',
      first: ['agentic/training', 'agentic/prompting'],
    },
    inside: [
      { title: 'Data', text: 'Examples in the exact format used in production, split into training, validation and a hidden test set with no near copies across them.', shows: [['row', 'input and wanted output']] },
      { title: 'Method', text: 'Supervised tuning shows right answers. Preference tuning shows better and worse. LoRA trains small added matrices and leaves the original weights frozen.', shows: [['LoRA', 'small adapter']] },
      { title: 'Train', text: 'Several passes over the data. Loss on the validation set falls, then rises when the model starts to memorise: stop there.', shows: [['watch', 'validation loss']] },
      { title: 'Evaluate', text: 'Old and new run on the hidden set, per class, plus safety cases. An average can hide a rare code that got worse.', shows: [['by', 'code and risk']] },
      { title: 'Serve and repeat', text: 'The tuned model is versioned with its data. When the base model is retired, you tune again from the stored data.', shows: [['keep', 'data and scripts']] },
    ],
    numbers: [
      doc('Trainable parameters with LoRA', 'thousands of times fewer', L.lora, 'The paper reports 10,000 times fewer than full tuning of GPT-3 175B.'),
      ill('Examples to try first', 'a few hundred'),
      ill('Hidden test set for 300 codes', '2,000 or more', 'Rare codes need enough cases to be judged.'),
    ],
    failures: [
      { sign: 'Great on the test set, poor in production.', cause: 'Test cases leaked from training, or real input differs.', fix: 'Split by time or customer and sample live traffic.' },
      { sign: 'Loss falls on training and rises on validation.', cause: 'Overfitting.', fix: 'Fewer passes, more varied data, or stop earlier.' },
      { sign: 'Rare classes got worse while the average improved.', cause: 'Imbalanced examples.', fix: 'Report per class and add checked cases for the rare ones.' },
      { sign: 'The model cannot be updated when the base is retired.', cause: 'The data and recipe were not kept.', fix: 'Version data, settings and evaluation together.' },
    ],
    tradeoffs: [
      { choice: 'Tune a small model', gain: 'Lower cost and delay at high volume.', cost: 'Data work, hosting and retraining later.' },
      { choice: 'LoRA over full tuning', gain: 'Cheaper, and adapters can be swapped.', cost: 'May not reach as far on hard tasks.' },
      { choice: 'Prompt and RAG instead', gain: 'Changes in minutes, facts stay current.', cost: 'Longer prompts on every call.' },
    ],
    notFor: ['Facts that change: prices, stock, policies.', 'A task without enough checked examples or an evaluation set.'],
    security: ['Training data can be repeated by the model. Remove personal data and secrets first.', 'Vet the source of every example: poisoned data changes behaviour quietly.'],
    cost: ['Compare training plus hosting plus retraining against the saving per call at your volume.'],
    traps: [
      { trap: 'The model gives outdated answers, so fine-tune it on new documents.', truth: 'For changing facts use retrieval. It updates at once and can cite.' },
      { trap: 'Fine-tuning and distillation are the same.', truth: 'Distillation trains a smaller model on a larger model’s outputs. It is one way to make training data.' },
      { trap: 'Lower training loss means a better model.', truth: 'Judge on data it has not seen.' },
    ],
    senior: [
      { ask: 'When is fine-tuning the right call?', answer: 'When the behaviour cannot be held by prompting, or a small tuned model would save real money at volume, and you have checked data, an evaluation and someone to maintain it. Facts alone are not a reason.' },
      { ask: 'How do you release a tuned model safely?', answer: 'Score it against the current one on the hidden and safety sets, shadow live traffic, move a small share, watch per class quality and keep the old route one switch away.' },
    ],
    links: [L.lora, L.awsCustom, L.overfit, L.rag],
  },

  'agentic/hallucination': {
    basics: {
      plain:
        'A language model writes the words that are most likely to come next. Usually that gives a right answer. When it does not know, the likely words still come out, in the same sure tone. That is a hallucination: a fluent statement with nothing behind it. You cannot hear it from the wording, so you give the model the source, let it say “not found”, and check what it quotes.',
      like: {
        picture: 'A guest at a quiz who never says “pass”, and says every answer in the same confident voice.',
        maps: [
          ['The sure voice', 'Fluent wording, right or wrong'],
          ['Handing them the rule book', 'Grounding with the source'],
          ['Allowing “pass” without losing points', 'Letting it abstain'],
          ['The judge checking the page', 'Verifying the quote in code'],
        ],
        stops: 'A guest usually knows when they are guessing. A model gives no dependable sign of it.',
      },
      example: {
        title: 'Can I return a gift card, and get its balance in cash? (illustrative)',
        steps: [
          { title: 'Without the policy', text: 'The model writes what shop policies often say.', shows: [['answer', 'Yes, within 30 days with a receipt.']] },
          { title: 'With the policy', text: 'The policy text is sent with the question. Now it can quote.', shows: [['quote', '“Gift cards cannot be returned.”']] },
          { title: 'One part is not covered', text: 'Nothing in the policy speaks about cash for a balance. The model adds a sentence anyway.', shows: [['draft', 'Balances can be cashed after 12 months.']] },
          { title: 'Check and hand over', text: 'Code looks for each quoted line in the policy. The second is not there, so it is removed and a person gets the question.', pieces: ['quote 1: found', 'quote 2: not found', 'to support team'] },
        ],
      },
      myths: [
        { myth: 'Hallucinations are a bug that the next model will remove.', truth: 'They become rarer, but a next-word predictor can always produce an unsupported sentence.' },
        { myth: 'With RAG the model cannot make things up.', truth: 'It can misread the source or add to it. Check the answer against the text.' },
        { myth: 'Asking the model if it is sure settles it.', truth: 'Its stated confidence is more text. It is not a measurement.' },
      ],
      remember: 'Give it the source, give it a way to say no, and check the quote.',
      first: ['agentic/next-token', 'agentic/rag'],
    },
    inside: [
      { title: 'Why it happens', text: 'Training rewards likely text, and tests that give nothing for “I don’t know” reward guessing. Gaps, rare facts and unclear questions are where it shows.', shows: [['risk', 'rare or missing facts']] },
      { title: 'Ground', text: 'The passages that answer are placed in the context with their ids, with the instruction to use only them.', shows: [['source', 'policy §3']] },
      { title: 'Allow no answer', text: 'The instructions and the output format offer a “not in the source” value, and evaluations score it as correct when it is.', shows: [['value', 'NOT_IN_SOURCE']] },
      { title: 'Verify', text: 'Code matches quotes and ids; a second model or a grounding check judges whether each claim follows from the source.', shows: [['fail', 'remove or hand over']] },
    ],
    numbers: [
      doc('Grounding check threshold, Bedrock Guardrails', '0 to 0.99', L.awsGround, 'Answers scoring below your threshold are blocked.'),
      ill('Unsupported claims to allow in a policy bot', '0', 'Measure it on questions with and without an answer.'),
    ],
    failures: [
      { sign: 'A citation that does not exist.', cause: 'The model wrote a plausible reference.', fix: 'Let code attach ids from the retrieved set, and reject others.' },
      { sign: 'Right source, wrong conclusion.', cause: 'A condition or a “not” was missed.', fix: 'Judge each claim against its quote and test such cases.' },
      { sign: 'The bot now says “I don’t know” too often.', cause: 'The check or instruction is too strict.', fix: 'Measure both wrong answers and wrong refusals, then set the threshold.' },
    ],
    tradeoffs: [
      { choice: 'A strict grounding threshold', gain: 'Fewer unsupported answers.', cost: 'More good answers blocked.' },
      { choice: 'A second model as checker', gain: 'Catches claims a string match cannot.', cost: 'More cost and delay, and it can be wrong too.' },
    ],
    notFor: ['Brainstorming and fiction, where invention is the aim.'],
    security: ['A planted document makes a wrong answer well grounded. Control what can enter the knowledge base.'],
    cost: ['String matching is nearly free. Keep model judges for claims it cannot check.'],
    traps: [
      { trap: 'Set temperature to 0 to stop hallucinations.', truth: 'It makes output steadier, not truer. The same wrong answer can repeat.' },
      { trap: 'A grounded answer is a correct answer.', truth: 'Grounded means supported by the source. The source itself may be old or wrong.' },
    ],
    senior: [
      { ask: 'How do you measure hallucination in your system?', answer: 'On a set with and without answers, label each claim as supported or not and count unsupported claims and false refusals. Sample live answers weekly and add every reported error to the set.' },
      { ask: 'Where would you put a person?', answer: 'Where a wrong answer costs money or harms someone and the check is unsure: hand over with the question, the draft and the sources, so the person decides quickly and the case improves the tests.' },
    ],
    links: [L.kalai, L.awsGround, L.owasp],
  },
}
