import { useState } from 'react'
import { Check, Play, Power, X } from 'lucide-react'
import type { BenchProps } from '../guide/Lesson'
import { useCue, useGuide, usePlayer, useReplay } from '../guide/guide'
import type { PathLesson, Task } from '../tasks/types'

type Modules = NonNullable<PathLesson['modules']>
type Work = Extract<Task, { kind: 'look' | 'dayrun' | 'route' | 'cutoff' }>
const KINDS: Task['kind'][] = ['look', 'dayrun', 'route', 'cutoff']
const isWork = (t: Task): t is Work => KINDS.includes(t.kind)

interface BoardProps {
  modules: Modules
  /** What each module has done so far. */
  done: string[][]
  here?: number
  off?: boolean
  onPick?: (i: number) => void
}

/** The modules side by side, each with the work it has taken. */
const Board = ({ modules, done, here, off, onPick }: BoardProps) => (
  <ul className="ld-board" data-guide="modules" data-guide-clear="">
    {modules.map((m, i) => {
      const head = (
        <>
          <small>{m.group}</small>
          <strong>{m.name}</strong>
        </>
      )
      return (
        <li key={m.name} data-guide={`module-${i}`} className={`ld-module${here === i ? ' is-here' : ''}${off && i === 0 ? ' is-off' : ''}`}>
          {onPick ? (
            <button type="button" onClick={() => onPick(i)}>
              {head}
            </button>
          ) : (
            <div>{head}</div>
          )}
          <p>{off && i === 0 ? 'Switched off' : m.what}</p>
          {done[i].length > 0 && (
            <ul>
              {done[i].map((x) => (
                <li key={x}>
                  <Check size={13} strokeWidth={3} aria-hidden="true" />
                  {x}
                </li>
              ))}
            </ul>
          )}
        </li>
      )
    })}
  </ul>
)

/** A day of work, and where each piece of it goes. */
function Day({ modules, work }: { modules: Modules; work: Extract<Work, { kind: 'look' | 'dayrun' | 'cutoff' }> }) {
  const { task, before, done, solve } = useGuide()
  const on = task === work && work.kind !== 'look'
  const items = work.kind === 'look' ? [] : work.items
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
      <Board modules={modules} here={now?.to} off={off} done={modules.map((_, i) => (off && !i ? [] : past.filter((x) => x.to === i).map((x) => x.text)))} />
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
function Route({ modules, work }: { modules: Modules; work: Extract<Work, { kind: 'route' }> }) {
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
      <Board modules={modules} onPick={now ? send : undefined} done={modules.map((_, i) => items.slice(0, at).filter((x) => x.to === i).map((x) => x.text))} />
    </div>
  )
}

/** The bench for the modules of an ERP: who takes care of what. */
export function LandscapeBench({ lesson }: BenchProps) {
  const { task, visit } = useGuide()
  const [on, setOn] = useState<{ work: Work; visit: number }>(() => ({ work: isWork(task) ? task : lesson.tasks.find(isWork)!, visit }))
  if (isWork(task) && visit !== on.visit) setOn({ work: task, visit })
  const { work } = on
  return work.kind === 'route' ? <Route key={on.visit} modules={lesson.modules!} work={work} /> : <Day key={on.visit} modules={lesson.modules!} work={work} />
}
