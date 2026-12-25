/**
 * Checks what Understand says in depth, and the recorded runs of the workflows.
 *
 * Usage: npx tsx scripts/check-depth.ts [--area agentic|cloud|cloudwork|aiwork|erpwork|cert|erp|systems|python|git|start] [--online]
 *        npx tsx scripts/check-depth.ts --sample [--area x]
 *
 * --sample prints one lesson of every kind of Understand screen, to take pictures of.
 * --online also asks every link whether it is there. Run it by hand, not in a build.
 * The checks of the lesson ids and of what the overview imports run without --area.
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { AWS } from '../src/platforms/aws'
import { AZURE } from '../src/platforms/azure'
import { GCP } from '../src/platforms/gcp'
import { PRACTICE } from '../src/agentic/practice'
import { BLUEPRINTS } from '../src/blueprints/data'
import { AREAS, areaOf } from '../src/path/depth/load'
import type { Area } from '../src/path/depth/load'
import type { Depth, Profile } from '../src/path/depth/types'
import type { FlowRun, RunScript } from '../src/path/flow/types'
import { allLessons } from '../src/path/tasks/build'
import { designTasks } from '../src/path/tasks/design'
import { startLessons } from '../src/path/tasks/modules'
import { inPhases } from '../src/path/tasks/types'
import type { PathLesson } from '../src/path/tasks/types'
import { SAP_MODULES } from '../src/sap/modules'
import { INFOR_MODULES } from '../src/infor/modules'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const AREA_IDS = Object.keys(AREAS) as Area[]

/** Where a fact may be quoted from: makers of the products, standards bodies and first publications. */
const DOMAINS = [
  'cloud.google.com', 'ai.google.dev', 'developers.google.com', 'sre.google', 'pair.withgoogle.com', 'google.github.io', 'adk.dev',
  'aws.amazon.com', 'microsoft.com', 'sap.com', 'cap.cloud.sap', 'infor.com',
  'python.org', 'pypi.org', 'git-scm.com', 'docs.github.com', 'github.blog',
  'anthropic.com', 'claude.com', 'openai.com', 'openai.github.io', 'huggingface.co', 'nvidia.com', 'arxiv.org', 'aclanthology.org',
  'ietf.org', 'rfc-editor.org', 'openid.net', 'oauth.net', 'owasp.org', 'w3.org', 'nist.gov', 'developer.mozilla.org',
  'modelcontextprotocol.io', 'a2a-protocol.org', 'opentelemetry.io', 'cloudevents.io', 'asyncapi.com', 'openapis.org', 'cncf.io',
  'kubernetes.io', 'apache.org', 'postgresql.org', 'redis.io', 'mongodb.com', 'developer.hashicorp.com',
  'databricks.com', 'snowflake.com', 'langchain.com', 'servicenow.com', 'salesforce.com', 'ibm.com', 'docs.slack.dev',
  'docs.astral.sh', 'docs.pytest.org', 'mypy.readthedocs.io', 'www.python-httpx.org', 'sqlite.org', 'fastapi.tiangolo.com', 'docs.pydantic.dev', 'pandas.pydata.org', 'pydata.org', 'docs.sqlalchemy.org', 'pre-commit.com', 'dora.dev', 'semver.org',
  'docker.com', 'helm.sh', 'argoproj.io', 'argo-cd.readthedocs.io', 'openfeature.dev', 'slsa.dev', 'opencontainers.org', 'trivy.dev', 'k6.io', 'grafana.com', 'locust.io', 'localstack.cloud', 'alembic.sqlalchemy.org', 'hhs.gov', 'ecfr.gov', 'ifrs.org', 'c2pa.org', 'copyright.gov', 'scikit-learn.org', 'langfuse.com', 'commonmark.org',
  'walkme.com', 'leanix.net', 'signavio.com', 'europa.eu', 'peppol.org', 'gs1.org', 'ghgprotocol.org', 'focus.finops.org', 'ofac.treasury.gov', 'bis.org', 'pcisecuritystandards.org',
]
/** On GitHub anyone can write anything, so only these owners count. */
const GITHUB_OWNERS = ['modelcontextprotocol', 'open-telemetry', 'a2aproject', 'google', 'GoogleCloudPlatform', 'aws', 'awslabs', 'Azure', 'microsoft', 'openai', 'anthropics', 'python', 'git', 'github', 'SAP']

