/** Which lessons a plan has, from the list that is worked out at build time (tasks/build.ts). */
import index from 'virtual:path'
import { MODULES, TRACKS } from './modules'
import type { PathModule, Topic, Track } from './modules'
import type { PathEntry } from './tasks/types'

export const byId = new Map(index.map((l) => [l.id, l]))

export const inPlan = (l: PathEntry, topics: Topic[]) => l.needs.every((group) => group.some((t) => topics.includes(t)))

export const trackOf = (m: PathModule): Track => TRACKS.find((t) => t.id === m.track)!

/** The lessons of a module for the topics in the plan, or all of them when the plan has none of it. */
export function lessonsFor(module: string, topics: Topic[]): PathEntry[] {
  const all = index.filter((l) => l.module === module)
  const chosen = all.filter((l) => inPlan(l, topics))
  return chosen.length ? chosen : all
}

/** The modules a plan has something to do in, in path order. */
export const modulesFor = (topics: Topic[]) => MODULES.filter((m) => index.some((l) => l.module === m.id && inPlan(l, topics)))

/** The one platform a lesson is about, when its module has several. */
export const platformOf = (l: PathEntry): Topic | undefined => (l.needs.length === 1 && l.needs[0].length === 1 ? l.needs[0][0] : undefined)

/** The last part of a lesson's address: "gcp/storage" is "gcp-storage". */
const slugOf = (id: string) => id.replace('/', '-')
/** Some lessons moved to another module. Their old address still finds them, whatever module it names. */
export const lessonBySlug = (module: string, slug: string | undefined) =>
  slug ? (index.find((l) => l.module === module && slugOf(l.id) === slug) ?? index.find((l) => slugOf(l.id) === slug)) : undefined

const AREA: Record<string, string> = { aws: 'AWS', gcp: 'Google Cloud', azure: 'Azure', sap: 'SAP', infor: 'Infor LN' }
/** What a lesson is, in a few words: "AWS certification lab" or "Python lesson". */
export function kindOf(l: PathEntry): string {
  const [area, cert] = l.id.split('/')[0].split('-')
  return cert ? `${AREA[area]} certification lab` : `${trackOf(MODULES.find((m) => m.id === l.module)!).label} lesson`
}

export const hrefOf = (l: PathEntry) => `/learning-path/${l.module}/${slugOf(l.id)}`
