import { Fragment, use, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Ban, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, CircleX, Coins, ExternalLink, Lightbulb, Minus, Pause, Play, Plus, RotateCcw, Search, ShieldCheck, TriangleAlert, Wrench, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import lessons from 'virtual:path'
import { CodeText } from '../../components/CodeText'
import { useFlowSpeed } from '../../lib/flowSpeed'
import { useSessionState } from '../../lib/storage/session'
import { ActiveMark } from '../../motion/Motion'
import { hrefOf } from '../course'
import { GuideContext, pageTop, pressed, useReducedMotion } from '../guide/guide'
import { Placeholder } from '../guide/Placeholder'
import type { Basics, Beat, Depth, ExampleStep } from './types'
import './depth.css'

export interface DepthViewProps {
  depth: Depth | undefined
  /** Still on its way. */
  loading?: boolean
  /** The diagram of the lesson, as one of the tabs. */
  picture?: ReactNode
  /** The Next button in here is the main button of the page. Without it, something outside leads. */
  leads?: boolean
  /** What is on show, so that the lesson around it knows which of its own buttons are of use. */
  onView?: (view: DepthShown) => void
}

export interface DepthShown {
  /** There is more of the idea to read after this. */
  more: boolean
  /** Something on show plays, so it can be paused and played again. */
  plays: boolean
}

type TabId = 'idea' | 'inside' | 'numbers' | 'breaks' | 'choose' | 'deeper'
const TAB_NAMES: Record<TabId, string> = { idea: 'The idea', inside: 'How it works', numbers: 'Numbers', breaks: 'When it breaks', choose: 'Choose well', deeper: 'Go deeper' }
/** What a tab is good for, said once at its top. The idea speaks for itself. */
const TAB_LEADS: Partial<Record<TabId, string>> = {
  inside: 'What happens, one step after the other.',
  numbers: 'Sizes and limits worth knowing.',
  breaks: 'Find what you see. Then read why it happens, and how to fix it.',
  choose: 'What each choice gives you, and what it costs.',
  deeper: 'Answer in your head first. Then open the row to check.',
}
/** Worth knowing at work, and not needed to go on with the lesson. */
const EXTRA: TabId[] = ['numbers', 'breaks', 'choose', 'deeper']

/** The step of a list or of a set of tabs that an arrow key goes to, or nothing for another key. */
function stepTo(key: string, at: number, count: number): number | undefined {
  if (key === 'ArrowRight' || key === 'ArrowDown') return (at + 1) % count
  if (key === 'ArrowLeft' || key === 'ArrowUp') return (at + count - 1) % count
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  return undefined
}

/** Time to read a step, and to watch what it shows arrive, before the next one comes. */
const dwell = (b: ExampleStep) => Math.min(9000, Math.max(3200, 1800 + b.text.length * 30 + (b.pieces?.length ?? 0) * 150 + (b.bar ? 1500 : 0)))

const order = (i: number) => ({ '--i': i }) as CSSProperties

/** What was open in this lesson is remembered by its address, so one lesson does not change how the next one opens. */
const viewKey = (name: string) => `depth-${name}:${window.location.pathname}`

/**
 * Plays the steps once, as soon as they are on screen. It lives above the tabs,
 * so looking at another one does not start it over.
 */
function usePlay(beats: ExampleStep[], active: boolean) {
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

  // Pressing a button or a tab outside these steps stops them where they are. Play goes on from there.
  useEffect(() => {
    const lesson = stage?.closest('.gd-frame')
    if (!running || !lesson) return
    const onClick = (e: Event) => {
      const hit = pressed(e)
      if (hit && !stage?.contains(hit) && !hit.closest('.gd-tools, .gd-card')) setMode('stop')
    }
    lesson.addEventListener('click', onClick, true)
    return () => lesson.removeEventListener('click', onClick, true)
  }, [running, stage])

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

/** Every step at once, in full, so the reader sets the pace. */
function Steps({ beats }: { beats: Beat[] }) {
  return (
    <ol className="dv-steps">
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

function How({ beats, picture, drawn, onDrawn }: { beats: Beat[]; picture?: ReactNode; drawn: boolean; onDrawn: (on: boolean) => void }) {
  /** The diagram is set up when it is first asked for, and then stays, so it keeps what was done on it. */
  const [asked, setAsked] = useState(drawn)
  if (!beats.length) return picture
  return (
    <>
      {picture && (
        <div className="dv-views" role="group" aria-label="Show as">
          {['Steps', 'Picture'].map((name, i) => (
            <button
              key={name}
              type="button"
              className="mo-press"
              aria-pressed={drawn === !!i}
              onClick={() => {
                onDrawn(!!i)
                if (i) setAsked(true)
              }}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      {(!drawn || !picture) && <Steps beats={beats} />}
      {picture && asked && (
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
                  <Plus size={16} aria-hidden="true" />
                  <span>
                    <span>You get</span>
                    <CodeText text={t.gain} />
                  </span>
                </p>
                <p className="is-cost">
                  <Minus size={16} aria-hidden="true" />
                  <span>
                    <span>You give up</span>
                    <CodeText text={t.cost} />
                  </span>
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

/** Something to answer in your head first, and then open: a question, or a common mistake. */
function Ask({ myth = false, ask, answer }: { myth?: boolean; ask: string; answer: string }) {
  const Icon = myth ? CircleX : CircleHelp
  return (
    <details className={myth ? 'is-myth' : undefined}>
      <summary>
        <Icon size={18} aria-hidden="true" />
        <span>
          {myth && <span className="visually-hidden">Wrong: </span>}
          <CodeText text={ask} />
        </span>
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      <p className="mo-swap">
        <Check size={18} aria-hidden="true" />
        <span>
          {myth && <span className="visually-hidden">Right: </span>}
          <CodeText text={answer} />
        </span>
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
            <div className="dv-asks-head">
              <h3>Easy to get wrong</h3>
              <p>{depth.traps.length > 1 ? 'Each of these is wrong. Why?' : 'This is wrong. Why?'}</p>
            </div>
            <div className="dv-rows">
              {depth.traps.map((t) => (
                <Ask key={t.trap} myth ask={t.trap} answer={t.truth} />
              ))}
            </div>
          </section>
        )}
        {depth.senior.length > 0 && (
          <section>
            <div className="dv-asks-head">
              <h3>Think it through</h3>
            </div>
            <div className="dv-rows">
              {depth.senior.map((s) => (
                <Ask key={s.ask} ask={s.ask} answer={s.answer} />
              ))}
            </div>
          </section>
        )}
      </div>
      {depth.links.length > 0 && (
        <section className="dv-more">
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

/** What a step of the example shows: the thing in pieces, how something fills up, or names with their values. */
function Things({ of }: { of: ExampleStep }) {
  return (
    <>
      {!!of.pieces?.length && (
        <ul className="dv-pieces" aria-label="In pieces">
          {of.pieces.map((piece, k) => (
            <li key={k} style={order(Math.min(k, 20))}>
              <Piece of={piece} />
            </li>
          ))}
        </ul>
      )}
      {of.bar && <Fill of={of.bar} />}
      <Shows of={of.shows} />
    </>
  )
}

/** What earlier steps showed and this one does not show again, each name with its latest value. */
function before(steps: ExampleStep[], at: number): [string, string][] {
  const seen = new Map(steps.slice(0, at).flatMap((s) => s.shows ?? []))
  for (const [name] of steps[at].shows ?? []) seen.delete(name)
  return [...seen]
}

/** The worked example: the steps on one side, and on the other a stage that shows one of them, large. */
function Walk({ steps, player }: { steps: ExampleStep[]; player: Player }) {
  const { at } = player
  const count = steps.length

  // With less motion asked for, the whole case is there at once.
  if (player.reduced) {
    return (
      <ol className="dv-all">
        {steps.map((x, i) => (
          <li key={i}>
            <span className="dv-num" aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <h4>{x.title}</h4>
              <p>
                <CodeText text={x.text} />
              </p>
              <Things of={x} />
            </div>
          </li>
        ))}
      </ol>
    )
  }

  return (
    <div className="dv-watch" ref={player.ref}>
      <ol className="dv-track" aria-label="The example, step by step" onKeyDown={walk(player, count)}>
        {steps.map((x, i) => (
          <li key={i} className={i === at ? 'is-on' : i < at ? 'is-past' : undefined}>
            <button type="button" data-step="" aria-current={i === at ? 'step' : undefined} tabIndex={i === at ? 0 : -1} onClick={() => player.pick(i)}>
              <span className="dv-num">{i < at ? <Check size={15} strokeWidth={2.6} aria-hidden="true" /> : i + 1}</span>
              <span className="dv-track-name">{x.title}</span>
            </button>
          </li>
        ))}
      </ol>
      {/* All frames lie on each other, so the tallest one sets the height and nothing below jumps. */}
      <div className="dv-stage">
        {steps.map((x, i) => {
          const earlier = before(steps, i)
          return (
            <div key={i} className={`dv-frame${i === at ? ' is-on' : ''}`}>
              <div>
                <h4>{x.title}</h4>
                <p>
                  <CodeText text={x.text} />
                </p>
              </div>
              <div className="dv-things">
                <Things of={x} />
              </div>
              {earlier.length > 0 && (
                <div className="dv-earlier">
                  <span>From earlier steps</span>
                  <Shows of={earlier} />
                </div>
              )}
            </div>
          )
        })}
      </div>
      <Controls player={player} count={count} />
    </div>
  )
}

const SCENES = ['Meet it', 'Watch it', 'Get it right']
const LAST = SCENES.length - 1

/** The first sentence says what it is, so it stands large. A full stop inside a name, such as hello.py, does not end it. */
const headline = (text: string) => text.match(/^[\s\S]+?[.!?](?=\s+["`(A-Z])/)?.[0] ?? text

/** What it is, and something from daily life held against it, part for part. */
function Meet({ basics }: { basics: Basics }) {
  const first = (basics.first ?? []).flatMap((id) => lessons.filter((l) => l.id === id))
  const lead = headline(basics.plain)
  const rest = basics.plain.slice(lead.length).trim()
  return (
    <>
      <div className="dv-say">
        <p className={`dv-headline${lead.length > 130 ? ' is-long' : ''}`}>
          <CodeText text={lead} />
        </p>
        {rest && (
          <p className="dv-rest">
            <CodeText text={rest} />
          </p>
        )}
        {first.length > 0 && (
          <p className="dv-first">
            New to this? Read first:{' '}
            {first.map((l) => (
              <a key={l.id} href={hrefOf(l)}>
                {l.title}
              </a>
            ))}
          </p>
        )}
      </div>

      <section className="dv-mirror">
        <h3>Think of it like this</h3>
        <p>
          <CodeText text={basics.like.picture} />
        </p>
        <ul className="dv-pairs" style={{ '--dv-n': basics.like.maps.length } as CSSProperties}>
          <li className="dv-lanes" aria-hidden="true">
            <span>In daily life</span>
            <span />
            <span>Here</span>
          </li>
          {basics.like.maps.map(([there, here], i) => (
            <li key={there} style={order(i)}>
              <span className="dv-there" style={order(i)}>
                <CodeText text={there} />
              </span>
              <span className="dv-wire" style={order(i)}>
                <span className="visually-hidden">stands for</span>
              </span>
              <span className="dv-here" style={order(i)}>
                <CodeText text={here} />
              </span>
            </li>
          ))}
        </ul>
        <p className="dv-stops">
          <strong>Where the comparison stops: </strong>
          <CodeText text={basics.like.stops} />
        </p>
      </section>
    </>
  )
}

/** What people get wrong, each beside what is true, and the one line to keep. */
function Right({ basics }: { basics: Basics }) {
  return (
    <>
      <section>
        <h3>What people get wrong</h3>
        <ul className="dv-myths mo-list">
          {basics.myths.map((m, i) => (
            <li key={m.myth} style={order(i)}>
              <div className="is-myth">
                <X size={18} strokeWidth={2.4} aria-hidden="true" />
                <p>
                  <span>People think</span>
                  <CodeText text={m.myth} />
                </p>
              </div>
              <div className="is-truth">
                <Check size={18} strokeWidth={2.4} aria-hidden="true" />
                <p>
                  <span>In fact</span>
                  <CodeText text={m.truth} />
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <div className="dv-remember">
        <Lightbulb size={24} aria-hidden="true" />
        <p>
          <span>Remember</span>
          <CodeText text={basics.remember} />
        </p>
      </div>
    </>
  )
}

interface IdeaProps {
  basics: Basics
  player: Player
  scene: number
  onScene: (i: number) => void
  leads: boolean
  /** The tab after this one, where the last screen leads. */
  onward: ReactNode
}

/** The mental model, for a reader who has never met the topic. One short screen at a time, and only the reader turns them. */
function Idea({ basics, player, scene, onScene, leads, onward }: IdeaProps) {
  const last = scene === LAST
  return (
    <>
      <div key={scene} className="dv-scene mo-enter">
        {scene === 0 && <Meet basics={basics} />}
        {scene === 1 && (
          <section>
            <h3 className="dv-case">
              <span className="dv-tag">Example</span>
              <CodeText text={basics.example.title} />
            </h3>
            <Walk steps={basics.example.steps} player={player} />
          </section>
        )}
        {last && <Right basics={basics} />}
      </div>

      <div className="dv-turn">
        {scene > 0 && (
          <button type="button" className="button button-outline dv-turn-back" onClick={() => onScene(scene - 1)}>
            <ArrowLeft aria-hidden="true" />
            Back
          </button>
        )}
        <ol aria-label="Parts of the idea">
          {SCENES.map((name, i) => (
            <li key={name} className={i === scene ? 'is-on' : i < scene ? 'is-past' : undefined}>
              <button type="button" aria-current={i === scene ? 'step' : undefined} onClick={() => onScene(i)}>
                <i aria-hidden="true" />
                <span>{name}</span>
              </button>
            </li>
          ))}
        </ol>
        <p className="visually-hidden" role="status">
          Part {scene + 1} of {SCENES.length}: {SCENES[scene]}
        </p>
        {last ? (
          onward
        ) : (
          <button type="button" className={`dv-turn-next button ${leads ? 'button-accent' : 'button-outline'}`} onClick={() => onScene(scene + 1)}>
            Next: {SCENES[scene + 1]}
            <ArrowRight aria-hidden="true" />
          </button>
        )}
      </div>
    </>
  )
}

function Tabs({ depth, picture, leads = false, onView }: DepthViewProps & { depth: Depth }) {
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
  const [kept, setScene] = useSessionState(viewKey('scene'), 0)
  const scene = Math.max(0, Math.min(kept, LAST))
  const [drawn, setDrawn] = useSessionState(viewKey('picture'), false)
  const example = usePlay(depth.basics?.example.steps ?? [], now === 'idea' && scene === 1)
  const more = now === 'idea' && scene < LAST
  const plays = (now === 'idea' && scene === 1) || (now === 'inside' && !!picture && (drawn || !depth.inside.length))
  // Before the page is painted, so its buttons never change under the reader's eyes.
  useLayoutEffect(() => onView?.({ more, plays }), [more, plays, onView])
  const box = useRef<HTMLElement>(null)
  /** A new screen starts at its top, which may have scrolled away under the site header. */
  const fromTop = (change: () => void) => {
    change()
    const top = (box.current?.getBoundingClientRect().top ?? 0) - pageTop()
    if (top < 0) window.scrollBy({ top, behavior: 'instant' })
  }
  if (!now) return null

  const next = tabs[tabs.indexOf(now) + 1]
  const lead = TAB_LEADS[now]
  /** No tab is a dead end. It stands back, because the lesson can go on without it. */
  const onward = next && (
    <button
      type="button"
      className="dv-turn-next button button-outline"
      onClick={() => {
        fromTop(() => setChosen(next))
        // The button is gone with its tab, so the keyboard goes on from the new one.
        document.getElementById(`${uid}-${next}`)?.focus({ preventScroll: true })
      }}
    >
      Next: {TAB_NAMES[next]}
      <ArrowRight aria-hidden="true" />
    </button>
  )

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
    <section ref={box} className="dv bn-panel" aria-label="In depth">
      <div className="sim-tabs dv-tabs" role="tablist" aria-label="In depth" onKeyDown={onKeyDown}>
        {tabs.map((t, i) => (
          <Fragment key={t}>
            {i > 0 && EXTRA.includes(t) && !EXTRA.includes(tabs[i - 1]) && (
              <span className="dv-later" role="presentation">
                For later:
              </span>
            )}
            <button type="button" role="tab" id={`${uid}-${t}`} aria-selected={t === now} aria-controls={t === now ? `${uid}-panel` : undefined} tabIndex={t === now ? 0 : -1} className="sim-tab" onClick={() => setChosen(t)}>
              {TAB_NAMES[t]}
              <ActiveMark on={t === now} group={`${uid}-mark`} className="tab-mark" />
            </button>
          </Fragment>
        ))}
      </div>
      {/* This panel stays in the page, so that the diagram is not set up again after a look elsewhere. */}
      {has.inside && (
        <div className="dv-body mo-swap" role="tabpanel" id={now === 'inside' ? `${uid}-panel` : undefined} aria-labelledby={`${uid}-inside`} hidden={now !== 'inside'}>
          {lead && !!depth.inside.length && <p className="dv-lead">{lead}</p>}
          <How beats={depth.inside} picture={picture} drawn={drawn} onDrawn={setDrawn} />
          {onward && <div className="dv-turn">{onward}</div>}
        </div>
      )}
      {now !== 'inside' && (
        <div key={now} className={`dv-body mo-swap${now === 'idea' ? ' dv-idea' : ''}`} role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-${now}`} tabIndex={0}>
          {now === 'idea' && depth.basics && (
            <Idea basics={depth.basics} player={example} scene={scene} onScene={(i) => fromTop(() => setScene(i))} leads={leads} onward={onward} />
          )}
          {lead && <p className="dv-lead">{lead}</p>}
          {now === 'numbers' && <Numbers of={depth.numbers} />}
          {now === 'breaks' && <Breaks of={depth.failures} />}
          {now === 'choose' && <Choose depth={depth} />}
          {now === 'deeper' && <Deeper depth={depth} />}
          {now !== 'idea' && onward && <div className="dv-turn">{onward}</div>}
        </div>
      )}
    </section>
  )
}

/** What a professional knows about the lesson's subject, in a few tabs. It fits the width it is given, not the window. */
export function DepthView({ depth, loading, picture, leads, onView }: DepthViewProps) {
  if (loading) {
    return (
      <section className="dv bn-panel" aria-label="In depth">
        <Placeholder state="loading" shape="rows" title="Loading the details" />
      </section>
    )
  }
  // A lesson without depth keeps its diagram as it was.
  if (!depth) return picture ?? null
  return <Tabs depth={depth} picture={picture} leads={leads} onView={onView} />
}
