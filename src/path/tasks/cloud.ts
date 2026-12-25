import { outageZones } from '../../explorer/engine'
import { TAUGHT_ELSEWHERE } from '../../explorer/lessons'
import type { Platform } from '../../explorer/platform'
import { AGENTIC_GROUP, CORE_GROUP, actionsFor, minimalRoles } from '../../explorer/scenarios'
import { SIMILAR } from '../../explorer/similar'
import type { ComponentKind } from '../../explorer/tiers'
import type { Kind, RoleId } from '../../explorer/types'
import { pick, withoutHint } from '../../lesson/kit'
import type { PlatformSdk } from '../../sdk/types'
import { challengeById, hasRebuild, outageRun, patternWith, requestRun } from './cloudLabs'
import { askTask, lower, matchTask, seed, sortTask } from './kit'
import type { CloudId, PathLesson, Task } from './types'

/** "Never put keys in code" is advice, not a job another service would do. */
const isJob = (text: string) => !/^(never|do not|don’t|avoid)\b/i.test(text)

const MODULE_OF: Record<string, string> = {
  Networking: 'cloud-basics',
  Security: 'cloud-iam',
  Compute: 'cloud-choose',
  'Storage and databases': 'cloud-choose',
  'Data and analytics': 'cloud-choose',
  Integration: 'cloud-design',
  'Agentic AI': 'cloud-sdk',
}

/** Who may do what. The bench sends the request, so every answer is what the simulator does. */
export function accessTasks(p: Platform, cloud: CloudId, kind: Kind): { grants: Task[]; crossed: Task[] } {
  const title = (r: RoleId) => p.roles.find((x) => x.id === r)?.title ?? r
  const names = (roles: RoleId[]) => roles.map(title).join(' and ')
  const actions = actionsFor(p, kind).filter((a) => a.roles && a.rolesFor !== 'app' && a.roles.length)
  const grants = actions.flatMap((a): Task[] => {
    const need = minimalRoles(a)
    // Wider roles first: they work too, and that is the mistake to learn from.
    const wider = a.roles!.flatMap((g) => g.slice(1)).filter((r) => !need.includes(r))
    const others = actions.filter((x) => x !== a).flatMap(minimalRoles).filter((r) => !need.includes(r))
    const elsewhere = pick(Object.values(p.actions).filter((x) => x.kind !== kind && x.roles?.length), 4, a.id).flatMap(minimalRoles).filter((r) => !need.includes(r))
    const wrong = [...new Set([...wider.slice(0, 1), ...others, ...wider.slice(1), ...elsewhere])].filter((r) => title(r) !== names(need)).slice(0, 2)
    if (wrong.length < 2) return []
    const answer = seed(a.id) % 3
    const options = wrong.map((r) => [r])
    options.splice(answer, 0, need)
    return [{ kind: 'grant', id: `grant-${a.id}`, cloud, action: a.id, options, answer, name: a.title, ask: `Asha has to ${lower(a.title)}, and nothing more. What do you grant her?`, target: 'node-iam', why: a.why, hints: ['Give the narrowest role that still lets her do it.', `It has to allow this: ${a.permission ?? names(need)}.`] }]
  })
  // Someone who may do one thing tries another.
  const [first, second] = actions
  const crossed: Task[] = []
  if (first && second) {
    const roles = minimalRoles(first)
    const ok = requestRun(p, second, 'ben', roles).result.facts.actionOk
    crossed.push({
      kind: 'cloudguess', id: `cross-${kind}`, cloud, scene: { type: 'request', cloud, action: second.id, who: 'ben', roles }, name: 'Test an access rule', target: 'node-iam',
      ask: `Ben has only ${names(roles)}. He tries to ${lower(second.title)}. What happens?`, options: ['It works', 'He is refused'], answer: ok ? 0 : 1,
      why: ok ? `${names(roles)} covers this too.` : `It lets him ${lower(first.title)}. This needs ${names(minimalRoles(second))}.`,
    })
  }
  return { grants, crossed }
}

