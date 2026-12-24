import { use, useEffect, useId, useState } from 'react'
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react'
import { ArrowRight, Ban, ChevronLeft, ChevronRight, Coins, ExternalLink, Lightbulb, Pause, Play, RotateCcw, Search, ShieldCheck, TriangleAlert, Wrench } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import lessons from 'virtual:path'
import { CodeText } from '../../components/CodeText'
import { useFlowSpeed } from '../../lib/flowSpeed'
import { useSessionState } from '../../lib/storage/session'
import { ActiveMark } from '../../motion/Motion'
import { hrefOf } from '../course'
import { GuideContext, useReducedMotion } from '../guide/guide'
import { Placeholder } from '../guide/Placeholder'
import type { Basics, Beat, Depth, ExampleStep } from './types'
import './depth.css'

export interface DepthViewProps {
  depth: Depth | undefined
  /** Still on its way. */
  loading?: boolean
  /** The diagram of the lesson, as one of the tabs. */
  picture?: ReactNode
}

type TabId = 'idea' | 'inside' | 'numbers' | 'breaks' | 'choose' | 'deeper'
const TAB_NAMES: Record<TabId, string> = { idea: 'The idea', inside: 'How it works', numbers: 'Numbers', breaks: 'When it breaks', choose: 'Choose well', deeper: 'Go deeper' }

/** The step of a list or of a set of tabs that an arrow key goes to, or nothing for another key. */
function stepTo(key: string, at: number, count: number): number | undefined {
  if (key === 'ArrowRight' || key === 'ArrowDown') return (at + 1) % count
  if (key === 'ArrowLeft' || key === 'ArrowUp') return (at + count - 1) % count
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  return undefined
}

/** A beat, or a step of the worked example. */
type Step = Beat | ExampleStep

/** Time to read a step, and to watch what it shows arrive, before the next one comes. */
const dwell = (b: Step) => Math.min(9000, Math.max(3200, 1800 + b.text.length * 30 + ('pieces' in b ? (b.pieces?.length ?? 0) * 150 : 0) + ('bar' in b && b.bar ? 1500 : 0)))

const order = (i: number) => ({ '--i': i }) as CSSProperties

/** What was open in this lesson is remembered by its address, so one lesson does not change how the next one opens. */
const viewKey = (name: string) => `depth-${name}:${window.location.pathname}`

/**
 * Plays the steps once, as soon as they are on screen. It lives above the tabs,
 * so looking at another one does not start it over.
 */
function usePlay(beats: Step[], active: boolean) {
  const guide = use(GuideContext)
  const usual = guide?.usual ?? 1
  const [speed] = useFlowSpeed(usual)
  const reduced = useReducedMotion()
  const [stage, setStage] = useState<HTMLElement | null>(null)
  const [seen, setSeen] = useState(false)
  const [step, setStep] = useState(0)
  /** `auto` is the first showing, which also waits while the lesson is paused. `play` was asked for here. */
  const [mode, setMode] = useState<'auto' | 'play' | 'stop'>('auto')
  /** What a screen reader is told, only for a beat the reader picked: playing by itself must not talk. */
  const [said, setSaid] = useState('')

  const count = beats.length
  const at = Math.max(0, Math.min(step, count - 1))
  const running = !reduced && active && seen && count > 1 && (mode === 'play' || (mode === 'auto' && !guide?.paused))
  // Reading takes as long on every bench, so only a speed the reader chose changes it.
  const ms = count ? (dwell(beats[at]) / speed) * usual : 0

  useEffect(() => {
    if (!stage) return
    // A long walk on a phone may never be a third on screen, so a good stretch of it counts too.
    const watch = new IntersectionObserver(([e]) => setSeen(e.isIntersecting && (e.intersectionRatio >= 0.35 || e.intersectionRect.height >= 260)), { threshold: [0, 0.1, 0.2, 0.35] })
    watch.observe(stage)
    return () => watch.disconnect()
  }, [stage])

  useEffect(() => {
    if (!running) return
    const timer = window.setTimeout(() => (at < count - 1 ? setStep(at + 1) : setMode('stop')), ms)
    return () => window.clearTimeout(timer)
  }, [running, at, count, ms])

  const replay = () => {
    setSaid('')
    setStep(0)
    setMode('play')
  }

  // The Replay button of the guide starts this over as well.
  const asked = guide?.replay ?? 0
  const [answered, setAnswered] = useState(asked)
  if (asked !== answered) {
    setAnswered(asked)
    setSaid('')
    setStep(0)
    setMode('play')
  }

  return {
    at,
    ms,
    running,
    reduced,
    said,
    ref: setStage,
    replay,
    pick: (i: number) => {
      setMode('stop')
      setStep(i)
      setSaid(`Step ${i + 1} of ${count}: ${beats[i].title}. ${beats[i].text}`)
    },
    toggle: () => {
      if (running) setMode('stop')
      else if (at >= count - 1) replay()
      else setMode('play')
    },
  }
}

