import groups from 'virtual:catalogue'
import type { Level } from '../data/courses'
import { LEVELS, SUBJECTS, TYPES } from './types'
import type { CatalogueGroup, CatalogueItem, SubjectId, TypeId } from './types'

export type SortOrder = 'recommended' | 'shortest' | 'title'

export const SORTS: { id: SortOrder; label: string }[] = [
  { id: 'recommended', label: 'Recommended order' },
  { id: 'shortest', label: 'Shortest first' },
  { id: 'title', label: 'Title, A to Z' },
]

/** What is chosen. It lives in the address, so a filtered list can be shared, bookmarked and reloaded. */
export interface Filters {
  subject?: SubjectId
  type?: TypeId
  level?: Level
  sort: SortOrder
}

const known = <T extends string>(options: readonly T[], value: string | null) => options.find((o) => o.toLowerCase() === value)

export function readFilters(search: string): Filters {
  const params = new URLSearchParams(search)
  return {
    subject: known(SUBJECTS.map((s) => s.id), params.get('subject')),
    type: known(TYPES.map((t) => t.id), params.get('type')),
    level: known(LEVELS, params.get('level')),
    sort: known(SORTS.map((s) => s.id), params.get('sort')) ?? 'recommended',
  }
}

export function filtersPath({ subject, type, level, sort }: Filters): string {
  const params = new URLSearchParams()
  if (subject) params.set('subject', subject)
  if (type) params.set('type', type)
  if (level) params.set('level', level.toLowerCase())
  if (sort !== 'recommended') params.set('sort', sort)
  return `/learn${params.size ? `?${params}` : ''}`
}

/** What the search looks through, worked out once for each topic. */
const texts = new Map<CatalogueItem, string>()
const subjectName = new Map(SUBJECTS.map((s) => [s.id, s.label]))
for (const group of groups)
  for (const item of group.items) texts.set(item, `${item.title} ${item.summary} ${group.title} ${subjectName.get(item.subject)} ${item.words ?? ''}`.toLowerCase())

const order: Record<SortOrder, ((a: CatalogueItem, b: CatalogueItem) => number) | undefined> = {
  recommended: undefined,
  shortest: (a, b) => (a.minutes ?? Infinity) - (b.minutes ?? Infinity) || 0,
  title: (a, b) => a.title.localeCompare(b.title),
}

/** The topics to show, and how many each filter button would show given the other choices. */
export function findTopics(filters: Filters, query: string, from: CatalogueGroup[] = groups) {
  const needles = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const found = from.map((g) => ({ ...g, items: g.items.filter((i) => needles.every((n) => texts.get(i)!.includes(n))) }))
  const passes = (i: CatalogueItem, skip?: 'subject' | 'type' | 'level') =>
    (skip === 'subject' || !filters.subject || i.subject === filters.subject) && (skip === 'type' || !filters.type || i.type === filters.type) && (skip === 'level' || !filters.level || i.level === filters.level)
  const count = (key: 'subject' | 'type' | 'level') => {
    const items = found.flatMap((g) => g.items).filter((i) => passes(i, key))
    return { all: items.length, of: (value: string) => items.filter((i) => i[key] === value).length }
  }
  // A match in the title is more likely to be what someone typed the word for.
  const rank = (i: CatalogueItem) => (needles.every((n) => i.title.toLowerCase().includes(n)) ? 0 : 1)
  const sort = order[filters.sort] ?? (needles.length ? (a: CatalogueItem, b: CatalogueItem) => rank(a) - rank(b) : undefined)
  const shown = found
    .map((g) => {
      const items = g.items.filter((i) => passes(i))
      return { ...g, items: sort ? items.sort(sort) : items }
    })
    .filter((g) => g.items.length > 0)
  return { shown, total: shown.reduce((n, g) => n + g.items.length, 0), counts: { subject: count('subject'), type: count('type'), level: count('level') } }
}

export const ALL_GROUPS = groups
export const ALL_COUNT = groups.reduce((n, g) => n + g.items.length, 0)
