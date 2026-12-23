import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { Check, Hourglass, Play, RotateCcw, TriangleAlert } from 'lucide-react'
import type { NodeState } from './callView'
import type { Place } from './callTrace'
import type { Layer, LayerId, Plan } from './plan'
import { LAYER_ICON, NEED, pathOf } from './layers'
import { platformColor, platformOf } from './services'
import type { Service } from './services'
import { ServiceIcon } from './ServiceParts'

const STEP_MS = 520

interface LayerMapProps {
  p: Plan
  selected?: LayerId
  onSelect: (id: LayerId) => void
  /** The layer that is out of order; a call stops there. */
  broken?: LayerId
  /** Layers whose content is not shown yet, in a case. */
  hidden?: LayerId[]
  /** Layers that just changed. */
  changed?: LayerId[]
  /** A verdict on a layer, in a case. */
  marks?: Partial<Record<LayerId, 'right' | 'wrong'>>
  /** Hides the button that sends a call. */
  still?: boolean
  /** Counts up to send a call from outside. */
  sendKey?: number
  /** How each part stands, when a run is followed from outside. */
  states?: Partial<Record<Place, NodeState>>
  /** Where records wait beside the caller. */
  middle?: { name: string; on: boolean; onOpen: () => void }
  /** Makes the two services buttons. */
  onEnd?: (end: 'from' | 'to') => void
}

function End({ s, state, onOpen }: { s: Service; state?: 'ok' | 'now' | 'failed' | 'warn'; onOpen?: () => void }) {
  const Tag = onOpen ? 'button' : 'div'
  return (
    <Tag className="lm-end" data-state={state} {...(onOpen ? { type: 'button' as const, onClick: onOpen } : {})}>
      <ServiceIcon s={s} size={20} />
      <span>
        <strong>{s.name}</strong>
        <small>{state === 'ok' ? 'Answered' : state === 'failed' ? 'Answered with an error' : s.group}</small>
      </span>
      {state === 'ok' && <Check size={16} aria-hidden="true" />}
      {state === 'failed' && <TriangleAlert size={16} aria-hidden="true" />}
    </Tag>
  )
}

/**
 * The two platforms side by side with the layers between them. A call goes
 * down the left, across the bottom and up the right to the target.
 */
