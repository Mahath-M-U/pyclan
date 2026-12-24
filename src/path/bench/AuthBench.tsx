import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Circle, Play } from 'lucide-react'
import { AUTH_CHALLENGES } from '../../auth/challenges'
import type { AuthCase } from '../../auth/challenges'
import { methodById } from '../../auth/methods'
import type { AuthMethod, Settings } from '../../auth/methods'
import { authTrace } from '../../auth/trace'
import { Choice } from '../../components/Choice'
import { SequenceFlow } from '../../components/StepTrace'
import { Changed } from '../../motion/Changed'
// The facts and the outcome are styled with the processes, which this bench may be opened without.
import '../../process/process.css'
import type { BenchProps } from '../guide/Lesson'
import { Placeholder } from '../guide/Placeholder'
import { authState } from '../inspect/auth'
import { Inspector } from '../inspect/Inspector'
import { useCue, useGuide, usePlayer, useReplay } from '../guide/guide'
import type { Cue } from '../guide/guide'
import type { Task } from '../tasks/types'

type Work = Extract<Task, { kind: 'auth' | 'authrun' | 'authset' | 'authguess' }>
const KINDS: Task['kind'][] = ['auth', 'authrun', 'authset', 'authguess']
const isWork = (t: Task): t is Work => KINDS.includes(t.kind)

const END = { allowed: 'Allowed', denied: 'Refused', breached: 'An attacker got in' } as const
const caseOf = (id: string) => AUTH_CHALLENGES.find((c): c is AuthCase => c.kind === 'case' && c.id === id)

/** The first change of one setting that lets an attacker in, to show a task that was done before. */
function wayIn(m: AuthMethod, start: Settings, fixed: string[]): Settings | undefined {
  for (const f of m.fields) if (!fixed.includes(f.key)) for (const [v] of f.options) if (m.run({ ...start, [f.key]: v }).outcome === 'breached') return { ...start, [f.key]: v }
}

