import { cheatSections } from '../data/cheatsheet'
import { TOPICS } from '../agentic/topics'
import { EXTRA_TERMS } from './extra'
import { LESSON_TERMS } from './lessonTerms'
import type { GlossaryEntry } from './areas'

const isAbbreviation = (s: string) => /^[a-z]?[A-Z0-9][A-Z0-9&/-]+s?$/.test(s)

/**
 * Every term the site explains, in one list: Python terms from the cheat
 * sheet, AI terms from the Agentic AI topics, more written for this page, and
 * the words of the learning path lessons. The first explanation of a term wins.
 *
 * It needs all that content, so it runs at build time only. The page gets the
 * finished list from virtual:glossary (see vite.config.ts).
 */
function build(): GlossaryEntry[] {
  const all: GlossaryEntry[] = [
    ...cheatSections.flatMap((s) => (s.terms ?? []).map(([term, meaning]) => ({ term, meaning, area: 'Python' as const, from: { label: `Cheat sheet: ${s.title}`, href: `/cheatsheet/${s.id}` } }))),
    ...TOPICS.flatMap((t) => (t.terms ?? []).map(([term, meaning]) => ({ term, meaning, area: 'AI and agents' as const, from: { label: `Agentic AI: ${t.title}`, href: `/agentic/learn/${t.id}` } }))),
    ...EXTRA_TERMS.map((x) => ({ term: x.term, meaning: x.meaning, area: x.area, from: { label: 'Read in context', href: x.href } })),
    ...LESSON_TERMS,
  ]
  // "Feature flag" and "Feature flags", or "SAML" and "SAML (security assertion…)", are one term.
  const seen = new Set<string>()
  return all
    .filter((e) => {
      const [, name, inner] = e.term.match(/^([^(]+?)(?:\s*\((.+)\))?$/) ?? [undefined, e.term]
      // "Single sign-on (SSO)" and "IAM (identity and …)" have two names. "Shuffle (Spark)" has one, and says where it belongs.
      const twoNames = inner && (isAbbreviation(name!) || (isAbbreviation(inner) && inner[0].toLowerCase() === name![0].toLowerCase()))
      const keys = (twoNames ? [name!, inner] : [e.term]).map((k) => k.toLowerCase().replace(/[-\s]+/g, ' ').replace(/s$/, ''))
      if (keys.some((k) => seen.has(k))) return false
      for (const k of keys) seen.add(k)
      return true
    })
    .sort((a, b) => a.term.localeCompare(b.term, 'en', { sensitivity: 'base' }))
}

export const GLOSSARY: GlossaryEntry[] = build()
