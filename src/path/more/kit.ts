/**
 * Lessons written as one piece: what the reader does, and the reading that goes
 * with it, stand side by side in one definition. There are three kinds:
 *
 * - code: a program to watch, to predict and to write, on the Python bench.
 *   Cloud services and models are small stand-ins inside the program, so it
 *   runs in the browser. `real` shows the same thing with the real library.
 * - git: commands to type in a copy of the repository.
 * - steps: a case whose work goes to the part that does it, on the landscape.
 *
 * Facts were checked against the linked pages in December 2026. Git output was
 * recorded with Git 2.54 or taken from the documentation of the command.
 */
import type { Depth } from '../depth/types'
import type { Topic } from '../modules'
import type { GitTry } from '../tasks/gitTries'
import { matchTask, mix } from '../tasks/kit'
import type { PathLesson, Task, WorkItem } from '../tasks/types'

/** A question with its right answer first. The answers are mixed on the page. */
export type Q = [ask: string, right: string, wrong: string, wrong2: string, why: string]

/** The reading of a lesson, short enough to write by hand for every one. */
export interface Deep {
  plain: string
  like: [picture: string, maps: [there: string, here: string][], stops: string]
  example: [title: string, steps: [title: string, text: string, shows?: [string, string][]][]]
  myths: [myth: string, truth: string][]
  remember: string
  first?: string[]
  inside: [title: string, text: string][]
  fails: [sign: string, cause: string, fix: string][]
  traps: [trap: string, truth: string][]
  senior: [ask: string, answer: string][]
  security?: string[]
  cost?: string[]
  links: [label: string, url: string][]
}

interface Common {
  /** With its area, such as "python/testing". Progress is saved under it, so it must not change. */
  id: string
  module: string
  title: string
  summary: string
  group?: string
  /** The topics it belongs to. Any one of them is enough. */
  topics: Topic[]
  idea: string[]
  qs: Q[]
  terms: [term: string, meaning: string][]
  /** The real commands or library calls, to read. */
  real?: { note: string; lines: string[]; shell?: boolean }
  deep: Deep
}

export interface Write {
  ask: string
  starter: string[]
  /** One solution. scripts/check-tasks.py runs it. */
  answer: string[]
  tail?: string[]
  expect: string[]
  hint: string
  why: string
}
interface Outcome { ask: string; code: string[]; right: string; wrong: [string, string]; why: string }
interface Change { ask: string; code: string[]; sets: string; to: string; watch: string; why: string }
interface Run { ask: string; code: string[]; why: string }

export interface CodeDef extends Common {
  kind: 'code'
  run: Run
  guess?: { code: string[]; expect: string[]; why: string }
  write: Write[]
  turn: Outcome | Change
}

export interface GitDef extends Common {
  kind: 'git'
  tries: [observe: GitTry & { ask: string }, build: GitTry & { ask: string }, turn: GitTry & { ask: string }]
}

/** One step of a case: its name, what it is for, and two pieces of work that go to it. */
export type Step = [name: string, what: string, work: string, work2: string]

export interface StepsDef extends Common {
  kind: 'steps'
  /** What starts the case, as in "A customer sends an order". */
  start: string
  steps: Step[]
}

export type Def = CodeDef | GitDef | StepsDef

/** Lines of code, written as they look. § stands for a dollar sign before a brace. */
export const py = (s: TemplateStringsArray): string[] => s.raw[0].replace(/^\n/, '').replace(/\n[ \t]*$/, '').replaceAll('§', '$').split('\n')

/** The right answer moves to a place that depends on the question. */
function pick(id: string, key: string, [ask, right, a, b, why]: Q): Extract<Task, { kind: 'pick' }> {
  const options = mix([right, a, b], key + ask)
  return { kind: 'pick', id, ask, options, answer: options.indexOf(right), why }
}

export const writeTask = (id: string, w: Write): Task => ({ kind: 'write', id, phase: 'build', name: 'Write it yourself', target: 'code', ask: w.ask, starter: w.starter, tail: w.tail, expect: w.expect, hint: w.hint, why: w.why })

export function turnTask(id: string, t: Outcome | Change): Task {
  if ('right' in t) {
    const options = mix([t.right, ...t.wrong], id + t.ask + t.right)
    return { kind: 'outcome', id, phase: 'experiment', name: 'Predict what happens', target: 'code', ask: t.ask, code: t.code, options, answer: options.indexOf(t.right), why: t.why }
  }
  const line = t.code.findIndex((l) => l.trim().startsWith(`${t.sets} =`))
  if (line < 0) throw new Error(`No line sets ${t.sets}: ${t.ask}`)
  return { kind: 'change', id, phase: 'experiment', name: 'Change one thing', target: 'line', ask: t.ask, code: t.code, line, sets: t.sets, to: t.to, watch: t.watch, hints: [`It is on line ${line + 1}. Click into the code and type.`], why: t.why }
}

