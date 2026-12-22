import * as m from 'motion/react-m'
import { ActiveMark } from '../motion/Motion'
import { navigate } from '../lib/router'
import { NAV_GROUPS } from '../config/sections'
import type { Route } from '../lib/router'

interface SideNavProps {
  route: Route
}

export function SideNav({ route }: SideNavProps) {
  const all = NAV_GROUPS.flatMap((g) => g.items)

  return (
    <m.aside layoutScroll layoutRoot className="sidenav" aria-label="Sections">
      {/* Phones and tablets: one compact menu instead of a long row of chips. */}
      <label className="sidenav-select">
        <span className="visually-hidden">Go to section</span>
        <select
          value={all.some((i) => i.route === route) ? route : ''}
          onChange={(e) => {
            if (e.target.value) navigate(`/${e.target.value}`)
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
                    <a className="sidenav-link" href={`/${item.route}`} aria-current={active ? 'page' : undefined}>
                      <Icon className="sidenav-icon" aria-hidden="true" />
                      {item.label}
                      {item.badge && <span className="sidenav-badge">{item.badge}</span>}
                      <ActiveMark on={active} group="sidenav" className="fill-mark" />
                    </a>
                  </li>
                )
              })}
            </ul>
          </details>
        </nav>
      ))}
    </m.aside>
  )
}
