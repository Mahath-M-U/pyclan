import type { Basics, Beat, Depth, ExampleStep, Link } from '../types'

/** Short ways to write the entries of the cloud content files, so that each fact stays on one line. */

export const b = (title: string, text: string, ...shows: [string, string][]): Beat => ({ title, text, ...(shows.length && { shows }) })

const site = (url: string) => (url.includes('aws.amazon.com') ? 'AWS documentation' : url.includes('microsoft.com') ? 'Microsoft Learn' : 'Google Cloud documentation')

/** A number read on the linked page. */
export const d = (label: string, value: string, url: string, note?: string): Depth['numbers'][number] => ({ label, value, ...(note && { note }), basis: 'documented', link: { label: site(url), url } })

/** A number made up to show a size or a rule of thumb. */
export const i = (label: string, value: string, note?: string): Depth['numbers'][number] => ({ label, value, ...(note && { note }), basis: 'illustrative' })

export const f = (sign: string, cause: string, fix: string) => ({ sign, cause, fix })
export const t = (trap: string, truth: string) => ({ trap, truth })
export const q = (ask: string, answer: string) => ({ ask, answer })
export const c = (choice: string, gain: string, cost: string) => ({ choice, gain, cost })

const LISTS = ['inside', 'numbers', 'failures', 'tradeoffs', 'notFor', 'security', 'cost', 'traps', 'senior', 'links'] as const

const EMPTY: Depth = { inside: [], numbers: [], failures: [], tradeoffs: [], notFor: [], security: [], cost: [], traps: [], senior: [], links: [] }

/**
 * What was written by hand first, then what the repo's own data adds. The
 * beats are one story, so written ones replace derived ones instead of joining
 * them. An entry that says the same thing twice is kept once.
 */
export function merge(derived: Partial<Depth>, written: Partial<Depth> = {}): Depth {
  const out: Depth = { ...EMPTY }
  for (const key of LISTS) {
    const all: unknown[] = key === 'inside' && written.inside?.length ? written.inside : [...(written[key] ?? []), ...(derived[key] ?? [])]
    const seen = new Set<string>()
    const kept = all.filter((x) => {
      const id = key === 'links' ? (x as Link).url : typeof x === 'string' ? x : String(Object.values(x as object)[0])
      return !seen.has(id) && !!seen.add(id)
    })
    Object.assign(out, { [key]: kept })
  }
  const basics = written.basics ?? derived.basics
  if (basics) out.basics = basics
  return out
}

// ------------------------------------------------------------ the beginner layer

export const s = (title: string, text: string, extra: Omit<ExampleStep, 'title' | 'text'> = {}): ExampleStep => ({ title, text, ...extra })
export const m = (myth: string, truth: string) => ({ myth, truth })

const like = (picture: string, stops: string, ...maps: [there: string, here: string][]): Basics['like'] => ({ picture, maps, stops })

