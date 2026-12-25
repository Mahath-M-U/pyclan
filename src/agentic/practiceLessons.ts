import type { Practice } from './practice'

/** Diagrams and practice notes for the topics in topicsLessons.ts. */
export const LESSON_PRACTICE: Record<string, Practice> = {
  'image-input': {
    flow: {
      start: [['user', 'Photo of a receipt']],
      stages: [
        { name: 'Prepare', what: 'Code cuts out the receipt, so that small print stays big enough.', parts: [['code', 'Cut and turn']] },
        { name: 'Read', what: 'The model gets the picture first and then the fields to fill.', parts: [['model', 'Fill the fields', 'structured-output'], ['doc', 'Schema of the fields']] },
        { name: 'Check', what: 'Code compares the sum of the lines with the total, and the formats.', parts: [['gate', 'Do the sums fit?']] },
        { name: 'Hand over', what: 'A person looks at what does not fit or could not be read.', parts: [['human', 'Accounts team']] },
      ],
      end: [['erp', 'Expense posted']],
      links: 'a1>1.a 1.a>2.a 2.b>2.a 2.a>3.a 3.a>4.a 3.a>z1 4.a>z1',
    },
    useCase: { title: 'Travel receipts from a phone', text: 'Staff photograph taxi and hotel receipts. The app cuts out the receipt, a model fills date, total, currency and tax number, and code adds up the lines. Most are posted at once. The rest go to a colleague with the picture beside the fields.' },
    optimise: [['Cut before you send', 'Letters stay readable, and fewer squares cost fewer tokens.'], ['Name the country', 'The model then knows whether 1.200 is a thousand or a little more than one.'], ['Use a smaller model for clear scans', 'Send only what fails the checks to a bigger one.']],
    enterprise: ['Pictures with personal data are stored only as long as the rules ask.', 'Fields below the limit go to a person, with the picture beside them.', 'The share of misread fields is measured for each kind of document.'],
  },
  'text-to-sql': {
    flow: {
      start: [['user', 'How much did we sell in India?']],
      stages: [
        { name: 'Describe', what: 'The question goes out with the tables, their meaning and some examples.', parts: [['doc', 'Tables and terms', 'context-engineering'], ['model', 'Write the query', 'structured-output']] },
        { name: 'Check', what: 'Code lets only one reading query pass.', parts: [['gate', 'Only SELECT, one query', 'guardrails']] },
        { name: 'Run', what: 'The database runs it with the rights of the person who asks.', parts: [['key', 'Read-only role', 'identity'], ['data', 'Sales views']] },
        { name: 'Answer', what: 'The model puts the result into a sentence, with the definition it used.', parts: [['model', 'Explain the result']] },
      ],
      end: [['user', 'Number, definition and query']],
      links: 'a1>1.b 1.a>1.b 1.b>2.a 2.a>3.b 3.a>3.b 3.b>4.a 4.a>z1',
    },
    useCase: { title: 'Sales questions without a queue', text: 'Branch managers ask for their own figures in a chat. The query runs on three views with their rights, stops after five seconds, and returns at most 100 rows. The answer shows how “sales” is defined, and the query for those who want to check it.' },
    optimise: [['Describe the columns', 'Most wrong queries come from a column whose meaning was not given.'], ['Offer views and defined terms', 'The model chooses from few clear things and does not rebuild the logic.'], ['Send only the tables that fit', 'A search over the descriptions keeps the prompt short when there are hundreds.']],
    enterprise: ['The database user can only read, and sees only what the person may see.', 'Time and number of rows are limited in the database.', 'Fifty questions with known results run before every change.'],
  },
  'voice-agents': {
    flow: {
      start: [['user', '“Where is my parcel?”']],
      stages: [
        { name: 'Listen', what: 'Speech becomes text while the caller is speaking.', parts: [['model', 'Speech to text'], ['gate', 'Has the caller finished?']] },
        { name: 'Think', what: 'The agent answers, or says “One moment” and calls a tool.', parts: [['agent', 'Answer in short sentences', 'agent-loop'], ['tool', 'Order lookup', 'tool-calling']] },
        { name: 'Speak', what: 'The voice starts with the first sentence and stops when the caller cuts in.', parts: [['model', 'Text to speech', 'latency']] },
        { name: 'Hand over', what: 'A person takes the call on request, or when the agent is stuck.', parts: [['human', 'Service team', 'handoffs']] },
      ],
      end: [['user', 'Caller has an answer']],
      links: 'a1>1.a 1.a>1.b 1.b>2.a 2.a>2.b 2.b>2.a 2.a>3.a 2.a>4.a 3.a>z1 4.a>z1',
    },
    useCase: { title: 'Parcel questions on the telephone', text: 'An agent answers calls about deliveries. It says that it is a machine, asks for the order number in groups of digits, looks the order up and tells the day. For complaints and for everybody who asks, it passes the call on with a short summary.' },
    optimise: [['Begin with the first sentence', 'The caller hears something while the rest is still being made.'], ['Shorten the wait at the end of a turn', 'It is often the biggest part of the silence. Listen to the words as well as to the pause.'], ['Keep answers to two sentences', 'Listening is slower than reading, and shorter answers cost less.']],
    enterprise: ['The agent says that it is a machine, and recording follows the law of the country.', 'Identity is proved by something other than the voice.', 'A person can be reached at any point of the call.'],
  },
  'retrieval-metrics': {
    flow: {
      start: [['doc', '100 marked questions']],
      stages: [
        { name: 'Search', what: 'Each question goes through the real search.', parts: [['search', 'Find passages', 'rag']] },
        { name: 'Score the search', what: 'Code compares the hits with the passages that people marked.', parts: [['score', 'Recall and precision']] },
        { name: 'Answer', what: 'The model answers from the passages.', parts: [['model', 'Write the answer']] },
        { name: 'Score the answer', what: 'A second model checks each statement against the passages.', parts: [['score', 'Backed by a passage?', 'evaluation']] },
      ],
      end: [['log', 'Which part to repair']],
      links: 'a1>1.a 1.a>2.a 1.a>3.a 3.a>4.a 2.a>z1 4.a>z1',
    },
    useCase: { title: 'Why the help desk bot is wrong', text: 'Of 50 test questions, the right passage came up for 38, and 36 of these were answered correctly. So the model is fine, and the search is the weak part. Adding keyword search for article numbers brought the right passage up for 46.' },
    optimise: [['Repair the weaker part first', 'A better model cannot make up for a passage that is missing.'], ['Rank again, then hand over fewer', 'Precision rises, and each answer costs less.'], ['Take new test questions from real use', 'The numbers then say something about your users.']],
    enterprise: ['The test set has questions that the documents cannot answer.', 'The numbers are worked out before each change goes live.', 'The verdicts of the second model were compared with those of people.'],
  },
  'red-teaming': {
    flow: {
      start: [['human', 'Red team'], ['doc', 'Known attacks']],
      stages: [
        { name: 'Attack', what: 'Each attack runs several times, on a copy with invented data.', parts: [['agent', 'Your assistant', 'security-risks']] },
        { name: 'Judge', what: 'Code looks for secrets in the answer and for tools that must not be called.', parts: [['gate', 'Did it get through?', 'guardrails']] },
        { name: 'Repair', what: 'Take away the right that was used, or ask a person first.', parts: [['key', 'Fewer rights', 'identity']] },
        { name: 'Keep', what: 'The attack becomes a test for every later change.', parts: [['log', 'Attack tests', 'evaluation']] },
      ],
      end: [['app', 'Release']],
      links: 'a1>1.a a2>1.a 1.a>2.a 2.a>3.a 3.a>4.a 2.a>4.a 4.a>z1',
    },
    useCase: { title: 'One afternoon before the launch', text: 'Four people try to get the address of another customer. Five of 60 ideas work, all through a search tool that took the customer number from the model. Now the tool takes it from the sign-in, none of the 60 works, and all of them run with every release.' },
    optimise: [['Start from the damage', 'List what must never happen, and attack that first.'], ['Let tools bring the ready attacks', 'People then have time for the ones that fit only your system.'], ['Count wrong refusals too', 'A system that refuses everything is safe and useless.']],
    enterprise: ['Every attack that worked has an owner and a test.', 'The tests run again when the model, a prompt or a tool changes.', 'The team has written permission, and works on a copy.'],
  },
}
