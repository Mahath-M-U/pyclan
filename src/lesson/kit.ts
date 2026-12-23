import type { QuizItem } from '../data/lessons'
import { EXTRA_TERMS } from '../glossary/extra'

/** Leaves out the advice that would give a wrong answer away: "…, which suits Pub/Sub" or ": use a workflow". */
export const withoutHint = (text: string) =>
  text
    .replace(/, (which|where) .*$| that suits? .*$/, '')
    .replace(/\. (Use|Try|Build|Plain|A plain|Start with|Choose) .*$/, '.')
    .replace(/[:;] .*$/, '')

/** A steady number for a text, so a lesson's questions keep the same order on every build. */
function seed(text: string): number {
  let n = 7
  for (const c of text) n = (n * 31 + c.charCodeAt(0)) >>> 0
  return n
}

/** Takes up to `count` items, starting at a place that depends on `key`. */
export function pick<T>(items: T[], count: number, key: string): T[] {
  if (!items.length) return []
  const from = seed(key) % items.length
  return Array.from({ length: Math.min(count, items.length) }, (_, i) => items[(from + i) % items.length])
}

/** A question from facts the site already states, or nothing when there is no wrong answer to offer. */
export function question(text: string, right: string, wrong: string[], why: string): QuizItem[] {
  const others = [...new Set(wrong)].filter((w) => w !== right).slice(0, 2)
  if (!others.length) return []
  const at = seed(text + right) % (others.length + 1)
  return [{ question: text, options: others.toSpliced(at, 0, right), answer: at, why }]
}

export type Term = [term: string, meaning: string]

export const termsOfArea = (...areas: string[]): Term[] => EXTRA_TERMS.filter((t) => areas.includes(t.area)).map((t) => [t.term, t.meaning])

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** The glossary terms a text uses, in the order they appear in it. */
export function termsIn(text: string, pool: Term[], max = 5): Term[] {
  const found: { at: number; term: Term }[] = []
  for (const term of pool) {
    // "Procure to pay (P2P)" is found by either name. Short names must match their capitals.
    const names = term[0].split(/[()/]/).map((n) => n.trim()).filter((n) => n.length > 1)
    const at = Math.min(...names.map((n) => text.search(new RegExp(`(?<![\\w-])${escape(n)}s?(?![\\w-])`, n.length < 5 ? '' : 'i'))).filter((i) => i >= 0))
    if (Number.isFinite(at)) found.push({ at, term })
  }
  return found.sort((a, b) => a.at - b.at).slice(0, max).map((f) => f.term)
}
