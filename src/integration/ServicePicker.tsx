import { useEffect, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { GROUPS, PLATFORMS, SERVICES, platformColor, platformOf } from './services'
import type { PlatformId, Service } from './services'
import { ServiceIcon } from './ServiceParts'
import { LIMITS, cleanQuery } from '../lib/input'

interface ServicePickerProps {
  end: 'from' | 'to'
  current: Service
  /** The service at the other end, which cannot be chosen. */
  other: Service
  onPick: (s: Service) => void
  onClose: () => void
}

/** Every service on every platform, with a search. Those that cannot take this end say so. */
export function ServicePicker({ end, current, other, onPick, onClose }: ServicePickerProps) {
  const [query, setQuery] = useState('')
  const [platform, setPlatform] = useState<PlatformId | 'all'>(current.platform)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => input.current?.focus({ preventScroll: true }), [])

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const found = SERVICES.filter((s) => {
    const text = `${s.name} ${platformOf(s.platform).name} ${s.group} ${s.words ?? ''} ${s.summary}`.toLowerCase()
    return words.every((w) => text.includes(w))
  })
  // A search looks everywhere, so a service on another platform is never missed.
  const shown = words.length ? found : found.filter((s) => platform === 'all' || s.platform === platform)
  const can = (s: Service) => (end === 'from' ? !!s.call : !!s.accept)
  const sections = PLATFORMS.flatMap((p) => GROUPS.map((g) => ({ p, g, items: shown.filter((s) => s.platform === p.id && s.group === g) }))).filter((x) => x.items.length)
  const usable = shown.filter((s) => can(s) && s.id !== other.id)

  return (
    <div
      className="picker"
      role="group"
      aria-label={end === 'from' ? 'Choose the service that calls' : 'Choose the service that answers'}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
      }}
    >
      <div className="picker-bar">
        <label className="picker-search">
          <Search size={16} aria-hidden="true" />
          <span className="visually-hidden">Search all services</span>
          <input
            ref={input}
            type="search"
            value={query}
            placeholder={end === 'from' ? 'Search what calls: agent, Lambda, SAP…' : 'Search what answers: S3, orders, model…'}
            maxLength={LIMITS.query}
            onChange={(e) => setQuery(cleanQuery(e.target.value))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && words.length && usable[0]) onPick(usable[0])
            }}
          />
        </label>
        <button type="button" className="picker-close" onClick={onClose} aria-label="Close the list">
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="chip-row" role="group" aria-label="Platform">
        {[{ id: 'all' as const, short: 'All platforms' }, ...PLATFORMS].map((x) => (
          <button
            key={x.id}
            type="button"
            className="chip"
            aria-pressed={words.length ? x.id === 'all' : platform === x.id}
            onClick={() => {
              setPlatform(x.id)
              setQuery('')
            }}
          >
            {x.short} <span className="chip-count">{SERVICES.filter((s) => x.id === 'all' || s.platform === x.id).length}</span>
          </button>
        ))}
      </div>
      <p className="visually-hidden" role="status">
        {usable.length} services to choose from
      </p>
      <div className="picker-list">
        {sections.length === 0 && (
          <p className="sim-note">
            No service matches “{query}”.{' '}
            <button type="button" className="text-button" onClick={() => setQuery('')}>
              Clear the search
            </button>
          </p>
        )}
        {sections.map(({ p, g, items }) => (
          <section key={p.id + g} style={platformColor(p.id)} aria-label={`${p.name}: ${g}`}>
            <h4>
              {(platform === 'all' || words.length > 0) && <span>{p.short} · </span>}
              {g}
            </h4>
            <ul>
              {items.map((s) => {
                const no = s.id === other.id ? 'Already at the other end' : can(s) ? undefined : end === 'from' ? 'Only answers calls' : 'Only makes calls'
                return (
                  <li key={s.id}>
                    <button type="button" className="picker-item" aria-pressed={s.id === current.id} disabled={!!no} onClick={() => onPick(s)} title={s.summary}>
                      <ServiceIcon s={s} size={16} />
                      <span>
                        {s.name}
                        {no && <small>{no}</small>}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