// ------------------------------------------------------------ arguments

const args = process.argv.slice(2)
const flag = (name: string) => args.includes(`--${name}`)
const value = (name: string) => {
  const at = args.findIndex((a) => a === `--${name}` || a.startsWith(`--${name}=`))
  return at < 0 ? undefined : args[at].includes('=') ? args[at].split('=')[1] : (args[at + 1] ?? '')
}
const only = value('area') as Area | undefined
const unknown = args.filter((a, i) => !/^--(area(=.*)?|sample|online)$/.test(a) && args[i - 1] !== '--area')
if (unknown.length || (only !== undefined && !AREA_IDS.includes(only))) {
  console.log(`Usage: npx tsx scripts/check-depth.ts [--area ${AREA_IDS.join('|')}] [--sample] [--online]`)
  process.exit(2)
}
const chosen = (id: string) => !only || areaOf(id) === only

// ------------------------------------------------------------ lessons

const lessons = allLessons()

/** --sample: one lesson for every area, bench and kind of the first Understand task. */
if (flag('sample')) {
  const picked = new Map<string, string>()
  for (const l of lessons) {
    if (!chosen(l.id)) continue
    const first = inPhases(l.tasks).find((t) => t.phase === 'understand')
    const key = `${areaOf(l.id)} ${l.bench} ${first?.kind}`
    // The lesson of the report that started this stands for its kind.
    if (!picked.has(key) || l.id === 'agentic/ai-family') picked.set(key, l.id)
  }
  for (const [key, id] of picked) console.log(`${`${id}@understand`.padEnd(52)} ${key}`)
  console.log(`\n${picked.size} kinds. For shot.mjs:\n${[...picked.values()].map((id) => `${id}@understand`).join(' ')}`)
  process.exit(0)
}

// ------------------------------------------------------------ failures

const failures = new Map<Area, number>(AREA_IDS.map((a) => [a, 0]))
let general = 0
function fail(where: string, what: string, area?: Area) {
  const of = area ?? (where.includes('/') ? areaOf(where.split(' ')[0]) : undefined)
  if (of) failures.set(of, failures.get(of)! + 1)
  else general++
  console.log('FAIL', where, what)
}
const why = (e: unknown) => (e instanceof Error ? e.message.split('\n')[0] : String(e))

// ------------------------------------------------------------ depth

/** Which lessons need the longer text. Edge cases and ERP processes are on the ERP bench, ERP modules on the landscape. */
function profileOf(l: PathLesson): Profile {
  const area = areaOf(l.id)
  if (area === 'agentic' || area === 'cloud' || area === 'cert') return 'full'
  if (area === 'erp') return l.bench === 'landscape' ? 'full' : 'short'
  if (area === 'systems') return l.id.startsWith('systems/') || l.id.startsWith('auth/') ? 'full' : 'short'
  return 'short'
}

function minimums(l: PathLesson): Partial<Record<keyof Depth, number>> {
  if (profileOf(l) === 'short') return { inside: 3, failures: 1, traps: 1, senior: 1, links: 1 }
  const numbers = ['agentic', 'cloud', 'cert'].includes(areaOf(l.id)) ? 2 : 0
  return { inside: 3, numbers, failures: 2, tradeoffs: 2, notFor: 1, security: 1, cost: 1, traps: 2, senior: 2, links: 1 }
}

/**
 * The lessons that have to explain their topic from the start: everything a newcomer can open first.
 * Certification labs, ERP edge cases, whole designs and connection cases go back to topics explained elsewhere.
 */
