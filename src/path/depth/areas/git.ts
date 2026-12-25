import { STORIES } from '../../../git/stories'
import type { PathLesson } from '../../tasks/types'
import { DEPTH } from '../content/git'
import type { Depth, Link } from '../types'
import { depthIn } from '../../more/kit'
import { GIT } from '../../more/git'

const more = depthIn(GIT)

/** The manual page of every command the story of a lesson types, from the story itself. */
function manuals(hints: string[]): Link[] {
  const verbs = hints.flatMap((h) => [...h.matchAll(/\bgit ([a-z][a-z-]+)/g)].map((m) => m[1]))
  return [...new Set(verbs)].map((verb) => ({ label: `git ${verb}: the manual`, url: `https://git-scm.com/docs/git-${verb}` }))
}

/** What was written for a lesson, then the manual pages of its commands. Without written text the steps of the story stand in. */
export function depthOf(lesson: PathLesson): Depth | undefined {
  const own = more(lesson.id)
  if (own) return own
  const story = STORIES.find((s) => `git/${s.id}` === lesson.id)
  const written = DEPTH[lesson.id]
  if (!written && !story) return undefined
  const links = [...(written?.links ?? []), ...manuals(story?.steps.map((x) => x.hint) ?? [])]
  return {
    inside: story?.steps.map((x) => ({ title: x.title, text: x.detail })) ?? [],
    numbers: [],
    failures: [],
    tradeoffs: [],
    notFor: [],
    security: [],
    cost: [],
    traps: [],
    senior: [],
    ...written,
    links: links.filter((x, i) => links.findIndex((y) => y.url === x.url) === i).slice(0, 6),
  }
}
