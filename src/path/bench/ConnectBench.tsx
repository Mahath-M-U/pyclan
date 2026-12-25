import { useEffect, useMemo, useRef, useState } from 'react'
import { Play, Undo2 } from 'lucide-react'
import '../../integration/connect.css'
import { CONNECT_CASES } from '../../integration/connectCases'
import { LayerMap } from '../../integration/LayerMap'
import { pathOf } from '../../integration/layers'
import type { NodeState } from '../../integration/callView'
import { callTrace, DEFAULT_CALL } from '../../integration/callTrace'
import type { Place } from '../../integration/callTrace'
import { planFor } from '../../integration/plan'
import type { LayerId } from '../../integration/plan'
import { Changed } from '../../motion/Changed'
import type { BenchProps } from '../guide/Lesson'
import { Placeholder } from '../guide/Placeholder'
import { useCue, useGuide, usePlayer, useReplay } from '../guide/guide'
import type { Cue } from '../guide/guide'
import { callStop, evidenceStop, layerState, scrub } from '../inspect/call'
import type { CallStop } from '../inspect/call'
import { Inspector } from '../inspect/Inspector'
import { lower } from '../tasks/kit'
import type { PathLesson, Task } from '../tasks/types'

type Work = Extract<Task, { kind: 'layer' | 'fault' | 'layerfix' | 'callrun' | 'callbreak' }>
const KINDS: Task['kind'][] = ['layer', 'fault', 'layerfix', 'callrun', 'callbreak']
const isWork = (t: Task): t is Work => KINDS.includes(t.kind)

/** What the caller does with a status like this one. */
const again = (code: string) => (/^(429|5\d\d)|no answer/i.test(code) ? 'Sent three times with pauses, and then given up.' : 'Not sent again. The same request would get the same answer.')

/** The last word of the call: the status and the body, or why there is none. */
function Answer({ playing, stop, ok, undecided }: { playing: boolean; stop?: CallStop; ok?: { code?: string; lines: string[] }; undecided?: string }) {
  const code = stop?.code ?? ok?.code
  return (
    <section className="bn-panel cn-answer" aria-label="What came back" role="status">
      <div className="bn-head">
        <h3>What came back</h3>
        {!playing && code && <span className={`cn-code ${stop ? 'is-bad mo-no' : 'mo-yes'}`}>{code}</span>}
      </div>
      {playing ? (
        <Placeholder state="loading" shape="code" title="Waiting for the answer" />
      ) : !code ? (
        <Placeholder state="idle" shape="code" text="Send a call to see the status code and the body of the answer." />
      ) : (
        <div className="cn-said mo-swap">
          {undecided && <p>Nothing is decided at “{undecided}” yet. Left like this, a real system answers:</p>}
          <pre>{(stop?.body ?? ok!.lines.map(scrub)).join('\n') || '(no body)'}</pre>
          <p>{stop ? `Said by ${stop.by}. ${again(stop.code)}` : 'One try. The call went through every layer.'}</p>
        </div>
      )}
    </section>
  )
}

