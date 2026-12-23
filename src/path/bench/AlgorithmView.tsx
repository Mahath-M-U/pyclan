import { useEffect, useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { numbered, parse } from './algorithm'
import type { Block } from './algorithm'

/** A sentence with its marked pieces of code shown as code. */
function Words({ text }: { text: string }) {
  return (
    <>
      {text.split('\u0001').map((piece, i) => {
        if (i === 0) return piece
        const [inside, after] = piece.split('\u0002')
        return (
          <span key={i}>
            <code>{inside}</code>
            {after}
          </span>
        )
      })}
    </>
  )
}

/** Keeps the part for the line that runs in view inside the panel, without moving the page. */
function useFollow(now: number | undefined) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = box.current
    const on = root?.querySelector<HTMLElement>('.is-now')
    const panel = root?.closest<HTMLElement>('.pb-hood-body')
    if (!on || !panel) return
    const a = on.getBoundingClientRect()
    const b = panel.getBoundingClientRect()
    if (a.top < b.top || a.bottom > b.bottom) panel.scrollTop += a.top - b.top - (b.height - a.height) / 2
  }, [now])
  return box
}

/** The program as numbered steps in plain words. The step of the line that runs is marked. */
export function Algorithm({ source, now }: { source: string; now?: number }) {
  const steps = useMemo(() => numbered(parse(source)), [source])
  const box = useFollow(now)
  if (!steps.length) return <p className="pb-empty">Write a line of Python to see its steps here.</p>
  return (
    <div ref={box}>
      <p className="pb-hood-note">The program as steps in plain words, read from its code. Indented steps belong to the one above them.</p>
      <ol className="al-steps">
        {steps.map((s) => (
          <li key={s.n} className={s.line === now ? 'is-now' : undefined} style={{ paddingLeft: s.depth * 18 }}>
            <span className="al-n">{s.n}</span>
            <span>
              <Words text={s.text} />
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}

function Node({ kind, line, now, children }: { kind: string; line?: number; now?: number; children: ReactNode }) {
  return <div className={`fc-node is-${kind}${line !== undefined && line === now ? ' is-now' : ''}`}>{children}</div>
}

function Blocks({ blocks, now }: { blocks: Block[]; now?: number }) {
  return (
    <div className="fc-col">
      {blocks.map((b, i) => (
        <div className="fc-item" key={i}>
          {b.type === 'step' ? (
            <Node kind={b.end ? 'end-step' : 'step'} line={b.line} now={now}>
              <Words text={b.text} />
            </Node>
          ) : b.type === 'choice' ? (
            <div className="fc-choice">
              <Node kind="decision" line={b.line} now={now}>
                <Words text={b.text} />
              </Node>
              <div className="fc-branches">
                {b.branches.map((br, j) => (
                  <div className="fc-branch" key={j}>
                    <span className="fc-label">{j === 0 ? 'Yes' : j === b.branches.length - 1 && br.label === 'Otherwise' ? 'No' : <Words text={`No. ${br.label}`} />}</span>
                    {br.body.length ? <Blocks blocks={br.body} now={now} /> : <span className="fc-skip">Nothing to do</span>}
                  </div>
                ))}
              </div>
            </div>
          ) : b.type === 'loop' ? (
            <div className="fc-loop">
              <Node kind="loop" line={b.line} now={now}>
                <Words text={b.text} />
              </Node>
              <div className="fc-loop-body">
                <span className="fc-label">Each round</span>
                <Blocks blocks={b.body} now={now} />
                <span className="fc-back">Back to the top for the next round. When there are no more, go on below.</span>
              </div>
            </div>
          ) : (
            <div className="fc-group">
              <Node kind="group" line={b.line} now={now}>
                <Words text={b.text} />
              </Node>
              {b.body.length > 0 && <Blocks blocks={b.body} now={now} />}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

/** The program as a flowchart: steps, decisions with their branches, and loops that go round. */
export function Flowchart({ source, now }: { source: string; now?: number }) {
  const blocks = useMemo(() => parse(source), [source])
  const box = useFollow(now)
  if (!blocks.length) return <p className="pb-empty">Write a line of Python to see its flowchart here.</p>
  return (
    <div ref={box} className="fc" role="img" aria-label="Flowchart of the program. The same steps are in the Algorithm view as a list.">
      <div className="fc-node is-terminal">Start</div>
      <div className="fc-item">
        <Blocks blocks={blocks} now={now} />
      </div>
      <div className="fc-item">
        <div className="fc-node is-terminal">End</div>
      </div>
    </div>
  )
}
