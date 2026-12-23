import type { Exercise, QuizItem } from '../data/lessons'

/** Where a lesson comes from. The first part of its id, as in "aws/storage". */
export const AREAS = ['python', 'git', 'gcp', 'aws', 'azure', 'agentic', 'sap', 'infor'] as const
export type Area = (typeof AREAS)[number]
export type LessonId = `${Area}/${string}`

/** The parts of a lesson, in the order they are read. A lesson leaves out the parts it has nothing for. */
export const SECTIONS = ['idea', 'guide', 'terms', 'example', 'fit', 'mistakes', 'check', 'practice'] as const
export type SectionId = (typeof SECTIONS)[number]

export const SECTION_LABELS: Record<SectionId, string> = {
  idea: 'The idea',
  guide: 'Step-by-step guide',
  terms: 'Key terms',
  example: 'Try the example',
  fit: 'When to use it',
  mistakes: 'Common mistakes',
  check: 'Check yourself',
  practice: 'Practise it',
}

/** An ERP module has a list of what it covers instead of steps to follow. */
export const labelOf = (d: LessonDoc, s: SectionId) => (s === 'guide' && d.guide.every((g) => !g.text && !g.code) ? 'What it covers' : SECTION_LABELS[s])

export interface LessonStep {
  title: string
  text?: string
  code?: string[]
  /** What the code prints. Left out when nobody has run it here. */
  output?: string[]
  shell?: boolean
}

export type LessonExample =
  /** Python the reader can change and run in the browser. */
  | { kind: 'run'; code: string[] }
  /** Code to read, in steps, because it needs an account or a server. */
  | { kind: 'read'; note?: string; steps: LessonStep[] }
  /** A case from work. */
  | { kind: 'story'; title: string; text: string }

export interface LessonDoc {
  id: LessonId
  title: string
  /** Where it sits: "AWS · Storage and databases". */
  kicker: string
  summary: string
  idea: { text: string[]; boxes: { label: string; detail: string }[]; /** The boxes follow one another. */ chain?: boolean; /** Shows the moving diagram of this agentic topic. */ flow?: string }
  guide: LessonStep[]
  terms: [term: string, meaning: string][]
  examples: LessonExample[]
  fit?: { use: string[]; avoid: string[] }
  mistakes: string[]
  quiz: QuizItem[]
  exercises: Exercise[]
  /** Pages to go on with: the simulator, challenges or the full explainer. */
  links: { label: string; href: string; what: string }[]
  docs: { label: string; url: string }[]
}

/** What the learning path needs to know about a lesson without loading it. */
export interface LessonEntry {
  id: LessonId
  title: string
  summary: string
  /** The group it has in its own part of the site. */
  group: string
  sections: SectionId[]
}

export function sectionsOf(d: LessonDoc): SectionId[] {
  const has: Record<SectionId, boolean> = {
    idea: true,
    guide: d.guide.length > 0,
    terms: d.terms.length > 0,
    example: d.examples.length > 0,
    fit: !!d.fit && d.fit.use.length + d.fit.avoid.length > 0,
    mistakes: d.mistakes.length > 0,
    check: d.quiz.length > 0,
    practice: d.exercises.length + d.links.length > 0,
  }
  return SECTIONS.filter((s) => has[s])
}