export function LayerMap({ p, selected, onSelect, broken, hidden = [], changed = [], marks = {}, still, sendKey = 0, states, middle, onEnd }: LayerMapProps) {
  const path = pathOf(p)
  /** Where the call is: -1 not sent, a layer’s place, or the length once it has arrived. */
  const [at, setAt] = useState(-1)
  const stop = broken ? path.findIndex((l) => l.id === broken) : path.length
  const done = at >= stop
  const failed = done && !!broken && at === stop

  const key = `${p.from.id} ${p.to.id} ${JSON.stringify(p.options)} ${broken}`
  const [last, setLast] = useState({ key, sendKey })
  if (key !== last.key || sendKey !== last.sendKey) {
    setLast({ key, sendKey })
    setAt(sendKey !== last.sendKey ? 0 : -1)
  }

  useEffect(() => {
    if (at < 0 || at >= stop) return
    const timer = window.setTimeout(() => setAt(at + 1), STEP_MS)
    return () => window.clearTimeout(timer)
  }, [at, stop])

  const node = (l: Layer) => {
    const i = path.indexOf(l)
    const Icon = LAYER_ICON[l.id]
    const secret = hidden.includes(l.id)
    const state = states ? states[l.id] : l.id === 'watch' ? undefined : failed && i === stop ? 'failed' : at === i ? 'now' : at > i ? 'passed' : undefined
    return (
      <li key={l.id}>
        <button type="button" className="lm-node" data-guide={`layer-${l.id}`} data-layer={l.id} data-need={secret ? 'hidden' : l.need} data-state={state} data-broken={(states && broken === l.id) || undefined} data-mark={marks[l.id]} data-changed={changed.includes(l.id) || undefined} aria-pressed={selected === l.id} onClick={() => onSelect(l.id)}>
          <span className="lm-icon" aria-hidden="true">
            {state === 'failed' || (states && broken === l.id) ? <TriangleAlert size={16} /> : <Icon size={16} />}
          </span>
          <span className="lm-text">
            <small>{l.role}</small>
            <strong>{secret ? 'Not chosen yet' : l.name}</strong>
          </span>
          {!secret && l.need !== 'add' && <span className="lm-need">{NEED[l.need]}</span>}
        </button>
      </li>
    )
  }

  const left = path.filter((l) => l.side === 'from')
  const right = path.filter((l) => l.side === 'to')
  const link = path.find((l) => l.side === 'between')!
  const watch = p.layers.find((l) => l.id === 'watch')!
  const current = path[Math.min(at, path.length - 1)]
  const target = states?.to
  const [A, B] = [platformOf(p.from.platform), platformOf(p.to.platform)]

  return (
    <figure className="lm" data-live={(at >= 0 && !done) || undefined}>
      <div className="lm-stage">
        <section className="lm-side lm-from" style={platformColor(A.id)} aria-label={`On ${A.name}`}>
          <p className="lm-platform">
            <A.icon size={14} aria-hidden="true" />
            {A.name}
          </p>
          <End s={p.from} state={states?.from === 'failed' ? 'failed' : states?.from === 'now' ? 'now' : undefined} onOpen={onEnd && (() => onEnd('from'))} />
          {middle && (
            <button type="button" className="lm-wait" aria-pressed={middle.on} data-state={states?.middle} onClick={middle.onOpen}>
              <Hourglass size={15} aria-hidden="true" />
              <span>
                <strong>{middle.name}</strong>
                <small>Waits here until the target is ready</small>
              </span>
              <span className="lm-pile" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <i key={i} style={{ '--at': i } as CSSProperties} />
                ))}
              </span>
            </button>
          )}
          <ol className="lm-list">{left.map(node)}</ol>
        </section>
        <section className="lm-between" aria-label="Between the two">
          <ol className="lm-list lm-watch">{node(watch)}</ol>
          <ol className="lm-list lm-link">{node(link)}</ol>
        </section>
        <section className="lm-side lm-to" style={platformColor(B.id)} aria-label={`On ${B.name}`}>
          <p className="lm-platform">
            <B.icon size={14} aria-hidden="true" />
            {B.name}
          </p>
          <ol className="lm-list">{right.map(node)}</ol>
          <End s={p.to} state={states ? (target === 'failed' ? 'failed' : target === 'warn' ? 'warn' : target ? 'ok' : undefined) : done && !failed && at >= 0 ? 'ok' : undefined} onOpen={onEnd && (() => onEnd('to'))} />
        </section>
      </div>
      {!still && (
        <figcaption className="lm-bar">
          <button type="button" className="button button-accent" onClick={() => setAt(0)} disabled={at >= 0 && !done}>
            {done && at >= 0 ? <RotateCcw size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
            {done && at >= 0 ? 'Send it again' : 'Send a call'}
          </button>
          <p role="status" className={failed ? 'is-bad' : undefined}>
            {at < 0 ? (
              <>Follow one call through every layer, or choose a layer to read about it.</>
            ) : failed ? (
              <>
                <strong>Stopped at “{current.role.toLowerCase()}”.</strong> {current.fail.sign}
              </>
            ) : done ? (
              <>
                <strong>The call arrived.</strong> It passed {path.length} layers, and each one can be a reason for failure.
              </>
            ) : (
              <>
                <strong>
                  {at + 1} of {path.length}. {current.role}:
                </strong>{' '}
                {hidden.includes(current.id) ? 'not chosen yet' : current.name}
              </>
            )}
          </p>
        </figcaption>
      )}
    </figure>
  )
}
