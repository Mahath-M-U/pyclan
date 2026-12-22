import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, CircleCheck, X } from 'lucide-react'
import { Reveal } from '../motion/Motion'
import type { BuildCase, Choice, ConnectCase, FaultCase } from './connectCases'
import { LayerMap } from './LayerMap'
import { LAYER_ICON } from './layers'
import { planFor } from './plan'
import type { LayerId } from './plan'
import { openConnection, session } from './session'

/** Choices with the reason under each one tried. The right one ends the question. */
function Choices({ ask, choices, tried, onTry }: { ask: string; choices: Choice[]; tried: number[]; onTry: (i: number) => void }) {
  const done = tried.some((i) => choices[i].right)
  return (
    <fieldset className="lc-choices">
      <legend>{ask}</legend>
      {choices.map((c, i) => {
        const seen = tried.includes(i)
        return (
          <button key={c.text} type="button" className="lc-choice" data-state={seen ? (c.right ? 'right' : 'wrong') : undefined} disabled={seen || done} onClick={() => onTry(i)}>
            <span className="lc-mark" aria-hidden="true">
              {seen ? c.right ? <Check size={15} /> : <X size={15} /> : null}
            </span>
            <span>
              {c.text}
              {seen && (
                <span className="lc-why" role="status">
                  <span className="visually-hidden">{c.right ? 'Right. ' : 'Not this one. '}</span>
                  {c.why}
                </span>
              )}
            </span>
          </button>
        )
      })}
    </fieldset>
  )
}

function Done({ c, misses, next }: { c: ConnectCase; misses: number; next?: { id: string; title: string } }) {
  return (
    <Reveal>
      <div className="case-solved">
        <p className="case-solved-title">
          <CircleCheck size={20} aria-hidden="true" />
          {misses === 0 ? 'Solved at the first try.' : `Solved, with ${misses} wrong ${misses === 1 ? 'turn' : 'turns'} on the way.`}
        </p>
        <p>{c.takeaway}</p>
        <div className="bp-actions">
          {next && (
            <a className="button button-accent" href={`/integration/challenges/${next.id}`}>
              Next: {next.title}
              <ArrowRight size={16} aria-hidden="true" />
            </a>
          )}
          <button type="button" className="button button-outline" onClick={() => openConnection(c.from, c.to, c.options)}>
            See every layer of this connection
          </button>
        </div>
      </div>
    </Reveal>
  )
}

/** Moves on to the title of a case that has just been opened. */
function useTitleFocus() {
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => title.current?.focus({ preventScroll: true }), [])
  return title
}

function Build({ c, next }: { c: BuildCase; next?: { id: string; title: string } }) {
  const p = planFor(c.from, c.to, c.options)!
  const title = useTitleFocus()
  const [tried, setTried] = useState<number[][]>(c.steps.map(() => []))
  const [selected, setSelected] = useState<LayerId>(c.steps[0].layer)
  const right = (i: number) => tried[i].some((x) => c.steps[i].choices[x].right)
  const at = c.steps.findIndex((_, i) => !right(i))
  const done = at === -1
  const misses = tried.flat().length - c.steps.filter((_, i) => right(i)).length
  const hidden = c.steps.filter((_, i) => !right(i)).map((s) => s.layer)

  const answer = (i: number, x: number) => {
    const nextTried = tried.map((t, k) => (k === i ? [...t, x] : t))
    setTried(nextTried)
    if (!c.steps[i].choices[x].right) return
    const following = c.steps.findIndex((s, k) => !nextTried[k].some((y) => s.choices[y].right))
    if (following === -1) session.solved.add(c.id)
    else setSelected(c.steps[following].layer)
  }

  return (
    <div className="lc">
      <section className="lc-brief" aria-labelledby="lc-title">
        <p className="sim-inspect-cat">{c.group}</p>
        <h2 id="lc-title" ref={title} tabIndex={-1}>
          {c.title}
        </h2>
        <p>{c.brief}</p>
        <p className="lc-progress">
          Layer {Math.min(done ? c.steps.length : at + 1, c.steps.length)} of {c.steps.length}
          <progress max={c.steps.length} value={done ? c.steps.length : at} aria-label="Layers chosen" />
        </p>
        <ol className="lc-steps">
          {c.steps.map((s, i) => {
            const Icon = LAYER_ICON[s.layer]
            if (!done && i > at) return null
            return (
              <li key={s.layer} data-done={right(i) || undefined}>
                <p className="lc-step-name">
                  <Icon size={15} aria-hidden="true" />
                  {p.layers.find((l) => l.id === s.layer)!.role}
                </p>
                <Choices ask={s.ask} choices={s.choices} tried={tried[i]} onTry={(x) => answer(i, x)} />
              </li>
            )
          })}
        </ol>
        {done && <Done c={c} misses={misses} next={next} />}
      </section>
      <div className="lc-picture">
        <LayerMap p={p} selected={selected} onSelect={setSelected} hidden={hidden} still={!done} changed={done ? [] : c.steps.filter((_, i) => right(i)).map((s) => s.layer)} />
        <p className="sim-note">{done ? 'The connection is complete. Send a call through it.' : 'The picture fills in as you choose.'}</p>
      </div>
    </div>
  )
}

