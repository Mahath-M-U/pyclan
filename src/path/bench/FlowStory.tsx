import { ArrowRight, Binary, BookOpen, Boxes, Brain, CircleCheck, ClipboardCheck, Database, DoorOpen, FileText, Filter, Hash, Inbox, ListOrdered, Network, PenLine, Route, ScrollText, Search, Server, ShieldCheck, Split, UserCheck, Wrench } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { createElement } from 'react'
import type { CSSProperties } from 'react'
import type { FlowDef } from '../tasks/types'

/** A picture for a stage, from the words of its name, then of its job. The first match wins. */
const ICONS: [RegExp, LucideIcon][] = [
  [/rule|instruction|policy|screen|guard/i, ScrollText],
  [/token/i, Hash],
  [/embed|vector/i, Binary],
  [/search|find|retriev|look/i, Search],
  [/split|chunk|cut/i, Split],
  [/context|document|passage/i, FileText],
  [/model|llm|agent|draft|answer|reply|write/i, Brain],
  [/tool|code|program|worker/i, Wrench],
  [/approve|person|staff|human/i, UserCheck],
  [/check|review|verify|test/i, ClipboardCheck],
  [/limit|permission|right|secur|protect/i, ShieldCheck],
  [/record|trace|log/i, PenLine],
  [/route|decide|plan/i, Route],
  [/gather|fetch|collect/i, Boxes],
  [/queue|message|event/i, ListOrdered],
  [/database|store|keep|data/i, Database],
  [/front door|gateway|entry|load balanc/i, DoorOpen],
  [/service|server|run/i, Server],
  [/filter/i, Filter],
  [/network|connect|call/i, Network],
  [/order|invoice|receipt|payment|request/i, Inbox],
  [/learn|read|train/i, BookOpen],
]
const iconOf = (s: FlowDef['stages'][number]) => (ICONS.find(([re]) => re.test(s.name)) ?? ICONS.find(([re]) => re.test(s.what)))?.[1] ?? CircleCheck

/** The pieces of an example, when it is a row of them such as tokens. */
const pieces = (x: string) => (x.includes(' | ') ? x.split(' | ') : undefined)

/**
 * One piece of work through the stages: a rail with every stage and a marker
 * that moves along it, and the stage at hand read out in full under it, with
 * what it takes in, what it hands on and, where there is one, the example as
 * it stands there.
 */
export function FlowStory({ flow, at, onOpen }: { flow: FlowDef; at: number; onOpen: (i: number) => void }) {
  const n = flow.stages.length
  const shown = Math.max(0, Math.min(at, n - 1))
  const ran = at >= 0
  // The marker sits on the start before a run, then on the stage at work. Columns: start, stages, end.
  const place = ((ran ? at + 1 : 0) + 0.5) / (n + 2)
  return (
    <div className="fs" data-guide-clear="">
      <div className="fs-rail" style={{ '--columns': n + 2 } as CSSProperties}>
        {/* Clip the completed line so the spacing between its dots stays constant. */}
        <span className="fs-track" aria-hidden="true">
          <i style={{ clipPath: `inset(0 ${(1 - place) * 100}% 0 0)` }} />
        </span>
        <span className="fs-slide" style={{ translate: `${place * 100}% 0` }} aria-hidden="true">
          <i className={`fs-dot${ran ? '' : ' is-idle'}`} />
        </span>
        <div className={`fs-end${ran ? ' is-over' : ' is-here'}`}>
          <span className="fs-end-dot" aria-hidden="true" />
          <span>{flow.start}</span>
        </div>
        {flow.stages.map((x, i) => {
          return (
            <button key={x.name} type="button" data-guide={`stage-${i}`} className={`fs-node${i === at ? ' is-here' : ''}${i < at ? ' is-over' : ''}${!ran && i === 0 ? ' is-next' : ''}`} aria-pressed={i === shown} onClick={() => onOpen(i)}>
              <span className="fs-icon" aria-hidden="true">
                {createElement(iconOf(x), { size: 20, strokeWidth: 1.75 })}
              </span>
              <span className="fs-name">
                <span className="fs-n">{i + 1}</span>
                {x.name}
              </span>
              {x.parts && <span className="fs-parts">{x.parts}</span>}
            </button>
          )
        })}
        <div className={`fs-end${at >= n - 1 ? ' is-over' : ''}`}>
          <span className="fs-end-dot" aria-hidden="true" />
          <span>{flow.end}</span>
        </div>
      </div>

      <div className="fs-body">
        {flow.sample && (
          <section className="fs-sample" aria-label="The example that goes through">
            <p className="fs-label">The example</p>
            <p className="fs-quote">{flow.sample}</p>
          </section>
        )}
        {/* A narrow bench shows the stage at hand. A wide one has room for all of them, each under its place on the rail. */}
        <div className="fs-stages">
          {flow.stages.map((x, i) => {
            const chips = x.example ? pieces(x.example) : undefined
            return (
              <section key={x.name} className={`fs-stage${i === shown ? ' is-shown' : ''}`} aria-label={`Stage ${i + 1} of ${n}: ${x.name}`} aria-current={i === shown ? 'step' : undefined}>
                <div className="fs-stage-head">
                  <span className="fs-icon is-big" aria-hidden="true">
                    {createElement(iconOf(x), { size: 22, strokeWidth: 1.75 })}
                  </span>
                  <div>
                    <p className="fs-label">{!ran && i === 0 ? `It starts here: stage 1 of ${n}` : `Stage ${i + 1} of ${n}`}</p>
                    <h4>{x.name}</h4>
                  </div>
                </div>
                <p className="fs-what">{x.what}</p>
                <p className="fs-hand">
                  <span>{i === 0 ? flow.start : flow.stages[i - 1].name}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                  <strong>{x.name}</strong>
                  <ArrowRight size={14} aria-hidden="true" />
                  <span>{i === n - 1 ? flow.end : flow.stages[i + 1].name}</span>
                </p>
                {x.example && (
                  <div className="fs-example">
                    <p className="fs-label">In the example</p>
                    {chips ? (
                      <ol className="fs-chips" aria-label="The pieces, in order">
                        {chips.map((c, k) => (
                          <li key={k}>{c}</li>
                        ))}
                      </ol>
                    ) : (
                      <p className="fs-quote">{x.example}</p>
                    )}
                  </div>
                )}
              </section>
            )
          })}
        </div>
        {!ran && <p className="fs-tip">Press Run to send it through, or click any stage to read it.</p>}
        <p className="visually-hidden" aria-live="polite">
          {ran ? `Stage ${shown + 1} of ${n}: ${flow.stages[shown].name}` : ''}
        </p>
      </div>
    </div>
  )
}
