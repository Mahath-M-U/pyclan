import { cheatSections } from '../data/cheatsheet'
import { TOPICS } from '../agentic/topics'
import { EXTRA_TERMS } from './extra'
import type { GlossaryArea } from './extra'

export type { GlossaryArea }

export interface GlossaryEntry {
  term: string
  meaning: string
  area: GlossaryArea
  /** Where the term is explained in context, and what that page is called. */
  from: { label: string; href: string }
}

export const AREAS: GlossaryArea[] = ['Python', 'AI and agents', 'Cloud', 'Integration', 'ERP', 'Data', 'Security and auth', 'Git']

/**
 * Every term the site explains, in one list: Python terms from the cheat
 * sheet, AI terms from the Agentic AI topics, and the rest written for this
 * page. The first explanation of a term wins.
 */
function build(): GlossaryEntry[] {
  const all: GlossaryEntry[] = [
    ...cheatSections.flatMap((s) => (s.terms ?? []).map(([term, meaning]) => ({ term, meaning, area: 'Python' as const, from: { label: `Cheat sheet: ${s.title}`, href: `#/cheatsheet/${s.id}` } }))),
    ...TOPICS.flatMap((t) => (t.terms ?? []).map(([term, meaning]) => ({ term, meaning, area: 'AI and agents' as const, from: { label: `Agentic AI: ${t.title}`, href: `#/agentic/learn/${t.id}` } }))),
    ...EXTRA_TERMS.map((x) => ({ term: x.term, meaning: x.meaning, area: x.area, from: { label: 'Read in context', href: x.href } })),
  ]
  const seen = new Set<string>()
  return all
    .filter((e) => {
      const key = e.term.toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .sort((a, b) => a.term.localeCompare(b.term, 'en', { sensitivity: 'base' }))
}

export const GLOSSARY: GlossaryEntry[] = build()

/** The heading letter for a term: A to Z, or # for anything else. */
export function letterOf(term: string): string {
  const c = term.trim()[0]?.toUpperCase() ?? '#'
  return c >= 'A' && c <= 'Z' ? c : '#'
}
