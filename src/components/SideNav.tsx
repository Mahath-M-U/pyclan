import { useState } from 'react'
import type { CSSProperties } from 'react'
import * as m from 'motion/react-m'
import { ActiveMark } from '../motion/Motion'
import { navigate, routeHref } from '../lib/router'
import { NAV_AREAS, NAV_GROUPS } from '../config/sections'
import type { Route } from '../lib/router'

interface SideNavProps {
  route: Route
}

export function SideNav({ route }: SideNavProps) {
  const all = NAV_GROUPS.flatMap((g) => g.items)
  const current = NAV_GROUPS.find((g) => g.items.some((i) => i.route === route))?.id
  const [open, setOpen] = useState(() => new Set(NAV_GROUPS.map((g) => g.id)))

  // Opening a page opens its group, and leaves the groups the reader opened or closed as they are.
  const [lastCurrent, setLastCurrent] = useState(current)
  if (current !== lastCurrent) {
    setLastCurrent(current)
    if (current) setOpen(new Set(open).add(current))
  }

  const setGroup = (id: string, isOpen: boolean) =>
    setOpen((was) => {
      if (was.has(id) === isOpen) return was
      const next = new Set(was)
      if (isOpen) next.add(id)
      else next.delete(id)
      return next
    })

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

      {NAV_AREAS.map((area) => (
        <div key={area.id} className="sidenav-area">
          <p className="sidenav-area-title">{area.label}</p>
          {NAV_GROUPS.filter((g) => g.area === area.id).map((g) => (
            <nav key={g.id} className="sidenav-group" aria-labelledby={`sidenav-${g.id}`}>
              <details open={open.has(g.id)} onToggle={(e) => setGroup(g.id, e.currentTarget.open)}>
                <summary className="sidenav-label" id={`sidenav-${g.id}`}>
                  {g.label}
                </summary>
                <ul className="sidenav-list">
                  {g.items.map((item) => {
                    const Icon = item.icon
                    const active = route === item.route
                    return (
                      <li key={item.route}>
                        <a className="sidenav-link" href={routeHref(item.route)} aria-current={active ? 'page' : undefined}>
                          {typeof Icon === 'string' ? (
                            <span className="sidenav-brand" style={{ '--mark': `url(${item.monoIcon ?? Icon})` } as CSSProperties}>
                              <img className={item.darkIcon ? 'sidenav-logo sidenav-logo-light' : 'sidenav-logo'} src={Icon} width={18} height={18} alt="" />
                              {item.darkIcon && <img className="sidenav-logo sidenav-logo-dark" src={item.darkIcon} width={18} height={18} alt="" />}
                            </span>
                          ) : <Icon className="sidenav-icon" data-icon={item.route} aria-hidden="true" />}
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
        </div>
      ))}
    </m.aside>
  )
}