/** One sign-in: how it is set up, and every message it sends. */
function Exchange({ m, work, ch, choice }: { m: AuthMethod; work: Work; ch?: AuthCase; choice: BenchProps['choice'] }) {
  const { task, before, done, solve, say, miss } = useGuide()
  const on = task === work
  const over = done && !before
  const first = work.kind === 'auth' ? ch!.start : work.kind === 'authset' ? work.start : work.settings
  const [settings, setSettings] = useState<Settings>(() => (work.kind === 'authset' && before ? (wayIn(m, first, work.fixed) ?? first) : first))
  const [sent, setSent] = useState(false)
  const flow = useMemo(() => m.run(settings), [m, settings])
  const trace = useMemo(() => authTrace(m, settings, flow), [m, settings, flow])
  const fixed = work.kind === 'auth' ? ch!.fixed : work.kind === 'authset' ? work.fixed : m.fields.map((f) => f.key)
  const passed = ch?.checks.map((c) => c.test(flow, settings)) ?? []

  const player = usePlayer(trace.steps.length, 1300, () => {
    if (!on || done || before) return
    if (work.kind === 'authrun') return solve(flow.summary)
    if (work.kind === 'authguess') {
      const why = [flow.summary, ...flow.warnings].join(' ')
      if (choice?.i === work.answer) return solve(why)
      say(`${work.options[work.answer]}. ${why}`)
      return miss()
    }
    if (work.kind === 'authset') {
      if (flow.outcome === 'breached') return solve(`${flow.summary} Set it back, and it ends like this: ${m.run(work.start).summary}`)
      return say(`${flow.summary} The attacker has nothing yet. Try another setting.`)
    }
    const open = passed.indexOf(false)
    if (open < 0) solve([flow.summary, ...flow.warnings].join(' '))
    else say(`${flow.summary} Still open: ${ch!.checks[open].label}.`)
  })
  const send = () => {
    say(undefined)
    setSent(true)
    player.play()
  }
  useReplay(send)
  const [guessed, setGuessed] = useState(choice?.n ?? 0)
  if (work.kind === 'authguess' && on && choice && choice.n !== guessed) {
    setGuessed(choice.n)
    setSent(true)
    player.play()
  }

  const label = (key: string) => m.fields.find((f) => f.key === key)!
  let cue: Cue | undefined
  if (work.kind === 'authrun') cue = { above: true, target: 'run', hints: ['Press the button and follow the arrows.', 'Click a message to read what is in it.'] }
  else if (work.kind === 'authguess') cue = choice ? undefined : { above: true, target: 'settings', options: work.options.map((o) => ({ label: o })) }
  else if (work.kind === 'authset') {
    const way = wayIn(m, work.start, work.fixed)
    const key = way && Object.keys(way).find((k) => way[k] !== work.start[k])
    cue =
      flow.outcome === 'breached'
        ? { above: true, target: 'run', title: 'Now send it', text: 'What does the attacker get?' }
        : { above: true, target: 'settings', hints: ['One of these settings is the only thing that stops the attack.', ...(key ? [`Look at “${label(key).label}”.`] : [])] }
  } else {
    const i = passed.indexOf(false)
    cue = i < 0 ? { above: true, target: 'run', title: 'Every check passes. Send it', text: 'Make sure that the right person still gets in.' } : { above: true, target: 'settings', title: ch!.title, text: ch!.brief, hints: [ch!.checks[i].hint] }
  }
  useCue(on && !over ? cue : undefined)

  // The open message is brought into view inside its panel. The page stays where it is.
  const chart = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const pane = chart.current?.querySelector('.sq')
    const row = pane?.querySelector('[aria-pressed="true"]')
    if (!pane || !row) return
    const [p, r] = [pane.getBoundingClientRect(), row.getBoundingClientRect()]
    if (r.bottom > p.bottom) pane.scrollTop += r.bottom - p.bottom + 8
    else if (r.top < p.top) pane.scrollTop -= p.top - r.top + 8
  }, [player.at])

  const step = trace.steps[player.at]
  const wire = step?.wires[0]
  const held = useMemo(() => authState(m, settings, flow, player.at), [m, settings, flow, player.at])
  return (
    <div className="ab-bench">
      <div className="fb-bar">
        <h3>{m.name}</h3>
        <button type="button" className="console-run is-main mo-press" data-guide="run" onClick={send} disabled={player.playing || (work.kind === 'authguess' && on && !choice && !before)}>
          <Play size={15} aria-hidden="true" />
          {player.playing ? 'Sending…' : sent ? 'Send it again' : 'Sign in'}
        </button>
      </div>
      <form className="bn-panel ab-settings" data-guide="settings" data-guide-clear="" onSubmit={(e) => e.preventDefault()} aria-label="Settings">
        <div className="bn-head">
          <h3>How it is set up</h3>
        </div>
        <div className="eb-in">
          {m.fields.map((f) =>
            fixed.includes(f.key) ? (
              <dl key={f.key} className="pf-facts">
                <div>
                  <dt>{f.label}</dt>
                  <dd className={settings[f.key] !== m.defaults[f.key] ? 'is-odd' : undefined}>{f.options.find(([v]) => v === settings[f.key])?.[1]}</dd>
                </div>
              </dl>
            ) : (
              <div key={f.key} data-guide={`field-${f.key}`}>
                <Choice
                  label={f.label}
                  value={settings[f.key]}
                  options={f.options}
                  disabled={player.playing}
                  onChange={(v) => {
                    setSettings({ ...settings, [f.key]: v })
                    setSent(false)
                    say(undefined)
                    player.open(-1)
                  }}
                />
              </div>
            ),
          )}
          {ch && (
            <ul className="cb-checks eb-checks" aria-label="Checks">
              {ch.checks.map((c, i) => {
                const Sign = passed[i] ? Check : Circle
                return (
                  <li key={c.label} className={passed[i] ? 'is-over' : undefined}>
                    <span className="gd-mark" aria-hidden="true">
                      <Sign size={passed[i] ? 13 : 9} strokeWidth={3} />
                    </span>
                    {c.label}
                    <span className="visually-hidden">{passed[i] ? ', passes' : ', still open'}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </form>
      <div className="ab-main">
        <div className="ab-flow">
          <div className="bn-panel ab-chart" ref={chart} data-guide="messages" data-guide-clear="">
            {sent ? <SequenceFlow trace={trace} at={player.at < 0 ? null : player.at} onAt={player.open} shown={player.at + 1} /> : <SequenceFlow trace={trace} at={null} onAt={player.open} ghost={task.kind !== 'look'} />}
          </div>
          {!sent && <p className="ab-hint">{task.kind === 'look' ? `The ${trace.steps.length} messages of this sign-in. Press Sign in to send them one at a time and read each one.` : `Who talks to whom: ${trace.steps.length} messages, still unread. Press Sign in to send them and read what each one carries.`}</p>}
          {sent &&
            (player.playing ? (
              <div className="ab-wait">
                <Placeholder state="loading" shape="rows" title="Waiting for the sign-in to end" />
              </div>
            ) : (
              <div className={`pr-summary is-${flow.outcome === 'allowed' ? 'complete' : flow.outcome === 'breached' ? 'blocked' : 'stopped'} ${flow.outcome === 'allowed' ? 'mo-yes' : 'mo-no'}`} role="status">
                <span className="pr-outcome">{END[flow.outcome]}</span>
                <p>{flow.summary}</p>
              </div>
            ))}
          <div className="ab-pair">
            {step ? (
              <section className="bn-panel ab-step" aria-label="The open message">
                <div className="bn-head">
                  <h3>
                    <Changed value={step.title} />
                  </h3>
                  <span>{step.sub}</span>
                </div>
                <div key={player.at} className="eb-in mo-swap">
                  <p>{step.text}</p>
                  {wire && wire.lines.length > 0 && <pre>{wire.lines.join('\n')}</pre>}
                </div>
              </section>
            ) : (
              <section className="bn-panel ab-step" aria-label="The open message">
                <div className="bn-head">
                  <h3>The open message</h3>
                </div>
                <Placeholder state="idle" shape="code" text="Each message shows here as it is sent, with its lines." />
              </section>
            )}
            <div className="ab-held" data-guide="held">
              <Inspector title="Who holds what" groups={held} idle={step ? undefined : 'Sign in to see what each side holds, message by message.'} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/** The bench for signing in: settings on one side, the messages that follow from them on the other. */
export function AuthBench({ lesson, choice }: BenchProps) {
  const { task, visit } = useGuide()
  const [on, setOn] = useState<{ work: Work; visit: number }>(() => ({ work: isWork(task) ? task : lesson.tasks.find(isWork)!, visit }))
  if (isWork(task) && visit !== on.visit) setOn({ work: task, visit })
  const { work } = on
  const ch = work.kind === 'auth' ? caseOf(work.challenge) : undefined
  return <Exchange key={on.visit} m={methodById(work.kind === 'auth' ? ch!.method : work.method)} work={work} ch={ch} choice={isWork(task) ? choice : undefined} />
}
