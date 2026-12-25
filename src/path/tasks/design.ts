import { AUTH_CHALLENGES } from '../../auth/challenges'
import { LESSON_METHODS } from '../../auth/methods'
import type { AuthMethod, Settings } from '../../auth/methods'
import { BLUEPRINTS } from '../../blueprints/data'
import type { Blueprint } from '../../blueprints/data'
import { AGENT_PATTERNS } from '../../integration/agentPatterns'
import { CONNECT_CASES } from '../../integration/connectCases'
import type { ConnectCase } from '../../integration/connectCases'
import { STYLES } from '../../integration/data'
import { QUESTIONS } from '../../integration/quiz'
import type { Platform } from '../../explorer/platform'
import { pick } from '../../lesson/kit'
import type { Topic } from '../modules'
import { LAYER_SHORT } from '../../integration/layers'
import { askTask, lower, matchTask, mix, sortTask } from './kit'
import type { CloudId, PathLesson, Task } from './types'

const CLOUDS: Topic[] = ['gcp', 'aws', 'azure']
const ERPS: Topic[] = ['sap', 'infor']

// ------------------------------------------------------------ signing in

/** What to change from a good setup, for each method. The outcome is worked out by the sign-in simulator. */
const SITUATIONS: Record<string, Settings[]> = {
  basic: [{ password: 'wrong' }, { tls: 'off' }, { tls: 'off', password: 'wrong' }],
  apikey: [{ key: 'revoked' }, { rate: 'over' }, { where: 'query' }],
  session: [{ attack: 'xss' }, { httpOnly: 'off', attack: 'xss' }, { sameSite: 'None', csrfToken: 'off', attack: 'csrf' }, { rotate: 'off', attack: 'fixation' }],
  jwt: [{ token: 'expired' }, { token: 'expired', exp: 'off' }, { token: 'tampered' }, { token: 'none', algs: 'any' }, { token: 'otherAud', aud: 'off' }],
  oauth: [{ call: 'write' }, { attack: 'steal' }, { pkce: 'off', attack: 'steal' }, { token: 'expired' }],
  oidc: [{ idToken: 'otherApp' }, { idToken: 'otherApp', aud: 'off' }, { idToken: 'replay', nonce: 'off' }],
  mtls: [{ cert: 'untrusted' }, { attack: 'stolen' }, { bound: 'plain', attack: 'stolen' }],
  passkey: [{ site: 'phish' }, { method: 'password', site: 'phish' }],
}

const ENDS = { allowed: 'The right person gets in, and nobody else', denied: 'The request is refused', breached: 'An attacker gets something' } as const

/** What happens to a sign-in, rather than how it is set up. The reader cannot change it. */
const FACTS = new Set(['password', 'key', 'rate', 'data', 'attack', 'token', 'call', 'idToken', 'cert', 'site'])

const labelOf = (m: AuthMethod, key: string) => m.fields.find((f) => f.key === key)!
const optionOf = (m: AuthMethod, key: string, v: string) => labelOf(m, key).options.find((o) => o[0] === v)![1]

/** A situation is either a hole to find or an ending to predict. The simulator plays both. */
function situationTask(m: AuthMethod, change: Settings, i: number): Task {
  const settings = { ...m.defaults, ...change }
  const { outcome } = m.run(settings)
  const id = `case${i + 1}`
  const facts = Object.fromEntries(Object.entries(change).filter(([k]) => FACTS.has(k)))
  const start = { ...m.defaults, ...facts }
  if (outcome === 'breached' && m.run(start).outcome !== 'breached') {
    const said = Object.keys(facts).map((k) => `${labelOf(m, k).label}: ${lower(optionOf(m, k, facts[k]))}.`)
    return { kind: 'authset', id, phase: 'experiment', name: 'Find the hole', method: m.id, start, fixed: m.fields.map((f) => f.key).filter((k) => FACTS.has(k)), ask: `${said.length ? `${said.join(' ')} ` : ''}Which setting would let an attacker in?` }
  }
  const kinds = Object.keys(ENDS) as (keyof typeof ENDS)[]
  const said = Object.keys(change).map((k) => `${labelOf(m, k).label}: ${lower(optionOf(m, k, change[k]))}`)
  return { kind: 'authguess', id, phase: 'verify', name: 'Say how it ends', method: m.id, settings, ask: `${said.join('. ')}. How does it end?`, options: kinds.map((k) => ENDS[k]), answer: kinds.indexOf(outcome) }
}

