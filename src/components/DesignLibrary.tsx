import { useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { ItemLayout } from '../layout/ItemLayout'
import type { LayoutGroup } from '../layout/items'
import { StaggerItem } from '../motion/Motion'
import { LIMITS, cleanQuery } from '../lib/input'

const ALL = 'all'

export interface LibraryItem {
  id: string
  title: string
  category: string
  /** The filter this item belongs to, such as its size. */
  tag: string
  /** Groups of the second filter row it belongs to; it can be in several. */
  groups?: string[]
  /** The line under the title on a tile. */
  summary: string
  icon: ReactNode
  /** The icon's colour: a cloud component category, or any CSS colour. */
  cat?: string
  color?: string
  /** More words the search should find it by. */
  words?: string
}

export interface LibraryFilter {
  id: string
  one: string
  many: string
}

interface DesignLibraryProps {
  items: LibraryItem[]
  /** Categories in the order to show them. */
  categories: readonly string[]
  filters: LibraryFilter[]
  /** What the filters choose, for screen readers: "Size of design". */
  filterLabel: string
  /** A second row of filters. When given, both rows show their label. */
  groupFilters?: { id: string; label: string }[]
  groupLabel?: string
  /** What the list holds: "Designs". */
  listLabel: string
  placeholder: string
  selected: string
  /** An empty id goes back to all the items. */
  onSelect: (id: string) => void
  /** Each item's address, when it has one, so the list can use links. */
  hrefFor?: (id: string) => string
  /** One item's details. `open` shows another item. */
  detail: (id: string, open: (id: string) => void) => ReactNode
}

/** Designs by category, with a search and filters: every one as a tile, or one with its details. */
export function DesignLibrary({ items, categories, filters, filterLabel, groupFilters, groupLabel, listLabel, placeholder, selected, onSelect, hrefFor, detail }: DesignLibraryProps) {
  const [filter, setFilter] = useState<string | null>(null)
  const [group, setGroup] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const noun = listLabel.toLowerCase()

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const found = items.filter((d) => {
    const text = `${d.title} ${d.category} ${d.summary} ${d.words ?? ''}`.toLowerCase()
    return words.every((w) => text.includes(w))
  })
  // Each row's counts take the other row's choice into account, so a count is what a click will show.
  const inGroup = group ? found.filter((d) => d.groups?.includes(group)) : found
  const inTag = filter ? found.filter((d) => d.tag === filter) : found
  const shown = inGroup.filter((d) => !filter || d.tag === filter)
  const sections = categories.map((c) => ({ category: c, items: shown.filter((d) => d.category === c) })).filter((s) => s.items.length > 0)
  const tagName = (tag: string) => filters.find((f) => f.id === tag)?.one
  const groups: LayoutGroup[] = [
    { id: 'start', label: 'Start here', lead: true, items: [{ id: ALL, label: `All ${noun}` }] },
    ...sections.map((s) => ({ id: s.category, label: s.category, items: s.items.map((d) => ({ id: d.id, label: d.title, meta: tagName(d.tag), icon: d.icon })) })),
  ]
  const current = items.some((d) => d.id === selected) ? selected : ALL

  const showAll = () => {
    setFilter(null)
    setGroup(null)
    setQuery('')
  }

  // A link to an item that the filters hide clears them, so the list always shows where you are.
  const open = (id: string) => {
    if (id !== ALL && !shown.some((d) => d.id === id)) showAll()
    onSelect(id === ALL ? '' : id)
  }

  return (
    <ItemLayout listLabel={listLabel} groups={groups} selected={current} onSelect={open} hrefFor={hrefFor && ((id) => hrefFor(id === ALL ? '' : id))}>
      {current !== ALL ? (
        detail(current, open)
      ) : (
        <div className="lib-grid-wrap">
          <div className="sd-filters">
            <label className="sim-field">
              <span>Search {noun}</span>
              <input type="search" value={query} maxLength={LIMITS.query} onChange={(e) => setQuery(cleanQuery(e.target.value))} placeholder={placeholder} />
            </label>
            <div className="chip-row" role="group" aria-label={filterLabel}>
              {groupFilters && (
                <span className="chip-row-label" aria-hidden="true">
                  {filterLabel}
                </span>
              )}
              <button type="button" className="chip" aria-pressed={!filter} onClick={() => setFilter(null)}>
                All <span className="chip-count">{inGroup.length}</span>
              </button>
              {filters.map((f) => (
                <button key={f.id} type="button" className="chip" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                  {f.many} <span className="chip-count">{inGroup.filter((d) => d.tag === f.id).length}</span>
                </button>
              ))}
            </div>
            {groupFilters && (
              <div className="chip-row" role="group" aria-label={groupLabel}>
                <span className="chip-row-label" aria-hidden="true">
                  {groupLabel}
                </span>
                <button type="button" className="chip" aria-pressed={!group} onClick={() => setGroup(null)}>
                  Any <span className="chip-count">{inTag.length}</span>
                </button>
                {groupFilters.map((g) => (
                  <button key={g.id} type="button" className="chip" aria-pressed={group === g.id} onClick={() => setGroup(g.id)}>
                    {g.label} <span className="chip-count">{inTag.filter((d) => d.groups?.includes(g.id)).length}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <p className="visually-hidden" role="status">
            {shown.length} {noun} shown
          </p>
          {sections.length === 0 && (
            <p className="sim-note">
              No {noun} match.{' '}
              <button type="button" className="text-button" onClick={showAll}>
                Show all {noun}
              </button>
            </p>
          )}
          {sections.map((s) => (
            <section key={s.category} className="lib-group" aria-label={s.category}>
              <h3 className="lib-group-title">
                {s.category} <span className="sim-count">{s.items.length}</span>
              </h3>
              <ul className="lib-grid">
                {s.items.map((d, i) => (
                  <StaggerItem key={d.id} index={i}>
                    <button type="button" className="lib-tile" data-cat={d.cat} style={d.color ? ({ '--cat': d.color } as CSSProperties) : undefined} onClick={() => open(d.id)}>
                      <span className="lib-tile-icon" aria-hidden="true">
                        {d.icon}
                      </span>
                      <span className="lib-tile-text">
                        <span className="sd-tag">{tagName(d.tag)}</span>
                        <span className="lib-tile-name">{d.title}</span>
                        <span className="lib-tile-sum">{d.summary}</span>
                      </span>
                    </button>
                  </StaggerItem>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </ItemLayout>
  )
}
