import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Boxes, ChartColumn, Check, Code2, Factory, Landmark, Play, Power, Route as RouteIcon, ShoppingCart, Truck, Users, Warehouse, Workflow, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { BenchProps } from '../guide/Lesson'
import { useCue, useGuide, usePlayer, useReplay } from '../guide/guide'
import { Changed } from '../../motion/Changed'
import { DiagramArrow } from '../../components/DiagramArrow'
import type { PathLesson, Task, WorkItem } from '../tasks/types'

type Modules = NonNullable<PathLesson['modules']>
type Work = Extract<Task, { kind: 'look' | 'dayrun' | 'route' | 'cutoff' }>
const KINDS: Task['kind'][] = ['look', 'dayrun', 'route', 'cutoff']
const isWork = (t: Task): t is Work => KINDS.includes(t.kind)

interface BoardProps {
  modules: Modules
  /** What each module has done so far. */
  done: string[][]
  /** The work the lesson sends to each module, to show what it is for before anything runs. */
  typical: string[][]
  here?: number
  /** What is on its way to the module that lights up. */
  moving?: string
  /** Goes up with every piece of work that is sent, so the way to its module is travelled again. */
  sent?: { to: number; n: number }
  off?: boolean
  onPick?: (i: number) => void
}

/** An icon for what a module does, read from its group. */
function iconOf(group: string, name: string): LucideIcon {
  const g = `${group} ${name}`.toLowerCase()
  if (/financ|pays|counts|accounting|ledger|controlling/.test(g)) return Landmark
  if (/sales|order management|customer|crm|service/.test(g)) return ShoppingCart
  if (/buy|procure|purchas|spend|supplier/.test(g)) return Truck
  if (/store|warehouse|stock|inventory/.test(g)) return Warehouse
  if (/make|manufactur|production|project/.test(g)) return Factory
  if (/move|supply chain|transport|logistic/.test(g)) return RouteIcon
  if (/employ|people|travel|hr|payroll/.test(g)) return Users
  if (/data|analytic|looks ahead|planning|report/.test(g)) return ChartColumn
  if (/platform|development|abap|infor os|copy|beside/.test(g)) return Code2
  if (/ai|process/.test(g)) return Workflow
  return Boxes
}

interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** Where a part stands inside the map. Offsets are used, so a part that is still sliding in measures the same. */
function boxIn(el: HTMLElement, map: HTMLElement): Box {
  let x = 0
  let y = 0
  for (let at: HTMLElement | null = el; at && at !== map; at = at.offsetParent as HTMLElement | null) {
    x += at.offsetLeft
    y += at.offsetTop
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight }
}

/** From the module on the left to one beside it: across, along the trunk, and in. */
function beside(a: Box, b: Box): string {
  const [ax, ay] = [a.x + a.w, a.y + a.h / 2]
  const [bx, by] = [b.x, b.y + b.h / 2]
  const trunk = (ax + bx) / 2
  if (Math.abs(by - ay) < 1) return `M${ax} ${ay}H${bx}`
  const r = Math.min(10, Math.abs(by - ay) / 2)
  const down = by > ay ? 1 : -1
  return `M${ax} ${ay}H${trunk - r}Q${trunk} ${ay} ${trunk} ${ay + down * r}V${by - down * r}Q${trunk} ${by} ${trunk + r} ${by}H${bx}`
}

/** On a narrow map the modules stand under the first one, joined by a trunk in the space left of them. */
function under(a: Box, b: Box): string {
  const [x, y, end] = [Math.max(a.x + 12, b.x - 20), a.y + a.h, b.y + b.h / 2]
  return `M${x} ${y}V${end - 10}Q${x} ${end} ${x + 10} ${end}H${b.x}`
}

/** From one step to the next one below it. */
const next = (a: Box, b: Box) => `M${a.x + a.w / 2} ${a.y + a.h}V${b.y}`

/** The lines of the map, drawn from where the boxes really stand. Line `i` leads to module `i + 1`. */
function useWires(steps: boolean) {
  const map = useRef<HTMLDivElement>(null)
  const [wires, setWires] = useState<string[]>([])
  useLayoutEffect(() => {
    const el = map.current
    if (!el) return
    const measure = () => {
      const boxes = [...el.querySelectorAll<HTMLElement>('.ld-module > button')].map((b) => boxIn(b, el))
      const paths = boxes.slice(1).map((b, i) => (steps ? next(boxes[i], b) : b.x >= boxes[0].x + boxes[0].w + 16 ? beside(boxes[0], b) : under(boxes[0], b)))
      setWires((was) => (was.join() === paths.join() ? was : paths))
    }
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    for (const node of el.querySelectorAll('.ld-module')) watch.observe(node)
    measure()
    return () => watch.disconnect()
  }, [steps])
  return { map, wires }
}