function signIn(): PathLesson[] {
  const lessons = LESSON_METHODS.map((m): PathLesson => {
    const labs = AUTH_CHALLENGES.flatMap((c) => (c.kind === 'case' && c.method === m.id ? [c] : []))
    return {
      id: `auth/${m.id}`,
      title: m.name,
      summary: m.summary,
      module: 'cloud-signin',
      needs: [CLOUDS],
      page: '/auth',
      bench: 'auth',
      tasks: [
        { kind: 'look', id: 'idea', phase: 'understand', name: 'Get the idea', ask: m.summary, teach: { notes: [['Use it for', m.useFor.join('. ')], ['Always check', m.watchFor[0]]] } },
        { kind: 'authrun', id: 'run', phase: 'observe', name: 'One sign-in', ask: 'Sign in once, and follow the messages', method: m.id, settings: m.defaults },
        ...labs.map((c, i): Task => ({ kind: 'auth', id: `lab-${c.id}`, phase: i ? 'experiment' : 'build', name: c.title, ask: 'Close this hole and keep the sign-in working', challenge: c.id, weight: 3 })),
        ...SITUATIONS[m.id].map((s, i) => situationTask(m, s, i)),
        ...sortTask('fit', `Where would you use ${m.name}?`, ['Use it', 'Use something else'], m.useFor, m.avoidFor, { name: 'When to use it' }),
      ],
    }
  })
  const questions = AUTH_CHALLENGES.flatMap((c): Task[] => (c.kind === 'question' ? [{ kind: 'pick', id: `q-${c.id}`, ask: c.question, options: c.options, answer: c.answer, why: c.explain }] : []))
  const first = (id: string) => LESSON_METHODS.find((m) => m.id === id)!
  return [
    {
      id: 'auth/choose',
      title: 'Choose a sign-in method',
      summary: 'Eight methods, and the job each one is for.',
      module: 'cloud-signin',
      needs: [CLOUDS],
      page: '/auth',
      bench: 'auth',
      tasks: [
        { kind: 'look', id: 'idea', phase: 'understand', name: 'Get the idea', ask: 'Start with who signs in: a person, a program, or a program for a person', teach: { notes: LESSON_METHODS.map((m) => [m.name, m.useFor[0]]) } },
        { kind: 'authrun', id: 'person', phase: 'observe', name: 'A person', ask: 'A person signs in with a passkey', method: 'passkey', settings: first('passkey').defaults },
        { kind: 'authrun', id: 'program', phase: 'observe', name: 'A program', ask: 'A program calls with an API key', method: 'apikey', settings: first('apikey').defaults },
        { kind: 'authrun', id: 'both', phase: 'observe', name: 'A program for a person', ask: 'An app asks a person for access to their data', method: 'oauth', settings: first('oauth').defaults },
        ...matchTask('methods1', 'Who is signing in? Match each method with its job', LESSON_METHODS.slice(0, 4).map((m) => [m.name, m.useFor[0]]), { phase: 'build', name: 'Match the first four' }),
        ...matchTask('methods2', 'And these?', LESSON_METHODS.slice(4).map((m) => [m.name, m.useFor[0]]), { phase: 'build', name: 'Match the others' }),
        ...questions,
      ],
    },
    ...lessons,
  ]
}

// ------------------------------------------------------------ connecting systems

/** The choices of a case in a fixed mixed order, with what is wrong with each. */
const choicesOf = (key: string, choices: { text: string; right?: boolean; why: string }[]) => {
  const list = mix(choices, key)
  return { options: list.map((c) => c.text), answer: list.findIndex((c) => c.right), why: list.find((c) => c.right)!.why, whyNot: list.map((c) => (c.right ? undefined : c.why)) }
}

