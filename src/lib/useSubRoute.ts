import { useCallback, useEffect, useState } from 'react'
import { navigate, onNavigate, pathParts } from './router'

/**
 * The part of the path after the route, such as "strings" in
 * "/cheatsheet/strings". Pages use it to remember which item is open, so a
 * link or a reload opens the same item. Nothing is stored anywhere else.
 */
function read(route: string): string {
  const [first, second] = pathParts()
  return first === route ? (second ?? '') : ''
}

export function useSubRoute(route: string): [string, (id: string) => void] {
  const [sub, setSub] = useState(() => read(route))

  useEffect(() => onNavigate(() => setSub(read(route))), [route])

  const select = useCallback((id: string) => navigate(`/${route}/${encodeURIComponent(id)}`), [route])

  return [sub, select]
}
