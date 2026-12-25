import { useState } from 'react'
import { Pause, Play } from 'lucide-react'
import './hero-ambient.css'

/** The drifting bubbles behind a page banner, which is positioned and isolated. A page that asks for more than three places the rest itself. */
export function HeroBubbles({ paused, count = 3 }: { paused: boolean; count?: number }) {
  return (
    <div className="hero-ambient" data-paused={paused || undefined} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => <span key={i} />)}
    </div>
  )
}

/**
 * The bubbles and the button that stops them. The banner holds this as a direct child,
 * and pauses its own animations with :has(> .hero-ambient[data-paused]).
 */
export function HeroAmbient() {
  const [paused, setPaused] = useState(false)
  const label = paused ? 'Resume background animation' : 'Pause background animation'
  return (
    <>
      <HeroBubbles paused={paused} />
      <button type="button" className="hero-motion" aria-label={label} title={label} onClick={() => setPaused((previous) => !previous)}>
        {paused ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
      </button>
    </>
  )
}
