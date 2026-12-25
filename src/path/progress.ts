/**
 * What a reader plans to learn, what they have solved, and the PyXP score that
 * follows from both. Kept only in this browser. The privacy and cookies pages
 * (src/data/legal.ts) describe it: change them together.
 */
import { savedStore } from '../lib/savedStore'
import { byId, inPlan, modulesFor, lessonsFor } from './course'
import { TOPICS } from './modules'
import type { Topic } from './modules'
import type { PathEntry } from './tasks/types'

export interface Progress {
  /** The plan question was answered or closed, so it is not asked again. */
  asked: boolean
  /** Null until the reader chooses: then everything counts. */
  plan: Topic[] | null
  /** The tasks of each lesson that are done, by their ids. Practice is kept too, so a lesson opens where it was left. */
  solved: Record<string, string[]>
  /** The lesson opened last, to go on with. */
  last?: string
}

const EMPTY: Progress = { asked: false, plan: null, solved: {} }
/** Prerendered pages show the whole path, with no question over it. */
const PRERENDERED: Progress = { ...EMPTY, asked: true }

export const ALL_TOPICS = TOPICS.map((t) => t.id)

const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])

/** Reads saved text, and drops whatever this version of the path does not know. */
function parse(raw: string | null): Progress {
  if (!raw) return EMPTY
  try {
    const data = JSON.parse(raw) as Partial<Record<keyof Progress, unknown>> | null
    if (!data || typeof data !== 'object') return EMPTY
    const plan = ALL_TOPICS.filter((t) => list(data.plan).includes(t))
    const solved: Progress['solved'] = {}
    if (data.solved && typeof data.solved === 'object') {
      for (const [id, done] of Object.entries(data.solved)) {
        const known = byId.get(id)?.tasks.filter(([task]) => list(done).includes(task)).map(([task]) => task)
        if (known?.length) solved[id] = known
      }
    }
    return { asked: data.asked === true, plan: plan.length ? plan : null, solved, ...(typeof data.last === 'string' && byId.has(data.last) && { last: data.last }) }
  } catch {
    return EMPTY
  }
}

const store = savedStore('pyclan:path', parse, PRERENDERED)
const { read, write } = store

export const useProgress = store.use

/** The topics that count now, for code outside a component. */
export const plannedTopics = (): Topic[] => read().plan ?? ALL_TOPICS

export const setPlan = (plan: Topic[]) => write({ ...read(), asked: true, plan: ALL_TOPICS.filter((t) => plan.includes(t)) })

export function planAsked() {
  if (!read().asked) write({ ...read(), asked: true })
}

export function solve(lesson: string, task: string) {
  const now = read()
  const done = now.solved[lesson] ?? []
  if (!done.includes(task)) write({ ...now, solved: { ...now.solved, [lesson]: [...done, task] } })
}

export function openLesson(id: string) {
  if (read().last !== id) write({ ...read(), last: id })
}

/** Forgets what was solved and keeps the plan. */
export function clearProgress() {
  write({ asked: true, plan: read().plan, solved: {} })
}

/** Forgets what was done in some lessons, for the "Your data" dialog. The plan stays. */
export function forgetLessons(ids: string[]) {
  const { solved, last, ...rest } = read()
  const gone = new Set(ids)
  write({ ...rest, solved: Object.fromEntries(Object.entries(solved).filter(([id]) => !gone.has(id))), ...(last && !gone.has(last) && { last }) })
}

/** Goes back to showing every topic. */
export function forgetPlan() {
  write({ ...read(), asked: true, plan: null })
}

/** Removes the saved path. The question about the plan waits for the next visit, so it does not open over the page now. */
export function forgetPath() {
  store.forget({ ...EMPTY, asked: true })
}

/** An earlier version of the path kept the parts of lessons under a key of their own. Nothing reads it any more. */
export function dropOldKey() {
  try {
    window.localStorage.removeItem('pyclan:lessons')
  } catch {
    // Storage is switched off, so there is nothing to remove.
  }
}

