import { useState } from 'react'
import { Info } from 'lucide-react'
import { Slider } from './demos'
import { SourceLink } from './SourceLink'
import { SRC } from './sources'
import { clampNumber } from '../lib/input'

/** What the calculator needs to know about the traffic. Tokens are per model call. */
interface Usage {
  tasks: number
  steps: number
  input: number
  output: number
  largeIn: number
  largeOut: number
  smallIn: number
  smallOut: number
}

/** The large model's prices are those of Claude Opus 5.6 and the small one's those of Claude Haiku 5.5, on the page read on 22 Dec 2026. */
const START: Usage = { tasks: 5000, steps: 6, input: 8000, output: 500, largeIn: 4, largeOut: 20, smallIn: 0.1, smallOut: 0.5 }

const DAYS = 30
/** Cache reads and 5-minute writes as a share of the input price; the read share is the standard one, and some models charge less. */
const CACHE_READ = 0.1
const CACHE_WRITE = 1.25
/** How often the repeated start is found in the cache. */
const HIT_RATE = 0.9
const BATCH_DISCOUNT = 0.5

type LeverId = 'trim' | 'shorten' | 'cache' | 'small' | 'batch'
type Shares = Record<LeverId, number>

const LEVERS: { id: LeverId; name: string; unit: string; start: number; topic: string; topicName: string }[] = [
  { id: 'trim', name: 'Trim the context', unit: 'less input', start: 30, topic: 'context-engineering', topicName: 'Context engineering' },
  { id: 'shorten', name: 'Ask for shorter answers', unit: 'less output', start: 25, topic: 'structured-output', topicName: 'Structured output' },
  { id: 'cache', name: 'Cache the repeated start', unit: 'of input repeats', start: 60, topic: 'prompt-caching', topicName: 'Prompt caching' },
  { id: 'small', name: 'Send easy calls to a small model', unit: 'of calls', start: 40, topic: 'model-cascade', topicName: 'Model cascade' },
  { id: 'batch', name: 'Run patient work in batch', unit: 'of calls', start: 20, topic: 'cost', topicName: 'Cutting the cost' },
]

const NOTHING: Shares = { trim: 0, shorten: 0, cache: 0, small: 0, batch: 0 }

/** Dollars a month. Shares are percentages. */
function monthly(u: Usage, s: Shares): number {
  const calls = u.tasks * u.steps * DAYS
  const repeated = s.cache / 100
  const cacheFactor = 1 - repeated + repeated * (HIT_RATE * CACHE_READ + (1 - HIT_RATE) * CACHE_WRITE)
  const input = u.input * (1 - s.trim / 100) * cacheFactor
  const output = u.output * (1 - s.shorten / 100)
  const small = s.small / 100
  const perCall = (1 - small) * (input * u.largeIn + output * u.largeOut) + small * (input * u.smallIn + output * u.smallOut)
  return (calls * perCall * (1 - (s.batch / 100) * BATCH_DISCOUNT)) / 1_000_000
}

const dollars = (v: number) => `$${v.toLocaleString('en', { maximumFractionDigits: v < 100 ? 2 : 0 })}`

function NumberField({ label, value, step, onChange }: { label: string; value: number; step: number; onChange: (v: number) => void }) {
  return (
    <label className="sim-field">
      <span>{label}</span>
      <input type="number" min={0} step={step} value={value} onChange={(e) => onChange(clampNumber(Number(e.target.value), 0, 1e12) ?? 0)} />
    </label>
  )
}

