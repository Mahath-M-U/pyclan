import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Play } from 'lucide-react'
import { STYLES } from '../../integration/data'
import type { StyleId } from '../../integration/data'
import { Changed } from '../../motion/Changed'
import type { BenchProps } from '../guide/Lesson'
import { Placeholder } from '../guide/Placeholder'
import { useCue, useGuide, usePlayer, useReplay } from '../guide/guide'
import { styleRun, styleState } from '../inspect/call'
import type { StyleRun } from '../inspect/call'
import { Inspector } from '../inspect/Inspector'
import { lower } from '../tasks/kit'
import type { Task } from '../tasks/types'

type Work = Extract<Task, { kind: 'styletry' | 'stylepick' }>
const KINDS: Task['kind'][] = ['styletry', 'stylepick']
const isWork = (t: Task): t is Work => KINDS.includes(t.kind)

const styleOf = (id: StyleId) => STYLES.find((s) => s.id === id)!
const EMPTY_ROAD: StyleRun['road'] = [
  ['The shop', 'Where the change happens'],
  ['?', 'Between the two'],
  ['The ERP', 'Needs to know'],
]
const number = (n: number) => n.toLocaleString('en-US')

/** What is counted, moment by moment: a queue that fills and drains is seen here. */
function OverTime({ run, shownTo, open, onOpen }: { run: StyleRun; shownTo: number; open: number; onOpen: (i: number) => void }) {
  const most = Math.max(1, ...run.moments.map((m) => m.count))
  return (
    <section className="bn-panel sb-time" aria-label="Over time">
      <div className="bn-head">
        <h3>{run.chart}</h3>
        <span>Illustrative. Tinted: something is down.</span>
      </div>
      <ol>
        {run.moments.map((m, i) => (
          <li key={i} className={m.down ? 'is-down' : undefined}>
            <button type="button" className="mo-press" disabled={i > shownTo} aria-pressed={i === open} aria-label={i > shownTo ? `Moment ${i + 1}, not reached yet` : `${m.clock}: ${number(m.count)}. ${m.title}`} onClick={() => onOpen(i)}>
              <span className="sb-value">{i <= shownTo ? number(m.count) : ''}</span>
              <span className="sb-column" aria-hidden="true">
                <i style={{ '--h': i <= shownTo && m.count > 0 ? Math.max(0.06, m.count / most) : 0 } as CSSProperties} />
              </span>
              <span className="sb-clock">{m.clock.slice(0, 5)}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Two systems, what stands between them, and one change that has to get across. */
function Journey({ work, choice }: { work: Work; choice: BenchProps['choice'] }) {
  const { task, before, done, solve, say } = useGuide()
  const reading = task.kind === 'look' || task !== work
  const on = task === work
  const picked = work.kind === 'stylepick' && choice ? work.options[choice.i] : undefined
  const answer = work.kind === 'stylepick' ? work.options[work.answer] : work.style
  const shown = work.kind === 'styletry' ? work.style : (picked ?? (before ? answer : undefined))
  const down = work.kind === 'styletry' && work.down
  const run = useMemo(() => (shown ? styleRun(shown, down) : undefined), [shown, down])
  const moments = run?.moments ?? []
  const player = usePlayer(moments.length, 1100, () => {
    if (!on || done || before || !shown) return
    const s = styleOf(shown)
    if (work.kind === 'styletry') return solve(down ? s.failure : s.freshness)
    if (shown === answer) solve(s.oneLine)
    else say(`${s.name}: ${lower(s.oneLine)} It is for this: ${lower(s.useWhen[0])}.`)
  })
  /** The furthest moment this run has reached, so that opening an earlier one hides nothing. */
  const [reached, setReached] = useState(-1)
  const [sent, setSent] = useState(false)
  if (player.at > reached) setReached(player.at)
  const send = () => {
    setReached(-1)
    setSent(true)
    player.play()
  }
  useReplay(send)
  const heard = useRef(choice?.n ?? 0)
  useEffect(() => {
    if (!on || !choice || choice.n === heard.current) return
    heard.current = choice.n
    send()
  })
  useCue(
    on && !(done && !before)
      ? work.kind === 'styletry'
        ? { above: true, target: 'run', hints: ['Watch the clock, and where the change is.'] }
        : { above: true, target: 'journey', options: work.options.map((x) => ({ label: styleOf(x).name })), hints: ['Ask first: does somebody wait for the answer?', `Think of this: ${lower(styleOf(answer).how)}`] }
      : undefined,
  )

  // A step that is only read, or was done before, shows the whole run at once.
  const shownTo = !sent && (reading || before) ? moments.length - 1 : Math.min(reached, moments.length - 1)
  const open = player.at >= 0 ? player.at : shownTo
  const now = moments[open]
  const groups = useMemo(() => {
    if (!run || open < 0) return []
    const all = styleState(run, open)
    // With something down, what waits is the thing to watch. The payload stands last.
    return down ? [...all.slice(1), all[0]] : all
  }, [run, open, down])
  const road = run?.road ?? EMPTY_ROAD
  const downAt = down ? (now?.down ?? (open < 0 ? (shown === 'identity' ? 1 : 2) : undefined)) : undefined

  return (
    <div className="sb" data-guide="journey" data-guide-clear="">
      <div className="sb-bar">
        <h3>{shown ? styleOf(shown).name : 'Which style fits?'}</h3>
        {work.kind === 'styletry' && (
          <button type="button" className="console-run is-main mo-press" data-guide="run" onClick={send} disabled={player.playing}>
            <Play size={15} aria-hidden="true" />
            {player.playing ? 'On its way…' : sent ? 'Send it again' : 'Send one change'}
          </button>
        )}
      </div>
      <ol className="sb-road">
        {road.map(([name, what], i) => (
          <li key={i} className={`${now?.where === i ? 'is-here' : ''}${now?.where === i && now.tone === 'bad' ? ' is-bad' : ''}${downAt === i ? ' is-down' : ''}`}>
            <strong>{name}</strong>
            <span>{what}</span>
            {downAt === i && <span className="sb-tag">{open < 0 ? 'Goes down' : 'Down'}</span>}
            {i === 1 && run?.holds && now && (
              <span className={`sb-tag${now.waiting ? '' : ' is-clear'}`}>
                <Changed value={`${number(now.waiting)} waiting`} />
              </span>
            )}
            {i === 2 && now && now.delivered > 0 && (
              <span className="sb-tag is-done">
                <Changed value={`${number(now.delivered)} done`} />
              </span>
            )}
          </li>
        ))}
      </ol>
      {run?.chart && (shownTo >= 0 ? <OverTime run={run} shownTo={shownTo} open={open} onOpen={player.open} /> : <section className="bn-panel sb-time" aria-label="Over time"><Placeholder state="idle" shape="chart" text={`${run.chart}, over time, shows here when you send the change.`} /></section>)}
      <div className="sb-cols">
        <section className="bn-panel sb-log" aria-label="What happens when">
          <div className="bn-head">
            <h3>What happens when</h3>
            <span>{now ? now.clock : 'Not started'}</span>
          </div>
          {!run && work.kind === 'stylepick' && (
            <div className="sb-wait">
              <p>Choose a style, and its way from the shop to the ERP shows here, moment by moment.</p>
              <ul className="sb-options" aria-label="The styles to choose from">
                {work.options.map((x) => (
                  <li key={x}>
                    <strong>{styleOf(x).name}</strong>
                    <span>{styleOf(x).oneLine}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {run && shownTo < 0 && !player.playing && <Placeholder state="idle" shape="rows" text="Send one change to see each message, what waits, and what is tried again." />}
          {shownTo >= 0 && (
            <ol>
              {moments.slice(0, shownTo + 1).map((m, i) => (
                <li key={i} className={`mo-enter is-${m.tone}${i === open ? ' is-open' : ''}`}>
                  <button type="button" className="sb-row mo-press" aria-expanded={i === open} onClick={() => player.open(i)}>
                    <span className="sb-clock">{m.clock}</span>
                    <span className="sb-title">{m.title}</span>
                    {m.code && <span className="sb-code">{m.code}</span>}
                  </button>
                  {i === open && <p className="mo-swap">{m.text}</p>}
                </li>
              ))}
            </ol>
          )}
          {player.playing && (
            <div className="sb-coming">
              <Placeholder state="loading" shape="rows" title="On its way" />
            </div>
          )}
        </section>
        <Inspector title="On the way" groups={groups} idle={open < 0 ? (run ? 'Send one change to see the payload, the queue, the retries and the dead letters.' : 'Choose a style to see its payload, queue, retries and dead letters.') : undefined} />
      </div>
    </div>
  )
}

/** The bench for the ways two systems can share data: how long it takes, and what happens when one of them is down. */
export function StyleBench({ lesson, choice }: BenchProps) {
  const { task, visit } = useGuide()
  const [on, setOn] = useState<{ work: Work; visit: number }>(() => ({ work: isWork(task) ? task : lesson.tasks.find(isWork)!, visit }))
  if (isWork(task) && visit !== on.visit) setOn({ work: task, visit })
  return <Journey key={on.visit} work={on.work} choice={isWork(task) ? choice : undefined} />
}
