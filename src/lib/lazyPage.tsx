import { lazy, useState } from 'react'
import type { ComponentType } from 'react'

/**
 * Like React's lazy, but `preload` can fetch the code first. A page loaded
 * that way renders at once, without its "Loading…" line, which is what the
 * build's prerender and the first render over a prerendered page both need.
 */
export function lazyPage<P extends object>(load: () => Promise<ComponentType<P>>) {
  let ready: ComponentType<P> | undefined
  const Lazy = lazy(() => load().then((page) => ({ default: page }))) as unknown as ComponentType<P>

  function Page(props: P) {
    // Chosen once per visit, so code that arrives later never remounts an open page.
    const [Chosen] = useState<ComponentType<P>>(() => ready ?? Lazy)
    return <Chosen {...props} />
  }
  const preload = async () => {
    ready = await load()
  }
  return Object.assign(Page, { preload })
}
