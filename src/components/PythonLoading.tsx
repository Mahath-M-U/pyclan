import './PythonLoading.css'

/** How far the first download of Python is. Without a figure yet, the bar moves on its own. */
export function PythonLoading({ share }: { share: number }) {
  const percent = Math.round(share * 100)
  const known = share > 0
  return (
    <div className="pyload">
      <p>{!known ? 'Getting Python ready…' : share < 1 ? `Downloading Python… ${percent}%` : 'Starting Python…'}</p>
      <div className={`pyload-bar${known && share < 1 ? '' : ' is-open'}`} role="progressbar" aria-label="Loading Python" aria-valuemin={0} aria-valuemax={100} aria-valuenow={known ? percent : undefined}>
        <span style={known && share < 1 ? { width: `${percent}%` } : undefined} />
      </div>
      <small>Only the first run waits for this. Your browser keeps it for the next one.</small>
    </div>
  )
}