/**
 * The modules as a map. Steps of one case stand in a column, joined by arrows.
 * Otherwise the module of the lesson stands on the left, joined to the ones it
 * works with. Selecting one shows what it is for and the work it takes.
 */
function Board({ modules, done, typical, here, moving, sent, off, onPick }: BoardProps) {
  const marker = useId()
  const [picked, setPicked] = useState(0)
  const steps = modules.every((m) => m.group.startsWith('Step '))
  const shown = here ?? picked
  const m = modules[shown]
  const { map, wires } = useWires(steps)
  // The wire that leads to where the work is. The first module needs none: the work starts there.
  const lit = here ? wires[here - 1] : undefined
  const travel = sent && sent.to ? wires[sent.to - 1] : undefined
  const node = (i: number) => {
    const x = modules[i]
    const Icon = iconOf(x.group, x.name)
    return (
      <li key={x.name} data-guide={`module-${i}`} className={`ld-module${here === i ? ' is-here' : ''}${shown === i ? ' is-shown' : ''}${off && i === 0 ? ' is-off' : ''}${!steps && i === 0 ? ' is-main' : ''}`}>
        <button
          type="button"
          className="mo-press"
          aria-pressed={shown === i}
          onClick={() => {
            setPicked(i)
            onPick?.(i)
          }}
        >
          <span key={sent?.to === i ? sent.n : 'still'} className={`ld-icon${sent?.to === i ? ' mo-yes' : ''}`} aria-hidden="true">
            {steps ? i + 1 : <Icon size={18} />}
          </span>
          <span className="ld-label">
            {!steps && <small>{x.group}</small>}
            <strong>{x.name}</strong>
          </span>
          {done[i].length > 0 && (
            <span className="ld-count">
              <Changed value={String(done[i].length)} />
              <span className="visually-hidden"> pieces of work done</span>
            </span>
          )}
        </button>
      </li>
    )
  }
  return (
    <div className="ld-board" data-guide="modules" data-guide-clear="">
      <div ref={map} className={`ld-map ${steps ? 'is-steps' : 'is-fan'}`}>
        <svg className="ld-wires" aria-hidden="true">
          <defs>
            <DiagramArrow id={`${marker}-idle`} color="var(--diagram-line)" />
            <DiagramArrow id={`${marker}-active`} color="var(--diagram-active)" />
          </defs>
          {wires.map((d, i) => {
            const active = d === lit
            return <path key={i} d={d} className={`ld-wire diagram-connector${active ? ' is-lit is-flowing' : ''}`} markerEnd={`url(#${marker}-${active ? 'active' : 'idle'})`} />
          })}
        </svg>
        {travel && <i key={sent!.n} className="ld-dot" style={{ offsetPath: `path('${travel}')` }} aria-hidden="true" />}
        {steps ? (
          <ol className="ld-steps">{modules.map((_, i) => node(i))}</ol>
        ) : (
          <>
            <ul className="ld-hub">{node(0)}</ul>
            <ul className="ld-spokes">{modules.slice(1).map((_, i) => node(i + 1))}</ul>
          </>
        )}
      </div>
      <section className="ld-detail" aria-live="polite" aria-label={`About ${m.name}`}>
        <small>{steps ? `Step ${shown + 1} of ${modules.length}` : m.group}</small>
        <h4>{m.name}</h4>
        <p>{off && shown === 0 ? 'Switched off: nothing reaches it, and no other module does its work.' : m.what}</p>
        {here === shown && moving && (
          <p key={moving} className="ld-moving mo-enter">
            <span>Working on now</span>
            {moving}
          </p>
        )}
        {done[shown].length > 0 ? (
          <>
            <h5>Done in this run</h5>
            <ul className="is-done">
              {done[shown].map((x) => (
                <li key={x} className="mo-enter">
                  <Check size={13} strokeWidth={3} aria-hidden="true" />
                  {x}
                </li>
              ))}
            </ul>
          </>
        ) : (
          typical[shown].length > 0 && (
            <>
              <h5>Work it takes</h5>
              <ul>
                {typical[shown].map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </>
          )
        )}
        {!onPick && <p className="ld-tip">Select a module on the map to read about it.</p>}
      </section>
    </div>
  )
}

interface Queued {
  text: string
  state: 'waiting' | 'now' | 'done' | 'lost'
  /** Where it went, or where it stands. */
  where: string
}

/** All the work of this run in order, and where each piece is. */
function Queue({ items, label }: { items: Queued[]; label: string }) {
  return (
    <section className="ld-queue" aria-label={label}>
      <h4>{label}</h4>
      <ol className="mo-list">
        {items.map((x, i) => (
          <li key={x.text} className={`is-${x.state}`} style={{ '--i': i } as CSSProperties} aria-current={x.state === 'now' ? 'step' : undefined}>
            <span className="ld-n" aria-hidden="true">
              {x.state === 'done' ? <Check size={13} strokeWidth={3} /> : x.state === 'lost' ? <X size={13} strokeWidth={3} /> : i + 1}
            </span>
            <span>{x.text}</span>
            <small>
              <Changed value={x.where} />
            </small>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Every piece of work the lesson sends anywhere, listed under the module it belongs to. */
const typicalOf = (lesson: PathLesson): string[][] => {
  const all = lesson.tasks.flatMap((t) => ('items' in t && Array.isArray(t.items) ? (t.items as { text: string; to?: number }[]) : []))
  return lesson.modules!.map((_, i) => [...new Set(all.filter((x) => typeof x?.text === 'string' && x.text.trim() && (x.to ?? 0) === i).map((x) => x.text))].slice(0, 5))
}

/** A day of work, and where each piece of it goes. */
function Day({ modules, work, typical, sample }: { modules: Modules; work: Extract<Work, { kind: 'look' | 'dayrun' | 'cutoff' }>; typical: string[][]; sample: WorkItem[] }) {
  const { task, before, done, solve } = useGuide()
  const on = task === work && work.kind !== 'look'
  // On Understand there is nothing to do yet, but the reader can already send a sample day through.
  const items = work.kind === 'look' ? sample : work.items
  const cut = work.kind === 'cutoff'
  const [off, setOff] = useState(false)
  const [seen, setSeen] = useState(false)
  const player = usePlayer(items.length, 1100, () => {
    if (off) return setSeen(true)
    if (!on || done || before) return
    if (!cut) solve(`${items.length} pieces of work, ${modules.length} modules. ${modules[0].name} took: ${items.filter((x) => !x.to).map((x) => x.text).join(', ')}.`)
    else if (seen) solve(`Nothing is left over. The rest of the company needs ${modules[0].name} for this, also when it never opens it.`)
  })
  useReplay(() => player.play())
  const now = player.at >= 0 ? items[player.at] : undefined
  const past = items.slice(0, player.at + 1)
  const left = off ? past.filter((x) => !x.to) : []
  const name = modules[0].name
  useCue(
    !on || (done && !before)
      ? undefined
      : !cut
        ? { above: true, target: 'run', hints: ['Press the button and see which module lights up.'] }
        : seen && off
          ? { above: true, target: 'power', title: `${left.length} ${left.length === 1 ? 'thing stays' : 'things stay'} undone`, text: `No other module takes over from ${name}. Switch it on again.` }
          : off
            ? { above: true, target: 'run', title: 'Send the same work again', text: `What will be left over without ${name}?` }
            : seen
              ? { above: true, target: 'run', title: 'And once more', text: 'Everything is on again.' }
              : { above: true, target: 'power', title: work.ask, text: 'It can be switched on again.' },
  )
  const queue = items.map((x, i): Queued => {
    const to = x.to ?? 0
    if (i > player.at) return { text: x.text, state: 'waiting', where: 'Waiting' }
    if (off && !to) return { text: x.text, state: 'lost', where: 'Nobody' }
    return { text: x.text, state: i === player.at && player.playing ? 'now' : 'done', where: modules[to].name }
  })
  return (
    <div className="ld">
      {items.length > 0 && (
        <div className="fb-bar">
          <p className="ld-now" aria-live="polite">
            {now ? now.text : 'The work of a day, from every department.'}
          </p>
          {cut && (
            <button
              type="button"
              className="console-run"
              data-guide="power"
              aria-pressed={!off}
              disabled={player.playing}
              onClick={() => {
                setOff(!off)
                player.open(-1)
              }}
            >
              <Power size={15} aria-hidden="true" />
              Switch {name} {off ? 'on' : 'off'}
            </button>
          )}
          <button type="button" className="console-run is-main" data-guide="run" onClick={() => player.play()} disabled={player.playing}>
            <Play size={15} aria-hidden="true" />
            {player.playing ? 'Working…' : 'Send the work'}
          </button>
        </div>
      )}
      <Board modules={modules} typical={typical} here={now ? (now.to ?? 0) : undefined} moving={now?.text} sent={now ? { to: now.to ?? 0, n: player.at + 1 } : undefined} off={off} done={modules.map((_, i) => (off && !i ? [] : past.filter((x) => (x.to ?? 0) === i).map((x) => x.text)))} />
      {queue.length > 0 && <Queue items={queue} label="The work of this run" />}
      {left.length > 0 && (
        <div className="bn-panel ld-left mo-enter" role="status">
          <div className="bn-head">
            <h3>Nobody takes care of this</h3>
          </div>
          <ul className="mo-list">
            {left.map((x, i) => (
              <li key={x.text} style={{ '--i': i } as CSSProperties}>
                <X size={14} strokeWidth={3} aria-hidden="true" />
                {x.text}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

/** One piece of work after the other, sent to its module by the reader. */
function Route({ modules, work, typical }: { modules: Modules; work: Extract<Work, { kind: 'route' }>; typical: string[][] }) {
  const { task, before, done, solve, say } = useGuide()
  const on = task === work
  const { items } = work
  const [at, setAt] = useState(before ? items.length : 0)
  /** The piece sent last, so its way to the module can be shown. */
  const [sent, setSent] = useState<{ to: number; n: number }>()
  const [refused, setRefused] = useState(0)
  const now = items[at]
  useCue(on && !(done && !before) && now ? { above: true, target: 'work', title: at ? 'And this?' : work.ask, text: 'Click the module that takes care of it.', hints: [`Read what each module is for. One of them says: “${modules[now.to].what}”`] } : undefined)
  const send = (i: number) => {
    if (!now) return
    if (i !== now.to) {
      setRefused((n) => n + 1)
      return say(`${modules[i].name} is for something else: ${modules[i].what}`)
    }
    say(undefined)
    setRefused(0)
    setSent({ to: i, n: at + 1 })
    setAt(at + 1)
    if (at + 1 === items.length) solve(`Everything has reached its module. ${items.filter((x) => !x.to).length} of the ${items.length} were for ${modules[0].name}.`)
  }
  return (
    <div className="ld">
      <div key={refused} className={`ld-work${refused ? ' is-refused mo-no' : ''}`} data-guide="work" aria-live="polite">
        {now ? (
          <>
            <span>
              {at + 1} of {items.length}
            </span>
            <strong key={now.text} className="mo-enter">
              {now.text}
            </strong>
            {refused > 0 ? (
              <em className="is-bad">
                <X size={14} strokeWidth={3} aria-hidden="true" />
                Not that one. Try another module.
              </em>
            ) : (
              sent && (
                <em key={sent.n} className="is-good mo-yes">
                  <Check size={14} strokeWidth={3} aria-hidden="true" />
                  Right. {modules[sent.to].name} took the last one.
                </em>
              )
            )}
          </>
        ) : (
          <strong>All of it has reached its module</strong>
        )}
      </div>
      <Board modules={modules} typical={typical} sent={sent} onPick={now ? send : undefined} done={modules.map((_, i) => items.slice(0, at).filter((x) => (x.to ?? 0) === i).map((x) => x.text))} />
      <Queue items={items.map((x, i): Queued => (i < at ? { text: x.text, state: 'done', where: modules[x.to ?? 0].name } : { text: x.text, state: i === at ? 'now' : 'waiting', where: i === at ? 'Send it' : 'Waiting' }))} label="The work to send" />
    </div>
  )
}

/** The bench for the modules of an ERP: who takes care of what. */
export function LandscapeBench({ lesson }: BenchProps) {
  const { task, visit } = useGuide()
  const [on, setOn] = useState<{ work: Work; visit: number }>(() => ({ work: isWork(task) ? task : lesson.tasks.find(isWork)!, visit }))
  if (isWork(task) && visit !== on.visit) setOn({ work: task, visit })
  const { work } = on
  const typical = typicalOf(lesson)
  const sample = (lesson.tasks.find((t) => t.kind === 'dayrun') as Extract<Task, { kind: 'dayrun' }> | undefined)?.items ?? []
  return work.kind === 'route' ? <Route key={on.visit} modules={lesson.modules!} work={work} typical={typical} /> : <Day key={on.visit} modules={lesson.modules!} work={work} typical={typical} sample={sample} />
}
