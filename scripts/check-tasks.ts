/**
 * Checks the tasks of the learning path, and writes its Python programs to a
 * file for scripts/check-tasks.py, which runs them.
 *
 * Usage: npx tsx scripts/check-tasks.ts /tmp/tasks.json && python3 -I scripts/check-tasks.py /tmp/tasks.json
 */
import { writeFileSync } from 'node:fs'
import { AUTH_CHALLENGES, runCase } from '../src/auth/challenges'
import { methodById } from '../src/auth/methods'
import { lessonFor } from '../src/data/lessons'
import { evaluate } from '../src/explorer/evaluate'
import type { Kind } from '../src/explorer/types'
import { LESSON_STORIES, STORIES, advance, runLine } from '../src/git/stories'
import { LN_CHALLENGES } from '../src/infor/challenges'
import { LN_KIT } from '../src/infor/kit'
import { AWS } from '../src/platforms/aws'
import { AZURE } from '../src/platforms/azure'
import { GCP } from '../src/platforms/gcp'
import { SAP_CHALLENGES } from '../src/sap/challenges'
import { SAP_KIT } from '../src/sap/kit'
import { allLessons, pathIndex } from '../src/path/tasks/build'
import { challengeById, outageRun, rebuilt, requestRun } from '../src/path/tasks/cloudLabs'
import { designTasks } from '../src/path/tasks/design'
import { startLessons } from '../src/path/tasks/modules'
import { changed } from '../src/path/tasks/python'
import { partsFor, sceneFor } from '../src/path/tasks/cloudLabs'
import { TRIES } from '../src/path/tasks/gitTries'
import { DEFS } from '../src/path/more/all'
import { STARTS } from '../src/path/more/starts'
import type { GitTry } from '../src/path/tasks/gitTries'
import { LABS } from '../src/path/bench/labs'
import { prepare, tryLine } from '../src/path/bench/gitSandbox'
import { PHASES, weightOf } from '../src/path/tasks/types'
import type { PathLesson, Picture, Task } from '../src/path/tasks/types'

const CLOUD = { gcp: GCP, aws: AWS, azure: AZURE }
let bad = 0
const fail = (where: string, what: string) => {
  bad++
  console.log('FAIL', where, what)
}
/** The settings a reader could choose, up to a sensible number of mixes. */
function* mixes(start: Record<string, unknown>, choices: [string, unknown[]][]): Generator<Record<string, unknown>> {
  if (!choices.length) return yield start
  const [[id, values], ...rest] = choices
  for (const v of values) yield* mixes({ ...start, [id]: v }, rest)
}

function picture(where: string, of: Picture) {
  if (of.type === 'process') {
    const kit = of.area === 'sap' ? SAP_KIT : LN_KIT
    const p = kit.processes.find((x) => x.id === of.process)
    if (!p || (of.edge && !p.cases.some((c) => c.id === of.edge))) fail(where, `no process ${of.process} ${of.edge ?? ''}`)
  } else if (of.type === 'auth') methodById(of.method).run(of.settings)
  else if (of.type === 'request') requestRun(CLOUD[of.cloud], CLOUD[of.cloud].actions[of.action], of.who, of.roles)
  else if (of.type === 'outage') outageRun(CLOUD[of.cloud], of.pattern, of.zone)
}