function needsBasics(l: PathLesson): boolean {
  const area = areaOf(l.id)
  if (area === 'agentic' || area === 'python' || area === 'git' || area === 'start' || area === 'cloudwork' || area === 'aiwork' || area === 'erpwork') return true
  // The two "In the simulator" lessons are whole designs, not components.
  if (area === 'cloud') return l.group !== 'In the simulator'
  // ERP modules stand on the landscape bench. Of the ERP bench only the main lesson of a process has its chain of documents.
  if (area === 'erp') return l.bench === 'landscape' || !!l.flow
  return l.id.startsWith('auth/') || l.id === 'integration/styles' || l.id === 'integration/choose'
}

const lessonIds = new Set(lessons.map((l) => l.id))

/** What is too thin or does not add up in the beginner layer. */
function basicsProblems(id: string, b: NonNullable<Depth['basics']>): string[] {
  const out: string[] = []
  const steps = b.example?.steps ?? []
  const maps = b.like?.maps?.length ?? 0
  const myths = b.myths?.length ?? 0
  if ((b.plain?.length ?? 0) < 120) out.push(`plain needs 120 characters (has ${b.plain?.length ?? 0})`)
  if (!b.like?.picture || !b.like.stops) out.push('like needs a picture and where it stops')
  if (maps < 2) out.push(`like.maps needs 2 (has ${maps})`)
  if (!b.example?.title) out.push('example needs a title')
  if (steps.length < 3 || steps.length > 6) out.push(`example.steps needs 3 to 6 (has ${steps.length})`)
  if (!steps.some((x) => x.pieces?.length || x.bar?.parts.length || x.shows?.length)) out.push('example needs a step that shows something (pieces, bar or shows)')
  if (myths < 2) out.push(`myths needs 2 (has ${myths})`)
  if (!b.remember) out.push('remember is missing')
  for (const [i, x] of steps.entries()) {
    if (!x.bar) continue
    const sum = x.bar.parts.reduce((n, part) => n + part.value, 0)
    if (!(x.bar.total > 0) || !x.bar.parts.every((part) => part.value >= 0)) out.push(`example.steps[${i}].bar needs a total above 0 and no value below 0`)
    else if (sum > x.bar.total) out.push(`example.steps[${i}].bar parts add up to ${sum}, more than the total of ${x.bar.total}`)
  }
  for (const other of b.first ?? []) if (!lessonIds.has(other) || other === id) out.push(`first names "${other}", which is ${other === id ? 'this lesson' : 'not a lesson'}`)
  return out
}

/** Every piece of text in a depth, with where it stands. Link names are not prose. */
function texts(d: Depth): [string, string | undefined][] {
  const list = <T>(name: string, of: T[] | undefined, fields: (x: T) => Record<string, string | undefined>) =>
    (of ?? []).flatMap((x, i) => Object.entries(fields(x)).map(([k, v]): [string, string | undefined] => [`${name}[${i}]${k}`, v]))
  const b = d.basics
  return [
    ...(b
      ? ([
          ['basics.plain', b.plain],
          ['basics.like.picture', b.like?.picture],
          ['basics.like.stops', b.like?.stops],
          ...(b.like?.maps ?? []).flatMap(([there, here], i): [string, string][] => [[`basics.like.maps[${i}].there`, there], [`basics.like.maps[${i}].here`, here]]),
          ['basics.example.title', b.example?.title],
          ...list('basics.example.steps', b.example?.steps, (x) => ({
            '.title': x.title,
            '.text': x.text,
            ...Object.fromEntries((x.shows ?? []).flatMap(([k, v], i) => [[`.shows[${i}].key`, k], [`.shows[${i}].value`, v]])),
            ...(x.bar && { '.bar.unit': x.bar.unit, ...Object.fromEntries(x.bar.parts.map((part, i) => [`.bar.parts[${i}].label`, part.label])) }),
          })),
          ...list('basics.myths', b.myths, (m) => ({ '.myth': m.myth, '.truth': m.truth })),
          ['basics.remember', b.remember],
        ] as [string, string | undefined][])
      : []),
    ...list('inside', d.inside, (b) => ({ '.title': b.title, '.text': b.text, ...Object.fromEntries((b.shows ?? []).flatMap(([k, v], i) => [[`.shows[${i}].key`, k], [`.shows[${i}].value`, v]])) })),
    ...list('numbers', d.numbers, (n) => ({ '.label': n.label, '.value': n.value, ...(n.note !== undefined && { '.note': n.note }) })),
    ...list('failures', d.failures, (f) => ({ '.sign': f.sign, '.cause': f.cause, '.fix': f.fix })),
    ...list('tradeoffs', d.tradeoffs, (t) => ({ '.choice': t.choice, '.gain': t.gain, '.cost': t.cost })),
    ...list('notFor', d.notFor, (s) => ({ '': s })),
    ...list('security', d.security, (s) => ({ '': s })),
    ...list('cost', d.cost, (s) => ({ '': s })),
    ...list('traps', d.traps, (t) => ({ '.trap': t.trap, '.truth': t.truth })),
    ...list('senior', d.senior, (s) => ({ '.ask': s.ask, '.answer': s.answer })),
    ...list('links', d.links, (x) => ({ '.label': x.label })),
  ]
}

