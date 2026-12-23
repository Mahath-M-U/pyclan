interface ProgressRingProps {
  /** How much is done, from 0 to 1. */
  share: number
  size?: number
  /** A character or two in the middle, such as the position in a list. */
  label?: string
}

/** A small ring that fills as something gets done, and becomes a tick at the end. Decoration: say the progress in text beside it. */
export function ProgressRing({ share, size = 18, label }: ProgressRingProps) {
  const done = share >= 1
  return (
    <svg className={done ? 'progress-ring is-done' : 'progress-ring'} width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
      <circle className="progress-ring-track" cx="18" cy="18" r="15.5" />
      {share > 0 && !done && <circle className="progress-ring-fill" cx="18" cy="18" r="15.5" pathLength={1} strokeDasharray={`${share} 1`} transform="rotate(-90 18 18)" />}
      {done ? (
        <path className="progress-ring-tick" d="m11.5 18.5 4.5 4.5 9-9.5" />
      ) : (
        label && (
          <text x="18" y="18" textAnchor="middle" dominantBaseline="central">
            {label}
          </text>
        )
      )}
    </svg>
  )
}
