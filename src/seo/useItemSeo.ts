import { useEffect } from 'react'
import { setItemHead } from './head'
import type { PageSeo } from './text'

/**
 * Gives the open item its own title and description. Pass undefined when no
 * item is open. `view` is the open part of the item, when parts have addresses:
 * each new address has to claim the title again. `canonical` is the item's own
 * address, when search engines should list it apart from its page.
 */
export function useItemSeo(seo: PageSeo | undefined, view?: string, canonical?: string) {
  const title = seo?.title
  const description = seo?.description
  useEffect(() => {
    if (title !== undefined && description !== undefined) setItemHead({ title, description }, canonical)
  }, [title, description, view, canonical])
}