/** Two platforms, the layers between them, and a call that has to get through all of them. */
function Route({ lesson, work, choice }: { lesson: PathLesson; work: Work; choice: BenchProps['choice'] }) {
  const { task, before, done, solve, say, paused } = useGuide()
  const c = CONNECT_CASES.find((x) => x.id === lesson.connect)!
  const p = useMemo(() => planFor(c.from, c.to, c.options)!, [c])
  const path = pathOf(p)
  const role = (id: LayerId) => p.layers.find((l) => l.id === id)!
  const on = task === work
  const over = done && !before

  const [selected, setSelected] = useState<LayerId | undefined>(work.kind === 'layer' ? work.layer : undefined)
  const [guesses, setGuesses] = useState<LayerId[]>(work.kind === 'fault' && before ? [work.answer] : [])
  const [cut, setCut] = useState<LayerId>()
  const [seen, setSeen] = useState(false)

  // Layers that are decided later in the lesson stay empty until then.
  const steps = lesson.tasks.filter((t) => t.kind === 'layer')
  const from = steps.findIndex((t) => t === work)
  const right = work.kind === 'layer' && (done || before)
  const open: LayerId[] = work.kind === 'callrun' ? work.open : work.kind === 'layer' ? steps.slice(right ? from + 1 : from).map((t) => t.layer) : []
  const fixed = work.kind === 'layerfix' && choice?.i === work.answer
  const broken = work.kind === 'layerfix' && !fixed && !before && c.group === 'Find the fault' ? c.broken : cut
  const stop = path.findIndex((l) => open.includes(l.id) || l.id === broken)
  const ends = stop < 0 ? path.length : stop

  const player = usePlayer(ends + 1, 520, () => {
    if (cut) return setSeen(true)
    if (!on || done || before) return
    if (work.kind === 'callrun') return solve(stop < 0 ? `The call arrived through ${path.length} layers. ${c.takeaway}` : `It stops at “${lower(path[stop].role)}”: nothing is decided there yet. ${work.open.length} layers are open, and you fill them one by one.`)
    if (work.kind === 'layerfix' && fixed) return solve(`The call arrived. ${c.takeaway}`)
    if (work.kind === 'callbreak' && seen) return solve('It goes through again. When a call fails in a real project, ask at which layer it stops. The answer names the repair.')
  })
  const send = () => {
    setSelected(undefined)
    player.play()
  }
  useReplay(send)

  // An answer from the guide: a wrong one is explained, a right one takes its place on the picture.
  const heard = useRef(choice?.n ?? 0)
  useEffect(() => {
    if (!on || !choice || choice.n === heard.current) return
    heard.current = choice.n
    if (work.kind !== 'layer' && work.kind !== 'layerfix') return
    if (choice.i !== work.answer) say(work.whyNot[choice.i])
    else if (work.kind === 'layer') solve(work.why)
    else player.play()
  })

  const states: Partial<Record<Place, NodeState>> = {}
  if (player.at >= 0) {
    path.forEach((l, i) => {
      if (i < player.at) states[l.id] = 'passed'
      else if (i === player.at) states[l.id] = i === stop ? 'failed' : 'now'
    })
    if (stop < 0 && player.at === path.length) states.to = 'passed'
  }
  const at = player.at >= 0 ? path[player.at] : undefined
  const failed = stop >= 0 && player.at === stop

  // A case brings what its systems said. Any other stop is worked out from the route.
  const stopOf = (id: LayerId) => (c.group === 'Find the fault' && id === c.broken ? evidenceStop(c.evidence[0]) : callStop(p, id))
  const whole = useMemo(() => callTrace(p, DEFAULT_CALL).output, [p])
  const ran = player.at >= 0
  const stoppedAt = ran && stop >= 0 && player.at >= stop ? path[stop].id : undefined
  // Until the broken layer of a case is found, nothing here points at it.
  const searching = work.kind === 'fault' && !done && !before
  /** The call waits, and the reader clicked a layer meanwhile. */
  const looking = player.playing && paused && !!selected
  const shownLayer = searching ? undefined : player.playing && !looking ? path[Math.min(Math.max(player.at, 0), path.length - 1)].id : (selected ?? (ran ? path[stop >= 0 ? stop : path.length - 1].id : work.kind === 'fault' ? work.answer : undefined))
  const stopHere = shownLayer && (shownLayer === stoppedAt || (!cut && shownLayer === broken)) ? stopOf(shownLayer) : undefined
  const firstOpen = path.findIndex((l) => open.includes(l.id))
  const unreached = stoppedAt && path.findIndex((l) => l.id === shownLayer) > stop
  const closed =
    !shownLayer || firstOpen < 0
      ? unreached
        ? `The call never got this far. It stopped at “${lower(path[stop].role)}”.`
        : undefined
      : open.includes(shownLayer)
        ? 'Not chosen yet. Choose it, and what crosses here shows.'
        : path.findIndex((l) => l.id === shownLayer) > firstOpen || shownLayer === 'watch'
          ? 'Shows once the layers before it are chosen.'
          : undefined
  const groups = shownLayer ? layerState(p, { layer: shownLayer, stop: stopHere, explain: Boolean(cut) || work.kind === 'fault', closed }) : []
  const runs = work.kind === 'callrun' || work.kind === 'callbreak'
  const tail = ran && player.at >= ends

  let cue: Cue | undefined
  switch (work.kind) {
    case 'callrun':
      cue = { above: true, target: 'run', hints: ['Press the button and follow the call from layer to layer.'] }
      break
    case 'layer':
      cue = { above: true, target: `layer-${work.layer}`, options: work.options.map((label) => ({ label })), hints: ['Which one gives this call what it needs, and nothing more?'] }
      break
    case 'layerfix':
      cue = fixed ? undefined : { above: true, target: `layer-${c.group === 'Find the fault' ? c.broken : ''}`, options: work.options.map((label) => ({ label })), hints: ['Repair the cause. Do not open a door that was closed on purpose.'] }
      break
    case 'fault': {
      const first = c.group === 'Find the fault' ? c.evidence[0].label : ''
      cue = { above: true, target: 'map', text: 'Read what the systems say, then click the layer that is broken.', hints: [`Start with “${first}”. How far did the call get before something refused it?`, 'Everything before that point works. Everything after it was never asked.'] }
      break
    }
    case 'callbreak':
      cue = !cut
        ? seen
          ? { above: true, target: 'run', title: 'Send it again', text: 'Every layer is back.' }
          : { above: true, target: 'map', text: 'Click any layer that you built. You can put it back.' }
        : seen
          ? { above: true, target: 'mend', title: `It stopped at “${lower(role(cut).role)}”`, text: `${role(cut).fail.sign} ${role(cut).fail.fix}` }
          : { above: true, target: 'run', title: 'Send a call without it', text: 'What will you see?' }
  }
  useCue(on && !over ? cue : undefined)

  return (
    <div className={`cn${c.group === 'Find the fault' ? ' has-evidence' : ''}`}>
      <div className="fb-bar">
        <p className="cn-now" aria-live="polite">
          <Changed value={failed ? `Stopped at “${lower(at!.role)}”. ${open.includes(at!.id) ? 'Nothing is there yet.' : at!.fail.sign}` : at ? `${at.role}: ${at.name}` : player.at >= path.length ? 'The call has arrived.' : `${p.from.name} calls ${p.to.name}`} />
        </p>
        {cut && (
          <button
            type="button"
            className="console-run mo-press"
            data-guide="mend"
            disabled={player.playing}
            onClick={() => {
              setCut(undefined)
              player.open(-1)
            }}
          >
            <Undo2 size={15} aria-hidden="true" />
            Put it back
          </button>
        )}
        {runs && (
          <button type="button" className="console-run is-main mo-press" data-guide="run" onClick={send} disabled={player.playing}>
            <Play size={15} aria-hidden="true" />
            {player.playing ? 'On its way…' : 'Send a call'}
          </button>
        )}
      </div>
      {c.group === 'Find the fault' && (
        <dl className="cn-evidence" data-guide="evidence" data-guide-clear="">
          {c.evidence.map((e) => (
            <div key={e.label}>
              <dt>{e.label}</dt>
              <dd>
                <pre>{e.text}</pre>
              </dd>
            </div>
          ))}
        </dl>
      )}
      <div className="cn-body">
        <div className="cn-map" data-guide="map" data-guide-clear="">
          <LayerMap
            p={p}
            selected={selected}
            still
            hidden={open}
            broken={cut}
            states={states}
            changed={right && work.kind === 'layer' ? [work.layer] : []}
            marks={Object.fromEntries(guesses.map((g) => [g, work.kind === 'fault' && g === work.answer ? 'right' : 'wrong']))}
            onSelect={(id) => {
              setSelected(id)
              if (player.playing) return
              if (work.kind === 'fault' && on && !done && !guesses.includes(id)) {
                setGuesses([...guesses, id])
                if (id === work.answer) solve(`Yes: ${lower(role(id).role)}. ${role(id).what}`)
                else say(`${role(id).role}: ${work.whyNot[id] ?? 'Nothing in the evidence points here.'}`)
              }
              if (work.kind === 'callbreak' && id !== 'watch') {
                setCut(id)
                setSeen(false)
                player.open(-1)
              }
            }}
          />
          {selected && !open.includes(selected) && (!player.playing || looking) && (
            <p className="cn-about mo-swap">
              <strong>{role(selected).name}.</strong> {role(selected).what}
            </p>
          )}
        </div>
        <div className="cn-side" data-guide="answer">
          {(runs || ran) && <Answer playing={player.playing} stop={tail && stop >= 0 ? stopOf(path[stop].id) : undefined} ok={tail && stop < 0 ? whole : undefined} undecided={tail && stop >= 0 && open.includes(path[stop].id) ? lower(path[stop].role) : undefined} />}
          <Inspector
            title={shownLayer ? role(shownLayer).role : 'At each layer'}
            groups={groups}
            idle={shownLayer ? undefined : searching ? 'Read what the systems say. What crosses each layer shows once you have found the broken one.' : 'Send a call, or click a layer, to see what crosses it.'}
          />
        </div>
      </div>
    </div>
  )
}

/** The bench for connecting two systems. */
export function ConnectBench({ lesson, choice }: BenchProps) {
  const { task, visit } = useGuide()
  const [on, setOn] = useState<{ work: Work; visit: number }>(() => ({ work: isWork(task) ? task : lesson.tasks.find(isWork)!, visit }))
  if (isWork(task) && visit !== on.visit) setOn({ work: task, visit })
  const { work } = on
  return <Route key={on.visit} lesson={lesson} work={work} choice={isWork(task) ? choice : undefined} />
}
