import type { GlossaryArea } from './extra'

export interface GlossaryEntry {
  term: string
  meaning: string
  area: GlossaryArea
  /** Where the term is explained in context, and what that page is called. */
  from: { label: string; href: string }
}

export const AREAS: GlossaryArea[] = ['Python', 'AI and agents', 'Cloud', 'Integration', 'ERP', 'Data', 'Security and auth', 'Git']

/** The heading letter for a term: A to Z, or # for anything else. */
export function letterOf(term: string): string {
  const c = term.trim()[0]?.toUpperCase() ?? '#'
  return c >= 'A' && c <= 'Z' ? c : '#'
}