// ------------------------------------------------------------------ Score

const total = (l: PathEntry) => l.tasks.reduce((sum, [, weight]) => sum + weight, 0)
const earned = (l: PathEntry, p: Progress) => l.tasks.reduce((sum, [id, weight]) => sum + (p.solved[l.id]?.includes(id) ? weight : 0), 0)

/** How much of some lessons is solved, from 0 to 1. Work in a tool counts for more than one question. */
export function shareOf(lessons: PathEntry[], p: Progress): number {
  const all = lessons.reduce((sum, l) => sum + total(l), 0)
  return all ? lessons.reduce((sum, l) => sum + earned(l, p), 0) / all : 0
}

export const finished = (l: PathEntry, p: Progress) => l.tasks.every(([id, weight]) => !weight || p.solved[l.id]?.includes(id))
/** The tasks of a lesson that can be solved, and how many are. */
export const countOf = (l: PathEntry, p: Progress): [solved: number, of: number] => {
  const counted = l.tasks.filter(([, weight]) => weight)
  return [counted.filter(([id]) => p.solved[l.id]?.includes(id)).length, counted.length]
}

/** PyXP: a whole number from 0 to 100. Rounded down, so 100 means everything is solved. */
export const pyxp = (share: number) => Math.min(100, Math.floor(share * 100 + 1e-9))

/** What the page shows for a plan. */
export interface Journey {
  progress: Progress
  topics: Topic[]
  lessons: PathEntry[]
  share: number
  score: number
  /** The lesson to go on with: the one left open, or the first that is not finished. */
  next?: PathEntry
}

/**
 * How the 100 points of a plan are shared out over its topics, to one decimal, and what is earned of each part.
 * A lesson about several topics of the plan counts for each of them in equal parts.
 */
export function spreadOf({ progress, topics, lessons }: Journey): { topic: Topic; earned: number; of: number }[] {
  const all = lessons.reduce((sum, l) => sum + total(l), 0) || 1
  const parts = topics.map((topic) => {
    let [got, max] = [0, 0]
    for (const l of lessons) {
      const about = topics.filter((t) => l.needs.some((group) => group.includes(t)))
      if (!about.includes(topic)) continue
      got += earned(l, progress) / about.length
      max += total(l) / about.length
    }
    const tenths = (max / all) * 1000
    return { topic, done: max ? got / max : 0, whole: Math.floor(tenths + 1e-9), rest: tenths % 1 }
  })
  // Rounding leaves a few tenths over. They go to the parts that lost the most, so the parts add up to 100.
  const over = 1000 - parts.reduce((sum, p) => sum + p.whole, 0)
  const lost = [...parts].sort((a, b) => b.rest - a.rest).slice(0, Math.max(0, over))
  return parts.map((p) => {
    const of = p.whole + (lost.includes(p) ? 1 : 0)
    return { topic: p.topic, earned: Math.floor(p.done * of + 1e-9) / 10, of: of / 10 }
  })
}

/** The next lesson to do after this one. At the end it comes back for what was left out before. */
export function following(after: PathEntry | undefined, lessons: PathEntry[], p: Progress): PathEntry | undefined {
  const from = after ? lessons.indexOf(after) + 1 : 0
  return [...lessons.slice(from), ...lessons.slice(0, from)].find((l) => l !== after && !finished(l, p))
}

export function journeyOf(progress: Progress): Journey {
  const topics = progress.plan ?? ALL_TOPICS
  const lessons = modulesFor(topics).flatMap((m) => lessonsFor(m.id, topics))
  const share = shareOf(lessons, progress)
  const last = progress.last ? byId.get(progress.last) : undefined
  const open = last && inPlan(last, topics) && !finished(last, progress) ? last : undefined
  const next = open ?? following(last, lessons, progress)
  return { progress, topics, lessons, share, score: pyxp(share), next }
}
