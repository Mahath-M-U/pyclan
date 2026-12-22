const SPEEDS = [0.25, 0.5, 1, 1.5, 2, 3]

/** The speed setting shown beside a diagram that plays. Pair it with useFlowSpeed. */
export function FlowSpeed({ value, onChange, className }: { value: number; onChange: (v: number) => void; className: string }) {
  return (
    <label className={className}>
      <span>Speed</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {SPEEDS.map((s) => (
          <option key={s} value={s}>
            {s === 1 ? '1× (normal)' : `${s}×`}
          </option>
        ))}
      </select>
    </label>
  )
}
