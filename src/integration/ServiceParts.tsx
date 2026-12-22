import { Plug } from 'lucide-react'
import { KindIcon } from '../explorer/KindIcon'
import { platformColor, platformOf } from './services'
import type { Service } from './services'

export function ServiceIcon({ s, size = 18 }: { s: Service; size?: number }) {
  if (s.kind) return <KindIcon kind={s.kind} size={size} />
  const Icon = s.icon ?? Plug
  return (
    <span className="kind-icon" aria-hidden="true">
      <Icon size={size} strokeWidth={1.8} />
    </span>
  )
}

/** A service's icon, name and platform on one line. */
export function ServiceName({ s }: { s: Service }) {
  return (
    <span className="svc-name" style={platformColor(s.platform)}>
      <ServiceIcon s={s} size={16} />
      <span>
        <strong>{s.name}</strong>
        <small>{platformOf(s.platform).short}</small>
      </span>
    </span>
  )
}