function connect(c: ConnectCase): PathLesson {
  const areas = [c.from, c.to].map((s) => s.slice(0, s.indexOf('-')))
  const erp = areas.filter((a): a is 'sap' | 'infor' => a === 'sap' || a === 'infor')
  const clouds = areas.filter((a): a is CloudId => (CLOUDS as string[]).includes(a))
  const base = { id: `connect/${c.id}`, title: c.title, summary: c.brief, page: `/integration/challenges/${c.id}`, group: c.group, module: erp.length ? 'erp-integrate' : 'cloud-systems', needs: [erp.length ? erp : clouds] as Topic[][], bench: 'connect' as const, connect: c.id }
  const brief: Task = { kind: 'look', id: 'brief', phase: 'understand', name: 'The situation', ask: c.title, teach: { text: [c.brief] } }
  if (c.group === 'Build it') {
    return {
      ...base,
      tasks: [
        brief,
        { kind: 'callrun', id: 'empty', phase: 'observe', name: 'Where it stops today', ask: 'Send a call now. How far does it get?', open: c.steps.map((s) => s.layer) },
        ...c.steps.map((s, i): Task => ({ kind: 'layer', id: `step${i + 1}`, phase: 'build', name: LAYER_SHORT[s.layer], ask: s.ask, layer: s.layer, ...choicesOf(`step${i + 1}${s.ask}`, s.choices) })),
        { kind: 'callbreak', id: 'break', phase: 'experiment', name: 'Take a layer out', ask: 'What if one of these layers is missing? Take one out' },
        { kind: 'callrun', id: 'whole', phase: 'verify', name: 'From end to end', ask: 'Now send a call through all of it', open: [] },
      ],
    }
  }
  return {
    ...base,
    tasks: [
      brief,
      { kind: 'fault', id: 'fault', phase: 'observe', name: 'Find the layer', ask: 'Where is the fault?', answer: c.broken, whyNot: c.notIt },
      { kind: 'layerfix', id: 'fix', phase: 'build', name: 'Repair it', ask: c.fix.ask, ...choicesOf(`fix${c.fix.ask}`, c.fix.choices) },
      { kind: 'callbreak', id: 'break', phase: 'experiment', name: 'Break another layer', ask: 'How would it look if another layer failed? Take one out' },
      { kind: 'callrun', id: 'whole', phase: 'verify', name: 'From end to end', ask: 'Send a last call through all of it', open: [] },
    ],
  }
}

function integration(): PathLesson[] {
  const base = { module: 'erp-integrate', needs: [ERPS] }
  return [
    {
      ...base,
      bench: 'style',
      id: 'integration/styles',
      title: 'Seven ways to connect two systems',
      summary: 'Calls, events, copies and files: how fresh the data is, and what happens when a system is down.',
      group: 'Styles',
      page: '/integration/styles/api',
      tasks: [
        { kind: 'look', id: 'idea', phase: 'understand', name: 'Get the idea', ask: 'Every integration is one of these, or a mix of them', teach: { notes: STYLES.map((s) => [s.name, s.oneLine]) } },
        ...STYLES.slice(0, 4).map((s): Task => ({ kind: 'styletry', id: `up-${s.id}`, phase: 'observe', name: s.name, ask: `${s.name}: when does the ERP know?`, style: s.id, down: false })),
        ...STYLES.map((s): Task => ({ kind: 'styletry', id: `down-${s.id}`, phase: 'experiment', name: s.name, ask: `${s.name}, and the other side is down. What happens?`, style: s.id, down: true })),
        ...matchTask('fresh', 'How old can the data be? Match each style with its answer', STYLES.slice(0, 5).map((s) => [s.name, s.freshness])),
        ...matchTask('failure', 'The other system goes down. What happens with each style?', STYLES.slice(0, 5).map((s) => [s.name, s.failure])),
      ],
    },
    {
      ...base,
      bench: 'style',
      id: 'integration/choose',
      title: 'Choose a style for the job',
      summary: 'Fourteen situations from projects, one style for each.',
      group: 'Styles',
      page: '/integration/styles/api',
      tasks: [
        { kind: 'look', id: 'idea', phase: 'understand', name: 'What to ask', ask: 'Three questions lead to the style', teach: { notes: [['Does somebody wait for the answer?', 'Then the systems have to talk now, not tonight.'], ['What if the other side is down?', 'Either the work can wait somewhere, or it fails.'], ['How much is it?', 'One order is a call or an event. A million rows are a copy or a file.']] } },
        ...QUESTIONS.map((q, i): Task => ({ kind: 'stylepick', id: `situation${i + 1}`, phase: i < 4 ? 'build' : i < 9 ? 'experiment' : 'verify', name: `Situation ${i + 1}`, ask: q.situation, options: q.options, answer: q.options.indexOf(q.answer) })),
      ],
    },
    ...AGENT_PATTERNS.map((p): PathLesson => ({
      ...base,
      id: `integration/${p.id}`,
      title: p.title,
      summary: p.summary,
      group: 'Agents and ERP',
      page: `/integration/agents/${p.id}`,
      bench: 'flow',
      flow: { title: p.title, start: 'A request', end: 'The result', stages: p.stages },
      tasks: [
        { kind: 'look', id: 'idea', phase: 'understand', name: 'Get the idea', ask: p.summary, teach: { text: [p.example] } },
        { kind: 'flowrun', id: 'run', phase: 'observe', name: 'Run it once', ask: 'Run it, and follow the request' },
        { kind: 'flowbuild', id: 'stages', phase: 'build', name: 'Build the chain', ask: 'Which stage does this job?' },
        { kind: 'flowbreak', id: 'break', phase: 'experiment', name: 'Take one stage out', ask: 'Which stage could it do without? Take one out' },
        { kind: 'flowbuild', id: 'order', phase: 'verify', name: 'From memory', ask: 'Now from memory. What happens first?', recall: true },
        ...sortTask('safe', 'Which of these keep it safe, and which are ways it fails?', ['Keeps it safe', 'Way it fails'], p.controls, p.failures, { name: 'Keep it safe' }),
      ],
    })),
    ...CONNECT_CASES.map(connect),
  ]
}