/** Can it be solved, and is it unsolved when it opens? */
function tool(where: string, t: Task) {
  if (t.kind === 'git') {
    const story = STORIES.find((s) => s.id === t.story)
    if (!story) return fail(where, `no story ${t.story}`)
    let repo = story.setup()
    let index = 0
    // Follow the hints and buttons, as a reader who needs all the help would.
    for (let turn = 0; turn < 60 && index < story.steps.length; turn++) {
      const step = story.steps[index]
      const branch = Object.keys(repo.branches).find((n) => n !== 'main' && !story.preset.includes(n)) ?? 'main'
      repo = runLine(repo, step.hint.replace(/, then.*$/, '').replace(/<your-branch>/g, branch)).repo
      if (step.action && !step.action.blocked?.(repo)) repo = step.action.apply(repo)
      ;({ repo, index } = advance(story, repo, index))
    }
    // An edit in the file or the id of a commit needs a person, so stopping there is fine.
    const stop = story.steps[index]
    const typed = story.steps.slice(0, index + 1).some((x) => x.edit || x.hint.replace('<your-branch>', '').includes('<'))
    if (stop && !typed) fail(where, `stops at step ${index + 1}: ${stop.title} (${stop.hint})`)
  }
  if (t.kind === 'cloud') for (const cloud of t.cloud ? [t.cloud] : (['gcp', 'aws', 'azure'] as const)) {
    const p = CLOUD[cloud]
    const ch = challengeById(p, t.challenge)
    if (!ch) return fail(where, `no challenge ${t.challenge} on ${cloud}`)
    const { offer, needs } = partsFor(p, ch)
    for (const k of needs) if (!offer.includes(k)) fail(where, `${t.challenge} needs ${k}, and the parts list does not have it`)
    if (t.challenge.startsWith('rebuild-') && !offer.includes(t.challenge.slice(8) as Kind)) fail(where, `${t.challenge} does not offer the part`)
    if (evaluate(p, ch, ch.starter()).passed.every(Boolean)) fail(where, `${t.challenge} is solved before it starts`)
    if (t.challenge.startsWith('rebuild-')) {
      const { passed } = evaluate(p, ch, rebuilt(p, t.challenge.slice(8) as Kind)!)
      if (!passed.every(Boolean)) fail(where, `${t.challenge} fails with the part back: ${passed.join()}`)
    }
  }
  if (t.kind === 'auth') {
    const ch = AUTH_CHALLENGES.find((c) => c.id === t.challenge)
    if (ch?.kind !== 'case') return fail(where, `no case ${t.challenge}`)
    const passes = (s: Record<string, unknown>) => ch.checks.every((c) => c.test(runCase(ch, s as typeof ch.start), s as typeof ch.start))
    if (passes(ch.start)) fail(where, 'solved before it starts')
    const open = methodById(ch.method).fields.filter((f) => !ch.fixed.includes(f.key)).map((f): [string, unknown[]] => [f.key, f.options.map(([id]) => id)])
    if (![...mixes(ch.start, open)].some(passes)) fail(where, 'cannot be solved')
  }
  if (t.kind === 'erp') {
    const [kit, all] = t.area === 'sap' ? [SAP_KIT, SAP_CHALLENGES] : [LN_KIT, LN_CHALLENGES]
    const ch = (all as typeof SAP_CHALLENGES).find((c) => c.id === t.challenge)
    if (ch?.kind !== 'case') return fail(where, `no case ${t.challenge}`)
    const passes = (s: never) => ch.checks.every((c) => c.test((kit.runs[ch.process] as (x: never) => never)(s)))
    if (passes(ch.start as never)) fail(where, 'solved before it starts')
  }
  if (t.kind === 'erprun' || t.kind === 'erpset' || t.kind === 'erpguess') {
    const kit = t.area === 'sap' ? SAP_KIT : LN_KIT
    const p = kit.processes.find((x) => x.id === t.process)
    const edge = p?.cases.find((c) => c.id === t.edge)
    if (!p || (t.edge && !edge)) return fail(where, `no ${t.process} ${t.edge ?? ''} in ${t.area}`)
    const run = (set: object) => JSON.stringify((kit.runs[p.id as keyof typeof kit.runs] as (x: never) => unknown)({ ...p.usual, ...set } as never))
    if (t.kind === 'erpset' && run({}) === run(edge!.set)) fail(where, 'the edge case ends as the usual one does')
    if (t.kind === 'erpguess' && t.options[t.answer] !== edge!.what) fail(where, 'the answer is not how the case ends')
  }
  if (t.kind === 'authset') {
    const m = methodById(t.method)
    const open = m.fields.filter((f) => !t.fixed.includes(f.key)).map((f): [string, unknown[]] => [f.key, f.options.map(([id]) => id)])
    if (m.run(t.start).outcome === 'breached') fail(where, 'the attacker is in before it starts')
    if (![...mixes(t.start, open)].some((s) => m.run(s as typeof t.start).outcome === 'breached')) fail(where, 'nothing lets the attacker in')
  }
  if (t.kind === 'lab') {
    const lab = LABS[t.lab]
    const goal = lab?.goals[t.goal]
    if (!goal) return fail(where, `no goal ${t.goal} in ${t.lab}`)
    const from = { ...lab.start, ...goal.from }
    if (goal.test(lab.run(from).facts, from)) fail(where, 'solved before it starts')
    if (!goal.test(lab.run(goal.solution).facts, goal.solution)) fail(where, 'its solution does not solve it')
  }
  if (t.kind === 'gittry') played(where, t.run)
  if (t.kind === 'cloudrun') for (const cloud of t.cloud ? [t.cloud] : (['gcp', 'aws', 'azure'] as const)) {
    const p = CLOUD[cloud]
    const graph = t.pattern ? p.patterns.find((x) => x.id === t.pattern)?.graph : sceneFor(p, t.component as Kind).graph
    if (!graph) return fail(where, `no design ${t.pattern} on ${cloud}`)
    if (!graph.nodes.some((n) => n.kind === t.component)) fail(where, `${t.pattern} on ${cloud} has no ${t.component}`)
  }
  if (t.kind === 'cloudguess' || t.kind === 'authguess' || t.kind === 'layer' || t.kind === 'layerfix' || t.kind === 'stylepick' || t.kind === 'outcome' || t.kind === 'gap') {
    if (t.kind !== 'gap' && !t.options[t.answer]) fail(where, 'the answer is not an option')
    if (new Set<string>(t.options).size !== t.options.length) fail(where, 'two options are the same')
  }
  if (t.kind === 'cloudguess' && t.scene.type === 'request') {
    const { cloud, action, who, roles } = t.scene
    if (requestRun(CLOUD[cloud], CLOUD[cloud].actions[action], who, roles).result.facts.actionOk !== (t.answer === 0)) fail(where, 'the simulator disagrees with the answer')
  }
  if (t.kind === 'grant') {
    const p = CLOUD[t.cloud]
    if (!requestRun(p, p.actions[t.action], 'asha', t.options[t.answer]).result.facts.actionOk) fail(where, 'the right access is refused')
  }
}

