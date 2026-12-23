/**
 * Certification lessons: labs for the exam objectives that the rest of the path
 * does not reach, such as networks, keys, monitoring, recovery, many accounts
 * and migration. Each is worked on the workflow bench, like the AI lessons.
 *
 * The objectives come from the official exam guides, read in December 2026
 * (see EXAMS). Every question here is written for PyClan: none is taken from
 * an exam, a dump or a vendor's sample questions. Passing these labs is
 * practice, not a promise about the exam.
 */

export type CertArea = 'gcp' | 'aws' | 'azure' | 'sap' | 'infor'

export interface CertQuestion {
  /** A situation and what to decide, like an exam item. */
  ask: string
  options: string[]
  answer: number
  /** Why the answer is right. */
  why: string
  /** What is wrong with each option, without saying which is right. */
  whyNot?: (string | undefined)[]
}

export interface CertLessonDef {
  /** Unique within its area: the lesson is `cert/<area>-<id>`. */
  id: string
  area: CertArea
  /** The module of the path it joins. */
  module: string
  /** The heading it stands under in that module. */
  group: string
  title: string
  summary: string
  /** Exam objectives it works on, as the official guide numbers them, such as "SAA-C03 3.4". */
  exams: string[]
  /** The vendor's own documentation for it. */
  docs: string
  /** How it works under the hood, a paragraph each. */
  idea: string[]
  /** Its words, with what they mean. */
  terms: [term: string, meaning: string][]
  /** Commands to read in a terminal, with a line that says what to look at. */
  cli?: { ask: string; lines: string[]; note: string }
  /** The process or design it is about, stage by stage. */
  flow: { title: string; start: string; end: string; stages: [name: string, what: string, parts?: string][] }
  /** The service or setting that does the job of a stage: [part, stage's what]. */
  parts?: [part: string, job: string][]
  /** Statements to sort, as in a question with several right answers. */
  fit?: { ask: string; sides: [string, string]; left: string[]; right: string[] }
  /** Exam-style questions: the first two come while experimenting, the rest to verify. */
  qs: CertQuestion[]
}