const links = new Map<string, string>()
function link(where: string, url: string | undefined, area: Area) {
  if (!url) return fail(where, 'has a link without an address', area)
  let u: URL
  try {
    u = new URL(url)
  } catch {
    return fail(where, `is not a web address: ${url}`, area)
  }
  if (u.protocol !== 'https:') fail(where, `is not https: ${url}`, area)
  const official = DOMAINS.some((d) => u.hostname === d || u.hostname.endsWith(`.${d}`)) || (u.hostname === 'github.com' && GITHUB_OWNERS.includes(u.pathname.split('/')[1]))
  if (!official) fail(where, `is not on the list of official domains in scripts/check-depth.ts: ${url}`, area)
  if (!links.has(url)) links.set(url, where)
}

/** Product names are taken out before sentences are compared, so one text with the name changed still counts as one text. */
const NAMES = [
  ...[GCP, AWS, AZURE].flatMap((p) => [p.name, ...Object.values(p.catalog).map((c) => c.name)]),
  ...[...SAP_MODULES, ...INFOR_MODULES].flatMap((m) => [m.name, m.code]),
  'Google Cloud', 'Google', 'Amazon Web Services', 'Amazon', 'AWS', 'Microsoft Azure', 'Microsoft', 'Azure', 'SAP S/4HANA', 'S/4HANA', 'SAP', 'Infor LN', 'Infor', 'Baan',
]
  .filter((n): n is string => !!n && n.length > 1)
  .sort((a, b) => b.length - a.length)
const NAME = new RegExp(`(?<![A-Za-z0-9])(?:${[...new Set(NAMES)].map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![A-Za-z0-9])`, 'g')
/** Each sentence with who says it: what counts as one lesson, and the id to report it under. */
const sentences = new Map<string, { as: string; ids: Map<string, string> }>()

