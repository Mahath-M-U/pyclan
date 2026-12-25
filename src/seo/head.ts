import type { PageSeo } from './text'

export const SITE = 'https://www.pyclan.org'

function setMeta(selector: string, content: string) {
  document.querySelector(selector)?.setAttribute('content', content)
}

/** Updates the tab title, description and link previews after moving to another page. */
function setHead({ title, description }: PageSeo) {
  document.title = title
  setMeta('meta[name="description"]', description)
  setMeta('meta[property="og:title"]', title)
  setMeta('meta[property="og:description"]', description)
  setMeta('meta[name="twitter:title"]', title)
  setMeta('meta[name="twitter:description"]', description)
}

/** The item open inside a page, set by useItemSeo, and the address it belongs to. */
let item: { path: string; seo: PageSeo; canonical?: string } | undefined

/** `canonical` is the item's own address, for the pages whose items normally count as part of the page (see canonicalPath). */
export function setItemHead(seo: PageSeo, canonical?: string) {
  item = { path: window.location.pathname, seo, canonical }
  setHead(seo)
  if (canonical) setCanonical(canonical)
}

/** For the page itself. An item's own title wins, whichever is set first. */
export function setPageHead(seo: PageSeo) {
  setHead(item?.path === window.location.pathname ? item.seo : seo)
}

/** The prerendered pages already have these; the shared shell (dist/app.html) does not. An item's own address wins, whichever is set first. */
export function setCanonical(path: string) {
  const url = SITE + ((item?.path === window.location.pathname && item.canonical) || path)
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'canonical'
    document.head.append(link)
  }
  link.href = url
  let og = document.querySelector<HTMLMetaElement>('meta[property="og:url"]')
  if (!og) {
    og = document.createElement('meta')
    og.setAttribute('property', 'og:url')
    document.head.append(og)
  }
  og.content = url
}