function Fault({ c, next }: { c: FaultCase; next?: { id: string; title: string } }) {
  const p = planFor(c.from, c.to, c.options)!
  const title = useTitleFocus()
  const [guesses, setGuesses] = useState<LayerId[]>([])
  const [tried, setTried] = useState<number[]>([])
  const found = guesses.includes(c.broken)
  const done = tried.some((i) => c.fix.choices[i].right)
  const last = guesses.at(-1)
  const misses = guesses.filter((g) => g !== c.broken).length + tried.filter((i) => !c.fix.choices[i].right).length
  const roleOf = (id: LayerId) => p.layers.find((l) => l.id === id)!

  return (
    <div className="lc">
      <section className="lc-brief" aria-labelledby="lc-title">
        <p className="sim-inspect-cat">{c.group}</p>
        <h2 id="lc-title" ref={title} tabIndex={-1}>
          {c.title}
        </h2>
        <p>{c.brief}</p>
        <h3 className="lc-sub">What you can see</h3>
        <dl className="lc-evidence">
          {c.evidence.map((e) => (
            <div key={e.label}>
              <dt>{e.label}</dt>
              <dd>
                <pre>{e.text}</pre>
              </dd>
            </div>
          ))}
        </dl>
        {found && (
          <Reveal>
            <Choices ask={c.fix.ask} choices={c.fix.choices} tried={tried} onTry={(i) => {
                if (c.fix.choices[i].right) session.solved.add(c.id)
                setTried([...tried, i])
              }} />
          </Reveal>
        )}
        {done && <Done c={c} misses={misses} next={next} />}
      </section>
      <div className="lc-picture">
        <p className="lc-ask">{found ? 'You found the layer.' : 'Which layer is at fault? Choose it in the picture.'}</p>
        <LayerMap
          p={p}
          selected={last}
          onSelect={(id) => {
            if (!found && !guesses.includes(id)) setGuesses([...guesses, id])
          }}
          still={!found}
          broken={done ? undefined : found && c.broken !== 'watch' ? c.broken : undefined}
          marks={Object.fromEntries(guesses.map((g) => [g, g === c.broken ? 'right' : 'wrong']))}
        />
        <div role="status" className="lc-verdict">
          {last && (
            <p key={guesses.length} data-right={last === c.broken || undefined}>
              {last === c.broken ? <Check size={16} aria-hidden="true" /> : <X size={16} aria-hidden="true" />}
              <span>
                <strong>{roleOf(last).role}.</strong> {last === c.broken ? 'Yes, this is the layer. Now choose the fix.' : (c.notIt[last] ?? 'Nothing in the evidence points here.')}
              </span>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export function LayerCase({ c, next }: { c: ConnectCase; next?: { id: string; title: string } }) {
  return c.group === 'Build it' ? <Build c={c} next={next} /> : <Fault c={c} next={next} />
}
