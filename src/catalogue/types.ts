import type { Level } from '../data/courses'

export const SUBJECTS = [
  { id: 'python', label: 'Python' },
  { id: 'git', label: 'Git' },
  { id: 'cloud', label: 'Cloud' },
  { id: 'ai', label: 'AI' },
  { id: 'erp', label: 'ERP' },
  { id: 'design', label: 'Design and security' },
] as const
export type SubjectId = (typeof SUBJECTS)[number]['id']

export const TYPES = [
  { id: 'course', label: 'Courses', one: 'Course' },
  { id: 'reference', label: 'Reference', one: 'Reference' },
  { id: 'explainer', label: 'Explainers', one: 'Explainer' },
  { id: 'code', label: 'Code guides', one: 'Code guide' },
  { id: 'practice', label: 'Practice', one: 'Practice' },
  { id: 'design', label: 'Designs', one: 'Design' },
  { id: 'download', label: 'Downloads', one: 'Download' },
] as const
export type TypeId = (typeof TYPES)[number]['id']

export const LEVELS: Level[] = ['Beginner', 'Intermediate', 'Advanced']

export interface CatalogueItem {
  path: string
  title: string
  summary: string
  subject: SubjectId
  type: TypeId
  level?: Level
  minutes?: number
  /** More words the search finds it by. */
  words?: string
}

/** One part of the site, such as the cheat sheet, and everything in it. */
export interface CatalogueGroup {
  id: string
  title: string
  /** The page that holds them all. */
  href?: string
  items: CatalogueItem[]
}
