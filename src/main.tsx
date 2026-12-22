import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Self-hosted fonts (Latin subset only): no request to a third-party
// font CDN, so visitors' IP addresses aren't shared and the page works offline.
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/newsreader/latin-300.css'
import '@fontsource/newsreader/latin-500.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './index.css'
import App from './App.tsx'
import { startRouter } from './lib/router'
import { MotionRoot } from './motion/Motion'

// After a new release, an open tab can ask for code files that no longer
// exist. Vite reports that here; reload once to fetch the new version. The
// time check stops a reload loop if the files are missing for another reason.
window.addEventListener('vite:preloadError', (event) => {
  if (performance.now() > 10_000) {
    event.preventDefault()
    window.location.reload()
  }
})

startRouter()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionRoot>
      <App />
    </MotionRoot>
  </StrictMode>,
)