/** A zone goes down. Does the design go on? */
export function outageTask(p: Platform, cloud: CloudId, kind: Kind): Task[] {
  const pt = patternWith(p, kind)
  if (!pt) return []
  const zones = outageZones(p, pt.graph)
  const lost = zones.find((z) => !outageRun(p, pt.id, z).result.responseOk)
  const zone = lost ?? zones[0]
  if (!zone) return []
  const { result } = outageRun(p, pt.id, zone)
  const end = result.steps.find((s) => s.status === 'failed' || s.status === 'denied')
  return [{
    kind: 'cloudguess', id: 'outage', cloud, scene: { type: 'outage', cloud, pattern: pt.id, zone }, name: 'Lose a zone', target: 'send',
    ask: `${zone} goes down. What happens to “${pt.title}”?`, options: ['Requests fail until the zone is back', 'It keeps answering', 'It moves to another region by itself'], answer: lost ? 0 : 1,
    why: end ? `${end.title}. ${end.why}` : 'Nothing in its path depends on that one zone.', hints: ['Look at the small print under each part: some name a single zone.'],
  }]
}

/** One line of the vendor's own Python sample is missing. */
function codeTask(sdk: PlatformSdk, kind: Kind): Task[] {
  const guide = sdk.guides.find((g) => g.kind === kind)
  if (!guide) return []
  const best = (code: string) => code.split('\n').map((l) => l.trim()).filter((l) => /[=(].*\)$/.test(l) && l.length > 14 && l.length < 90 && !/^(#|import|from|print)/.test(l)).sort((a, b) => b.length - a.length)[0]
  const python = guide.steps.filter((s) => !s.shell)
  const step = python.find((s) => best(s.code))
  if (!step) return []
  const line = best(step.code)
  const wrong = [...python.filter((s) => s !== step), ...pick(sdk.guides.filter((g) => g !== guide), 3, kind).flatMap((g) => g.steps.filter((s) => !s.shell).slice(0, 1))].map((s) => best(s.code)).filter((l): l is string => !!l && l !== line)
  return askTask('code', 'Which line belongs in the gap?', line, wrong, step.title, { phase: 'verify', name: 'The code for it', teach: { text: [step.body], code: step.code.split('\n').map((l) => (l.trim() === line ? l.replace(/\S.*$/, '____') : l)) }, code: true } as Partial<Task>)
}

export const lab = (p: Platform, cloud: CloudId, id: string): Task => {
  const ch = challengeById(p, id)!
  return { kind: 'cloud', id: `lab-${id}`, phase: 'build', name: ch.title, ask: ch.title, cloud, challenge: id, weight: 4, why: 'Every check passes, and the request gets through.' }
}

/** Every component of a cloud, then the bigger designs that use several. */
export function cloudTasks(cloud: CloudId, p: Platform, sdk: PlatformSdk): PathLesson[] {
  const kinds = (Object.keys(p.catalog) as Kind[]).filter((k) => k !== 'client' && !TAUGHT_ELSEWHERE.includes(k))
  const lessons = kinds.map((kind): PathLesson => {
    const c = p.catalog[kind]
    const detail = p.details[kind]
    const use = [...c.bestFor, ...(detail?.useCases ?? [])]
    const avoid = c.avoidWhen.filter(isJob).map(withoutHint)
    const alike = (SIMILAR[kind as ComponentKind] ?? []).filter((s) => kinds.includes(s.kind))
    const near = alike.map((s): [string, string] => [p.catalog[s.kind].name, s.when])
    const others = kinds.filter((k) => k !== kind && !alike.some((s) => s.kind === k))
    const traps = pick(others, 3, `${kind}trap`).map((k) => p.catalog[k].gotchas[0]).filter(Boolean)
    const own = p.challenges.filter((x) => x.group === c.name && !x.id.startsWith('task-'))
    const labs = own.length ? own.map((x) => x.id) : hasRebuild(p, kind) ? [`rebuild-${kind}`] : p.challenges.filter((x) => x.group === c.name).slice(0, 1).map((x) => x.id)
    const access = accessTasks(p, cloud, kind)
    const choices = c.keyChoices.length ? { text: [`You decide these when you set up ${c.name}.`], notes: c.keyChoices.slice(0, 4).map((k): [string, string] => [k.name, k.detail]) } : undefined
    return {
      id: `${cloud}/${kind}`,
      title: c.name,
      summary: c.summary,
      module: MODULE_OF[c.category],
      needs: [[cloud]],
      group: c.category,
      page: `/learn/${cloud}/${kind}`,
      bench: 'cloud',
      tasks: [
        {
          kind: 'cloudrun', id: 'idea', phase: 'understand', name: 'Watch it work', ask: 'Send a request and follow it', target: 'send', cloud, component: kind,
          teach: { text: [detail?.overview ?? c.summary], notes: [...(c.bestFor[0] ? [['Main job', c.bestFor[0]] as [string, string]] : []), ['Where it runs', c.scope], ['What you pay for', c.pricingModel]] },
          hints: [`Look for ${c.name} on the canvas, and what stands before and after it.`],
        },
        ...[...outageTask(p, cloud, kind), ...access.crossed].map((t): Task => ({ ...t, phase: 'observe' })),
        ...labs.map((id, i): Task => ({ ...lab(p, cloud, id), ...(!i && { teach: choices }) })),
        ...access.grants.slice(0, labs.length ? 2 : 3).map((t, i): Task => ({ ...t, phase: labs.length || i ? 'experiment' : 'build' })),
        ...[
          ...codeTask(sdk, kind),
          ...sortTask('fit', `Which jobs suit ${c.name}?`, ['Suits it', 'Look elsewhere'], use, avoid, { phase: 'verify', name: 'When to use it' }),
          ...(near.length >= 3
            ? matchTask('similar', 'When would you take one of these instead?', near, { phase: 'verify', name: 'The alternatives' })
            : near.slice(0, 1).flatMap(([name, when], i) => askTask('similar1', `${when} What do you look at first?`, name, [c.name, ...pick(others, 2, kind + i).map((k) => p.catalog[k].name)], `${name} is the closer match.`, { phase: 'verify', name: 'The alternative' }))),
          ...askTask('trap', `You have run ${c.name} for a month. Which surprise is real?`, c.gotchas[0], traps, 'The other two belong to other services.', { phase: 'verify', name: 'What surprises people' }),
        ].slice(0, 3),
      ],
    }
  })
  const big = [
    { id: 'build-core', group: CORE_GROUP, title: `Build a design on ${p.name}`, pattern: 'web-app', component: 'run' },
    { id: 'build-ai', group: AGENTIC_GROUP, title: `Build an AI system on ${p.name}`, pattern: 'rag-chatbot', component: 'gemini' },
  ].flatMap(({ id, group, title, pattern, component }): PathLesson[] => {
    const list = p.challenges.filter((x) => x.group === group)
    return list.length
      ? [{ id: `${cloud}/${id}`, title, summary: 'Whole designs in the simulator, each with something to put right.', module: 'cloud-systems', needs: [[cloud]], group: 'In the simulator', page: `/${cloud}/challenges`, bench: 'cloud', tasks: [
          { kind: 'cloudrun', id: 'idea', phase: 'understand', name: 'A design that works', ask: 'Send a request through a finished design first', target: 'send', cloud, component, pattern, teach: { text: ['This one is complete. Follow the request, and note what each part adds. After that you get designs with something missing.'] } },
          ...list.map((x) => lab(p, cloud, x.id)),
        ] }]
      : []
  })
  return [...lessons, ...big]
}

