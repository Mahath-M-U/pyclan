import { AGENTIC_GROUP, CORE_GROUP, minimalRoles, taskGraph } from './scenarios'
import { spaceStarterGraph } from './graphSpacing'
import type { Challenge, ChallengeCheck, ChallengeRun, CheckContext, Platform } from './platform'
import type { Graph, Kind, PrincipalId, RoleId } from './types'

/**
 * Helpers every platform's challenges share, and the per-action challenges
 * that are generated from a platform's actions.
 */

export const has = (g: Graph, kind: Kind) => g.nodes.some((n) => n.kind === kind)
export const visitedKind = (c: CheckContext, run: string, kind: Kind) =>
  c.runs[run].visited.some((id) => c.graph.nodes.find((n) => n.id === id)?.kind === kind)
export const bindings = (g: Graph) => g.nodes.filter((n) => n.kind === 'iam').flatMap((n) => n.config.bindings ?? [])
export const granted = (g: Graph, p: PrincipalId, r: RoleId) => bindings(g).some((b) => b.principal === p && b.role === r)
export const usersWith = (g: Graph, r: RoleId) =>
  bindings(g).filter((b) => b.role === r && b.principal.startsWith('user:')).map((b) => b.principal)
export const ok = (c: CheckContext, run: string) => c.runs[run].responseOk && c.runs[run].outcome === 'success'
export const rolesOf = (g: Graph, p: PrincipalId) => bindings(g).filter((b) => b.principal === p).map((b) => b.role).sort()
export const sameSet = (a: RoleId[], b: RoleId[]) => a.length === b.length && [...a].sort().every((r, i) => r === [...b].sort()[i])
export const nodesOf = (g: Graph, kind: Kind) => g.nodes.filter((n) => n.kind === kind)

export const asha = (key = 'asha', extra: Partial<ChallengeRun> = {}): ChallengeRun => ({
  key,
  label: 'Asha asks a question',
  runAs: 'user:asha',
  userContinent: 'Americas',
  zoneOutage: null,
  ...extra,
})

const lc = (t: string) => t[0].toLowerCase() + t.slice(1)
const AI_KINDS: Kind[] = ['gemini', 'embeddings', 'vectorsearch', 'agent', 'docai']

/** One challenge per action that needs access: grant exactly what it needs, and nothing to Ben. */
export function taskChallenges(p: Platform): Challenge[] {
  const title = (r: RoleId) => p.roles.find((x) => x.id === r)?.title ?? r
  return Object.values(p.actions)
    .filter((a) => a.roles)
    .map((a) => {
      const app = a.rolesFor === 'app'
      const need = minimalRoles(a)
      const names = need.map(title).join(' and ')
      const checks: ChallengeCheck[] = [
        {
          label: `Asha can ${lc(a.title)}`,
          hint: app ? `Grant ${p.terms.app} what it needs to sign and to read the object.` : `On IAM, grant Asha what this task needs. Read the denied step for its name.`,
          test: (c) => c.runs.asha.facts.actionOk,
        },
      ]
      if (app) {
        checks.push(
          { label: 'Ben, with nothing granted, can also use the link', hint: `Anyone with a ${p.terms.signedUrl} can use it until it expires.`, test: (c) => c.runs.ben.facts.actionOk },
          { label: 'The app holds only what signing needs', hint: `Grant ${p.terms.app} exactly: ${names}.`, test: (c) => sameSet(rolesOf(c.graph, 'sa:app'), need) },
          { label: 'No person holds a grant on the bucket', hint: `${p.terms.signedUrl[0].toUpperCase()}${p.terms.signedUrl.slice(1)}s mean people need no IAM grants.`, test: (c) => bindings(c.graph).every((b) => !b.principal.startsWith('user:')) },
        )
      } else {
        checks.push(
          { label: 'Ben is refused', hint: 'Do not grant Ben anything.', test: (c) => !c.runs.ben.facts.actionOk && c.runs.ben.denied.some((d) => d.principal === 'user:ben') },
          { label: 'Asha has only the narrowest grant', hint: `Least privilege: grant exactly ${names}, nothing broader.`, test: (c) => sameSet(rolesOf(c.graph, 'user:asha'), need) },
        )
      }
      return {
        id: `task-${a.id.replace('.', '-')}`,
        track: AI_KINDS.includes(a.kind) ? 'Agentic AI' : 'Core cloud',
        group: p.catalog[a.kind].name,
        level: 'Beginner',
        title: a.title,
        brief: app
          ? `Ben needs one file but has no ${p.terms.access}, and should not get any. Let the app hand him a ${p.terms.signedUrl} instead of a grant.`
          : `Asha needs to ${lc(a.title)} with ${p.catalog[a.kind].name}. Ben must not be able to. Grant only what the task needs.`,
        starter: () => taskGraph(p, a, false),
        runs: [
          { key: 'asha', label: `Asha tries to ${lc(a.title)}`, runAs: 'user:asha', userContinent: 'Americas', zoneOutage: null },
          { key: 'ben', label: `Ben tries to ${lc(a.title)}`, runAs: 'user:ben', userContinent: 'Americas', zoneOutage: null },
        ],
        checks,
        learn: [a.doc],
      } satisfies Challenge
    })
}

/** A platform's own challenges plus the generated task challenges, each placed in a group. */
export function withTaskChallenges(p: Omit<Platform, 'challenges'>, own: Challenge[]): Challenge[] {
  const tasks = taskChallenges({ ...p, challenges: [] } as Platform)
  const designs = own.map((c) => ({ ...c, starter: () => spaceStarterGraph(c.starter()) }))
  return [...designs, ...tasks].map((c) => ({ ...c, group: c.group ?? (c.track === 'Agentic AI' ? AGENTIC_GROUP : CORE_GROUP) }))
}
