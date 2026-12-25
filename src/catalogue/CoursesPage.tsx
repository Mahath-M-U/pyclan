import { PageLead } from '../components/PageLead'
import { useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import * as m from 'motion/react-m'
import { ArrowRight, BookOpen, Bot, BrainCircuit, Building2, Cloud, Code2, Download, Dumbbell, Factory, FileText, Gauge, GitBranch, KeyRound, LayoutGrid, LayoutTemplate, Library, Lightbulb, ListFilter, Route as RouteIcon, Scale, ShieldCheck, Sparkles, Workflow, Wrench, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { CodeLine } from '../components/CodeLine'
import { CourseCard } from '../components/CourseCard'
import { courseHref, categories, courses } from '../data/courses'
import { ItemIcon } from '../layout/ItemIcon'
import { navigate, onNavigate } from '../lib/router'
import { ALL_COUNT, ALL_GROUPS, SORTS, filtersPath, findTopics, readFilters } from './filters'
import type { Filters, SortOrder } from './filters'
import { LEVELS, SUBJECTS, TYPES } from './types'
import type { CatalogueGroup, CatalogueItem, SubjectId, TypeId } from './types'
import { RunStage } from './RunStage'
import './catalogue.css'

interface CoursesPageProps {
  savedOnly: boolean
  query: string
  onClearQuery: () => void
  saved: Set<string>
  onToggleSave: (slug: string) => void
}

const ICONS: Record<string, LucideIcon> = {
  courses: BookOpen,
  cheatsheet: FileText,
  idioms: Sparkles,
  start: RouteIcon,
  lessons: Dumbbell,
  git: GitBranch,
  gcp: Cloud,
  aws: Cloud,
  azure: Cloud,
  compare: Scale,
  agentic: BrainCircuit,
  agents: Bot,
  skills: Wrench,
  sap: Building2,
  infor: Factory,
  integration: Workflow,
  blueprints: LayoutTemplate,
  auth: KeyRound,
}

const SUBJECT_ICONS: Record<SubjectId, LucideIcon | string> = {
  python: '/brand/platforms/python.svg',
  git: '/brand/platforms/git.svg',
  cloud: Cloud,
  ai: BrainCircuit,
  erp: Building2,
  design: ShieldCheck,
}

const TYPE_ICONS: Record<TypeId, LucideIcon> = {
  course: BookOpen,
  reference: Library,
  explainer: Lightbulb,
  code: Code2,
  practice: Dumbbell,
  design: LayoutTemplate,
  download: Download,
}

/** How many of a group show before "Show all", while several groups share the page. */
const PREVIEW = 6
const firstCourse = courses[0]
const courseOf = new Map(courses.map((course) => [courseHref(course.slug), course]))
const categoryLabels = new Map(categories.map((category) => [category.id, category.label]))
// Catalogue numbers follow the curriculum order, not the current sort,
// so a course keeps the same number wherever it appears.
const catalogueNumbers = new Map(courses.map((course, index) => [course.slug, index + 1]))
const typeName = new Map(TYPES.map((type) => [type.id, type.one]))

const readSearch = () => window.location.search

function Chip({ on, count, onClick, icon, subject, children }: {
  on: boolean
  count: number
  onClick: () => void
  icon?: LucideIcon | string
  subject?: SubjectId
  children: ReactNode
}) {
  return (
    // A button that would show nothing can't be chosen, but one that is already on can be left.
    <button type="button" className="chip" data-subject={subject} aria-pressed={on} disabled={count === 0 && !on} onClick={onClick}>
      {typeof icon === 'string' ? <img className="chip-logo" src={icon} width={16} height={16} alt="" /> : icon && <ItemIcon icon={icon} />}
      {children} <span className="chip-count">{count}</span>
    </button>
  )
}

function FilterRow({ label, chosen, children }: { label: string; chosen?: string; children: ReactNode }) {
  const chips = useRef<HTMLDivElement>(null)

  // On phones a row slides sideways, so bring the chosen button into view.
  useLayoutEffect(() => {
    const row = chips.current
    const on = row?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (row && on) row.scrollLeft = on.offsetLeft - row.offsetLeft - (row.clientWidth - on.offsetWidth) / 2
  }, [chosen])

  return (
    <div className="cat-row" role="group" aria-label={label}>
      <span className="cat-row-label" aria-hidden="true">
        {label}
      </span>
      <div className="cat-chips" ref={chips}>
        {children}
      </div>
    </div>
  )
}

function LevelMeter({ steps }: { steps: number }) {
  return (
    <span className="level-meter" data-steps={steps} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  )
}

function Tile({ item, icon: Icon, tagged }: { item: CatalogueItem; icon: LucideIcon; tagged: boolean }) {
  const facts = [tagged && typeName.get(item.type), item.level, item.minutes && `${item.minutes} min`].filter(Boolean)
  return (
    <a className="lib-tile cat-tile" href={item.path} data-subject={item.subject}>
      <span className="lib-tile-icon" aria-hidden="true">
        <Icon size={20} />
      </span>
      <span className="lib-tile-text">
        <span className="lib-tile-name">{item.title}</span>
        <span className="lib-tile-sum cat-sum">{item.summary}</span>
        {facts.length > 0 && <span className="cat-facts">{facts.join(' · ')}</span>}
      </span>
    </a>
  )
}

/** Every topic on the site in one place, by the part of the site it belongs to, with search and filters. */
export function CoursesPage({ savedOnly, query, onClearQuery, saved, onToggleSave }: CoursesPageProps) {
  const search = useSyncExternalStore(onNavigate, readSearch, readSearch)
  const filters = useMemo(() => readFilters(search), [search])
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set())

  const { shown, total, counts } = useMemo(() => {
    const from: CatalogueGroup[] | undefined = savedOnly ? [{ ...ALL_GROUPS[0], items: ALL_GROUPS[0].items.filter((i) => saved.has(courseOf.get(i.path)!.slug)) }] : undefined
    return findTopics(filters, query, from)
  }, [filters, query, savedOnly, saved])

  const change = (next: Partial<Filters>) => navigate(filtersPath({ ...filters, ...next }).replace('/learn', savedOnly ? '/saved' : '/learn'), { replace: true })
  const words = query.trim()
  const hasFilters = words !== '' || !!filters.subject || !!filters.type || !!filters.level
  const clear = () => {
    onClearQuery()
    change({ subject: undefined, type: undefined, level: undefined })
  }
  const all = savedOnly ? saved.size : ALL_COUNT
  const savedIsEmpty = savedOnly && saved.size === 0

  return (
    <div className="courses" id="catalogue">
      {!savedOnly && !hasFilters && (
        <section className="start-here" aria-labelledby="start-here-title">
          <div className="start-here-text mo-list">
            <p className="start-here-label">New to Python?</p>
            <h2 id="start-here-title">Start with {firstCourse.title}</h2>
            <p className="start-here-facts" style={{ '--i': 1 } as CSSProperties}>
              {firstCourse.lessons} short sections, about {firstCourse.minutes} minutes. You write and run
              your first program in the first one.
            </p>
            <div className="start-here-actions" style={{ '--i': 2 } as CSSProperties}>
              <a className="button button-accent" href={courseHref(firstCourse.slug)}>
                Start first course <ArrowRight size={16} aria-hidden="true" />
              </a>
              <a className="button button-outline" href="/learning-path">
                <RouteIcon size={16} aria-hidden="true" /> Follow the learning path
              </a>
            </div>
          </div>
          <RunStage />
        </section>
      )}

      <header className="page-head">
        <div>
          <p className="eyebrow">{savedOnly ? 'Your library' : 'Library'}</p>
          <h1>{savedOnly ? 'Saved courses' : 'Learn: courses and topics'}</h1>
        </div>
        {!savedOnly && (
          <div className="page-meta">
            <PageLead>
              Learn Python, Git, cloud, AI and ERP systems with free courses, short explanations, simulators and exercises that run in your browser. Every topic on the site is listed here. Filter by subject, by type, such as course or practice, and by level, from Beginner to Advanced, to find where to start.
            </PageLead>
          </div>
        )}
      </header>

      {!savedIsEmpty && (
        <section className="cat-filters" aria-label="Filters">
          <FilterRow label="Subject" chosen={filters.subject}>
            <Chip icon={LayoutGrid} on={!filters.subject} count={counts.subject.all} onClick={() => change({ subject: undefined })}>
              All
            </Chip>
            {SUBJECTS.map((s) => (
              <Chip key={s.id} icon={SUBJECT_ICONS[s.id]} subject={s.id} on={filters.subject === s.id} count={counts.subject.of(s.id)} onClick={() => change({ subject: s.id })}>
                {s.label}
              </Chip>
            ))}
          </FilterRow>
          <FilterRow label="Type" chosen={filters.type}>
            <Chip icon={ListFilter} on={!filters.type} count={counts.type.all} onClick={() => change({ type: undefined })}>
              Any
            </Chip>
            {TYPES.map((t) => (
              <Chip key={t.id} icon={TYPE_ICONS[t.id]} on={filters.type === t.id} count={counts.type.of(t.id)} onClick={() => change({ type: t.id })}>
                {t.label}
              </Chip>
            ))}
          </FilterRow>
          <FilterRow label="Level" chosen={filters.level}>
            <Chip icon={Gauge} on={!filters.level} count={counts.level.all} onClick={() => change({ level: undefined })}>
              Any
            </Chip>
            {LEVELS.map((l, i) => (
              <Chip key={l} on={filters.level === l} count={counts.level.of(l)} onClick={() => change({ level: l })}>
                <LevelMeter steps={i + 1} />
                {l}
              </Chip>
            ))}
          </FilterRow>
          <div className="cat-bar">
            <p className="cat-count" role="status">
              <strong>{total}</strong> {hasFilters ? `of ${all} topics` : 'topics'}
              {words && ` for “${words}”`}
            </p>
            {hasFilters && (
              <button type="button" className="cat-clear" onClick={clear}>
                <X size={14} aria-hidden="true" />
                Clear filters
              </button>
            )}
            <label className="select cat-sort">
              <span>Sort by</span>
              <select value={filters.sort} onChange={(event) => change({ sort: event.target.value as SortOrder })}>
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>
      )}

      {shown.map((group) => {
        const isCourses = group.id === 'courses'
        // The course preview is two full rows, however many columns fit, so catalogue.css does the counting.
        const open = shown.length === 1 || opened.has(group.id) || (!isCourses && group.items.length <= PREVIEW + 1)
        const visible = open ? group.items : group.items.slice(0, PREVIEW)
        const tagged = new Set(group.items.map((i) => i.type)).size > 1
        return (
          <section key={group.id} className={open ? 'cat-group' : 'cat-group cat-preview'} aria-labelledby={`cat-${group.id}`}>
            <header className="cat-group-head">
              <h2 id={`cat-${group.id}`}>{group.title}</h2>
              <span className="chip-count">{group.items.length}</span>
              {group.href && (
                <a href={group.href}>
                  Open<span className="visually-hidden"> {group.title}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </a>
              )}
            </header>
            {isCourses ? (
              <div className="course-grid">
                {/* All the courses stay in the page, hidden or not: this is the only list that links to every one. */}
                {group.items.map((item, index) => {
                  const course = courseOf.get(item.path)!
                  return (
                    // Cards that stay glide to their new place when a filter or the order changes.
                    <m.div key={course.slug} layout="position" className="course-cell">
                      <CourseCard
                        course={course}
                        catalogueNumber={catalogueNumbers.get(course.slug) ?? 0}
                        categoryLabel={categoryLabels.get(course.category) ?? ''}
                        index={index}
                        isSaved={saved.has(course.slug)}
                        onToggleSave={onToggleSave}
                      />
                    </m.div>
                  )
                })}
              </div>
            ) : (
              <ul className="lib-grid cat-grid">
                {visible.map((item) => (
                  <li key={item.path}>
                    <Tile item={item} icon={ICONS[group.id] ?? BookOpen} tagged={tagged} />
                  </li>
                ))}
              </ul>
            )}
            {!open && (
              <button type="button" className="button button-outline cat-more" onClick={() => setOpened(new Set(opened).add(group.id))}>
                Show all {group.items.length}
                <span className="visually-hidden"> in {group.title}</span>
              </button>
            )}
          </section>
        )
      })}

      {total === 0 && (
        <div className="empty-state">
          <pre className="empty-code" aria-hidden="true">
            <CodeLine line=">>> len(results)" />
            <code>0</code>
          </pre>
          <h2>{savedIsEmpty ? 'Nothing saved yet' : 'No topics match'}</h2>
          <p>{savedIsEmpty ? 'Use the bookmark on any course to keep it here.' : 'Try a shorter word, or clear the filters to see everything.'}</p>
          {savedIsEmpty ? (
            <a className="button button-outline" href="/learn">
              Browse all courses
            </a>
          ) : (
            <button type="button" className="button button-outline" onClick={clear}>
              Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  )
}
