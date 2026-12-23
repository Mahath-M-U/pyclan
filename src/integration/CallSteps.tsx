import type { ReactNode } from 'react'
import { TriangleAlert, Wrench } from 'lucide-react'
import { RunTabs, StepTrace, TraceControls } from '../components/StepTrace'
import type { CallSettings, Fault, Place } from './callTrace'
import { FAULTS, statesAt } from './callView'
import { LayerMap } from './LayerMap'
import type { LayerId, Plan } from './plan'
import { useCall } from './useCall'
import type { Call } from './useCall'

export function CallFault({ value, onChange }: { value: Fault; onChange: (f: Fault) => void }) {
  return (
    <label className="con-option sim-fault">
      <span className="con-option-label">What goes wrong</span>
      <select value={value} onChange={(e) => onChange(e.target.value as Fault)}>
        <option value="none">Nothing: every step works</option>
        {FAULTS.map((g) => (
          <optgroup key={g.group} label={g.group}>
            {g.options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  )
}

/** Plays the call and says where it is. */
export function CallBar({ call, onPlay, children }: { call: Call; onPlay?: () => void; children?: ReactNode }) {
  const { trace, player, step } = call
  return (
    <div className="call-bar">
      <div className="call-bar-row">
        <TraceControls player={player} count={trace.steps.length} label="Send it" onPlay={onPlay} />
        {children}
      </div>
      <p role="status">
        {step ? (
          <>
            <strong>
              {player.at! + 1} of {trace.steps.length}. {step.title}.
            </strong>{' '}
            {step.sub}
          </>
        ) : (
          'Send it to follow every step, or choose a part of the picture.'
        )}
      </p>
    </div>
  )
}

interface CallPictureProps {
  p: Plan
  c: CallSettings
  call: Call
  onFault: (f: Fault) => void
  /** What to show beside the picture in place of the steps. Null leaves the picture the full width. */
  side?: (steps: ReactNode) => ReactNode
  changed?: LayerId[]
  /** Told when the reader chooses a part of the picture: a layer, or one of the services. */
  onPick?: (what: 'layer' | 'steps') => void
}

/** The picture with every layer, and beside it the step the reader is at (or what `side` shows instead). */
export function CallPicture({ p, c, call, onFault, side, changed, onPick }: CallPictureProps) {
  const { trace, player, here, layers, selected, show, select } = call
  const { at, open } = player
  const waits = trace.steps.some((s) => s.at === 'middle')
  const steps = (
    <StepTrace
      trace={trace}
      at={at}
      onAt={open}
      action={
        here ? (
          <button type="button" className="button button-outline" aria-pressed={c.fault === here} onClick={() => onFault(c.fault === here ? 'none' : here)}>
            {c.fault === here ? <Wrench size={15} aria-hidden="true" /> : <TriangleAlert size={15} aria-hidden="true" />}
            {c.fault === here ? 'Repair this layer' : 'Break this layer'}
          </button>
        ) : undefined
      }
    />
  )
  const beside = side ? side(steps) : steps
  const showPart = (place: Place) => {
    show(place)
    onPick?.('steps')
  }
  return (
    <div className="call">
      <div className={beside ? 'call-main' : 'call-main is-alone'}>
        <LayerMap
          p={p}
          still
          selected={selected}
          onSelect={(id) => {
            select(id)
            onPick?.('layer')
          }}
          changed={changed}
          states={statesAt(trace, at)}
          broken={c.fault !== 'none' && layers.has(c.fault) ? (c.fault as LayerId) : undefined}
          middle={waits ? { name: { api: 'Queue', events: 'Topic', cdc: 'Change log', batch: 'Files' }[c.style], on: at !== null && trace.steps[at].at === 'middle', onOpen: () => showPart('middle') } : undefined}
          onEnd={showPart}
        />
        {beside && <div className="call-side">{beside}</div>}
      </div>
    </div>
  )
}

/** One call in full, in two tabs: the picture with its steps, and every message. */
export function CallSteps({ p, c, onFault }: { p: Plan; c: CallSettings; onFault: (f: Fault) => void }) {
  const call = useCall(p, c)
  return (
    <>
      <CallBar call={call}>
        <CallFault value={c.fault} onChange={onFault} />
      </CallBar>
      <RunTabs trace={call.trace} player={call.player}>
        <CallPicture p={p} c={c} call={call} onFault={onFault} />
      </RunTabs>
    </>
  )
}