/** Types every line of a try, as the guide tells the reader to. */
function played(where: string, t: GitTry) {
  let state = prepare(t)
  for (const [line, note] of t.lines) {
    const next = tryLine(t, state, line)
    if (!next.hit) return fail(where, `does not go on after: ${line}`)
    if (!note) fail(where, `says nothing about: ${line}`)
    state = next.state
  }
}

/** What a lesson on this bench has to bring along. */
function bench(l: PathLesson) {
  const kinds = l.tasks.map((t) => t.kind)
  if (kinds.some((k) => k.startsWith('flow') && k !== 'flowparts') && !l.flow) fail(l.id, 'has no chain of stages')
  if (kinds.some((k) => ['dayrun', 'route', 'cutoff'].includes(k)) && !l.modules) fail(l.id, 'has no modules')
  for (const t of l.tasks) if ((t.kind === 'dayrun' || t.kind === 'route' || t.kind === 'cutoff') && t.items.some((x) => !l.modules?.[x.to])) fail(`${l.id} ${t.id}`, 'goes to a module that is not there')
  // Everything is watched and tried before it counts.
  if (!l.tasks.some((t) => t.phase === 'understand')) fail(l.id, 'does not say what it is about')
  if (!l.tasks.some((t) => !['look', 'pick', 'place', 'sort'].includes(t.kind))) fail(l.id, 'has nothing to do on the bench')
  if (l.tasks.some((t) => t.phase && !PHASES.includes(t.phase))) fail(l.id, 'has a phase that does not exist')
}

