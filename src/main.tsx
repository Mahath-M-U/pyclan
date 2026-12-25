import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Self-hosted fonts (Latin subset only): no request to a third-party
// font CDN, so visitors' IP addresses aren't shared and the page works offline.
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
import '@fontsource/newsreader/latin-300.css'
import '@fontsource/newsreader/latin-500.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './index.css'
import './motion/motion.css'
import 'lenis/dist/lenis.css'
import App from './App.tsx'
import { fetchPage, isGuessing, startPrefetch } from './lib/prefetch'
import { currentRoute, startRouter } from './lib/router'
import { tabContentForPath } from './tabContents'
import { MotionRoot } from './motion/Motion'
import { LAZY_PAGES } from './pages'

// After a new release, an open tab can ask for code files that no longer
// exist. Vite reports that here; reload once to fetch the new version. The
// time check stops a reload loop if the files are missing for another reason.
window.addEventListener('vite:preloadError', (event) => {
  // Nobody asked for this page yet. If they open it, it is fetched again.
  if (isGuessing()) return
  if (performance.now() > 10_000) {
    event.preventDefault()
    window.location.reload()
  }
})

startRouter()
startPrefetch()
// Everything this address needs, side by side. A failure shows where the page uses it.
fetchPage(window.location.pathname).catch(() => {})

// Nothing animates while a page first loads. The first key or pointer press turns
// entrances on for everything that appears from then on (see motion.css).
const live = () => document.documentElement.setAttribute('data-live', '')
for (const type of ['pointerdown', 'keydown', 'popstate']) window.addEventListener(type, live, { once: true, capture: true })

const root = document.getElementById('root')!

const render = () =>
  createRoot(root).render(
    <StrictMode>
      <MotionRoot>
        <App />
      </MotionRoot>
    </StrictMode>,
  )

// Prerendered pages arrive with their content. Keep it on screen until this
// page's code is here, so it is not replaced by a skeleton. React draws
// the page again rather than hydrating it: the Content-Security-Policy blocks
// style attributes in HTML, and hydration would not put them back.
const page = root.hasChildNodes() ? LAZY_PAGES[currentRoute()] : undefined
if (page) Promise.all([page.preload(), tabContentForPath(window.location.pathname)?.preload()]).then(render, render)
else render()
