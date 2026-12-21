import { useState } from 'react'
import { NAV_GROUPS } from '../config/sections'
import type { NavItem } from '../config/sections'
import type { Route } from '../lib/useHashRoute'

interface SideNavProps {
  route: Route
}

/** Long "On this page" lists get a filter so they stay usable. */
function Toc({ item }: { item: NavItem }) {
  const [filter, setFilter] = useState('')
  const toc = item.toc ?? []
  const needle = filter.trim().toLowerCase()
  const shown = toc.filter((t) => !needle || t.label.toLowerCase().includes(needle))
  return (
    <details className="sidenav-toc-wrap" open>
      <summary className="sidenav-toc-title">
        On this page <span className="sim-count">{toc.length}</span>
      </summary>
      {toc.length > 10 && (
        <input
          className="sidenav-toc-filter"
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter topics"
          aria-label={`Filter topics on ${item.label}`}
        />
      )}
      <ol className="sidenav-toc" aria-label="On this page">
        {shown.map((t) => (
          <li key={t.id}>
            <a href={`#${t.id}`}>{t.label}</a>
          </li>
        ))}
        {shown.length === 0 && <li className="sidenav-toc-empty">No topic matches.</li>}
      </ol>
    </details>
  )
}

export function SideNav({ route }: SideNavProps) {
  const all = NAV_GROUPS.flatMap((g) => g.items)

  return (
    <aside className="sidenav" aria-label="Sections">
      {/* Phones and tablets: one compact menu instead of a long row of chips. */}
      <label className="sidenav-select">
        <span className="visually-hidden">Go to section</span>
        <select
          value={all.some((i) => i.route === route) ? route : ''}
          onChange={(e) => {
            if (e.target.value) window.location.hash = `#/${e.target.value}`
          }}
        >
          {!all.some((i) => i.route === route) && <option value="">Choose a section</option>}
          {NAV_GROUPS.map((g) => (
            <optgroup key={g.id} label={g.label}>
              {g.items.map((i) => (
                <option key={i.route} value={i.route}>
                  {i.label}
                  {i.badge ? ` (${i.badge.toLowerCase()})` : ''}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

      {NAV_GROUPS.map((g) => (
        <nav key={g.id} className="sidenav-group" aria-labelledby={`sidenav-${g.id}`}>
          <details open>
            <summary className="sidenav-label" id={`sidenav-${g.id}`}>
              {g.label}
            </summary>
            <ul className="sidenav-list">
              {g.items.map((item) => {
                const Icon = item.icon
                const active = route === item.route
                return (
                  <li key={item.route}>
                    <a className="sidenav-link" href={`#/${item.route}`} aria-current={active ? 'page' : undefined}>
                      <Icon className="sidenav-icon" aria-hidden="true" />
                      {item.label}
                      {item.badge && <span className="sidenav-badge">{item.badge}</span>}
                    </a>
                    {active && item.toc && <Toc item={item} />}
                  </li>
                )
              })}
            </ul>
          </details>
        </nav>
      ))}
    </aside>
  )
}
