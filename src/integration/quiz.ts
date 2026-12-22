import { STYLES } from './data'
import type { StyleId } from './data'

/** One situation from the style pages, to match with the style it calls for. */
export interface Question {
  situation: string
  answer: StyleId
  options: StyleId[]
}

const IDS = STYLES.map((s) => s.id)
const ALL = STYLES.flatMap((s, i) => s.useWhen.map((situation, j) => ({ situation, answer: s.id, i, j })))

/**
 * Built from each style's "Use it when" list, so the quiz and the pages
 * cannot disagree. The order is mixed but fixed, and the options keep the
 * order of the style list, so their place gives nothing away.
 */
export const QUESTIONS: Question[] = ALL.map((_, k) => ALL[(k * 5 + 2) % ALL.length]).map(({ situation, answer, i, j }) => {
  const others = [1 + j, 3 + j, 5 + j].map((step) => IDS[(i + ((step - 1) % (IDS.length - 1)) + 1) % IDS.length])
  return { situation, answer, options: IDS.filter((id) => id === answer || others.includes(id)) }
})
