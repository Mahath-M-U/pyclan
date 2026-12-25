import type { Kind } from './types'

/**
 * Components without a lesson of their own under /learn/<cloud>. The learning
 * path already teaches them in a hand-written lesson, some of them for all
 * three clouds at once, so a second one made from the catalog would repeat it.
 */
export const TAUGHT_ELSEWHERE: Kind[] = ['dns', 'waf', 'scheduler', 'spark', 'bi']

const SHARED: Partial<Record<Kind, string>> = {
  scheduler: '/learning-path/cloud-data/cloud-scheduled-jobs',
  spark: '/learning-path/cloud-data/cloud-spark',
  bi: '/learning-path/cloud-data/cloud-dashboards',
}

const ONE_CLOUD: Record<string, string> = {
  'gcp/dns': '/learning-path/cloud-basics/cloud-gcp-dns',
  'azure/waf': '/learning-path/cloud-operate/cloud-azure-threats',
}

/** The lesson about a component, or nothing when no lesson covers it on this cloud. */
export function lessonFor(cloud: string, kind: Kind): string | undefined {
  if (!TAUGHT_ELSEWHERE.includes(kind)) return `/learn/${cloud}/${kind}`
  return SHARED[kind] ?? ONE_CLOUD[`${cloud}/${kind}`]
}
