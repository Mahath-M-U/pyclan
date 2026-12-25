import { isArea, loadLessons } from '../lesson/areas'
import { LAZY_PAGES } from '../pages'
import { tabContentForPath } from '../tabContents'
import { currentRoute, onNavigate, pathParts } from './router'

/** A pointer that rests on a link this long is probably going to click it. */
const REST = 65

const asked = new Set<string>()
/** Downloads for links nobody has clicked yet. */
let guesses = 0
let visit = 0

/** True while code is fetched only on a guess, so a failure is no reason to reload the page (main.tsx). */
export const isGuessing = () => guesses > 0

/** Fetches the code of a page, of its open tab and of its lesson, all at once. */
export async function fetchPage(path: string) {
  const route = currentRoute(path)
  const [, module, lesson] = pathParts(path)
  // Python lessons are part of their page.
  const area = route === 'lesson' && lesson && isArea(module) && module !== 'python' ? module : undefined
  await Promise.all([
    LAZY_PAGES[route]?.preload(),
    tabContentForPath(path)?.preload(),
    area && loadLessons(area),
    route === 'learning-path' && lesson ? import('../path/preload').then((m) => m.preloadPath(module, lesson)) : undefined,
  ])
}

function prefetch(path: string, guess: boolean) {
  if (asked.has(path)) return
  asked.add(path)
  const during = visit
  if (guess) guesses++
  fetchPage(path)
    // The page asks for its code again when it opens, and reports a failure then.
    .catch(() => asked.delete(path))
    .finally(() => {
      if (guess && during === visit) guesses--
    })
}

/** The path a link of this site leads to, or undefined when a click would not change the page here. */
function pathOf(target: EventTarget | null): string | undefined {
  const link = target instanceof Element ? target.closest('a[href]') : null
  if (!(link instanceof HTMLAnchorElement) || link.target || link.hasAttribute('download') || link.origin !== window.location.origin) return
  return link.pathname === window.location.pathname ? undefined : link.pathname
}

/** People who asked their browser to save data, or are on a very slow line, only get what they open. */
function saving(): boolean {
  const line = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  return !!line?.saveData || /2g/.test(line?.effectiveType ?? '')
}

/** Starts fetching a page when a link to it is about to be opened, so it is often there at the click. Call once. */
export function startPrefetch() {
  let timer = 0
  const rest = (e: Event) => {
    window.clearTimeout(timer)
    const path = pathOf(e.target)
    if (path && !saving()) timer = window.setTimeout(() => prefetch(path, true), REST)
  }
  const press = (e: Event) => {
    const path = pathOf(e.target)
    if (path && !saving()) prefetch(path, true)
  }
  document.addEventListener('pointerover', rest, { passive: true })
  document.addEventListener('focusin', rest)
  document.addEventListener('pointerdown', press, { passive: true })
  // The old page takes a moment to leave. The new one is fetched in that time.
  onNavigate(() => {
    window.clearTimeout(timer)
    visit++
    guesses = 0
    prefetch(window.location.pathname, false)
  })
}