/** The steps of a case on the landscape, and the work that goes to them. */
export function stepsParts(key: string, start: string, steps: Step[]) {
  const [first, second] = [2, 3].map((n) => mix(steps.map((s, to): WorkItem => ({ text: s[n as 2 | 3], to })), key + n))
  return {
    modules: steps.map(([name, what], i) => ({ name, group: `Step ${i + 1} of ${steps.length}`, what })),
    run: { kind: 'dayrun', id: 'run', phase: 'observe', name: 'Follow the case', ask: `${start}. Send the work, and see where each piece goes`, items: first } as Task,
    make: { kind: 'route', id: 'make', phase: 'build', name: 'Send the work', ask: 'Now you send it. Which step does this?', items: second } as Task,
    turn: { kind: 'cutoff', id: 'turn', phase: 'experiment', name: `Without “${steps[0][0]}”`, ask: `Switch “${steps[0][0]}” off. What stays undone?`, items: mix([...first.filter((x) => x.to < 2), ...second.filter((x) => x.to !== 1)], key) } as Task,
  }
}

export function toLesson(d: Def): PathLesson {
  const [first, ...more] = d.idea
  const read: Task = { kind: 'look', id: 'idea', phase: 'understand', name: 'Get the idea', ask: d.summary, teach: { text: [first], notes: d.terms.slice(0, 3) }, ...(d.kind === 'steps' && { target: 'module-0' }) }
  const quiz = d.qs.map((q, i): Task => {
    const real = i === 0 && d.real
    const text = [...(more[i] ? [more[i]] : []), ...(real ? [real.note] : [])]
    return {
      ...pick(`q${i + 1}`, d.id, q), phase: 'verify', name: i ? 'Check yourself' : 'Decide',
      ...((text.length || real) && { teach: { ...(text.length && { text }), ...(real && { code: real.lines, shell: real.shell }) } }),
    }
  })
  const words = matchTask('terms', 'Match each word with its meaning', d.terms, { phase: 'verify', name: 'The words' })
  const base = { id: d.id, title: d.title, summary: d.summary, module: d.module, needs: [d.topics], page: d.deep.links[0][1], ...(d.group && { group: d.group }) }

  if (d.kind === 'steps') {
    const { modules, run, make, turn } = stepsParts(d.id, d.start, d.steps)
    return { ...base, bench: 'landscape', modules, tasks: [read, run, make, turn, ...quiz, ...words] }
  }
  if (d.kind === 'git') {
    const [observe, build, turn] = d.tries.map(({ ask, ...run }, i): Task => ({ kind: 'gittry', id: ['run', 'make', 'turn'][i], phase: (['observe', 'build', 'experiment'] as const)[i], name: ['See it once', 'Do it yourself', 'Try another way'][i], ask, run }))
    return { ...base, bench: 'git', tasks: [read, observe, build, turn, ...quiz, ...words] }
  }
  return {
    ...base,
    bench: 'python',
    tasks: [
      read,
      { kind: 'watch', id: 'run', phase: 'observe', name: 'Run it', target: 'run', ask: d.run.ask, code: d.run.code, why: d.run.why },
      ...(d.guess ? [{ kind: 'type', id: 'guess', phase: 'observe', name: 'Predict the output', target: 'predict', ask: 'What will it print?', code: d.guess.code, expect: d.guess.expect, why: d.guess.why } as Task] : []),
      ...d.write.map((w, i) => writeTask(`write${i + 1}`, w)),
      turnTask('turn', d.turn),
      ...quiz,
      ...words,
    ],
  }
}

export function toDepth(d: Deep): Depth {
  return {
    basics: {
      plain: d.plain,
      like: { picture: d.like[0], maps: d.like[1], stops: d.like[2] },
      example: { title: d.example[0], steps: d.example[1].map(([title, text, shows]) => ({ title, text, ...(shows && { shows }) })) },
      myths: d.myths.map(([myth, truth]) => ({ myth, truth })),
      remember: d.remember,
      ...(d.first && { first: d.first }),
    },
    inside: d.inside.map(([title, text]) => ({ title, text })),
    numbers: [],
    failures: d.fails.map(([sign, cause, fix]) => ({ sign, cause, fix })),
    tradeoffs: [],
    notFor: [],
    security: d.security ?? [],
    cost: d.cost ?? [],
    traps: d.traps.map(([trap, truth]) => ({ trap, truth })),
    senior: d.senior.map(([ask, answer]) => ({ ask, answer })),
    links: d.links.map(([label, url]) => ({ label, url })),
  }
}

/** Looks up the reading of a lesson in a list of definitions. */
export const depthIn = (defs: Def[]) => {
  const by = new Map(defs.map((d) => [d.id, d.deep]))
  return (id: string): Depth | undefined => {
    const deep = by.get(id)
    return deep && toDepth(deep)
  }
}
