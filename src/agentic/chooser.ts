/**
 * The method chooser: a few questions about the knowledge and the task, and
 * a ranked list of methods with the reason for each. Rules of thumb drawn
 * from the topics in this section, not a vendor's guidance.
 */
export type Size = 'small' | 'large'
export type Change = 'rarely' | 'daily' | 'live'

export interface Answers {
  /** Does the knowledge fit in one prompt with room to spare? */
  size: Size
  change: Change
  /** Many questions hit the same knowledge within minutes. */
  reuse: boolean
  /** Answers must point to the exact passage. */
  cite: boolean
  /** Different users may see different documents. */
  perUser: boolean
  /** The system must change things in other systems. */
  act: boolean
  /** The knowledge is mostly tables or numbers that need totals and filters. */
  tabular: boolean
  /** The main problem is a fixed style or format on a narrow task. */
  style: boolean
}

export const DEFAULT_ANSWERS: Answers = {
  size: 'small',
  change: 'rarely',
  reuse: true,
  cite: false,
  perUser: false,
  act: false,
  tabular: false,
  style: false,
}

export type MethodId = 'long-context' | 'cag' | 'rag' | 'tools' | 'fine-tuning'

export const METHODS: Record<MethodId, { name: string; topic: string; next: string }> = {
  'long-context': { name: 'Long context', topic: 'long-context', next: 'Put the documents in the prompt and test with real questions.' },
  cag: { name: 'CAG with prompt caching', topic: 'cag', next: 'Put the documents first in a fixed order, mark them for caching, and check the cache-read tokens in each response.' },
  rag: { name: 'RAG', topic: 'rag', next: 'Chunk by structure, store source and access group with each chunk, and measure whether the right chunk is retrieved.' },
  tools: { name: 'Tool calling', topic: 'tool-calling', next: 'Wrap the system’s API or a read-only query as a tool with a clear description; hold any write for approval.' },
  'fine-tuning': { name: 'Fine-tuning', topic: 'fine-tuning', next: 'First try a prompt with worked examples and build an evaluation set; tune only if that is not enough.' },
}

export interface Recommendation {
  id: MethodId
  score: number
  why: string[]
}

export interface Advice {
  use: Recommendation[]
  avoid: { id: MethodId; why: string }[]
  /** Extra notes that apply whatever the method. */
  notes: string[]
}

export function recommend(a: Answers): Advice {
  const score: Record<MethodId, number> = { 'long-context': 0, cag: 0, rag: 0, tools: 0, 'fine-tuning': 0 }
  const why: Record<MethodId, string[]> = { 'long-context': [], cag: [], rag: [], tools: [], 'fine-tuning': [] }
  const avoid: Advice['avoid'] = []
  const notes: string[] = []
  const add = (id: MethodId, points: number, reason: string) => {
    score[id] += points
    why[id].push(reason)
  }

  if (a.tabular) add('tools', 3, 'Totals and filters over tables need a database query, not text search.')
  if (a.change === 'live') add('tools', 3, 'Data that changes by the minute should be read live from its system through a tool.')
  if (a.act) add('tools', 3, 'Changing other systems needs tool calls, with writes held for a person’s approval.')

  if (a.size === 'small' && !a.tabular) {
    if (a.reuse) add('cag', 3, 'The knowledge fits in the window and many questions reuse it, so caching it once is cheaper than retrieving per question.')
    else add('long-context', 3, 'The knowledge fits in the window and is used only now and then, so sending it with the question is simplest.')
    if (a.change === 'rarely') add('cag', 1, 'It rarely changes, so the cached prefix stays valid.')
    if (a.change === 'daily') add('long-context', 1, 'It changes daily, so rebuild the prompt (and any cache) when it changes.')
    if (a.cite) add('rag', 1, 'Citations to exact passages are easier when each chunk carries its source.')
    if (a.perUser) add('rag', 2, 'Users see different documents, so filter by access group before anything reaches the model.')
  }

  if (a.size === 'large' && !a.tabular) {
    add('rag', 3, 'The knowledge is larger than one prompt, so retrieve the passages that match each question.')
    if (a.cite) add('rag', 1, 'Each chunk carries its source, so answers can cite it.')
    if (a.perUser) add('rag', 1, 'Retrieval can filter by each user’s access group.')
    if (a.change !== 'rarely') add('rag', 1, 'New or changed documents can be re-indexed on their own, without rebuilding everything.')
    avoid.push({ id: 'cag', why: 'The knowledge does not fit in the context window.' })
    avoid.push({ id: 'long-context', why: 'Sending everything on each call would not fit and would cost too much.' })
  }

  if (a.change === 'live' && !avoid.some((x) => x.id === 'cag')) avoid.push({ id: 'cag', why: 'A cache of data that changes by the minute is out of date almost at once.' })

  if (a.style) add('fine-tuning', 2, 'A fixed style or format on a narrow, high-volume task is what tuning does well, after prompt examples fall short.')
  else avoid.push({ id: 'fine-tuning', why: 'Tuning changes behaviour; it is a poor way to add facts that change.' })

  if (a.perUser && a.size === 'small') notes.push('With CAG, keep one cache per access group so no user sees another group’s documents.')
  if (a.act) notes.push('Add guardrails: read-only tools run freely, writes wait for approval, and every call is logged.')
  notes.push('Build an evaluation set first, so you can tell whether the method works.')

  const use = (Object.keys(score) as MethodId[])
    .filter((id) => score[id] > 0 && !avoid.some((x) => x.id === id))
    .sort((x, y) => score[y] - score[x])
    .map((id) => ({ id, score: score[id], why: why[id] }))

  return { use, avoid, notes }
}
