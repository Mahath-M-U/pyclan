import { useState } from 'react'
import type { Trace, TraceStep } from '../lib/trace'
import { useTracePlayer } from '../lib/useTracePlayer'
import type { TracePlayer } from '../lib/useTracePlayer'
import { callTrace } from './callTrace'
import type { CallSettings, Place } from './callTrace'
import { stepFor } from './callView'
import { pathOf } from './layers'
import type { LayerId, Plan } from './plan'

export interface Call {
  trace: Trace
  player: TracePlayer
  step?: TraceStep
  /** The layer the open step is about. */
  here?: Exclude<LayerId, 'watch'>
  selected?: LayerId
  /** Chooses a layer, and opens its step. */
  select: (id: LayerId) => void
  show: (place: Place) => void
  layers: Set<string>
}

/** One call through a connection, and where the reader is in it. */
export function useCall(p: Plan, c: CallSettings): Call {
  const trace = callTrace(p, c)
  const player = useTracePlayer(`${p.from.id} ${p.to.id} ${JSON.stringify(p.options)} ${c.style}${c.buffer}`, trace.steps.length)
  const { at, open } = player
  const [selected, setSelected] = useState<LayerId>()
  // A new fault takes a reader who is in the steps straight to where it shows; a repair keeps their place.
  const [fault, setFault] = useState(c.fault)
  if (fault !== c.fault) {
    setFault(c.fault)
    const bad = trace.steps.findIndex((s) => s.tone === 'bad' || s.tone === 'warn')
    if (at !== null) open(bad >= 0 ? bad : Math.max(0, stepFor(trace, fault as Place)))
  }
  const step = at === null ? undefined : trace.steps[at]
  const layers = new Set<string>(pathOf(p).map((l) => l.id))
  const here = step?.at && layers.has(step.at) ? (step.at as Exclude<LayerId, 'watch'>) : undefined
  // The chosen layer moves along with the call.
  if (here && here !== selected && stepFor(trace, (selected ?? 'from') as Place) !== at) setSelected(here)
  const show = (place: Place) => {
    const i = stepFor(trace, place)
    if (i >= 0) open(i)
  }
  return {
    trace,
    player,
    step,
    here,
    selected,
    layers,
    show,
    select: (id) => {
      setSelected(id)
      show(id)
    },
  }
}