// ------------------------------------------------------------ whole systems

function system(b: Blueprint, cloud: CloudId, p: Platform): PathLesson {
  const erp = b.erp === 'both' ? [['sap'], ['infor']] : b.erp === 'none' ? [] : [[b.erp]]
  const seen = new Set<string>()
  const parts = b.stages.flatMap((s): [string, string][] => {
    const kind = s.kinds.find((k) => !seen.has(k))
    if (!kind) return []
    seen.add(kind)
    return [[p.catalog[kind].name, s.what]]
  })
  const far = BLUEPRINTS.filter((x) => x.industry !== b.industry)
  return {
    id: `systems/${b.id}`,
    title: b.title,
    summary: b.outcome,
    module: b.erp === 'none' ? 'cloud-systems' : 'erp-systems',
    needs: [CLOUDS, ...erp] as Topic[][],
    group: b.industry,
    page: `/blueprints/${b.id}`,
    bench: 'flow',
    flow: { title: b.title, start: 'The business', end: 'The result', stages: b.stages.map((s) => ({ name: s.name, what: s.what, parts: s.kinds.map((k) => p.catalog[k].name).join(', ') || undefined })), picture: { type: 'blueprint', id: b.id, cloud } },
    tasks: [
      { kind: 'look', id: 'idea', phase: 'understand', name: 'The problem', ask: b.problem, teach: { text: [b.outcome] } },
      { kind: 'flowrun', id: 'flow', phase: 'observe', name: 'Run it once', ask: 'Run the finished design once, and follow the work' },
      { kind: 'flowbuild', id: 'stages', phase: 'build', name: 'Build the chain', ask: 'Which stage does this job?', weight: 0 },
      ...(parts.length >= 3 ? [{ kind: 'flowparts', id: 'parts', phase: 'build', name: 'Choose the services', ask: `Which ${p.name} service does this job?`, pairs: parts.slice(0, 5) } as Task] : []),
      { kind: 'flowbreak', id: 'break', phase: 'experiment', name: 'Take one stage out', ask: 'Which stage could it do without? Take one out' },
      ...(b.stages.length >= 3 ? [{ kind: 'flowbuild', id: 'order', phase: 'verify', name: 'From memory', ask: 'Now from memory. What happens first?', recall: true } as Task] : []),
      ...b.decisions.slice(0, 1).flatMap((d) => askTask('decide', d.question, d.options, pick(far, 2, b.id).map((x) => x.decisions[0].options), `Keep this control with it: ${b.controls[0][0].toLowerCase()}${b.controls[0].slice(1)}`, { name: 'Decide' })),
    ],
  }
}

/** Signing in, connecting systems and whole designs. The names of the services follow the reader's cloud. */
export const designTasks = (cloud: CloudId, p: Platform): PathLesson[] => [...signIn(), ...integration(), ...BLUEPRINTS.map((b) => system(b, cloud, p))]