const slugs = new Set<string>()
const LN_PROJECTS = startLessons('infor').filter((l) => JSON.stringify(l) !== JSON.stringify(startLessons('sap').find((x) => x.id === l.id)))
for (const s of LESSON_STORIES) if (!TRIES[s.id]) fail(s.id, 'has nothing to try')
for (const l of LN_PROJECTS) {
  const other = startLessons('sap').find((x) => x.id === l.id)!
  if (JSON.stringify(l.tasks.map((t) => [t.id, weightOf(t)])) !== JSON.stringify(other.tasks.map((t) => [t.id, weightOf(t)]))) fail(l.id, 'has other tasks in Infor LN than in SAP')
  for (const t of l.tasks) tool(`${l.id} ${t.id} (LN)`, t)
}
for (const l of allLessons()) {
  bench(l)
  const slug = `${l.module}/${l.id.replace('/', '-')}`
  if (slugs.has(slug)) fail(l.id, `shares the address ${slug}`)
  slugs.add(slug)
  const ids = new Set<string>()
  for (const t of l.tasks) {
    const where = `${l.id} ${t.id}`
    if (ids.has(t.id)) fail(where, 'the same id twice')
    ids.add(t.id)
    if (!t.ask.trim()) fail(where, 'asks nothing')
    if (t.kind === 'pick') {
      if (!t.options[t.answer]) fail(where, 'the answer is not an option')
      if (new Set(t.options).size !== t.options.length || t.options.length < 2) fail(where, 'two options are the same')
      if (t.whyNot?.some((w) => w?.includes(t.options[t.answer]))) fail(where, 'a wrong option gives the answer away')
    }
    if (t.kind === 'place' && (new Set(t.items).size !== t.items.length || (t.slots && (t.slots.length !== t.items.length || new Set(t.slots).size !== t.slots.length)))) fail(where, 'two places or items are the same')
    if (t.kind === 'sort' && new Set(t.items.map((x) => x.side)).size < 2) fail(where, 'everything is on one side')
    if (t.kind === 'sort' && new Set(t.items.map((x) => x.text)).size !== t.items.length) fail(where, 'two statements are the same')
    for (const x of [t.teach?.picture, t.proof]) if (x) picture(where, x)
    tool(where, t)
  }
}

// The names follow the reader's cloud, but what is saved must not.
const design = designTasks('gcp', GCP).map((l) => [l.id, l.tasks.map((t) => t.id)])
for (const cloud of ['aws', 'azure'] as const) {
  if (JSON.stringify(designTasks(cloud, CLOUD[cloud]).map((l) => [l.id, l.tasks.map((t) => t.id)])) !== JSON.stringify(design)) fail(cloud, 'the design lessons have other tasks than on Google Cloud')
}

