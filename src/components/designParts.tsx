import type { ReactNode } from 'react'
import { Check, FlaskConical, Lightbulb } from 'lucide-react'

/** The pieces every design's details are made from. */

export function DesignHead({ icon, cat, color, eyebrow, title, onSimulate }: { icon: ReactNode; cat?: string; color?: string; eyebrow: string; title: string; onSimulate: () => void }) {
  return (
    <div className="item-head">
      <div className="comp-head" data-cat={cat} style={color ? { ['--cat' as string]: color } : undefined}>
        <span className="comp-icon" aria-hidden="true">
          {icon}
        </span>
        <div>
          <p className="sim-inspect-cat">{eyebrow}</p>
          <h3 id="sd-detail-title">{title}</h3>
        </div>
      </div>
      <button type="button" className="button button-accent" onClick={onSimulate}>
        <FlaskConical size={16} aria-hidden="true" />
        Open in simulator
      </button>
    </div>
  )
}

export function Practices({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null
  return (
    <>
      <h4>{title}</h4>
      <ul className="sd-points">
        {items.map((b) => (
          <li key={b}>
            <Check size={14} aria-hidden="true" />
            <span>{b}</span>
          </li>
        ))}
      </ul>
    </>
  )
}

export function TryThis({ text }: { text: string }) {
  return (
    <>
      <h4>Try this in the simulator</h4>
      <p className="sd-try">
        <Lightbulb size={16} aria-hidden="true" />
        <span>{text}</span>
      </p>
    </>
  )
}

export function RelatedDesigns({ title, items, onOpen }: { title: string; items: { id: string; title: string }[]; onOpen: (id: string) => void }) {
  if (!items.length) return null
  return (
    <>
      <h4>{title}</h4>
      <ul className="sd-related">
        {items.map((r) => (
          <li key={r.id}>
            <button type="button" className="chip" onClick={() => onOpen(r.id)}>
              {r.title}
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