/** One picture from daily life for each component. It holds on all three clouds; the worked example does not. */
const LIKE: Record<string, Basics['like']> = {
  iam: like('A key cabinet in an office. A list says who may take which key, and for which room.', 'A key can be copied and lent. A cloud permission is checked again on every single call.', ['The person', 'the caller, a user or an app'], ['A key ring', 'a role'], ['The room', 'the resource']),
  lb: like('A host at the door of a busy restaurant who sends each guest to a free table.', 'A host remembers faces. A load balancer by default treats every request as a new guest.', ['The door', 'one public address'], ['A guest', 'a request'], ['A table', 'a backend server']),
  cdn: like('A corner shop that keeps popular goods near your home, so you do not drive to the factory.', 'A shop sells a thing once. A cache hands the same copy to everyone, which is wrong for private things.', ['The corner shop', 'an edge location'], ['The factory', 'your origin server'], ['Best before date', 'time to live']),
  apigw: like('The reception desk of an office building. It checks your badge and counts your visit before you reach a room.', 'Reception checks who enters. It cannot check what you may do inside each room.', ['The badge', 'a key or token'], ['Visit limit', 'a rate limit'], ['The room', 'your backend']),
  run: like('A food stall that opens more counters when the queue grows and closes them when it is empty.', 'A counter keeps its notes on the desk. Your instance can vanish, so it must keep nothing that matters.', ['A counter', 'a running container'], ['A customer', 'a request'], ['Opening a counter', 'a cold start']),
  functions: like('A doorbell that switches on the porch light: nothing happens until someone presses it.', 'A bell rings once. A cloud event can ring twice, so the reaction must be safe to repeat.', ['Pressing the bell', 'an event'], ['The light', 'your function'], ['No visitor, no power', 'no calls, no compute bill']),
  gke: like('A port with a harbour master who decides which ship carries each container, and replaces a ship that sinks.', 'Ships do not heal cargo. The cluster restarts your program but cannot fix a bug in it.', ['Harbour master', 'the control plane'], ['A ship', 'a node, one machine'], ['A container', 'a pod']),
  gce: like('Renting a bare flat: you get the rooms and the power, and you furnish and clean it yourself.', 'A flat stays yours. A virtual machine can be stopped or lost, and what lived only on it goes too.', ['The flat', 'a virtual machine'], ['Furniture', 'your software'], ['The landlord', 'the cloud, which looks after the hardware']),
  storage: like('A huge coat check. You hand over an item, get a ticket with its name, and get exactly that item back.', 'A coat check cannot change one button on the coat. An object is replaced whole, never edited in place.', ['The ticket', 'the object name, or key'], ['The coat', 'the file'], ['The hall', 'the bucket or container']),
  files: like('A shared filing cabinet in the office that everyone opens, reads and writes in.', 'People at one cabinet see each other at once. Machines on a network share may see changes a little later.', ['The cabinet', 'the file share'], ['A colleague', 'a server that mounts it'], ['A folder', 'a directory']),
  sql: like('A bank ledger kept by one careful clerk: every entry follows the rules, and two entries never half happen.', 'One clerk has a limit to how fast they write. Adding readers does not make writing faster.', ['The ledger', 'tables'], ['The clerk', 'the database engine'], ['A locked entry', 'a transaction']),
  firestore: like('A wall of lockers. With the locker number you get your things at once, however many lockers there are.', 'Finding every locker that holds a red hat means opening them all, unless an index was prepared for it.', ['The locker number', 'the key'], ['The contents', 'the document or item'], ['A row of lockers', 'a partition']),
  memorystore: like('A sticky note on your screen with the number you look up all day, in place of opening the big directory.', 'The note does not update itself. A cache can show an old value until it expires or is removed.', ['The sticky note', 'the cache'], ['The directory', 'the database'], ['Throwing the note away', 'expiry or eviction']),
  bigquery: like('A library where many assistants each read some shelves and then add up what they found.', 'An assistant can stop at the first answer. A query usually reads every value in the columns you name.', ['The shelves', 'columns of a table'], ['Assistants', 'workers'], ['Pages read', 'bytes scanned, or compute used']),
  pubsub: like('A newsletter: the writer sends once and every subscriber gets their own copy.', 'A letter arrives once. A cloud message can arrive twice and out of order.', ['The writer', 'the publisher'], ['The mailing list', 'the topic'], ['A reader', 'a subscriber']),
  tasks: like('A ticket spike in a kitchen: orders wait in line and each cook takes one when ready.', 'A cook tears up a finished ticket at once. A worker that forgets to confirm makes the order come back.', ['An order ticket', 'a message or task'], ['The spike', 'the queue'], ['A cook', 'a worker']),
  workflows: like('A printed checklist for closing a shop: do the steps in order, tick each one, and know what to do if one fails.', 'A person can improvise. A workflow only does what its definition says.', ['The checklist', 'the workflow definition'], ['One closing night', 'one run'], ['A tick', 'the saved state']),
  secret: like('A safe with a sign-out book. The password stays in the safe, and every opening is written down.', 'A safe cannot stop someone who already took a copy. After a leak the secret itself must change.', ['The safe', 'the secret store'], ['The note inside', 'the secret value'], ['The sign-out book', 'the audit log']),
  gemini: like('A very well read helper who answers by writing one word after another, and forgets you after each answer.', 'A helper knows when they do not know. A model can write a wrong answer in a sure voice.', ['Your note to the helper', 'the prompt'], ['Words written', 'output tokens'], ['Their desk', 'the context window']),
  embeddings: like('A map where each sentence gets a pin, and sentences with close meaning are pinned close together.', 'A map has two directions that mean something. An embedding has hundreds of directions that no person can read.', ['A pin', 'a vector'], ['Distance', 'difference in meaning'], ['The map maker', 'the embedding model']),
  vectorsearch: like('Asking a librarian for books like this one: they walk to the right shelf, not past every book.', 'A librarian understands why a book fits. The search only measures closeness, which can be close and wrong.', ['The book in your hand', 'the question vector'], ['The right shelf', 'the nearest group'], ['Books handed over', 'the top results']),
  agent: like('A junior assistant with a phone and a few tools: they think, make a call, look at the reply and decide the next step.', 'A person knows what would be harmful. An agent does whatever its tools allow, if the text persuades it.', ['The assistant', 'the model'], ['The tools', 'functions it may call'], ['The notebook', 'the session history']),
  docai: like('A clerk who types paper forms into the computer and marks the fields they could not read well.', 'A clerk can ring the sender to ask. The service only reports how sure it is.', ['The paper form', 'your scan or PDF'], ['Typed fields', 'extracted values'], ['A question mark', 'a low confidence score']),
}

/** The beginner layer of one component on one cloud. */
export const basics = (kind: string, plain: string, title: string, steps: ExampleStep[], myths: Basics['myths'], remember: string, first?: string[]): Basics => ({
  plain,
  like: LIKE[kind],
  example: { title, steps },
  myths,
  remember,
  ...(first && { first }),
})
