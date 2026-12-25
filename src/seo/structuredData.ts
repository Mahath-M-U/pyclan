/**
 * schema.org data for each page, written into its HTML by scripts/prerender.mjs.
 * It tells search and answer engines what a page is about in a form they can
 * read exactly. index.html already describes the site and the organisation on
 * every page. It only states what the page shows: no ratings, reviews or
 * invented numbers.
 */
import type { CatalogueGroup } from '../catalogue/types'
import type { CheatSection } from '../data/cheatsheet'
import { courseHref, courses } from '../data/courses'
import type { Course } from '../data/courses'
import type { Lesson } from '../data/lessons'
import { SITE } from './head'
import type { PageSeo } from './text'

export type Node = Record<string, unknown>
export type Trail = [name: string, path: string][]

const ORG = { '@id': `${SITE}/#organization` }
const PROVIDER = { '@type': 'Organization', '@id': `${SITE}/#organization`, name: 'PyClan', url: `${SITE}/` }
const CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/'
const PYTHON = { '@type': 'ComputerLanguage', name: 'Python', url: 'https://www.python.org/' }

/** Terms a page explains, each with its plain-words meaning. */
export const definedTerms = (terms: [string, string][] = []): Node[] => terms.map(([name, description]) => ({ '@type': 'DefinedTerm', name, description }))

/** The whole data block for one page. `main` adds to, or replaces, what every page says about itself. */
export function pageData(path: string, seo: PageSeo, main: Node = {}, trail?: Trail, others: Node[] = []): Node {
  const url = SITE + path
  const page = {
    '@type': 'WebPage',
    '@id': `${url}#page`,
    url,
    name: seo.title,
    description: seo.description,
    inLanguage: 'en',
    isAccessibleForFree: true,
    isPartOf: { '@id': `${SITE}/#website` },
    publisher: ORG,
    ...main,
  }
  const breadcrumb = trail && {
    '@type': 'BreadcrumbList',
    '@id': `${url}#breadcrumb`,
    itemListElement: [['Home', '/'], ...trail].map(([name, to], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + to })),
  }
  return { '@context': 'https://schema.org', '@graph': [page, ...(breadcrumb ? [breadcrumb] : []), ...others] }
}

/** An explanation of one thing: `abstract` is the short answer, in the page's own words. */
export const article = (headline: string, abstract: string, more: Node = {}): Node => ({
  '@type': ['TechArticle', 'LearningResource'],
  headline,
  abstract,
  author: ORG,
  provider: PROVIDER,
  license: CC0,
  ...more,
})

export const cheatTopic = (s: CheatSection, heading: string): Node =>
  article(heading, s.intro, {
    about: PYTHON,
    learningResourceType: 'Cheat sheet',
    dateModified: s.last_reviewed,
    teaches: s.blocks.flatMap((b) => b.label ?? []),
    mentions: definedTerms(s.terms),
    ...(s.docs && { citation: s.docs.url }),
  })

export const courseData = (course: Course, lesson: Lesson): Node => ({
  '@type': 'Course',
  name: `${course.title}: Python tutorial`,
  description: course.summary,
  abstract: lesson.model.idea,
  about: PYTHON,
  provider: PROVIDER,
  license: CC0,
  educationalLevel: course.level,
  teaches: lesson.sections.map((s) => s.title),
  timeRequired: `PT${course.minutes}M`,
  dateModified: lesson.last_reviewed,
  citation: lesson.doc.url,
  offers: { '@type': 'Offer', category: 'Free', price: 0, priceCurrency: 'USD' },
  hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'Online', courseWorkload: `PT${course.minutes}M` },
  hasPart: {
    '@type': 'Quiz',
    name: `${course.title}: check yourself`,
    hasPart: lesson.quiz.map((q) => ({
      '@type': 'Question',
      eduQuestionType: 'Multiple choice',
      text: q.question,
      acceptedAnswer: { '@type': 'Answer', text: q.options[q.answer], comment: { '@type': 'Comment', text: q.why } },
      suggestedAnswer: q.options.filter((_, i) => i !== q.answer).map((text) => ({ '@type': 'Answer', text })),
    })),
  },
})

/** The course catalogue, in the order to follow it. */
export const courseList = (): Node => ({
  '@type': 'ItemList',
  '@id': `${SITE}/learn#list`,
  name: 'Python courses, in order',
  itemListElement: courses.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + courseHref(c.slug) })),
})

/** The parts of the site that /learn lists, after the courses. */
export const topicList = (groups: CatalogueGroup[]): Node => ({
  '@type': 'ItemList',
  '@id': `${SITE}/learn#topics`,
  name: 'Topics by section',
  itemListElement: groups
    .filter((g) => g.href)
    .map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: g.title, description: `${g.items.length} topics`, url: SITE + g.href })),
})
