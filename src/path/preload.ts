import { BENCH } from './bench/load'
import { lessonBySlug, platformOf } from './course'
import { AREAS, areaOf } from './depth/load'
import type { Topic } from './modules'
import { plannedTopics } from './progress'
import { loadTasks } from './tasks/load'
import type { CloudId, ErpId, PathEntry } from './tasks/types'

const CLOUDS: CloudId[] = ['gcp', 'aws', 'azure']

/** Lessons that suit every cloud or ERP use the names of the first one in the plan. */
export function platformsFor(entry: PathEntry | undefined, topics: Topic[]): { cloud: CloudId; erp: ErpId } {
  const own = entry && platformOf(entry)
  return {
    cloud: CLOUDS.find((c) => c === own) ?? CLOUDS.find((c) => topics.includes(c)) ?? 'gcp',
    erp: topics.includes('infor') && !topics.includes('sap') ? 'infor' : 'sap',
  }
}

/** Fetches everything one lesson needs. Only the bench has to wait, because the tasks say which one it is. */
export async function preloadLesson(id: string, cloud: CloudId, erp: ErpId) {
  await Promise.all([AREAS[areaOf(id)](), loadTasks(id, cloud, erp).then((lesson) => lesson && BENCH[lesson.bench]())])
}

/** The same for the address of a lesson. */
export async function preloadPath(module: string, slug: string) {
  const entry = lessonBySlug(module, slug)
  if (!entry) return
  const { cloud, erp } = platformsFor(entry, plannedTopics())
  await preloadLesson(entry.id, cloud, erp)
}
