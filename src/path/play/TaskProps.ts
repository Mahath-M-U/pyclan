import type { Task, TaskKind } from '../tasks/types'

export interface TaskProps<K extends TaskKind = TaskKind> {
  task: Extract<Task, { kind: K }>
  /** It was solved before, so it opens with its answer. */
  solved: boolean
  onSolved: () => void
  /** The reader had one try or asked to see the answer. The task comes back at the end of the lesson. */
  onMissed: () => void
}

/** Pairs each option with its own position, because options can share a text. */
export const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i])
