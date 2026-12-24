const SPEEDS = [0.25, 0.5, 0.75, 1, 1.5, 2, 3]

/** The speed setting shown beside a diagram that plays. Pair it with useFlowSpeed. */
export function FlowSpeed({ value, onChange, className, hideLabel = false }: { value: number; onChange: (v: number) => void; className: string; hideLabel?: boolean }) {
  return (
    <label className={className}>
      <span className={hideLabel ? 'visually-hidden' : undefined}>Speed</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {SPEEDS.map((s) => (
          <option key={s} value={s}>
            {s}×
          </option>
        ))}
      </select>
    </label>
  )
}
