import { useState } from 'react'

// Kept while the site is open, so a diagram opens at the speed last chosen on another.
let last = 1

/** How fast a diagram plays: 1 is normal, 2 is twice as fast. */
export function useFlowSpeed(): [number, (v: number) => void] {
  const [speed, setSpeed] = useState(last)
  return [
    speed,
    (v) => {
      last = v
      setSpeed(v)
    },
  ]
}
