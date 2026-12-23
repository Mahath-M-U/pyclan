import { useEffect, useRef, useState } from 'react'
import { CATEGORY_KIND } from './designs'
import { KindIcon } from './KindIcon'
import { usePlatform } from './platform'
import type { ComponentInfo, Scenario } from './platform'
import { designCategory, scenarioGroups, scenariosFor } from './scenarios'
import type { Kind } from './types'
import { LIMITS, cleanQuery } from '../lib/input'

interface ScenarioPickerProps {
  open: boolean
  onClose: () => void
  onPick: (s: Scenario) => void
}

const kindOfGroup = (CATALOG: Record<Kind, ComponentInfo>, group: string): Kind | undefined =>
  (Object.keys(CATALOG) as Kind[]).find((k) => CATALOG[k].name === group)

/** A dialog listing every scenario: starter designs first, then each component's tasks. */
export function ScenarioPicker({ open, onClose, onPick }: ScenarioPickerProps) {
  const p = usePlatform()
  const CATALOG = p.catalog
  const SCENARIOS = scenariosFor(p)
  const SCENARIO_GROUPS = scenarioGroups(p)
  const ref = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  const needle = query.trim().toLowerCase()
  const match = (s: Scenario) => !needle || `${s.group} ${s.title} ${s.summary}`.toLowerCase().includes(needle)

  return (
    <dialog ref={ref} className="gcp-dialog" onClose={onClose} aria-labelledby="gcp-pick-title">
      <div className="gcp-dialog-head">
        <h2 id="gcp-pick-title">Choose what to simulate</h2>
        <button type="button" className="gcp-dialog-close" onClick={onClose} aria-label="Close">
          ×
        </button>
        <label className="sim-field">
          <span>Search scenarios</span>
          <input type="search" value={query} maxLength={LIMITS.query} onChange={(e) => setQuery(cleanQuery(e.target.value))} placeholder="upload, signed URL, RAG, agent…" />
        </label>
      </div>
      <div className="gcp-dialog-body">
        {SCENARIO_GROUPS.map((group) => {
          const items = SCENARIOS.filter((s) => s.group === group && match(s))
          if (!items.length) return null
          const category = designCategory(group)
          const iconKind = category ? CATEGORY_KIND[category] : (kindOfGroup(CATALOG, group) ?? 'run')
          return (
            <details key={group} className="gcp-pick-group" open={!!needle || !!category}>
              <summary>
                <span>{group}</span>
                <span className="sim-count">{items.length}</span>
              </summary>
              <ul>
                {items.map((s) => (
                  <li key={s.id} data-cat={CATALOG[iconKind].category}>
                    <button type="button" className="gcp-pick-item" onClick={() => onPick(s)}>
                      <KindIcon kind={iconKind} />
                      <span className="gcp-pick-title">{s.title}</span>
                      <span className="gcp-pick-sub">{s.summary}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )
        })}
      </div>
    </dialog>
  )
}
