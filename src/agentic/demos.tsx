import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Dices } from 'lucide-react'
import { cleanText } from '../lib/input'

/** Small things to try on a topic page. They run in the browser and call no model. */

interface SliderProps {
  label: string
  /** The value as people read it: "0.7" or "12 merges". */
  shown: string
  value: number
  min: number
  max: number
  step: number
  onChange: (v: number) => void
}

export function Slider({ label, shown, value, min, max, step, onChange }: SliderProps) {
  return (
    <label className="ag-slider">
      <span>
        {label} <output>{shown}</output>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} aria-valuetext={shown} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

/** What you set, and what it does: side by side where there is room. */
function Demo({ title, controls, children, note }: { title: string; controls: ReactNode; children: ReactNode; note: string }) {
  return (
    <section className="ag-demo" aria-label={title}>
      <div className="ag-demo-set">
        <h3 className="gcp-h2">{title}</h3>
        {controls}
        <p className="sim-note">{note}</p>
      </div>
      <div className="ag-demo-out">{children}</div>
    </section>
  )
}

const MOST_TEXT = 300
const MOST_MERGES = 60

/** Byte pair encoding on one text: the tokens after each merge, and the pair each merge joined. */
function learnMerges(text: string, merges: number): { tokens: string[]; joined: string[] } {
  let tokens = [...text]
  const joined: string[] = []
  while (joined.length < merges) {
    const counts = new Map<string, { pair: [string, string]; n: number }>()
    for (let i = 0; i < tokens.length - 1; i++) {
      const pair: [string, string] = [tokens[i], tokens[i + 1]]
      const key = JSON.stringify(pair)
      counts.set(key, { pair, n: (counts.get(key)?.n ?? 0) + 1 })
    }
    const best = [...counts.values()].reduce<{ pair: [string, string]; n: number } | undefined>((a, b) => (a && a.n >= b.n ? a : b), undefined)
    if (!best || best.n < 2) break
    const [a, b] = best.pair
    const next: string[] = []
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i] === a && tokens[i + 1] === b) {
        next.push(a + b)
        i++
      } else next.push(tokens[i])
    }
    tokens = next
    joined.push(a + b)
  }
  return { tokens, joined }
}

const dots = (s: string) => s.replace(/ /g, '·').replace(/\n/g, '↵')

function TokenDemo() {
  const [text, setText] = useState('The invoice was paid. The invoice was late. The invoicing team was invited.')
  const [merges, setMerges] = useState(12)
  const { tokens, joined } = useMemo(() => learnMerges(text, merges), [text, merges])
  const ids = useMemo(() => new Map([...new Set(tokens)].map((t, i) => [t, i + 1])), [tokens])
  const characters = [...text].length
  return (
    <Demo
      title="Build a tokeniser"
      note="This toy learns only from the text in the box. A real tokeniser learns its merges once, from a huge collection, so its tokens will differ."
      controls={
        <>
          <label className="sim-field">
            <span>Your text</span>
            <textarea rows={4} maxLength={MOST_TEXT} value={text} onChange={(e) => setText(cleanText(e.target.value, MOST_TEXT))} />
          </label>
          <Slider label="Pairs joined so far" shown={`${joined.length}${joined.length < merges ? ' (no pair repeats any more)' : ''}`} value={merges} min={0} max={MOST_MERGES} step={1} onChange={setMerges} />
        </>
      }
    >
      <p className="ag-counts">
        <strong>{characters}</strong> characters → <strong>{tokens.length}</strong> tokens, from a vocabulary of <strong>{ids.size}</strong>
      </p>
      <p className="ag-tokens" aria-label={`Tokens: ${tokens.join(' | ')}`}>
        {tokens.map((t, i) => (
          <span key={i} data-tone={i % 4} aria-hidden="true">
            {dots(t)}
            <small>{ids.get(t)}</small>
          </span>
        ))}
      </p>
      {joined.length > 0 && (
        <p className="ag-hint">
          Last pairs joined: {joined.slice(-6).map((j) => `“${dots(j)}”`).join(', ')}. A dot stands for a space.
        </p>
      )}
    </Demo>
  )
}

/** Made-up scores for the word after "The invoice was". */
const WORDS: [string, number][] = [
  ['paid', 3],
  ['sent', 2.2],
  ['late', 1.5],
  ['wrong', 0.6],
  ['lost', 0],
  ['blue', -1.5],
]

function SampleDemo() {
  const [temperature, setTemperature] = useState(1)
  const [topP, setTopP] = useState(1)
  const [drawn, setDrawn] = useState<string[]>([])

  const weights = WORDS.map(([, s]) => Math.exp(s / temperature))
  const total = weights.reduce((a, b) => a + b, 0)
  // The words are listed likeliest first, so top-p keeps a run from the start.
  const rows = WORDS.map(([word], i) => {
    const before = weights.slice(0, i).reduce((x, w) => x + w, 0) / total
    return { word, p: weights[i] / total, kept: before < topP - 1e-9 }
  })
  const keptTotal = rows.reduce((a, r) => a + (r.kept ? r.p : 0), 0)

  const draw = () => {
    const pick = () => {
      let left = Math.random() * keptTotal
      const live = rows.filter((r) => r.kept)
      return (live.find((r) => (left -= r.p) <= 0) ?? live[live.length - 1]).word
    }
    setDrawn(Array.from({ length: 12 }, pick))
  }
  const change = (set: (v: number) => void) => (v: number) => {
    set(v)
    setDrawn([])
  }

  return (
    <Demo
      title="Pick the next word"
      note="The scores are made up. A real model scores its whole vocabulary, often more than 100,000 tokens, at every step."
      controls={
        <>
          <p className="ag-body">
            “The invoice was <strong>…</strong>”
          </p>
          <div className="ag-sliders">
            <Slider label="Temperature" shown={temperature.toFixed(1)} value={temperature} min={0.2} max={2} step={0.1} onChange={change(setTemperature)} />
            <Slider label="Top-p" shown={topP.toFixed(2)} value={topP} min={0.1} max={1} step={0.05} onChange={change(setTopP)} />
          </div>
          <button type="button" className="button button-outline" onClick={draw}>
            <Dices aria-hidden="true" />
            Write it 12 times
          </button>
        </>
      }
    >
      <ul className="ag-bars">
        {rows.map((r) => (
          <li key={r.word} className={r.kept ? '' : 'is-cut'}>
            <span>{r.word}</span>
            <span className="ag-bar" aria-hidden="true">
              <span style={{ width: `${(r.kept ? r.p / keptTotal : r.p) * 100}%` }} />
            </span>
            <span className="ag-bar-value">{r.kept ? `${((r.p / keptTotal) * 100).toFixed(1)}%` : 'cut by top-p'}</span>
          </li>
        ))}
      </ul>
      <p className="ag-hint" aria-live="polite">
        {drawn.length > 0 && `The invoice was: ${drawn.join(', ')}.`}
      </p>
    </Demo>
  )
}

/** The thing to try on a topic's page; most topics have none. */
export function TopicDemo({ id }: { id: string }) {
  if (id === 'tokenizer') return <TokenDemo />
  if (id === 'next-token') return <SampleDemo />
  return null
}