/** What each way of saving does to a monthly model bill. The levers apply one after another, in the order shown. */
export function CostLab() {
  const [usage, setUsage] = useState<Usage>(START)
  const [on, setOn] = useState<LeverId[]>(LEVERS.map((l) => l.id))
  const [amount, setAmount] = useState<Shares>(() => ({ ...NOTHING, ...Object.fromEntries(LEVERS.map((l) => [l.id, l.start])) }))
  const set = (k: keyof Usage) => (v: number) => setUsage((u) => ({ ...u, [k]: v }))

  const today = monthly(usage, NOTHING)
  const active = LEVERS.filter((l) => on.includes(l.id))
  /** The bill with only the first few active levers applied. */
  const after = (count: number) => monthly(usage, { ...NOTHING, ...Object.fromEntries(active.slice(0, count).map((l) => [l.id, amount[l.id]])) })
  const rows = active.map((l, i) => ({ id: l.id, name: l.name, cost: after(i + 1), change: after(i + 1) - after(i) }))
  const last = after(active.length)
  const widest = Math.max(today, ...rows.map((r) => r.cost), 0.01)

  return (
    <div className="ag-chooser">
      <form className="ag-form" onSubmit={(e) => e.preventDefault()} aria-label="Your numbers">
        <fieldset className="ag-q">
          <legend>Your traffic</legend>
          <div className="ag-fields">
            <NumberField label="Tasks a day" value={usage.tasks} step={100} onChange={set('tasks')} />
            <NumberField label="Model calls per task" value={usage.steps} step={1} onChange={set('steps')} />
            <NumberField label="Input tokens per call" value={usage.input} step={500} onChange={set('input')} />
            <NumberField label="Output tokens per call" value={usage.output} step={50} onChange={set('output')} />
          </div>
        </fieldset>
        <fieldset className="ag-q">
          <legend>Prices in dollars per million tokens</legend>
          <div className="ag-fields">
            <NumberField label="Large model, input" value={usage.largeIn} step={0.1} onChange={set('largeIn')} />
            <NumberField label="Large model, output" value={usage.largeOut} step={0.5} onChange={set('largeOut')} />
            <NumberField label="Small model, input" value={usage.smallIn} step={0.05} onChange={set('smallIn')} />
            <NumberField label="Small model, output" value={usage.smallOut} step={0.05} onChange={set('smallOut')} />
          </div>
        </fieldset>
        <fieldset className="ag-q">
          <legend>Ways to save</legend>
          <div className="ag-levers">
            {LEVERS.map((l) => {
              const used = on.includes(l.id)
              return (
                <div key={l.id}>
                  <label className="ag-check">
                    <input type="checkbox" checked={used} onChange={() => setOn(used ? on.filter((x) => x !== l.id) : [...on, l.id])} />
                    {l.name}
                  </label>
                  {used && <Slider label="How much" shown={`${amount[l.id]}% ${l.unit}`} value={amount[l.id]} min={0} max={90} step={5} onChange={(v) => setAmount((a) => ({ ...a, [l.id]: v }))} />}
                </div>
              )
            })}
          </div>
        </fieldset>
        <button
          type="button"
          className="button button-outline"
          onClick={() => {
            setUsage(START)
            setOn(LEVERS.map((l) => l.id))
            setAmount({ ...NOTHING, ...Object.fromEntries(LEVERS.map((l) => [l.id, l.start])) })
          }}
        >
          Reset numbers
        </button>
      </form>

      <section className="ag-result" aria-label="Monthly cost">
        <h2 className="gcp-h2">Monthly model cost</h2>
        <p className="ag-total">
          <strong>{dollars(last)}</strong>
          <span>
            {last < today ? `${Math.round((1 - last / today) * 100)}% less than ${dollars(today)} today` : last > today ? `more than ${dollars(today)} today` : 'the same as today'}
          </span>
        </p>
        <ol className="ag-bars ag-cost">
          <li>
            <span>Today</span>
            <span className="ag-bar" aria-hidden="true">
              <span style={{ width: `${(today / widest) * 100}%` }} />
            </span>
            <span className="ag-bar-value">{dollars(today)}</span>
          </li>
          {rows.map((r) => (
            <li key={r.id}>
              <span>{r.name}</span>
              <span className="ag-bar" aria-hidden="true">
                <span style={{ width: `${(r.cost / widest) * 100}%` }} />
              </span>
              <span className="ag-bar-value">
                {dollars(r.cost)}
                <small>{r.change > 0 ? `+${dollars(r.change)}` : `−${dollars(-r.change)}`}</small>
              </span>
            </li>
          ))}
        </ol>
        <p className="ag-hint">Each bar is the cost after that step and all the steps above it. The small number is what the step itself changed.</p>

        <h3 className="ag-h3">Read about each one</h3>
        <ul className="sd-related">
          {LEVERS.map((l) => (
            <li key={l.id}>
              <a className="chip" href={`/agentic/learn/${l.topic}`}>
                {l.topicName}
              </a>
            </li>
          ))}
        </ul>

        <h3 className="ag-h3">What the sum assumes</h3>
        <ul className="ag-avoid">
          {[
            `A month has ${DAYS} days, and every call is the same size.`,
            `Cached text is found ${HIT_RATE * 100}% of the time. A read costs ${CACHE_READ * 100}% of the input price and a write ${CACHE_WRITE * 100}%.`,
            `Batch work costs ${BATCH_DISCOUNT * 100}% less.`,
            'Thinking tokens count as output, so include them.',
            'Tools, search, servers and people are not included.',
          ].map((x) => (
            <li key={x}>
              <Info aria-hidden="true" />
              <span>{x}</span>
            </li>
          ))}
        </ul>
        <p className="ag-note">The first prices are those of Claude Opus 5.6 and Claude Haiku 5.5 on the day below. Type in your provider’s prices, and run your own tests before you count on a saving.</p>
        <ul className="ag-sources">
          <SourceLink s={SRC.claudePricing} />
          <SourceLink s={SRC.claudeBatch} />
          <SourceLink s={SRC.claudeCaching} />
        </ul>
      </section>
    </div>
  )
}
