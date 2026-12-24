import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { animate, useMotionValue, useMotionValueEvent, useReducedMotion } from 'motion/react'

// Keep particles near the rim and space them around the orb with the golden angle.
const PARTICLE_FIELDS = [42, 34].map((count, layer) => Array.from({ length: count }, (_, index) => {
  const angle = (index * 137.508 + layer * 53) * Math.PI / 180
  const radius = 29 + ((index * 23 + layer * 11) % 67) * 0.28
  return {
    left: `${(50 + Math.cos(angle) * radius).toFixed(2)}%`,
    top: `${(50 + Math.sin(angle) * radius).toFixed(2)}%`,
    '--particle-size': `${0.9 + ((index * 7 + layer) % 9) * 0.23}px`,
    opacity: 0.25 + ((index * 13 + layer * 3) % 11) * 0.058,
  } as CSSProperties
}))

const HALO = (
  <div className="pyxp-halo" aria-hidden="true">
    {PARTICLE_FIELDS.map((particles, layer) => (
      <div key={layer} className="pyxp-particle-field">
        {particles.map((style, index) => <span key={index} style={style} />)}
      </div>
    ))}
  </div>
)

/** Play the opening count once, then settle on the actual score. */
function useSweep(value: number): number {
  const still = useReducedMotion()
  const meter = useMotionValue(0)
  const [shown, setShown] = useState(0)
  const [swept, setSwept] = useState(() => !!still)
  useMotionValueEvent(meter, 'change', (v) => setShown(Math.round(v)))

  useEffect(() => {
    if (swept) return
    if (still) {
      setSwept(true)
      return
    }
    const opening = animate(meter, [0, 100, 100], {
      duration: 0.55,
      times: [0, 0.8, 1],
      ease: 'easeOut',
      onComplete: () => setSwept(true),
    })
    return () => opening.stop()
  }, [meter, still, swept])

  useEffect(() => {
    if (still) {
      meter.jump(value)
      return
    }
    if (!swept || meter.get() === value) return
    const settling = animate(meter, value, { duration: 0.4, ease: 'easeInOut' })
    return () => settling.stop()
  }, [meter, still, swept, value])

  return still ? value : shown
}

function OrbFace({ value }: { value: number }) {
  const shown = useSweep(value)

  return (
    <div className="pyxp-orb">
      {HALO}
      <span className="visually-hidden" role="status">PyXP score {value}</span>
      <p className="pyxp-orb-value" aria-hidden="true">
        <strong>{shown}</strong>
        <span className="pyxp-orb-label">PyXP</span>
      </p>
    </div>
  )
}

/** The PyXP score inside the animated particle orb. */
export function PyxpOrb({ value }: { value: number }) {
  const [visit, setVisit] = useState(0)
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      // Client navigation remounts the orb. The browser cache can restore it intact.
      if (event.persisted) setVisit((previous) => previous + 1)
    }
    window.addEventListener('pageshow', onPageShow)
    return () => window.removeEventListener('pageshow', onPageShow)
  }, [])
  return <OrbFace key={visit} value={value} />
}
