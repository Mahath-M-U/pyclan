import * as m from 'motion/react-m'
import { DUR, EASE_OUT, from } from '../motion/ready'

/** Progress as a row of notches, in the look of the PyXP gauge. */
export function NotchBar({ share, label }: { share: number; label: string }) {
  const percent = Math.floor(share * 100 + 1e-9)
  return (
    <div className="notch-bar" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-valuetext={`${percent}% done`}>
      <m.span initial={from({ scaleX: 0 })} animate={{ scaleX: share }} transition={{ duration: DUR.enter, ease: EASE_OUT }} />
    </div>
  )
}