/** A program and what it should do. `unlike` is another program that has to end differently. `answer` is what the reader writes. */
interface Program {
  id: string
  code: string
  input?: string
  expect?: string[]
  error?: string
  unlike?: string
  answer?: string[]
}
const programs: Program[] = []
/** Lessons written in src/path/more bring their solutions along. */
const WRITTEN = new Map<string, string[]>([
  ...DEFS.flatMap((d) => (d.kind === 'code' ? d.write.map((w, i): [string, string[]] => [`${d.id} write${i + 1}`, w.answer]) : [])),
  ...Object.entries(STARTS).flatMap(([id, s]): [string, string[]][] => ('make' in s ? [[`start/${id} make`, s.make.answer]] : [])),
])
for (const l of allLessons()) {
  for (const t of l.tasks) {
    const id = `${l.id} ${t.id}`
    const add = (x: Omit<Program, 'id'>) => programs.push({ id, ...x })
    if (t.kind === 'watch') add({ code: t.code.join('\n'), input: t.input })
    if (t.kind === 'type') add({ code: t.code.join('\n'), input: t.input, expect: t.expect })
    if (t.kind === 'outcome') {
      const right = t.options[t.answer]
      const error = /(\w+Error)$/.exec(right)?.[1]
      add({ code: t.code.join('\n'), ...(error ? { error } : { expect: right.split(/ \/ | and then /) }) })
    }
    if (t.kind === 'change') {
      const [before, after] = [t.code, changed(t)].map((c) => [...c, `print("watched", ${t.watch})`].join('\n'))
      add({ code: after, unlike: before })
    }
    if (t.kind === 'gap') {
      if (!t.options.includes(t.code[t.gap].trim())) fail(id, 'the missing line is not an option')
      for (const x of t.options) if (x !== t.code[t.gap].trim()) add({ code: t.code.join('\n'), input: t.input, unlike: t.code.map((c, i) => (i === t.gap ? c.replace(/\S.*$/, () => x) : c)).join('\n') })
    }
    if (t.kind === 'write') {
      const [area, slug] = l.id.split('/')
      const answer = WRITTEN.get(id) ?? ANSWERS()[`${slug} ${t.id.replace('write', '')}`] ?? (area === 'python' ? lessonFor(slug)!.exercises[+t.id.slice(5) - 1].solution : undefined)
      if (!answer) fail(id, 'has no solution to check it with')
      else add({ code: [...t.starter, ...answer, ...(t.tail ?? [])].join('\n'), input: t.input, expect: t.expect, answer })
    }
  }
}
/** Where the path asks for something a little different from the lesson's exercise. */
function ANSWERS(): Record<string, string[]> {
  return {
    'variables-and-types 2': ['x, y = y, x'],
    'dictionaries 1': ['counts = {}', 'for word in text.split():', '    counts[word] = counts.get(word, 0) + 1'],
    'sets-and-tuples 1': ['shared = set(a) & set(b)'],
    'sets-and-tuples 2': ['def bounds(xs):', '    return min(xs), max(xs)'],
    'your-first-functions 1': ['def is_even(n):', '    return n % 2 == 0'],
    'your-first-functions 2': ['def celsius_to_f(c):', '    return c * 9 / 5 + 32'],
    'arguments-in-depth 1': ['def average(*nums):', '    return sum(nums) / len(nums) if nums else 0'],
    'arguments-in-depth 2': ['def describe(**info):', '    for k, v in info.items():', '        print(f"{k}: {v}")'],
    'decorators 2': ['from functools import lru_cache', '@lru_cache', 'def fib(n):', '    return n if n < 2 else fib(n - 1) + fib(n - 2)'],
    'reading-files 2': ['def log(text):', '    with open("log.txt", "a") as f:', '        f.write(text + "\\n")'],
    'classes 2': ['from dataclasses import dataclass', '@dataclass', 'class Rectangle:', '    w: float', '    h: float', '    def area(self):', '        return self.w * self.h'],
    'number-guessing-game 2': ['low = int(input("Low? "))', 'high = int(input("High? "))', 'secret = random.randint(low, high)'],
    'py-first-program make': ['total = price * quantity', 'print(f"{quantity} x {name}: {total:.2f}")'],
    'py-decisions-loops make': ['if total >= 50:', '    print("Delivery: free")', 'else:', '    print("Delivery: 4.90")'],
    'py-data make': ['for item in sold:', '    counts[item] = counts.get(item, 0) + 1', 'print(counts)'],
    'py-functions-errors make': ['def line_total(price, quantity):', '    return price * quantity', ''],
    'py-classes-project make': ['total = sum(line.total() for line in receipt)', 'print(f"Total: {total:.2f}")'],
    'expense-tracker 2': ['print(max(r["amount"] for r in load()))'],
  }
}
writeFileSync(process.argv[2], JSON.stringify(programs))
console.log(`${allLessons().length} lessons, ${pathIndex.reduce((n, l) => n + l.tasks.length, 0)} tasks, ${programs.length} programs, ${bad} failures`)
process.exit(bad ? 1 : 0)
