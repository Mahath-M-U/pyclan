import { useCallback, useEffect, useState } from 'react'

/**
 * The part of the hash after the route, such as "strings" in
 * "#/cheatsheet/strings". Pages use it to remember which item is open, so a
 * link or a reload opens the same item. Nothing is stored anywhere else.
 */
function read(route: string): string {
  const parts = window.location.hash.slice(2).split('/')
  return parts[0] === route ? decodeURIComponent(parts[1] ?? '') : ''
}

export function useSubRoute(route: string): [string, (id: string) => void] {
  const [sub, setSub] = useState(() => read(route))

  useEffect(() => {
    const onChange = () => setSub(read(route))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [route])

  const select = useCallback(
    (id: string) => {
      window.location.hash = `#/${route}/${encodeURIComponent(id)}`
    },
    [route],
  )

  return [sub, select]
}
