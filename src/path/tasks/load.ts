import { useEffect, useState } from 'react'
import { inPhases } from './types'
import type { CloudId, ErpId, PathLesson } from './types'

/** The files that hold the tasks of each area. A lesson's area is the first part of its id. */
const GROUPS: Record<string, (cloud: CloudId, erp: ErpId) => Promise<PathLesson[]>> = {
  start: (_, erp) => import('./modules').then((m) => m.startLessons(erp)),
  python: () => Promise.all([import('./python'), import('../more/python'), import('../more/kit')]).then(([m, more, kit]) => [...m.all(), ...more.PYTHON.map(kit.toLesson)]),
  git: () => Promise.all([import('./git'), import('../more/git'), import('../more/kit')]).then(([m, more, kit]) => [...m.all(), ...more.GIT.map(kit.toLesson)]),
  gcp: () => import('./gcp').then((m) => m.all()),
  aws: () => import('./aws').then((m) => m.all()),
  azure: () => import('./azure').then((m) => m.all()),
  agentic: () => import('./agentic').then((m) => m.all()),
  sap: () => import('./sap').then((m) => m.all()),
  infor: () => import('./infor').then((m) => m.all()),
  cloud: () => Promise.all([import('../more/cloud'), import('../more/kit')]).then(([m, kit]) => m.CLOUD.map(kit.toLesson)),
  ai: () => Promise.all([import('../more/ai'), import('../more/kit')]).then(([m, kit]) => m.AI.map(kit.toLesson)),
  erp: () => Promise.all([import('../more/erp'), import('../more/kit')]).then(([m, kit]) => m.ERP.map(kit.toLesson)),
  'aws-cert': () => import('./certs').then((m) => m.certLessonsOf('aws')),
  'gcp-cert': () => import('./certs').then((m) => m.certLessonsOf('gcp')),
  'azure-cert': () => import('./certs').then((m) => m.certLessonsOf('azure')),
  'sap-cert': () => import('./certs').then((m) => m.certLessonsOf('sap')),
  'infor-cert': () => import('./certs').then((m) => m.certLessonsOf('infor')),
  design: async (cloud) => {
    const [{ designTasks }, p] = await Promise.all([import('./design'), platformOf(cloud)])
    return designTasks(cloud, p)
  },
}

export const platformOf = async (cloud: CloudId) =>
  cloud === 'aws' ? (await import('../../platforms/aws')).AWS : cloud === 'azure' ? (await import('../../platforms/azure')).AZURE : (await import('../../platforms/gcp')).GCP

const loaded = new Map<string, PathLesson[]>()

/** The download a lesson is in, and the name it is kept under. */
function groupOf(id: string, cloud: CloudId, erp: ErpId) {
  const area = id.slice(0, id.indexOf('/'))
  const group = area in GROUPS ? area : 'design'
  return { group, key: group === 'design' ? `design ${cloud}` : group === 'start' ? `start ${erp}` : group }
}

/** Fetches the tasks of a lesson, and of the others in the same download. */
export async function loadTasks(id: string, cloud: CloudId, erp: ErpId): Promise<PathLesson | undefined> {
  const { group, key } = groupOf(id, cloud, erp)
  if (!loaded.has(key)) {
    const lessons = await GROUPS[group](cloud, erp)
    // Two may have asked at once. The first list stays, so an open lesson keeps its tasks.
    if (!loaded.has(key)) loaded.set(key, lessons.map((l) => ({ ...l, tasks: inPhases(l.tasks) })))
  }
  return loaded.get(key)?.find((l) => l.id === id)
}

/** One lesson with its tasks, loaded when it is opened. `retry` tries again after a failed download. */
export function useTasks(id: string, cloud: CloudId, erp: ErpId): { lesson?: PathLesson; failed: boolean; retry: () => void } {
  const { key } = groupOf(id, cloud, erp)
  const [, refresh] = useState(0)
  const [failed, setFailed] = useState('')
  const have = loaded.has(key)

  useEffect(() => {
    if (have || failed === key) return
    let open = true
    loadTasks(id, cloud, erp)
      .then(() => open && refresh((n) => n + 1))
      .catch(() => open && setFailed(key))
    return () => {
      open = false
    }
  }, [have, failed, key, id, cloud, erp])

  return { lesson: loaded.get(key)?.find((l) => l.id === id), failed: failed === key, retry: () => setFailed('') }
}
