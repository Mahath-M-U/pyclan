import { createContext, use, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useFlowSpeed } from '../../lib/flowSpeed'
import type { Task } from '../tasks/types'

/**
 * What the shell of a lesson and its bench tell each other. The shell knows
 * which task is on; the bench knows what the reader has done. The bench says
 * where to look next, what went wrong, and when a task is done.
 */

/** Where the guide points, and what it says there. */
export interface Cue {
  /** A data-guide name on the bench. */
  target?: string
  title?: string
  text?: string
  hints?: string[]
  /** Answers to choose from in the guide itself. The bench hears which one was chosen. */
  options?: { label: string; code?: boolean }[]
  /** Everything around the target is needed too, so the guide stands above the bench instead of beside the part. */
  above?: boolean
}

export interface Guide {
  task: Task
  /** Goes up with every step, so a task that comes back starts afresh. */
  visit: number
  /** It was done before it opened, so it opens with its answer. */
  before: boolean
  /** It is done now. */
  done: boolean
  paused: boolean
  /** Lets a paused lesson go on. */
  resume: () => void
  /** Counts up each time the reader asks to see the step again. */
  replay: number
  solve: (why?: string) => void
  /** Says why something did not work, and what to try. Nothing clears it. */
  say: (text: string | undefined) => void
  cue: (cue: Cue | undefined) => void
  /** The bench is showing something, so the guide steps aside until it is over. */
  busy: (on: boolean) => void
  /** The reader had one try. The task comes back at the end. */
  miss: () => void
  /** How fast this lesson plays until the reader picks a speed. */
  usual: number
}

export const GuideContext = createContext<Guide | null>(null)

export function useGuide(): Guide {
  const guide = use(GuideContext)
  if (!guide) throw new Error('A bench needs the shell of a lesson around it')
  return guide
}

/** Points the guide at a part of the bench for as long as this is on screen. */
export function useCue(cue: Cue | undefined) {
  const { cue: set, visit } = useGuide()
  const key = JSON.stringify(cue)
  // `visit` is in the list because a new step starts without a cue, also when it needs the same one.
  useEffect(() => {
    set(key === undefined ? undefined : (JSON.parse(key) as Cue))
  }, [set, key, visit])
}

/** Where the page starts, under the site header. The header is two rows tall on a phone. */
export const pageTop = () => (document.querySelector('.masthead')?.getBoundingClientRect().bottom ?? 68) + 16

/** Something the reader can press. A click on anything else, such as a text or an empty place, changes nothing. */
export const pressed = (e: { target: EventTarget | null; isTrusted: boolean }) =>
  e.isTrusted && e.target instanceof Element ? e.target.closest<HTMLElement>('button, a[href], summary, [role="tab"], [role="button"]') : null

export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (on) => {
      const query = window.matchMedia('(prefers-reduced-motion: reduce)')
      query.addEventListener('change', on)
      return () => query.removeEventListener('change', on)
    },
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => false,
  )
}

/**
 * Plays `count` steps one after the other, at the speed the reader set. It
 * stops while the lesson is paused, and calls `onEnd` once when it gets there.
 * With less motion asked for, it shows the last step at once; the steps can
 * still be walked through by hand.
 */
export function usePlayer(count: number, ms: number, onEnd?: () => void) {
  const { paused, resume, busy, usual } = useGuide()
  const [speed] = useFlowSpeed(usual)
  const reduced = useReducedMotion()
  const [at, setAt] = useState(-1)
  const [playing, setPlaying] = useState(false)
  const end = useRef(onEnd)
  useEffect(() => {
    end.current = onEnd
  })

  useEffect(() => {
    if (!playing || paused) return
    const over = at >= count - 1
    // The last step stays on screen for a moment before anything else happens.
    const timer = window.setTimeout(
      () => {
        if (!over) return setAt(reduced ? count - 1 : at + 1)
        setPlaying(false)
        end.current?.()
      },
      reduced ? 60 : (at < 0 ? 120 : ms) / speed,
    )
    return () => window.clearTimeout(timer)
  }, [playing, paused, at, count, ms, speed, reduced])

  useEffect(() => {
    busy(playing)
    return () => busy(false)
  }, [playing, busy])

  return {
    /** The step on show, or -1 before the first one. */
    at: Math.min(at, count - 1),
    /** It is under way, also while the lesson is paused. */
    playing,
    /** It moves right now. */
    running: playing && !paused,
    play: () => {
      setAt(-1)
      setPlaying(true)
    },
    /** Goes to a step and stays there. */
    open: (i: number) => {
      setPlaying(false)
      setAt(i)
    },
    /** Goes on from where it stands, or from the start when it is at its end. */
    toggle: () => {
      if (paused) resume()
      if (paused && playing) return
      if (!playing && at >= count - 1) setAt(-1)
      setPlaying(!playing)
    },
  }
}

export type Player = ReturnType<typeof usePlayer>

/** Runs `again` when the reader asks to see the step once more. */
export function useReplay(again: () => void) {
  const { replay } = useGuide()
  const last = useRef(replay)
  const run = useRef(again)
  useEffect(() => {
    run.current = again
  })
  useEffect(() => {
    if (last.current === replay) return
    last.current = replay
    run.current()
  }, [replay])
}
