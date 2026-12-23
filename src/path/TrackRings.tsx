import { useState } from 'react'
import * as m from 'motion/react-m'
import { from } from '../motion/ready'
import type { TrackId } from './modules'

export interface TrackShare {
  id: TrackId
  label: string
  /** From 0 to 1. */
  share: number
  /** "2 of 5 modules". */
  note: string
}

const WIDTH = 11
const GAP = 5
const OUTER = 100

/** One ring for each track, with a list that names them. Pointing at either one picks it out in both. */
export function TrackRings({ tracks }: { tracks: TrackShare[] }) {
  const [on, setOn] = useState<TrackId | null>(null)
  const state = (id: TrackId) => (on === null ? '' : on === id ? ' is-on' : ' is-off')
  return (
    <div className="track-rings" onPointerLeave={() => setOn(null)}>
      <svg viewBox="0 0 220 220" aria-hidden="true">
        {tracks.map((t, i) => {
          const r = OUTER - i * (WIDTH + GAP)
          return (
            <g key={t.id} className={`track-ring track-hue-${t.id}${state(t.id)}`} strokeWidth={WIDTH} transform="rotate(-90 110 110)" onPointerEnter={() => setOn(t.id)}>
              <circle className="track-ring-back" cx="110" cy="110" r={r} />
              {t.share > 0 && (
                <m.circle
                  className="track-ring-fill"
                  cx="110"
                  cy="110"
                  r={r}
                  initial={from({ pathLength: 0 })}
                  animate={{ pathLength: t.share }}
                  transition={{ type: 'spring', visualDuration: 0.9, bounce: 0, delay: i * 0.08 }}
                />
              )}
            </g>
          )
        })}
      </svg>
      <ul>
        {tracks.map((t) => (
          <li key={t.id} className={`track-hue-${t.id}${state(t.id)}`} onPointerEnter={() => setOn(t.id)}>
            <span className="track-key" aria-hidden="true" />
            <span className="track-rings-name">
              {t.label}
              <small>{t.note}</small>
            </span>
            <strong>{Math.floor(t.share * 100 + 1e-9)}%</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}