function collect(id: string, d: Depth) {
  for (const [at, text] of texts(d)) {
    if (!text || at.startsWith('links') || at.includes('.shows') || at.includes('.bar.')) continue
    // The same component on three clouds may be compared with the same thing from daily life.
    const who = at.startsWith('basics.like') ? id.replace(/^(gcp|aws|azure)\//, 'cloud/') : id
    for (const s of text.split(/(?<=[.?!])\s+/)) {
      if (s.length < 40) continue
      const key = s.replace(NAME, '').toLowerCase().replace(/[^a-z]+/g, ' ').trim()
      if (!sentences.has(key)) sentences.set(key, { as: s, ids: new Map() })
      sentences.get(key)!.ids.set(who, id)
    }
  }
}

/** `label` marks a lesson that reads differently on another cloud or ERP. */
function checkDepth(l: PathLesson, depth: Depth, label: string) {
  const area = areaOf(l.id)
  const where = `${l.id}${label}`
  const short: string[] = []
  for (const [field, min] of Object.entries(minimums(l)) as [keyof Depth, number][]) {
    const has = depth[field]?.length ?? 0
    if (has < min) short.push(`${field} needs ${min} (has ${has})`)
  }
  if (needsBasics(l) && !depth.basics) short.push('basics is missing')
  if (short.length) fail(where, `(${profileOf(l)}) ${short.join(', ')}`, area)
  // Checked wherever it is written, also where it could have been left out.
  const thin = depth.basics ? basicsProblems(l.id, depth.basics) : []
  if (thin.length) fail(where, `basics: ${thin.join(', ')}`, area)
  if ((depth.inside?.length ?? 0) > 7) fail(where, `inside has ${depth.inside.length} beats, 7 at most`, area)
  for (const [i, x] of (depth.basics?.example?.steps ?? []).entries()) {
    // A piece may be a space or a line break: that is what some things are cut into.
    if (x.pieces && (!x.pieces.length || x.pieces.some((piece) => !piece || piece.includes('—')))) fail(where, `basics.example.steps[${i}].pieces is empty or has an empty piece or an em dash`, area)
  }
  for (const [at, text] of texts(depth)) {
    if (!text?.trim()) fail(where, `${at} is empty`, area)
    else if (text.includes('—')) fail(where, `${at} has an em dash: ${text}`, area)
    else if (/^inside\[\d+\]\.text$/.test(at) && text.length > 320) fail(where, `${at} is ${text.length} characters, 320 at most`, area)
  }
  for (const [i, n] of (depth.numbers ?? []).entries()) {
    if (n.basis !== 'documented' && n.basis !== 'illustrative') fail(where, `numbers[${i}].basis must be documented or illustrative`, area)
    if (n.basis === 'documented' && !n.link) fail(where, `numbers[${i}] (${n.label}) is documented and has no link`, area)
    if (n.link) link(`${where} numbers[${i}]`, n.link.url, area)
  }
  for (const [i, x] of (depth.links ?? []).entries()) link(`${where} links[${i}]`, x.url, area)
  // Certification lessons and whole designs may tell their stages again. Elsewhere the beats have to go further.
  if (profileOf(l) === 'full' && area !== 'cert' && area !== 'systems') {
    const told = new Set(l.flow?.stages.map((s) => s.what.trim()))
    for (const [i, b] of (depth.inside ?? []).entries()) if (told.has(b.text?.trim())) fail(where, `inside[${i}].text only repeats a stage of the diagram`, area)
  }
}

const depthOf = new Map<Area, (l: PathLesson) => Depth | undefined>()
for (const area of AREA_IDS) {
  try {
    depthOf.set(area, (await AREAS[area]()).depthOf)
  } catch (e) {
    if (!only || only === area) fail(`depth/areas/${area}.ts`, `does not load: ${why(e)}`, area)
  }
}

/** The lessons that read differently for another reader: Infor LN, AWS and Azure. */
const variants: [PathLesson, string][] = [
  ...startLessons('infor')
    .filter((l) => JSON.stringify(l) !== JSON.stringify(lessons.find((x) => x.id === l.id)))
    .map((l): [PathLesson, string] => [l, ' (infor)']),
  ...designTasks('aws', AWS).map((l): [PathLesson, string] => [l, ' (aws)']),
  ...designTasks('azure', AZURE).map((l): [PathLesson, string] => [l, ' (azure)']),
]
const covered = new Map<Area, number>(AREA_IDS.map((a) => [a, 0]))
/** Of the lessons that need a beginner layer, those that have one. */
const explained = new Map<Area, number>(AREA_IDS.map((a) => [a, 0]))
/** Missing altogether is said once, not again for every cloud. */
const missing = new Set<string>()

for (const [l, label] of [...lessons.map((l): [PathLesson, string] => [l, '']), ...variants]) {
  const area = areaOf(l.id)
  const of = depthOf.get(area)
  if (!of) continue
  let depth: Depth | undefined
  try {
    depth = of(l)
  } catch (e) {
    if (chosen(l.id)) fail(`${l.id}${label}`, `depthOf throws: ${why(e)}`, area)
    continue
  }
  // Sentences are counted over every area, so a text copied from another one is found too.
  try {
    if (depth && !label) collect(l.id, depth)
  } catch (e) {
    if (chosen(l.id)) fail(l.id, `has depth of the wrong shape: ${why(e)}`, area)
    continue
  }
  if (!chosen(l.id)) continue
  if (!depth) {
    if (!missing.has(l.id)) fail(`${l.id}${label}`, 'has no depth', area)
    missing.add(l.id)
    continue
  }
  if (!label) covered.set(area, covered.get(area)! + 1)
  if (!label && depth.basics && needsBasics(l)) explained.set(area, explained.get(area)! + 1)
  try {
    checkDepth(l, depth, label)
  } catch (e) {
    fail(`${l.id}${label}`, `has depth of the wrong shape: ${why(e)}`, area)
  }
}

for (const { as, ids } of sentences.values()) {
  const all = [...ids.values()]
  const mine = all.find(chosen)
  if (ids.size > 3 && mine) fail(mine, `and ${ids.size - 1} others share a sentence, 3 lessons at most (${all.filter((x) => x !== mine).slice(0, 4).join(', ')}…): "${as.length > 140 ? `${as.slice(0, 140)}…` : as}"`)
}

// ------------------------------------------------------------ recorded runs

const flows = lessons.filter((l) => l.bench === 'flow')

/** How many tiles each stage has on its moving diagram. Nothing when the lesson has no diagram. */
function tiles(l: PathLesson): number[] | undefined {
  const of = l.flow?.picture
  if (of?.type === 'agentic') return PRACTICE[of.id].flow.stages.map((s) => s.parts.length)
  if (of?.type === 'blueprint') return BLUEPRINTS.find((b) => b.id === of.id)?.stages.map((s) => s.kinds.length + (s.other?.length ?? 0))
}

function checkScript(where: string, l: PathLesson, s: RunScript) {
  const area = areaOf(l.id)
  const bad = (what: string) => fail(`${where} run`, what, area)
  const stages = l.flow!.stages.length
  const parts = tiles(l)
  const ids = new Map(s.spans.map((x) => [x.id, x]))
  const given = new Set(s.spans.flatMap((x) => x.gives ?? []))
  if (!s.request?.trim()) bad('has no request')
  if (!s.answer?.trim()) bad('has no answer')
  if (s.lost.length !== stages) bad(`lost has ${s.lost.length} lines for ${stages} stages`)
  if (s.lost.some((x) => !x.trim())) bad('lost has an empty line')
  if (ids.size !== s.spans.length) bad('two spans share an id')
  for (let i = 0; i < stages; i++) if (!s.spans.some((x) => x.stage === i)) bad(`stage ${i + 1} (${l.flow!.stages[i].name}) has no span`)
  if (JSON.stringify(s).includes('—')) bad('has an em dash')
  for (const x of s.spans) {
    const at = `span ${x.id}`
    if (!Number.isInteger(x.stage) || x.stage < 0 || x.stage >= stages) bad(`${at}: stage ${x.stage} does not exist`)
    if (x.tile !== undefined && !(x.tile >= 0 && x.tile < (parts?.[x.stage] ?? 0))) bad(`${at}: tile ${x.tile} is not on the diagram`)
    if (x.parent !== undefined) {
      const up = new Set<string>([x.id])
      let p: string | undefined = x.parent
      while (p !== undefined && ids.has(p) && !up.has(p)) {
        up.add(p)
        p = ids.get(p)!.parent
      }
      if (p !== undefined) bad(`${at}: parent ${x.parent} ${ids.has(p) ? 'goes in a circle' : 'does not exist'}`)
    }
    if (x.with !== undefined && (x.with === x.id || ids.get(x.with)?.parent !== x.parent || !ids.has(x.with))) bad(`${at}: with "${x.with}" is not another span under the same parent`)
    for (const key of x.needs ?? []) if (!given.has(key)) bad(`${at}: needs "${key}", which no span gives`)
    for (const key of Object.keys(x.without ?? {})) if (!x.needs?.includes(key)) bad(`${at}: says what happens without "${key}", which it does not need`)
    if (![x.ms, ...Object.values(x.without ?? {}).map((w) => w.ms ?? 0)].every((n) => n >= 0)) bad(`${at}: a time is below 0`)
    if (x.tokens && !(x.tokens.in >= 0 && x.tokens.out >= 0 && (x.tokens.cached ?? 0) >= 0 && (x.tokens.cached ?? 0) <= x.tokens.in)) bad(`${at}: tokens do not fit`)
    if (x.context) {
      // The output is what the model writes, so it is not part of what goes in.
      const sum = x.context.reduce((n, c) => n + (c.part === 'output' ? 0 : c.tokens), 0)
      if (sum !== x.tokens?.in) bad(`${at}: the context adds up to ${sum} tokens, tokens.in is ${x.tokens?.in ?? 'missing'}`)
    }
  }
}

/** Taking any stage out has to change how the run ends, and something on the way. */
function checkRemoval(where: string, l: PathLesson, s: RunScript, runFlow: (s: RunScript, removed?: number) => FlowRun) {
  const bad = (what: string) => fail(`${where} run`, what, areaOf(l.id))
  const full = runFlow(s)
  if (!full.spans.length) return bad('runFlow gives no spans')
  const totals = (r: FlowRun) => JSON.stringify([r.total, r.tokens, r.llmCalls])
  for (let i = 0; i < l.flow!.stages.length; i++) {
    const cut = runFlow(s, i)
    const name = `without stage ${i + 1} (${l.flow!.stages[i].name})`
    if (cut.result === full.result) bad(`${name} ends with the same result`)
    const other = cut.spans.some((x) => {
      const was = full.spans.find((y) => y.id === x.id)
      return x.stage !== i && was !== undefined && JSON.stringify([x.status, x.output, x.note]) !== JSON.stringify([was.status, was.output, was.note])
    })
    if (!other && totals(cut) === totals(full)) bad(`${name} changes no other span and no total`)
  }
}

type Scripts = Record<string, RunScript>
const chosenFlows = flows.filter((l) => chosen(l.id))
let runs = 0
const unwritten = new Set<string>()
if (chosenFlows.length) {
  const written: Scripts = {}
  for (const file of ['agenticModels', 'agenticAgents', 'agenticProduction', 'projects', 'patterns']) {
    try {
      Object.assign(written, ((await import(`../src/path/flow/scripts/${file}.ts`)) as { SCRIPTS: Scripts }).SCRIPTS)
    } catch (e) {
      fail(`flow/scripts/${file}.ts`, `does not load: ${why(e)}`)
    }
  }
  for (const id of Object.keys(written)) if (!flows.some((l) => l.id === id)) fail(`flow/scripts ${id}`, 'is not a lesson with a workflow')
  let systems: ((l: PathLesson, f: NonNullable<PathLesson['flow']>) => RunScript | undefined) | undefined
  let runFlow: ((s: RunScript, removed?: number) => FlowRun) | undefined
  try {
    systems = (await import('../src/path/flow/scripts/systems')).scriptOf
    runFlow = (await import('../src/path/flow/run')).runFlow
  } catch (e) {
    fail('flow/', `does not load: ${why(e)}`)
  }
  for (const [l, label] of [...chosenFlows.map((l): [PathLesson, string] => [l, '']), ...variants.filter(([l]) => l.bench === 'flow' && chosen(l.id))]) {
    // Projects and agent patterns are written once; only whole designs change with the cloud.
    if (label && !l.id.startsWith('systems/')) continue
    const where = `${l.id}${label}`
    try {
      const script = l.id.startsWith('systems/') ? systems?.(l, l.flow!) : written[l.id]
      if (!script) {
        if (!unwritten.has(l.id)) fail(`${where} run`, 'has no script', areaOf(l.id))
        unwritten.add(l.id)
        continue
      }
      if (!label) runs++
      checkScript(where, l, script)
      if (runFlow) checkRemoval(where, l, script, runFlow)
    } catch (e) {
      fail(`${where} run`, `throws: ${why(e)}`, areaOf(l.id))
    }
  }
}

// ------------------------------------------------------------ ids and imports

if (!only) {
  const saved = JSON.parse(readFileSync(join(root, 'scripts/path-ids.json'), 'utf8')) as Record<string, string[]>
  const now = Object.fromEntries(lessons.map((l) => [l.id, l.tasks.map((t) => t.id)]))
  for (const id of Object.keys(saved)) if (!now[id]) fail(id, 'is in scripts/path-ids.json and no longer a lesson')
  for (const [id, tasks] of Object.entries(now)) {
    if (!saved[id]) fail(id, 'is a new lesson that scripts/path-ids.json does not have')
    else if ([...tasks].sort().join() !== [...saved[id]].sort().join()) fail(id, `task ids changed: ${saved[id].join()} became ${tasks.join()}`)
  }

  /** What the overview is built from, following only the imports that end up in the same download. */
  const source = /^[ \t]*(?:import|export)\s+(?!type\s)(?:[\w$*\s{},]+?\s+from\s+)?['"](\.[^'"]+)['"]/gm
  const file = (from: string, to: string) => ['', '.ts', '.tsx', '/index.ts', '/index.tsx'].map((end) => resolve(dirname(from), to + end)).find((f) => /\.tsx?$/.test(f) && existsSync(f))
  for (const start of ['src/main.tsx', 'src/path/PathPage.tsx', 'src/path/tasks/build.ts']) {
    const seen = new Map<string, string>([[join(root, start), '']])
    for (const [at] of seen) {
      for (const [, to] of readFileSync(at, 'utf8').matchAll(source)) {
        const next = file(at, to)
        if (!next || seen.has(next)) continue
        seen.set(next, at)
        const name = relative(root, next)
        if (/^src\/path\/(depth\/(areas|content)\/|flow\/scripts\/(?!load\.ts))/.test(name)) fail(start, `pulls in ${name} through ${relative(root, at)}. Load it with import() instead.`)
      }
    }
  }
}

// ------------------------------------------------------------ links

if (flag('online')) {
  const queue = [...links]
  const ask = async (url: string, method: string) => (await fetch(url, { method, redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; link-check)' } })).status
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      for (let next = queue.pop(); next; next = queue.pop()) {
        const [url, where] = next
        let status: number | string
        try {
          status = await ask(url, 'HEAD')
          if (status >= 400) status = await ask(url, 'GET')
        } catch (e) {
          status = why(e)
        }
        // Some sites turn away anything that is not a browser. Those have to be opened by hand.
        if (status === 403 || status === 429) console.log('WARN', where, `${url} answers ${status}, open it by hand`)
        else if (typeof status !== 'number' || status >= 400) fail(where, `${url} answers ${status}`)
      }
    }),
  )
}

// ------------------------------------------------------------ summary

console.log('\narea      lessons  with depth  with basics  failures')
for (const area of AREA_IDS) {
  if (only && area !== only) continue
  const own = lessons.filter((l) => areaOf(l.id) === area)
  const basics = `${explained.get(area)}/${own.filter(needsBasics).length}`
  console.log(`${area.padEnd(10)}${String(own.length).padStart(7)}${String(covered.get(area)).padStart(12)}${basics.padStart(13)}${String(failures.get(area)).padStart(10)}`)
}
const total = general + [...failures.values()].reduce((a, b) => a + b, 0)
console.log(`\n${links.size} links${flag('online') ? ' checked online' : ''}, ${runs} of ${chosenFlows.length} runs written, ${total} failures${general ? ` (${general} outside an area)` : ''}`)
if (!only) console.log('Not checked here: the inspectors, and the built chunks.')
process.exit(total ? 1 : 0)