function Shows({ of }: { of: Beat['shows'] }) {
  if (!of?.length) return null
  return (
    <dl className="dv-shows" aria-label="What you can see at this point">
      {/* Two headers can both be called "Header", so the key is the whole pair. */}
      {of.map(([key, value]) => (
        <div key={`${key} ${value}`}>
          <dt>{key}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

type Player = ReturnType<typeof usePlay>

/** Arrow keys, Home and End walk through the buttons of a numbered list. */
const walk = (player: Player, count: number) => (e: KeyboardEvent<HTMLOListElement>) => {
  const to = stepTo(e.key, player.at, count)
  if (to === undefined) return
  e.preventDefault()
  player.pick(to)
  e.currentTarget.querySelectorAll<HTMLButtonElement>('button[data-step]')[to]?.focus()
}

function Controls({ player, count }: { player: Player; count: number }) {
  const { at, running } = player
  return (
    <>
      <p className="visually-hidden" aria-live="polite">
        {player.said}
      </p>
      {count > 1 && (
        <div className="dv-controls">
          <span>
            Step {at + 1} of {count}
          </span>
          <button type="button" className="mo-press" aria-label="Previous step" disabled={at === 0} onClick={() => player.pick(at - 1)}>
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <button type="button" className="mo-press" aria-label="Next step" disabled={at === count - 1} onClick={() => player.pick(at + 1)}>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
          <button type="button" className="dv-play mo-press" onClick={player.toggle}>
            {running ? <Pause size={14} aria-hidden="true" /> : at === count - 1 ? <RotateCcw size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
            {running ? 'Pause' : at === count - 1 ? 'Replay' : 'Play'}
          </button>
        </div>
      )}
    </>
  )
}

function Steps({ beats, player }: { beats: Beat[]; player: Player }) {
  const { at, running } = player
  const count = beats.length

  // With less motion asked for, nothing has to be waited for or clicked.
  if (player.reduced) {
    return (
      <ol className="dv-all">
        {beats.map((b, i) => (
          <li key={i}>
            <span className="dv-num" aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <h4>{b.title}</h4>
              <p>
                <CodeText text={b.text} />
              </p>
              <Shows of={b.shows} />
            </div>
          </li>
        ))}
      </ol>
    )
  }

  return (
    <div className="dv-steps" ref={player.ref}>
      <div className="dv-line" style={{ '--dv-n': count, '--dv-at': at, '--dv-done': at / Math.max(1, count - 1), '--dv-dwell': `${player.ms}ms` } as CSSProperties}>
        <span className="dv-rail" aria-hidden="true">
          <i />
        </span>
        {/* Fills towards the next beat while it waits, so the reader sees that more is coming. */}
        {running && at < count - 1 && <span key={at} className="dv-next" aria-hidden="true" />}
        <span className="dv-marker" aria-hidden="true">
          <i />
        </span>
        <ol aria-label="Steps, in order" onKeyDown={walk(player, count)}>
          {beats.map((b, i) => (
            <li key={i}>
              <button type="button" data-step="" className={i === at ? 'is-on' : i < at ? 'is-past' : undefined} aria-current={i === at ? 'step' : undefined} tabIndex={i === at ? 0 : -1} onClick={() => player.pick(i)}>
                <span className="dv-num">{i + 1}</span>
                <span className="dv-name">{b.title}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>

      {/* All cards lie on each other, so the tallest one sets the height and nothing below jumps. */}
      <div className="dv-cards" style={{ '--dv-n': count } as CSSProperties}>
        {beats.map((b, i) => (
          <div key={i} className={`dv-card${i === at ? ' is-on mo-swap' : ''}${b.shows?.length ? ' has-shows' : ''}`}>
            <div>
              <h4>{b.title}</h4>
              <p>
                <CodeText text={b.text} />
              </p>
            </div>
            <Shows of={b.shows} />
          </div>
        ))}
      </div>
      <Controls player={player} count={count} />
    </div>
  )
}

function How({ beats, player, picture }: { beats: Beat[]; player: Player; picture?: ReactNode }) {
  const [drawn, setDrawn] = useSessionState(viewKey('picture'), false)
  /** The diagram is set up when it is first asked for, and then stays, so it keeps what was done on it. */
  const [asked, setAsked] = useState(drawn)
  if (!picture) return <Steps beats={beats} player={player} />
  if (!beats.length) return picture
  return (
    <>
      <div className="dv-views" role="group" aria-label="Show as">
        {['Steps', 'Picture'].map((name, i) => (
          <button
            key={name}
            type="button"
            className="mo-press"
            aria-pressed={drawn === !!i}
            onClick={() => {
              setDrawn(!!i)
              if (i) setAsked(true)
            }}
          >
            {name}
          </button>
        ))}
      </div>
      {!drawn && <Steps beats={beats} player={player} />}
      {asked && (
        <div className="dv-picture" hidden={!drawn}>
          {picture}
        </div>
      )}
    </>
  )
}

function Numbers({ of }: { of: Depth['numbers'] }) {
  return (
    <ul className="dv-tiles mo-list">
      {of.map((n, i) => (
        <li key={n.label} style={order(i)}>
          <span className="dv-label">{n.label}</span>
          <strong>{n.value}</strong>
          {n.note && (
            <p>
              <CodeText text={n.note} />
            </p>
          )}
          {n.basis === 'documented' && n.link ? (
            <a className="dv-tag is-good" href={n.link.url} target="_blank" rel="noreferrer" title={n.link.label}>
              Documented
              <ExternalLink size={12} aria-hidden="true" />
              <span className="visually-hidden">: {n.link.label}</span>
            </a>
          ) : (
            <span className="dv-tag">{n.basis === 'documented' ? 'Documented' : 'Illustrative'}</span>
          )}
        </li>
      ))}
    </ul>
  )
}

const FAILURE: [key: 'sign' | 'cause' | 'fix', name: string, icon: LucideIcon][] = [
  ['sign', 'What you see', TriangleAlert],
  ['cause', 'Cause', Search],
  ['fix', 'Fix', Wrench],
]

function Breaks({ of }: { of: Depth['failures'] }) {
  return (
    <ul className="dv-breaks mo-list">
      {of.map((f, i) => (
        <li key={i} style={order(i)}>
          <dl>
            {FAILURE.map(([key, name, Icon]) => (
              <div key={key} className={`is-${key}`}>
                <dt>
                  <Icon size={14} aria-hidden="true" />
                  {name}
                </dt>
                <dd>
                  <CodeText text={f[key]} />
                </dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
  )
}

function Choose({ depth }: { depth: Depth }) {
  const lists: [name: string, icon: LucideIcon, items: string[]][] = [
    ['Not the right choice for', Ban, depth.notFor],
    ['Security', ShieldCheck, depth.security],
    ['Cost', Coins, depth.cost],
  ]
  return (
    <>
      {depth.tradeoffs.length > 0 && (
        <section>
          <h3>Trade-offs</h3>
          <ul className="dv-trades mo-list">
            {depth.tradeoffs.map((t, i) => (
              <li key={i} style={order(i)}>
                <h4>
                  <CodeText text={t.choice} />
                </h4>
                <p>
                  <span className="dv-tag is-good">You get</span>
                  <CodeText text={t.gain} />
                </p>
                <p>
                  <span className="dv-tag is-bad">You give up</span>
                  <CodeText text={t.cost} />
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="dv-lists">
        {lists.map(
          ([name, Icon, items]) =>
            items.length > 0 && (
              <section key={name}>
                <h3>
                  <Icon size={15} aria-hidden="true" />
                  {name}
                </h3>
                <ul>
                  {items.map((x) => (
                    <li key={x}>
                      <CodeText text={x} />
                    </li>
                  ))}
                </ul>
              </section>
            ),
        )}
      </div>
    </>
  )
}

/** A question to answer in your head first, and then open. */
function Ask({ tag, ask, lead, answer }: { tag?: string; ask: string; lead?: string; answer: string }) {
  return (
    <details>
      <summary>
        <ChevronRight size={16} aria-hidden="true" />
        <span>
          {tag && <span className="dv-tag is-bad">{tag}</span>}
          <CodeText text={ask} />
        </span>
      </summary>
      <p className="mo-swap">
        {lead && <strong>{lead} </strong>}
        <CodeText text={answer} />
      </p>
    </details>
  )
}

function Deeper({ depth }: { depth: Depth }) {
  return (
    <>
      <div className="dv-asks">
        {depth.traps.length > 0 && (
          <section>
            <h3>Easy to get wrong</h3>
            <p className="dv-hint">Decide what is wrong with it, then open it.</p>
            {depth.traps.map((t) => (
              <Ask key={t.trap} tag="Check" ask={t.trap} lead="What is true:" answer={t.truth} />
            ))}
          </section>
        )}
        {depth.senior.length > 0 && (
          <section>
            <h3>Think it through</h3>
            <p className="dv-hint">Say your answer first, then open it.</p>
            {depth.senior.map((s) => (
              <Ask key={s.ask} ask={s.ask} answer={s.answer} />
            ))}
          </section>
        )}
      </div>
      {depth.links.length > 0 && (
        <section>
          <h3>Read more</h3>
          <ul className="dv-links">
            {depth.links.map((l) => (
              <li key={l.url}>
                <a className="mo-press" href={l.url} target="_blank" rel="noreferrer">
                  {l.label}
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

/** A piece that is only space would be an empty chip, so it gets a mark that can be seen. */
function Piece({ of }: { of: string }) {
  if (of.trim()) return <>{of}</>
  return (
    <>
      <span aria-hidden="true">{of.includes('\n') ? '↵' : '␣'}</span>
      <span className="visually-hidden">{of.includes('\n') ? 'line break' : 'space'}</span>
    </>
  )
}

/** Something filling up, part after part, with what is left over. */
function Fill({ of }: { of: NonNullable<ExampleStep['bar']> }) {
  const used = of.parts.reduce((n, p) => n + p.value, 0)
  const amount = (n: number) => `${n.toLocaleString('en')} ${of.unit}`
  const share = (n: number) => `${(Math.min(1, n / Math.max(used, of.total, 1)) * 100).toFixed(2)}%`
  return (
    <div className="dv-bar">
      {/* The legend below says the same in words. */}
      <div aria-hidden="true">
        {of.parts.map((p, i) => (
          <i key={p.label} data-tone={i % 6} style={{ ...order(i), width: share(p.value) }} />
        ))}
      </div>
      <ul>
        {of.parts.map((p, i) => (
          <li key={p.label} style={order(i)}>
            <i data-tone={i % 6} aria-hidden="true" />
            {p.label}
            <span>{amount(p.value)}</span>
          </li>
        ))}
        {of.total > used && (
          <li style={order(of.parts.length)}>
            <i data-tone="free" aria-hidden="true" />
            Free
            <span>{amount(of.total - used)}</span>
          </li>
        )}
      </ul>
      <p>
        {amount(used)} of {amount(of.total)} used
      </p>
    </div>
  )
}

/** The worked example: one case, step under step, so that what came before stays in sight. */
function Walk({ steps, player }: { steps: ExampleStep[]; player: Player }) {
  const { reduced } = player
  const count = steps.length
  return (
    <div className="dv-walk" ref={player.ref}>
      <ol aria-label="The example, step by step" onKeyDown={reduced ? undefined : walk(player, count)}>
        {steps.map((x, i) => {
          // With less motion asked for, the whole case is there at once.
          const reached = reduced || i <= player.at
          const on = !reduced && i === player.at
          return (
            <li key={i} className={`${reached ? 'is-shown' : ''}${on ? ' is-on' : ''}`}>
              <h4>
                {reduced ? (
                  <span className="dv-walk-head">
                    <span className="dv-num" aria-hidden="true">
                      {i + 1}
                    </span>
                    {x.title}
                  </span>
                ) : (
                  <button type="button" data-step="" className="dv-walk-head" aria-current={on ? 'step' : undefined} tabIndex={on ? 0 : -1} onClick={() => player.pick(i)}>
                    <span className="dv-num">{i + 1}</span>
                    {x.title}
                  </button>
                )}
              </h4>
              {/* It keeps its room before it is reached, so nothing below jumps while it plays. */}
              <div className={`dv-walk-body${x.pieces?.length || x.bar || x.shows?.length ? ' has-thing' : ''}`}>
                <p>
                  <CodeText text={x.text} />
                </p>
                <div>
                  {!!x.pieces?.length && (
                    <ul className="dv-pieces" aria-label="In pieces">
                      {x.pieces.map((piece, k) => (
                        <li key={k} style={order(Math.min(k, 20))}>
                          <Piece of={piece} />
                        </li>
                      ))}
                    </ul>
                  )}
                  {x.bar && <Fill of={x.bar} />}
                  <Shows of={x.shows} />
                </div>
              </div>
            </li>
          )
        })}
      </ol>
      {!reduced && <Controls player={player} count={count} />}
    </div>
  )
}

/** The mental model, for a reader who has never met the topic: in words, as a comparison, and as one case followed through. */
function Idea({ basics, player }: { basics: Basics; player: Player }) {
  const first = (basics.first ?? []).flatMap((id) => lessons.filter((l) => l.id === id))
  return (
    <>
      {/* Side by side where there is room, so neither leaves half the panel empty. */}
      <div className="dv-intro">
        <div>
          <p className="dv-plain">
            <CodeText text={basics.plain} />
          </p>
          {first.length > 0 && (
            <section>
              <h3>Read first</h3>
              <ul className="dv-links">
                {first.map((l) => (
                  <li key={l.id}>
                    <a className="mo-press" href={hrefOf(l)}>
                      {l.title}
                      <ArrowRight size={13} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <section>
          <h3>Think of it like this</h3>
          <p>
            <CodeText text={basics.like.picture} />
          </p>
          <table className="dv-like">
            <thead>
              <tr>
                <th scope="col">In daily life</th>
                <th scope="col">Here</th>
              </tr>
            </thead>
            <tbody className="mo-list">
              {basics.like.maps.map(([there, here], i) => (
                <tr key={there} style={order(i)}>
                  <td>
                    <CodeText text={there} />
                  </td>
                  <td>
                    <ArrowRight size={14} aria-hidden="true" />
                    <span>
                      <CodeText text={here} />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="dv-stops">
            <strong>Where the comparison stops: </strong>
            <CodeText text={basics.like.stops} />
          </p>
        </section>
      </div>

      <section className="dv-example">
        <h3>
          <span className="dv-tag">Example</span>
          <CodeText text={basics.example.title} />
        </h3>
        <Walk steps={basics.example.steps} player={player} />
      </section>

      <section>
        <h3>What people get wrong</h3>
        <ul className="dv-myths">
          {basics.myths.map((m) => (
            <li key={m.myth}>
              <p>
                <span className="dv-tag is-bad">People think</span>
                <CodeText text={m.myth} />
              </p>
              <p>
                <span className="dv-tag is-good">In fact</span>
                <CodeText text={m.truth} />
              </p>
            </li>
          ))}
        </ul>
      </section>

      <div className="dv-remember">
        <Lightbulb size={20} aria-hidden="true" />
        <p>
          <span>Remember</span>
          <CodeText text={basics.remember} />
        </p>
      </div>
    </>
  )
}

function Tabs({ depth, picture }: { depth: Depth; picture?: ReactNode }) {
  const uid = useId()
  const has: Record<TabId, boolean> = {
    idea: !!depth.basics,
    inside: depth.inside.length > 0 || !!picture,
    numbers: depth.numbers.length > 0,
    breaks: depth.failures.length > 0,
    choose: depth.tradeoffs.length + depth.notFor.length + depth.security.length + depth.cost.length > 0,
    deeper: depth.traps.length + depth.senior.length + depth.links.length > 0,
  }
  const tabs = (Object.keys(TAB_NAMES) as TabId[]).filter((t) => has[t])
  // The beginner's view opens first. A lesson without one starts on the first tab it has.
  const [chosen, setChosen] = useSessionState<TabId>(viewKey('tab'), 'idea')
  const now = tabs.includes(chosen) ? chosen : tabs[0]
  const player = usePlay(depth.inside, now === 'inside')
  const example = usePlay(depth.basics?.example.steps ?? [], now === 'idea')
  if (!now) return null

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // Up and down still scroll the page.
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') return
    const to = stepTo(e.key, tabs.indexOf(now), tabs.length)
    if (to === undefined) return
    e.preventDefault()
    setChosen(tabs[to])
    e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[to]?.focus()
  }

  return (
    <section className="dv bn-panel" aria-label="In depth">
      <div className="sim-tabs dv-tabs" role="tablist" aria-label="In depth" onKeyDown={onKeyDown}>
        {tabs.map((t) => (
          <button key={t} type="button" role="tab" id={`${uid}-${t}`} aria-selected={t === now} aria-controls={t === now ? `${uid}-panel` : undefined} tabIndex={t === now ? 0 : -1} className="sim-tab" onClick={() => setChosen(t)}>
            {TAB_NAMES[t]}
            <ActiveMark on={t === now} group={`${uid}-mark`} className="tab-mark" />
          </button>
        ))}
      </div>
      {/* This panel stays in the page, so that the diagram is not set up again after a look elsewhere. */}
      {has.inside && (
        <div className="dv-body mo-swap" role="tabpanel" id={now === 'inside' ? `${uid}-panel` : undefined} aria-labelledby={`${uid}-inside`} hidden={now !== 'inside'}>
          <How beats={depth.inside} player={player} picture={picture} />
        </div>
      )}
      {now !== 'inside' && (
        <div key={now} className={`dv-body mo-swap${now === 'idea' ? ' dv-idea' : ''}`} role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-${now}`} tabIndex={0}>
          {now === 'idea' && depth.basics && <Idea basics={depth.basics} player={example} />}
          {now === 'numbers' && <Numbers of={depth.numbers} />}
          {now === 'breaks' && <Breaks of={depth.failures} />}
          {now === 'choose' && <Choose depth={depth} />}
          {now === 'deeper' && <Deeper depth={depth} />}
        </div>
      )}
    </section>
  )
}

/** What a professional knows about the lesson's subject, in a few tabs. It fits the width it is given, not the window. */
export function DepthView({ depth, loading, picture }: DepthViewProps) {
  if (loading) {
    return (
      <section className="dv bn-panel" aria-label="In depth">
        <Placeholder state="loading" shape="rows" title="Loading the details" />
      </section>
    )
  }
  // A lesson without depth keeps its diagram as it was.
  if (!depth) return picture ?? null
  return <Tabs depth={depth} picture={picture} />
}
