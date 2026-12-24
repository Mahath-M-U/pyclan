import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent } from 'react'
import { Ban, Check, Circle, Clock, Play, Square, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Choice } from '../../components/Choice'
import { StepTrace } from '../../components/StepTrace'
import { LN_CHALLENGES } from '../../infor/challenges'
import { LN_KIT } from '../../infor/kit'
import { layoutOf } from '../../process/mapLayout'
import { ProcessMap } from '../../process/ProcessMap'
import type { RunProcess } from '../../process/ProcessMap'
import type { AnyRun, ProcessKit } from '../../process/ProcessRun'
import { choicesOf, settingsOf, valueOf } from '../../process/types'
import type { FieldDef, Outcome, ProcessDef, Values } from '../../process/types'
import { SAP_CHALLENGES } from '../../sap/challenges'
import { useSessionState } from '../../lib/storage/session'
import { ActiveMark } from '../../motion/Motion'
import { SAP_KIT } from '../../sap/kit'
import type { BenchProps } from '../guide/Lesson'
import { useCue, useGuide, usePlayer, useReplay } from '../guide/guide'
import type { Cue } from '../guide/guide'
import { Placeholder } from '../guide/Placeholder'
import { markChanges } from '../inspect/changes'
import { erpInspect } from '../inspect/erp'
import { Inspector } from '../inspect/Inspector'
import { lower } from '../tasks/kit'
import type { FlowDef, Task } from '../tasks/types'
import { Assemble } from './Assemble'
import { lineOf } from './chainLine'

type Work = Extract<Task, { kind: 'erp' | 'erprun' | 'erpset' | 'erpguess' | 'flowbuild' | 'chainpick' }>
type RunWork = Extract<Work, { kind: 'erp' | 'erprun' | 'erpset' | 'erpguess' }>
const KINDS: Task['kind'][] = ['erp', 'erprun', 'erpset', 'erpguess', 'flowbuild', 'chainpick']
const isWork = (t: Task): t is Work => KINDS.includes(t.kind)

const OUTCOME: Record<Outcome, [string, LucideIcon]> = { complete: ['Complete', Check], open: ['Still open', Clock], blocked: ['Blocked', Ban], stopped: ['Stopped', Square] }

interface CaseOf<R> {
  title: string
  brief: string
  start: Values
  editable: string[]
  checks: { label: string; hint: string; test: (r: R) => boolean }[]
}

const optionOf = (f: FieldDef, v: Values[string]) => f.options.find(([o]) => o === String(v))?.[1] ?? String(v)

/** What the reader may decide in an edge case: the settings that make it, among two others from the same part. */
function choicesFor(p: ProcessDef, edge: string): string[] {
  const c = p.cases.find((x) => x.id === edge)!
  const makes = Object.keys(c.set)
  const start = settingsOf(p, c)
  const near = p.fields.filter((f) => !makes.includes(f.key) && f.group === p.fields.find((x) => x.key === makes[0])?.group && (!f.when || f.when(start)))
  const keys = [...makes, ...near.slice(0, 2).map((f) => f.key)]
  return p.fields.filter((f) => keys.includes(f.key)).map((f) => f.key)
}

/**
 * How far the picture may shrink or grow to fit its panel. Smaller than this its
 * words cannot be read, so it keeps its own size and scrolls inside itself.
 */
const SMALLEST_FIT = 0.8
const LARGEST_FIT = 1.35
/** The column of lane names that stands left of the picture. */
const LANE_NAMES = 92

function useFit(p: ProcessDef) {
  const box = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState<number>()
  useEffect(() => {
    const el = box.current
    if (!el) return
    const full = layoutOf(p.map).width + LANE_NAMES
    const watch = new ResizeObserver(() => {
      const ratio = (el.clientWidth - 2) / full
      setFit(ratio >= SMALLEST_FIT ? Math.floor(Math.min(ratio, LARGEST_FIT) * 1000) / 1000 : undefined)
    })
    watch.observe(el)
    return () => watch.disconnect()
  }, [p])
  return { box, fit }
}

