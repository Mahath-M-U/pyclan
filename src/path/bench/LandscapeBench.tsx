import { useState } from 'react'
import { Boxes, ChartColumn, Check, Code2, Factory, Landmark, Play, Power, Route as RouteIcon, ShoppingCart, Truck, Users, Warehouse, Workflow, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { BenchProps } from '../guide/Lesson'
import { useCue, useGuide, usePlayer, useReplay } from '../guide/guide'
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

/**
 * The modules as a map. Steps of one case stand in a row, joined by arrows.
 * Otherwise the module of the lesson stands on the left, joined to the ones it
 * works with. Selecting one shows what it is for and the work it takes.
 */
function Board({ modules, done, typical, here, moving, off, onPick }: BoardProps) {
  const [picked, setPicked] = useState(0)
  const steps = modules.every((m) => m.group.startsWith('Step '))
  const shown = here ?? picked
  const m = modules[shown]
  const node = (i: number) => {
    const x = modules[i]
    const Icon = iconOf(x.group, x.name)
    const head = (
      <>
        <span className="ld-icon" aria-hidden="true">
          {steps ? i + 1 : <Icon size={18} />}
        </span>
        <span className="ld-label">
          {!steps && <small>{x.group}</small>}
          <strong>{x.name}</strong>
        </span>
        {done[i].length > 0 && <span className="ld-count">{done[i].length}</span>}
      </>
    )
    return (
      <li key={x.name} data-guide={`module-${i}`} className={`ld-module${here === i ? ' is-here' : ''}${shown === i ? ' is-shown' : ''}${off && i === 0 ? ' is-off' : ''}${!steps && i === 0 ? ' is-main' : ''}`}>
        <button
          type="button"
          aria-pressed={shown === i}
          onClick={() => {
            setPicked(i)
            onPick?.(i)
          }}
        >
          {head}
        </button>
        {here === i && moving && <p className="ld-moving">{moving}</p>}
      </li>
    )
  }
  return (
    <div className="ld-board" data-guide="modules" data-guide-clear="">
      {steps ? (
        <ol className="ld-map is-steps">{modules.map((_, i) => node(i))}</ol>
      ) : (
        <div className="ld-map is-fan">
          <ul className="ld-hub">{node(0)}</ul>
          <ul className="ld-spokes">{modules.slice(1).map((_, i) => node(i + 1))}</ul>
        </div>
      )}
      <section className="ld-detail" aria-live="polite" aria-label={`About ${m.name}`}>
        <small>{steps ? `Step ${shown + 1} of ${modules.length}` : m.group}</small>
        <h4>{m.name}</h4>
        <p>{off && shown === 0 ? 'Switched off: nothing reaches it, and no other module does its work.' : m.what}</p>
        {done[shown].length > 0 ? (
          <>
            <h5>Done in this run</h5>
            <ul className="is-done">
              {done[shown].map((x) => (
                <li key={x}>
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
        ? { target: 'run', hints: ['Press the button and see which module lights up.'] }
        : seen && off
          ? { target: 'power', title: `${left.length} ${left.length === 1 ? 'thing stays' : 'things stay'} undone`, text: `No other module takes over from ${name}. Switch it on again.` }
          : off
            ? { target: 'run', title: 'Send the same work again', text: `What will be left over without ${name}?` }
            : seen
              ? { target: 'run', title: 'And once more', text: 'Everything is on again.' }
              : { target: 'power', title: work.ask, text: 'It can be switched on again.' },
  )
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
      <Board modules={modules} typical={typical} here={now ? (now.to ?? 0) : undefined} moving={now?.text} off={off} done={modules.map((_, i) => (off && !i ? [] : past.filter((x) => x.to === i).map((x) => x.text)))} />
      {left.length > 0 && (
        <div className="bn-panel ld-left" role="status">
          <div className="bn-head">
            <h3>Nobody takes care of this</h3>
          </div>
          <ul>
            {left.map((x) => (
              <li key={x.text}>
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
  const now = items[at]
  useCue(on && !(done && !before) && now ? { above: true, target: 'work', title: at ? 'And this?' : work.ask, text: 'Click the module that takes care of it.', hints: [`Read what each module is for. One of them says: “${modules[now.to].what}”`] } : undefined)
  const send = (i: number) => {
    if (!now) return
    if (i !== now.to) return say(`${modules[i].name} is for something else: ${modules[i].what}`)
    say(undefined)
    setAt(at + 1)
    if (at + 1 === items.length) solve(`Everything has reached its module. ${items.filter((x) => !x.to).length} of the ${items.length} were for ${modules[0].name}.`)
  }
  return (
    <div className="ld">
      <div className="ld-work" data-guide="work" aria-live="polite">
        {now ? (
          <>
            <span>
              {at + 1} of {items.length}
            </span>
            <strong key={now.text}>{now.text}</strong>
          </>
        ) : (
          <strong>All of it has reached its module</strong>
        )}
      </div>
      <Board modules={modules} typical={typical} onPick={now ? send : undefined} done={modules.map((_, i) => items.slice(0, at).filter((x) => x.to === i).map((x) => x.text))} />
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
