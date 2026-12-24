import { useEffect, useState } from 'react'
import { useMotionValueEvent, useReducedMotion, useSpring } from 'motion/react'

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

const SPRING = { visualDuration: 0.4, bounce: 0 }

/** How far the notches have swept towards `value`, from 0 the first time. */
function useSweep(value: number): number {
  const still = useReducedMotion()
  const spring = useSpring(0, SPRING)
  const [shown, setShown] = useState(0)
  useMotionValueEvent(spring, 'change', (v) => setShown(Math.round(v)))
  useEffect(() => {
    if (still) spring.jump(value)
    else spring.set(value)
  }, [spring, value, still])
  return shown
}

/**
 * The PyXP score on an arc of notches that light up in turn. The look follows
 * the gauge of Bklit UI (bklit.com, MIT licence), written for this site: Bklit
 * needs Tailwind, and the Content-Security-Policy here blocks style tags.
 */
export function PyxpGauge({ value }: { value: number }) {
  const swept = useSweep(value)
  // Any progress lights the first notch, and only a full score lights the last.
  const lit = swept > 0 ? Math.max(1, Math.floor((swept / 100) * NOTCHES)) : 0
  return (
    <div className="pyxp-gauge" role="meter" aria-label="PyXP score" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-valuetext={`${value} out of 100`}>
      <svg viewBox="0 0 200 172" aria-hidden="true">
        {PATHS.map((d, i) => (
          <path key={d} d={d} className={i < lit ? 'is-lit' : undefined} />
        ))}
      </svg>
      <p className="pyxp-gauge-value" aria-hidden="true">
        <strong>{value}</strong>
        <span>PyXP</span>
      </p>
    </div>
  )
}
