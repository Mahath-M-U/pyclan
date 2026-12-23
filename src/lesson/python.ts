import { courses } from '../data/courses'
import type { Course } from '../data/courses'
import { categories } from '../data/courses'
import { lessonFor } from '../data/lessons'
import { PYTHON_TERMS } from './pythonTerms'
import type { LessonDoc } from './types'

/** The part of each course that makes the best editor example: complete on its own, and worth changing. */
function example(sections: { code: string[]; output?: string[] }[]): string[] | undefined {
  return sections.find((s) => s.output?.length && !s.output.some((o) => o.startsWith('Traceback')) && !/\binput\s*\(|\bopen\s*\(/.test(s.code.join('\n')))?.code
}

export function pythonLesson(course: Course): LessonDoc {
  const l = lessonFor(course.slug)!
  const code = example(l.sections)
  return {
    id: `python/${course.slug}`,
    title: course.title,
    kicker: `Python · ${course.level}`,
    summary: course.summary,
    idea: { text: [l.model.idea], boxes: l.model.boxes, chain: true },
    guide: l.sections.map((s) => ({ title: s.title, text: s.text, code: s.code, output: /\binput\s*\(/.test(s.code.join('\n')) ? undefined : (s.output ?? []) })),
    terms: PYTHON_TERMS[course.slug] ?? [],
    examples: code ? [{ kind: 'run', code }] : [],
    mistakes: l.mistakes,
    quiz: l.quiz,
    exercises: l.exercises,
    links: [],
    docs: [l.doc],
  }
}

export const all = () => courses.map(pythonLesson)
export const groupOf = (slug: string) => categories.find((c) => c.id === courses.find((x) => x.slug === slug)!.category)!.label
