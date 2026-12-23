import { useEffect, useState } from 'react'
import type { Platform } from '../../explorer/platform'
import { platformOf } from '../tasks/load'
import type { CloudId } from '../tasks/types'

const have = new Map<CloudId, Platform>()

/** A cloud's catalogue and rules. They came with the lesson, so this is there at once or soon after. */
export function usePlatformOf(cloud: CloudId): Platform | undefined {
  const [, refresh] = useState(0)
  useEffect(() => {
    if (have.has(cloud)) return
    let open = true
    void platformOf(cloud).then((p) => {
      have.set(cloud, p)
      if (open) refresh((n) => n + 1)
    })
    return () => {
      open = false
    }
  }, [cloud])
  return have.get(cloud)
}
