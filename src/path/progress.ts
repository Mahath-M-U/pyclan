/**
 * What a reader plans to learn, what they have done, and the PyXP score that
 * follows from both. Kept only in this browser. The parts of lessons that are
 * done have a key of their own (src/lesson/progress.ts). The privacy and
 * cookies pages (src/data/legal.ts) describe it: change them together.
 */
import { useMemo } from 'react'
import { clearLessons, lessonShare, useLessonsDone } from '../lesson/progress'
import type { LessonsDone } from '../lesson/progress'
import { savedStore } from '../lib/savedStore'
import { lessonsFor } from './lessons'
import { MODULES, TOPICS, TRACKS, moduleById } from './modules'
import type { PathModule, PracticeLink, Topic, Track } from './modules'

export interface ModuleProgress {
  /** Positions of the ticked steps. */
  steps: number[]
  /** The question was answered right. */
  check: boolean
  /** Addresses of the practice pages opened. */
  practice: string[]
}

export interface Saved {
  /** The plan question was answered or closed, so it is not asked again. */
  asked: boolean
  /** Null until the reader chooses: then everything counts. */
  plan: Topic[] | null
  modules: Record<string, ModuleProgress>
}

/** With the lessons, which are saved on their own because they also have pages outside the path. */
export interface Progress extends Saved {
  lessons: LessonsDone
}

const EMPTY: Saved = { asked: false, plan: null, modules: {} }
/** Prerendered pages show the whole path, with no question over it. */
const PRERENDERED: Saved = { ...EMPTY, asked: true }
const NOTHING_DONE: ModuleProgress = { steps: [], check: false, practice: [] }

export const ALL_TOPICS = TOPICS.map((t) => t.id)

const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])

/** Reads saved text, and drops whatever this version of the path does not know. */
function parse(raw: string | null): Saved {
  if (!raw) return EMPTY
  try {
    const data = JSON.parse(raw) as Partial<Record<keyof Saved, unknown>> | null
    if (!data || typeof data !== 'object') return EMPTY
    const plan = ALL_TOPICS.filter((t) => list(data.plan).includes(t))
    const modules: Saved['modules'] = {}
    for (const [id, value] of Object.entries(data.modules ?? {})) {
      const m = moduleById(id)
      if (!m || !value || typeof value !== 'object') continue
      const v = value as Partial<Record<keyof ModuleProgress, unknown>>
      modules[id] = {
        steps: m.steps.map((_, i) => i).filter((i) => list(v.steps).includes(i)),
        check: v.check === true,
        practice: m.practice.map((p) => p.href).filter((h) => list(v.practice).includes(h)),
      }
    }
    return { asked: data.asked === true, plan: plan.length ? plan : null, modules }
  } catch {
    return EMPTY
  }
}

const store = savedStore('pyclan:path', parse, PRERENDERED)
const { read, write } = store

/** Everything the page needs: the plan, the modules and the parts of lessons that are done. */
export function useSaved(): Progress {
  const saved = store.use()
  const lessons = useLessonsDone()
  return useMemo(() => ({ ...saved, lessons }), [saved, lessons])
}

export const setPlan = (plan: Topic[]) => write({ ...read(), asked: true, plan: ALL_TOPICS.filter((t) => plan.includes(t)) })

export function planAsked() {
  if (!read().asked) write({ ...read(), asked: true })
}

export const progressOf = (saved: Saved, id: string): ModuleProgress => saved.modules[id] ?? NOTHING_DONE

function update(id: string, change: (was: ModuleProgress) => ModuleProgress) {
  const now = read()
  write({ ...now, modules: { ...now.modules, [id]: change(progressOf(now, id)) } })
}

export const toggleStep = (id: string, step: number) =>
  update(id, (p) => ({ ...p, steps: p.steps.includes(step) ? p.steps.filter((s) => s !== step) : [...p.steps, step] }))

export const passCheck = (id: string) => update(id, (p) => ({ ...p, check: true }))

export const openPractice = (id: string, href: string) => update(id, (p) => (p.practice.includes(href) ? p : { ...p, practice: [...p.practice, href] }))

/** Forgets what was done, lessons included, and keeps the plan. */
export function clearProgress() {
  write({ ...read(), modules: {} })
  clearLessons()
}

// ------------------------------------------------------------------ Score

/** How much each part of a module counts. Together they make 1. */
export const PARTS = { lessons: 0.5, steps: 0.2, check: 0.2, practice: 0.1 } as const

export const trackOf = (m: PathModule): Track => TRACKS.find((t) => t.id === m.track)!

/** The modules a plan asks for, in path order. */
export const modulesFor = (topics: Topic[]) =>
  MODULES.filter((m) => trackOf(m).topics.some((t) => topics.includes(t)) && (m.needs ?? []).every((t) => topics.includes(t)))

/** A module's practice pages for the platforms in the plan, or all of them when the plan has none of the track's. */
export function practiceFor(m: PathModule, topics: Topic[]): PracticeLink[] {
  if (!trackOf(m).topics.some((t) => topics.includes(t))) return m.practice
  return m.practice.filter((p) => !p.topic || topics.includes(p.topic))
}

/** How much of a module is done, from 0 to 1. */
export function doneShare(m: PathModule, topics: Topic[], saved: Progress): number {
  const p = progressOf(saved, m.id)
  const links = practiceFor(m, topics)
  const lessons = lessonsFor(m, topics)
  const shares: Record<keyof typeof PARTS, number> = {
    lessons: lessons.reduce((sum, l) => sum + lessonShare(saved.lessons, l.id, l.sections), 0) / lessons.length,
    steps: p.steps.length / m.steps.length,
    check: p.check ? 1 : 0,
    practice: links.filter((l) => p.practice.includes(l.href)).length / links.length,
  }
  const parts = Object.keys(PARTS) as (keyof typeof PARTS)[]
  // Adding up fractions can end just under 1, so a finished module is told apart by its parts.
  if (parts.every((k) => shares[k] === 1)) return 1
  return parts.reduce((sum, k) => sum + PARTS[k] * shares[k], 0)
}

export const minutesOf = (modules: PathModule[]) => modules.reduce((sum, m) => sum + m.minutes, 0)

/** How much of some modules is done, from 0 to 1. Longer modules count for more. */
export function shareOf(modules: PathModule[], topics: Topic[], saved: Progress): number {
  if (!modules.length) return 0
  if (modules.every((m) => doneShare(m, topics, saved) === 1)) return 1
  return modules.reduce((sum, m) => sum + m.minutes * doneShare(m, topics, saved), 0) / minutesOf(modules)
}

/** PyXP: a whole number from 0 to 100. Rounded down, so 100 means everything is done. */
export const pyxp = (share: number) => Math.min(100, Math.floor(share * 100 + 1e-9))

/** Points with one decimal where it matters: "2.6", "4". */
export const points = (n: number) => String(Math.round(n * 10) / 10)

export function duration(minutes: number): string {
  if (minutes < 60) return `${minutes} minutes`
  const hours = Math.round(minutes / 60)
  return `${hours} ${hours === 1 ? 'hour' : 'hours'}`
}