interface ViewProps<R extends AnyRun> {
  kit: ProcessKit<R>
  p: ProcessDef
  work: RunWork
  ch?: CaseOf<R>
  choice: BenchProps['choice']
}

/** A process that is run step by step. Beside it stand the decisions the reader may take, below it what the run left behind. */
function Process<R extends AnyRun>({ kit, p, work, ch, choice }: ViewProps<R>) {
  const { task, before, done, solve, say, miss } = useGuide()
  const on = task === work
  const over = done && !before
  const tabs = useId()
  const { box, fit } = useFit(p)
  const edge = work.kind === 'erpset' || work.kind === 'erpguess' || work.kind === 'erprun' ? p.cases.find((c) => c.id === work.edge) : undefined
  const goal = edge && settingsOf(p, edge)
  const [values, setValues] = useState<Values>(() => (ch ? ch.start : goal && (work.kind !== 'erpset' || before) ? goal : p.usual))
  /** The settings of the run on show. A change makes it old. */
  const [ran, setRan] = useState<Values>()
  const [chosen, setPanel] = useSessionState(`path:erp:${p.id}:view`, 'steps')
  const run = kit.runs[p.id]
  const result = useMemo(() => run(ran ?? values), [run, ran, values])
  const live = useMemo(() => run(values), [run, values])
  const passed = ch?.checks.map((c) => c.test(live)) ?? []
  const editable = work.kind === 'erpset' ? choicesFor(p, work.edge) : (ch?.editable ?? [])
  const fields = p.fields.filter((f) => editable.includes(f.key))
  const facts = ch ? p.fields.filter((f) => !editable.includes(f.key) && values[f.key] !== p.usual[f.key]) : []

  const player = usePlayer(result.steps.length, 1300, () => {
    if (!on || done || before) return
    if (work.kind === 'erprun') return solve(result.summary)
    if (work.kind === 'erpguess') {
      if (choice?.i === work.answer) return solve(result.summary)
      say(`${work.options[work.answer]} ${result.summary}`)
      return miss()
    }
    if (work.kind === 'erpset') {
      if (JSON.stringify(result) === JSON.stringify(run(goal!))) return solve(edge!.what)
      return say(`That ends differently: ${lower(result.summary)} Change a decision and run it again.`)
    }
    const open = ch!.checks.findIndex((c) => !c.test(result))
    if (open < 0) solve(result.summary)
    else say(`${result.summary} Still open: ${lower(ch!.checks[open].label)}.`)
  })
  const start = () => {
    setRan(values)
    say(undefined)
    player.play()
  }
  useReplay(start)

  // The answer to a prediction is the run itself.
  const [guessed, setGuessed] = useState(choice?.n ?? 0)
  if (work.kind === 'erpguess' && on && choice && choice.n !== guessed) {
    setGuessed(choice.n)
    setRan(values)
    player.play()
  }

  let cue: Cue | undefined
  if (work.kind === 'erprun') cue = { above: true, target: 'run', hints: ['Press the button and follow the marked document.', 'Click a step to read it again.'] }
  else if (work.kind === 'erpguess') cue = choice ? undefined : { above: true, target: 'map', options: work.options.map((label) => ({ label })) }
  else if (work.kind === 'erpset') {
    const wrong = p.fields.filter((f) => f.key in edge!.set && values[f.key] !== goal![f.key])
    const same = JSON.stringify(live) === JSON.stringify(run(goal!))
    const all = p.fields.filter((f) => f.key in edge!.set)
    cue = same
      ? { above: true, target: 'run', title: 'Now run it', text: `This should lead to: ${lower(edge!.title)}.` }
      : { above: true, target: work.phase === 'build' && wrong[0] ? `field-${wrong[0].key}` : 'settings', hints: [`It is about ${all.map((f) => `“${f.label}”`).join(' and ')}.`, `Set ${all.map((f) => `“${f.label}” to “${optionOf(f, goal![f.key])}”`).join(', and ')}.`] }
  } else {
    const i = passed.indexOf(false)
    cue = i < 0 ? { above: true, target: 'run', title: 'Every check passes. Run it', text: 'See the case go through to its end.' } : { above: true, target: 'settings', title: ch!.title, text: ch!.brief, hints: [ch!.checks[i].hint] }
  }
  useCue(on && !over ? cue : undefined)

  const shown = player.at < 0 ? null : player.at
  const finished = !!ran && !player.playing
  const [label, Mark] = OUTCOME[result.outcome]
  // A view remembered from the other system's kit may not be there.
  const spec = kit.panels.find((x) => x.id === chosen)
  const panel = spec?.id ?? 'steps'
  const trace = useMemo(() => kit.trace(result, choicesOf(p, ran ?? values)), [kit, result, p, ran, values])
  // The state after the step on show, with what that step added or changed marked.
  const state = useMemo(() => markChanges(shown === null ? undefined : erpInspect(result, trace, shown - 1), erpInspect(result, trace, shown ?? -1)), [result, trace, shown])
  const views = [{ id: 'steps', label: 'Messages' }, ...kit.panels]
  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = views.findIndex((v) => v.id === panel)
    const to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? views.length - 1 : undefined
    if (to === undefined) return
    e.preventDefault()
    const next = (to + views.length) % views.length
    setPanel(views[next].id)
    e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus()
  }
  const openStep = (i: number) => {
    player.open(i)
    setPanel('steps')
  }
  return (
    <div className={fields.length ? 'eb is-erp has-settings' : 'eb is-erp'}>
      <div className="fb-bar">
        <h3>{edge && work.kind !== 'erpset' ? edge.title : p.name}</h3>
        <button type="button" className="console-run is-main" data-guide="run" onClick={start} disabled={player.playing || (work.kind === 'erpguess' && on && !choice && !before)}>
          <Play size={15} aria-hidden="true" />
          {player.playing ? 'Running…' : ran ? 'Run again' : 'Run the process'}
        </button>
      </div>
      {fields.length > 0 && (
        <form className="bn-panel eb-settings" data-guide="settings" data-guide-clear="" onSubmit={(e) => e.preventDefault()} aria-label="Decisions">
          <div className="bn-head">
            <h3>{ch ? 'Your decisions' : 'The situation'}</h3>
            {ch && (
              <span>
                {passed.filter(Boolean).length} of {passed.length} checks pass
              </span>
            )}
          </div>
          <div className="eb-in">
            {facts.length > 0 && (
              <dl className="pf-facts">
                {facts.map((f) => (
                  <div key={f.key}>
                    <dt>{f.label}</dt>
                    <dd>{optionOf(f, values[f.key])}</dd>
                  </div>
                ))}
              </dl>
            )}
            <div className="eb-fields">
              {fields.map((f) => (
                <div key={f.key} data-guide={`field-${f.key}`}>
                  <Choice
                    label={f.label}
                    value={String(values[f.key])}
                    options={f.options}
                    disabled={player.playing}
                    onChange={(raw) => {
                      setValues({ ...values, [f.key]: valueOf(raw, p.usual[f.key]) })
                      setRan(undefined)
                      say(undefined)
                      player.open(-1)
                    }}
                  />
                </div>
              ))}
            </div>
            {ch && (
              <ul className="cb-checks eb-checks" aria-label="Checks">
                {ch.checks.map((c, i) => {
                  const Sign = passed[i] ? Check : Circle
                  return (
                    <li key={c.label} className={passed[i] ? 'is-over' : undefined}>
                      <span key={String(passed[i])} className={passed[i] ? 'gd-mark mo-yes' : 'gd-mark'} aria-hidden="true">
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
      )}
      <div className="eb-main">
        <div ref={box} data-guide="map" data-guide-clear="" className={fit ? 'is-fit' : undefined} style={fit ? ({ '--eb-fit': fit } as CSSProperties) : undefined}>
          <ProcessMap key={p.id} p={p} run={run as RunProcess} steps={ran ? result.steps : []} at={shown} onStep={player.open} />
        </div>
        {/* One line in one place for how the run stands, so nothing moves when it ends. */}
        <div className={`pr-summary eb-outcome${finished ? ` is-${result.outcome}` : ' is-waiting'}`} role="status">
          {finished ? (
            <>
              <span className="pr-outcome mo-yes">
                <Mark size={14} strokeWidth={2.4} aria-hidden="true" />
                {label}
              </span>
              <p>{result.summary}</p>
            </>
          ) : (
            <>
              <span className="pr-outcome">
                <Clock size={14} strokeWidth={2.4} aria-hidden="true" />
                {player.playing ? 'Running' : 'Not run yet'}
              </span>
              <p>{player.playing ? `Step ${Math.max(1, player.at + 1)} of ${result.steps.length}.` : 'Run the process to see how it ends.'}</p>
            </>
          )}
        </div>
        <div className="eb-results">
          <Inspector title="What the system holds" groups={state} idle={ran ? undefined : 'Run the process. Documents, postings, stock and status fill in here, one step at a time.'} />
          <section className="bn-panel eb-story" data-guide="books" aria-label="What happens, step by step">
            {!ran ? (
              <>
                <div className="bn-head">
                  <h3>Step by step</h3>
                </div>
                <Placeholder state="idle" shape="table" title="Nothing has run yet" text="Each step will show what was entered, what was checked, what was saved and what was posted." />
              </>
            ) : (
              <>
                <div className="bn-head eb-tabs" role="tablist" aria-label="What happens, step by step" onKeyDown={onTabKey}>
                  {views.map((x) => (
                    <button key={x.id} type="button" role="tab" className="sim-tab" id={`${tabs}${x.id}`} aria-selected={x.id === panel} aria-controls={`${tabs}panel`} tabIndex={x.id === panel ? 0 : -1} onClick={() => setPanel(x.id)}>
                      {x.label}
                      <ActiveMark on={x.id === panel} group={`${tabs}-mark`} className="tab-mark" />
                    </button>
                  ))}
                </div>
                <div key={panel} className={spec ? 'eb-in mo-swap' : 'eb-trace'} role="tabpanel" id={`${tabs}panel`} aria-labelledby={`${tabs}${panel}`} tabIndex={0}>
                  {spec ? spec.show(result, openStep) : <StepTrace trace={trace} at={shown} onAt={(i) => !player.playing && player.open(i ?? -1)} shown={player.playing ? player.at + 1 : undefined} />}
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

function ProcessOf({ work, choice }: { work: RunWork; choice: BenchProps['choice'] }) {
  if (work.area === 'sap') {
    const ch = work.kind === 'erp' ? SAP_CHALLENGES.find((c) => c.id === work.challenge) : undefined
    const real = ch?.kind === 'case' ? ch : undefined
    return <Process kit={SAP_KIT} p={SAP_KIT.processes.find((x) => x.id === (work.kind === 'erp' ? real!.process : work.process))!} work={work} ch={real && { ...real, start: { ...real.start } }} choice={choice} />
  }
  const ch = work.kind === 'erp' ? LN_CHALLENGES.find((c) => c.id === work.challenge) : undefined
  const real = ch?.kind === 'case' ? ch : undefined
  return <Process kit={LN_KIT} p={LN_KIT.processes.find((x) => x.id === (work.kind === 'erp' ? real!.process : work.process))!} work={work} ch={real && { ...real, start: { ...real.start } }} choice={choice} />
}

/** The documents of the process, put in order by the reader. */
function Chain({ flow, work }: { flow: FlowDef; work: Extract<Work, { kind: 'flowbuild' }> }) {
  const { task, solve } = useGuide()
  const names = flow.stages.map((s) => s.name)
  const [from, to] = work.range ?? [0, names.length - 1]
  const last = Math.max(0, from - 2)
  const part = flow.stages.slice(last, to + 1)
  return (
    <Assemble
      items={part.map((s) => s.name)}
      given={part.map((_, i) => i + last < from)}
      about={work.recall ? undefined : part.map((s) => s.what)}
      on={task === work}
      noun="step"
      mixKey={flow.title + work.id}
      ask={(i) => ({ title: i ? `What comes after “${part[i - 1].name}”?` : work.ask, hints: [`Look at who does it and what it leaves behind: ${lower(part[i].what)}`, `It starts with “${part[i].name.split(' ')[0]}”.`] })}
      wrong={(item, i) => {
        const at = part.findIndex((s) => s.name === item)
        return `“${item}” comes ${at > i ? 'later' : 'earlier'}. ${part[at].what}`
      }}
      onDone={() => solve(`${part.map((s) => s.name).join(', then ')}. Each step starts from the document before it.`)}
    />
  )
}

/** The finished chain, with one question about it that is answered by choosing a step. */
function Point({ flow, work }: { flow: FlowDef; work: Extract<Work, { kind: 'chainpick' }> }) {
  const { task, before, done, solve, say } = useGuide()
  const on = task === work
  const [picked, setPicked] = useState<number | undefined>(before ? flow.stages.findIndex((s) => work.right.includes(s.name)) : undefined)
  useCue(on && !(done && !before) ? { above: true, target: 'chain', hints: work.hints } : undefined)
  const line = lineOf(flow.stages.length)
  return (
    <ol className={`as-chain as-line is-pick${line.split}`} style={line.style} data-guide="chain">
      {flow.stages.map((s, i) => {
        const chosen = picked === i
        const right = chosen && work.right.includes(s.name)
        const wrong = chosen && !right
        return (
          <li key={s.name} className={`as-slot is-full${right ? ' is-here mo-yes' : ''}${wrong ? ' is-out mo-no' : ''}${line.top(i)}`}>
            <span className="as-n" aria-hidden="true">
              {right ? <Check size={14} strokeWidth={3} /> : wrong ? <X size={14} strokeWidth={3} /> : i + 1}
            </span>
            <span className="as-text">
              <button
                type="button"
                className="as-open"
                aria-pressed={chosen}
                onClick={() => {
                  setPicked(i)
                  if (!on || done) return
                  if (work.right.includes(s.name)) solve(`${s.name}. ${s.what}`)
                  else say(`Not this one. ${s.name}: ${lower(s.what)}`)
                }}
              >
                <strong>{s.name}</strong>
                {chosen && <span className="visually-hidden">{right ? ', right' : ', not this one'}</span>}
              </button>
              {s.parts && <span className="as-about">{s.parts}</span>}
            </span>
            {chosen && <span className="as-verdict">{right ? 'Right, this is the one.' : 'Not this one.'}</span>}
          </li>
        )
      })}
    </ol>
  )
}

/** The bench of the Enterprise track: a business process, its documents and what they post. */
export function ErpBench({ lesson, choice }: BenchProps) {
  const { task, visit } = useGuide()
  const [on, setOn] = useState<{ work: Work; visit: number }>(() => ({ work: isWork(task) ? task : lesson.tasks.find(isWork)!, visit }))
  if (isWork(task) && visit !== on.visit) setOn({ work: task, visit })
  const { work } = on
  if (work.kind === 'flowbuild') return <Chain key={on.visit} flow={lesson.flow!} work={work} />
  if (work.kind === 'chainpick') return <Point key={on.visit} flow={lesson.flow!} work={work} />
  return <ProcessOf key={on.visit} work={work} choice={isWork(task) ? choice : undefined} />
}
