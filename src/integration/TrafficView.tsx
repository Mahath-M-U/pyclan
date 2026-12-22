import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { Reveal } from '../motion/Motion'
import type { Change } from './change'
import { endName } from './ends'
import { runFlow } from './engine'
import type { FlowResult, FlowSettings } from './engine'
import { FlowForm } from './FlowForm'
import { FlowFacts, FlowReview } from './FlowReview'
import { FlowScene } from './FlowScene'
import type { Plan } from './plan'
import { captionOf } from './scene'

type Guess = 'all' | 'some' | 'none'
const GUESSES: { id: Guess; label: string }[] = [
  { id: 'all', label: 'All of them are lost' },
  { id: 'some', label: 'Some are lost' },
  { id: 'none', label: 'None are lost' },
]
const truthOf = (r: FlowResult): Guess => (r.lost === 0 ? 'none' : r.lost < r.perHour ? 'some' : 'all')

/** Asks what an outage would do before showing it: a guess first makes the answer stick. */
function Predict({ s, guess, onGuess }: { s: FlowSettings; guess?: Guess; onGuess: (g: Guess) => void }) {
  const r = runFlow({ ...s, outage: true })
  const to = endName(s, 'to')
  if (s.outage && !guess) return null
  const truth = truthOf(r)
  return (
    <section className="predict" aria-label="Predict the outage">
      {!s.outage ? (
        <>
          <p className="predict-q">
            <strong>Predict first.</strong> {to} goes down for an hour. What happens to the {r.perHour.toLocaleString('en-US')} records sent in that hour?
          </p>
          <div className="predict-options">
            {GUESSES.map((g) => (
              <button key={g.id} type="button" className="button button-outline" onClick={() => onGuess(g.id)}>
                {g.label}
              </button>
            ))}
          </div>
        </>
      ) : (
        <Reveal>
          <p className={`predict-q ${guess === truth ? 'is-right' : 'is-wrong'}`} role="status">
            {guess === truth ? <Check size={18} aria-hidden="true" /> : <X size={18} aria-hidden="true" />}
            <span>
              <strong>{guess === truth ? 'Right.' : `Not this time: ${GUESSES.find((g) => g.id === truth)!.label.toLowerCase()}.`}</strong> {captionOf(s, r, 'down')} Watch it in the picture above.
            </span>
          </p>
        </Reveal>
      )}
    </section>
  )
}

const EDITABLE: (keyof FlowSettings)[] = ['network', 'auth', 'buffer', 'deadLetter', 'idempotent', 'outage']

interface TrafficViewProps {
  p: Plan
  s: FlowSettings
  r: FlowResult
  change?: Change
  onChange: (patch: Partial<FlowSettings>) => void
}

/** The same connection under a day of traffic: how fresh the data is, and what an hour without the target costs. */
export function TrafficView({ p, s, r, change, onChange }: TrafficViewProps) {
  const [guess, setGuess] = useState<Guess>()
  // The verdict was about the flow as it stood when the guess was made.
  const update = (patch: Partial<FlowSettings>) => {
    setGuess(undefined)
    onChange(patch)
  }
  return (
    <div className="flow-lab">
      <div className="flow-lab-scene">
        <FlowScene s={s} r={r} onChange={update} editable={EDITABLE.filter((k) => (k !== 'network' || !p.locked.network) && (k !== 'auth' || !p.locked.signIn))} />
        <Predict
          s={s}
          guess={guess}
          onGuess={(g) => {
            onChange({ outage: true })
            setGuess(g)
          }}
        />
      </div>
      <div className="sap-sim-controls flow-lab-form">
        <FlowForm s={s} onChange={update} only={['schedule', 'volume', 'buffer', 'retries', 'idempotent', 'deadLetter', 'outage']} />
      </div>
      <div className="flow-lab-review">
        <FlowFacts s={s} r={r} />
        <FlowReview r={r} change={change} onFix={(f) => update(f.patch)} />
      </div>
    </div>
  )
}
