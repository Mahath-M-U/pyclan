import { useEffect, useState } from 'react'
import { useFlowSpeed } from './flowSpeed'

/** Long enough to read a step’s title and status; pause to read the rest. */
const STEP_MS = 2600

/**
 * Where the reader is in a run: a step, or null for the overview. Playing
 * moves on by itself; choosing a step stops it. A new run (another key)
 * starts at the overview again, unless the reader was in the steps.
 */
export function useTracePlayer(key: string, count: number) {
  const [at, setAt] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useFlowSpeed()
  const [last, setLast] = useState(key)
  if (key !== last) {
    setLast(key)
    setPlaying(false)
    if (at !== null) setAt(0)
  }

  useEffect(() => {
    if (!playing || at === null) return
    const timer = window.setTimeout(() => {
      if (at + 1 < count) setAt(at + 1)
      else setPlaying(false)
    }, STEP_MS / speed)
    return () => window.clearTimeout(timer)
  }, [playing, at, count, speed])

  return {
    at: at === null ? null : Math.min(at, count - 1),
    playing,
    speed,
    setSpeed,
    open: (i: number | null) => {
      setPlaying(false)
      setAt(i)
    },
    play: () => {
      setAt(at === null || at >= count - 1 ? 0 : at)
      setPlaying(true)
    },
    pause: () => setPlaying(false),
  }
}

export type TracePlayer = ReturnType<typeof useTracePlayer>
