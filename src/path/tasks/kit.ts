import type { QuizItem } from '../../data/lessons'
import { question } from '../../lesson/kit'
import type { Task, Teach } from './types'

/** A steady number for a text, so a task looks the same on every visit and in every build. */
export function seed(text: string): number {
  let n = 7
  for (const c of text) n = (n * 31 + c.charCodeAt(0)) >>> 0
  return n
}

/** The same items in a mixed order that depends on `key`, and is never the order they came in. */
export function mix<T>(items: T[], key: string): T[] {
  const out = [...items]
  let n = seed(key) || 1
  for (let i = out.length - 1; i > 0; i--) {
    n = (Math.imul(n, 1103515245) + 12345) >>> 0
    const j = (n >>> 8) % (i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out.length > 1 && out.every((x, i) => x === items[i]) ? [...out.slice(1), out[0]] : out
}

export const lower = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s)
export const upper = (s: string) => s[0].toUpperCase() + s.slice(1)
const uniqueBy = <T>(items: T[], key: (x: T) => string) => [...new Map(items.map((x) => [key(x), x])).values()]

export const quizTask = (id: string, q: QuizItem, more: { teach?: Teach; code?: boolean } = {}): Task => ({ kind: 'pick', id, ask: q.question, options: q.options, answer: q.answer, why: q.why, ...more })

/** One question from facts, or nothing when there is no wrong answer to offer. */
export const askTask = (id: string, ask: string, right: string, wrong: string[], why: string, more: Partial<Task> = {}): Task[] =>
  question(ask, right, wrong, why).map((q) => ({ ...quizTask(id, q), ...more }) as Task)

/** The right answer among two wrong ones, at a place that depends on `key`. */
export function question3(key: string, right: string, wrong: string[]): string[] {
  const options = wrong.slice(0, 2)
  options.splice(seed(key) % 3, 0, right)
  return options
}

/** Match names with what they mean. Needs three pairs to be worth doing, and takes at most five. */
export function matchTask(id: string, ask: string, pairs: [name: string, what: string][], more: Partial<Task> = {}): Task[] {
  const clean = uniqueBy(uniqueBy(pairs, (p) => p[0]), (p) => p[1]).slice(0, 5)
  return clean.length < 3 ? [] : [{ kind: 'place', id, ask, items: clean.map((p) => p[0]), slots: clean.map((p) => p[1]), ...more } as Task]
}

/** Put steps in order. A long list is cut into its first steps, so it stays one thought. */
export function orderTask(id: string, ask: string, steps: string[], more: Partial<Task> = {}): Task[] {
  const items = steps.slice(0, 6)
  return items.length < 3 || new Set(items).size < items.length ? [] : [{ kind: 'place', id, ask, items, ...more } as Task]
}

/** Say which side each statement belongs on. Both sides need one. */
export function sortTask(id: string, ask: string, sides: [string, string], left: string[], right: string[], more: Partial<Task> = {}): Task[] {
  if (!left.length || !right.length) return []
  const items = [...left.slice(0, 3).map((text) => ({ text, side: 0 as const })), ...right.slice(0, 3).map((text) => ({ text, side: 1 as const }))]
  return [{ kind: 'sort', id, ask, sides, items: mix(items, id + items[0].text), ...more } as Task]
}

/** Hands out each term once, so a reader is not asked for the same word in every lesson. Few new ones wait for a later lesson. */
export function newTerms() {
  const seen = new Set<string>()
  return (terms: [string, string][]): [string, string][] => {
    const left = terms.filter(([t]) => !seen.has(t)).slice(0, 5)
    if (left.length < 3) return []
    for (const [t] of left) seen.add(t)
    return left
  }
}
