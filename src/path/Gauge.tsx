import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { animate, useMotionValue, useMotionValueEvent, useReducedMotion } from 'motion/react'

const NOTCHES = 40
const START = 135
const SWEEP = 270
/** The part of each step left empty between two notches. */
const SPACING = 0.28
const OUTER = 94
const INNER = 74

const at = (r: number, degrees: number) => {
  const a = (degrees * Math.PI) / 180
  return `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`
}

const PATHS = Array.from({ length: NOTCHES }, (_, i) => {
  const step = SWEEP / NOTCHES
  const a = START + step * (i + SPACING / 2)
  const b = START + step * (i + 1 - SPACING / 2)
  return `M${at(OUTER, a)}A${OUTER} ${OUTER} 0 0 1 ${at(OUTER, b)}L${at(INNER, b)}A${INNER} ${INNER} 0 0 0 ${at(INNER, a)}Z`
})

/** Sweep to full once, then settle at the latest score. */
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
    if (!swept) return
    const settling = animate(meter, value, { duration: 0.4, ease: 'easeInOut' })
    return () => settling.stop()
  }, [meter, still, swept, value])

  return still ? value : shown
}

function GaugeFace({ value }: { value: number }) {
  const [entered, setEntered] = useState(false)
  const swept = useSweep(value)
  useEffect(() => setEntered(true), [])

  // Any progress lights the first notch, and only a full score lights the last.
  const lit = swept > 0 ? Math.max(1, Math.floor((swept / 100) * NOTCHES)) : 0
  return (
    <div
      className={`pyxp-gauge${entered ? ' is-entering' : ''}`}
      role="meter"
      aria-label="PyXP score"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      aria-valuetext={`${value} out of 100`}
    >
      <svg viewBox="0 0 200 172" aria-hidden="true">
        {PATHS.map((d, i) => (
          <path key={d} d={d} className={i < lit ? 'is-lit' : undefined} style={{ '--notch': i } as CSSProperties} />
        ))}
      </svg>
      <p className="pyxp-gauge-value" aria-hidden="true">
        <strong>{swept}</strong>
        <span>PyXP</span>
      </p>
    </div>
  )
}

/**
 * The PyXP score on an arc of notches that light up in turn. The look follows
 * the gauge of Bklit UI (bklit.com, MIT licence), written for this site: Bklit
 * needs Tailwind, and the Content-Security-Policy here blocks style tags.
 */
export function PyxpGauge({ value }: { value: number }) {
  const [visit, setVisit] = useState(0)
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      // Client navigation remounts the gauge. The browser cache can restore it intact.
      if (event.persisted) setVisit((previous) => previous + 1)
    }
    window.addEventListener('pageshow', onPageShow)
    return () => window.removeEventListener('pageshow', onPageShow)
  }, [])
  return <GaugeFace key={visit} value={value} />
}
