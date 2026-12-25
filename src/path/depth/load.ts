import { useEffect, useMemo, useState } from 'react'
import type { CloudId, ErpId, PathLesson } from '../tasks/types'
import type { Depth } from './types'

export type Area = 'agentic' | 'cloud' | 'cloudwork' | 'aiwork' | 'erpwork' | 'cert' | 'erp' | 'systems' | 'python' | 'git' | 'start'

type DepthOf = (lesson: PathLesson) => Depth | undefined

/** One download per area, so opening a lesson does not fetch the depth of all the others. */
const AREAS: Record<Area, () => Promise<{ depthOf: DepthOf }>> = {
  agentic: () => import('./areas/agentic'),
  cloud: () => import('./areas/cloud'),
  cloudwork: () => import('./areas/cloudwork'),
  aiwork: () => import('./areas/aiwork'),
  erpwork: () => import('./areas/erpwork'),
  cert: () => import('./areas/cert'),
  erp: () => import('./areas/erp'),
  systems: () => import('./areas/systems'),
  python: () => import('./areas/python'),
  git: () => import('./areas/git'),
  start: () => import('./areas/start'),
}

/** The area of a lesson, from the first part of its id. Whole designs, sign-in and integration share one. */
function areaOf(id: string): Area {
  const first = id.slice(0, id.indexOf('/'))
  if (first.endsWith('-cert')) return 'cert'
  if (first === 'gcp' || first === 'aws' || first === 'azure') return 'cloud'
  // Lessons for any cloud or any ERP have an area of their own, so they are not mixed up with the components.
  if (first === 'cloud') return 'cloudwork'
  if (first === 'ai') return 'aiwork'
  if (first === 'erp') return 'erpwork'
  if (first === 'sap' || first === 'infor') return 'erp'
  if (first === 'agentic' || first === 'python' || first === 'git' || first === 'start') return first
  return 'systems'
}

const loaded = new Map<Area, DepthOf>()

/** Fetches the depth of a lesson, and of the others in its area. */
export async function loadDepth(id: string) {
  const area = areaOf(id)
  if (!loaded.has(area)) loaded.set(area, (await AREAS[area]()).depthOf)
}

/**
 * The depth of a lesson. Each area loads on its own, with the first lesson that
 * needs it. The cloud and the ERP are already part of the lesson handed in.
 */
export function useDepth(lesson: PathLesson, _cloud: CloudId, _erp: ErpId): { depth?: Depth; loading: boolean } {
  const area = areaOf(lesson.id)
  const [, refresh] = useState(0)
  const [failed, setFailed] = useState<Area>()
  const depthOf = loaded.get(area)

  useEffect(() => {
    if (depthOf) return
    let open = true
    loadDepth(lesson.id)
      .then(() => open && refresh((n) => n + 1))
      // The lesson works without it, so a failed download only leaves the extra reading out.
      .catch(() => open && setFailed(area))
    return () => {
      open = false
    }
  }, [area, depthOf, lesson.id])

  const depth = useMemo(() => depthOf?.(lesson), [depthOf, lesson])
  return { depth, loading: !depthOf && failed !== area }
}
