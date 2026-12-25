import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { FileCode2, Play, Square } from 'lucide-react'
import { CodeLine } from '../../components/CodeLine'
import { PythonLoading } from '../../components/PythonLoading'
import { LIMITS, cleanText } from '../../lib/input'
import { useDraft } from '../../lib/storage/drafts'
import { pythonReady, usePythonName } from '../../lib/pythonRunner'
import type { BenchProps } from '../guide/Lesson'
import { Placeholder } from '../guide/Placeholder'
import { useCue, useGuide, usePlayer, useReplay } from '../guide/guide'
import { changed } from '../tasks/python'
import type { Task, TaskKind } from '../tasks/types'
import { CodeEditor } from './CodeEditor'
import { Interpreter, printedBy } from './Interpreter'
import { printed, sameEnd, trace } from './tracer'
import type { RunState, Traced } from './tracer'

type Work = Extract<Task, { kind: 'watch' | 'type' | 'gap' | 'outcome' | 'change' | 'write' }>
const KINDS: TaskKind[] = ['watch', 'type', 'gap', 'outcome', 'change', 'write']
const isWork = (t: Task): t is Work => KINDS.includes(t.kind)

const GAP = '____'
const withGap = (code: string[], gap: number, line: string) => code.map((l, i) => (i === gap ? l.replace(/\S.*$/, () => line) : l)).join('\n')

function opening(t: Work, before: boolean): string {
  if (t.kind === 'gap') return before ? t.code.join('\n') : withGap(t.code, t.gap, GAP)
  if (t.kind === 'write') return t.starter.length ? `${t.starter.join('\n')}\n\n` : ''
  if (t.kind === 'change' && before) return changed(t).join('\n')
  return t.code.join('\n')
}

const STATE: Record<RunState, string> = {
  idle: '',
  loading: 'Loading Python…',
  running: 'Running…',
  failed: 'Python could not load. Check your connection and run it again.',
  timeout: 'Stopped after 30 seconds. Is there a loop that never ends?',
}

/** Says what went wrong in a run, in words, for a line that does not belong there. */
const mishap = (t: Traced) => (t.error ? `Python stops with ${/^[AEIOU]/.test(t.error) ? 'an' : 'a'} ${t.error}. The last line in the terminal says why.` : 'It runs, but it does not end the way it should. Compare what each name holds.')

/** The editor, the program from the inside and the terminal, for one step of the lesson. */
function Program({ lesson, work, choice, startOver }: { lesson: string; work: Work; choice: BenchProps['choice']; startOver: boolean }) {
  const { task, before, done, solve, say, miss } = useGuide()
  const on = task === work
  const [first] = useState(() => opening(work, before))
  // What the reader types is kept on their device. A program that is only read is always the one of the lesson.
  const editable = work.kind !== 'type' && work.kind !== 'outcome'
  const [draft, setCode, resetDraft] = useDraft(`path:${lesson}:${work.id}`, first)
  const code = editable ? draft : first
  // Reset in the lesson sets the bench up again, and brings the program back.
  const drop = useRef(startOver ? resetDraft : undefined)
  useEffect(() => {
    drop.current?.()
    drop.current = undefined
  }, [])
  const [traced, setTraced] = useState<Traced>()
  const pythonName = usePythonName()
  const [state, setState] = useState<RunState>('idle')
  const [reason, setReason] = useState<string>()
  const [share, setShare] = useState(0)
  const [ran, setRan] = useState('')
  const [guess, setGuess] = useState('')
  const stop = useRef<(() => void) | null>(null)
  const id = useId()
  const expect = work.kind === 'type' || work.kind === 'write' ? work.expect : undefined
  const input = work.kind === 'outcome' || work.kind === 'change' ? undefined : work.input
  const count = traced?.moments.length ?? 0
  const player = usePlayer(count, count > 60 ? 160 : count > 24 ? 380 : 900, () => on && work.kind === 'watch' && traced && !traced.error && solve())
  const { play } = player
  useReplay(() => traced && play())
  useEffect(() => () => stop.current?.(), [])
  const busy = state === 'loading' || state === 'running'

  const run = useCallback(
    (text: string, then?: (t: Traced) => void) => {
      if (!text.trim()) return
      const tail = work.kind === 'write' && work.tail ? `\n\n${work.tail.join('\n')}\n` : ''
      stop.current = trace({
        code: text + tail,
        input,
        onProgress: setShare,
        onState: (now, why) => {
          setState(now)
          setReason(why)
        },
        onDone: (t) => {
          stop.current = null
          setTraced(t)
          setRan(text)
          play()
          then?.(t)
        },
      })
    },
    [work, input, play],
  )

  /** Runs the program as it should be, and compares the two ends. */
  const compare = (mine: Traced, whole: string[], then: (theirs: Traced) => void) => {
    stop.current = trace({ code: whole.join('\n'), input, onState: () => {}, onDone: then })
    return mine
  }

  const judge = (text: string, t: Traced) => {
    if (!on) return
    if (work.kind === 'write') {
      if (printed(t, work.expect)) solve()
      else say(t.error ? mishap(t) : t.output.trim() ? 'It runs, but it prints something else. Compare the terminal with the lines it should print.' : 'It runs, but it prints nothing. Does it use print()?')
    } else if (work.kind === 'gap') {
      const right = work.code.join('\n')
      if (text.includes(GAP)) say('The gap is still there. Choose a line for it, or type one.')
      else if (text.trim() === right.trim()) solve()
      else compare(t, work.code, (theirs) => (sameEnd(t, theirs) ? solve() : say(mishap(t))))
    } else if (work.kind === 'change') {
      const value = (x: Traced) => x.final.find((n) => n.name === work.watch)?.value
      compare(t, changed(work), (theirs) => {
        if (t.error && !theirs.error) say(mishap(t))
        else if (value(t) === value(theirs) && text.trim() !== work.code.join('\n').trim()) solve()
        else say(value(t) === undefined ? `\`${work.watch}\` is gone. Reset brings the program back.` : text.trim() === work.code.join('\n').trim() ? `It ran, and \`${work.watch}\` is still ${value(t)}. Nothing in the code has changed yet.` : `\`${work.watch}\` is ${value(t)} now. That works too, but try the exact change.`)
      })
    }
  }
  const runMine = () => {
    say(undefined)
    run(code, (t) => judge(code, t))
  }

  // An answer chosen in the guide: put the line in and run it, or run the program to see how it ends.
  const heard = useRef(0)
  const answer = (i: number) => {
    if (work.kind === 'gap') {
      const text = withGap(work.code, work.gap, work.options[i])
      setCode(text)
      run(text, (t) => judge(text, t))
    } else if (work.kind === 'outcome') {
      run(code, () => {
        if (i === work.answer) solve()
        else {
          say(`It ends with ${work.options[work.answer]}. ${work.why ?? ''} You will see this one again before the lesson ends.`)
          miss()
        }
      })
    }
  }
  const chosen = useRef(answer)
  useEffect(() => {
    chosen.current = answer
  })
  useEffect(() => {
    if (!on || !choice || choice.n === heard.current) return
    heard.current = choice.n
    chosen.current(choice.i)
  }, [choice, on])

  // Once Python is there, a change runs by itself as soon as the typing stops.
  const later = useRef(0)
  const edit = (text: string) => {
    setCode(text)
    window.clearTimeout(later.current)
    if (on && work.kind === 'change' && pythonReady()) later.current = window.setTimeout(() => run(text, (t) => judge(text, t)), 900)
  }
  useEffect(() => () => window.clearTimeout(later.current), [])

  const lines = guess.replace(/\s+$/, '').split('\n').map((l) => l.trimEnd())
  const checkGuess = (e?: FormEvent) => {
    e?.preventDefault()
    if (work.kind !== 'type' || !guess.trim() || busy) return
    const off = work.expect.findIndex((l, i) => l !== lines[i])
    if (lines.length === work.expect.length && off < 0) {
      say(undefined)
      run(code, () => solve())
    } else say(lines.length !== work.expect.length ? `You typed ${lines.length} ${lines.length === 1 ? 'line' : 'lines'}. It prints ${work.expect.length}.` : `Look at line ${off + 1} again. Capitals, quotes and spaces count.`)
  }

  const guessing = on && work.kind === 'type' && !done && !before && !traced
  const options = on && !done && !before && (work.kind === 'gap' || (work.kind === 'outcome' && !choice)) ? work.options.map((label) => ({ label, code: work.kind === 'gap' })) : undefined
  /** An answer comes before the run that would give it away. */
  const locked = guessing || !!(options && work.kind === 'outcome')
  const unrun = work.kind === 'write' || (work.kind === 'change' && code !== work.code.join('\n') && code !== ran)
  useCue(
    !on
      ? undefined
      : work.kind === 'write'
        ? { above: true, target: 'code', text: 'Write it in the editor and run it. The lines it should print stand under the terminal.', hints: [work.hint, `It has to print \`${work.expect[work.expect.length - 1]}\` in the end. Print what you have so far to see how close you are.`] }
        : work.kind === 'change'
          ? { above: true, target: unrun && !busy ? 'run' : 'line', text: `Then run it and watch \`${work.watch}\`.` }
          : { above: true, target: work.target, options, text: work.kind === 'type' ? 'Type it exactly as the terminal would show it.' : work.kind === 'gap' ? 'Try a line and see what Python makes of it. You can also type your own.' : undefined },
  )

  const at = player.at
  const now = traced && ran === code && at >= 0 ? traced.moments[at]?.line : undefined
  const bad = traced && ran === code && !player.playing ? traced.moments.find((m) => m.error && traced.error)?.line : undefined
  const mark = work.kind === 'gap' ? { line: work.gap, name: 'gap' } : work.kind === 'change' ? { line: work.line, name: 'line' } : undefined
  const shown = traced ? printedBy(traced, player.playing || at >= 0 ? at : count - 1) : ''

  // A long program scrolls inside the editor, so the line that runs is brought into view there, without moving the page.
  const sheet = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const box = sheet.current
    const line = box?.querySelector('.pb-line.is-now')
    if (!box || !line || now === undefined) return
    // The line may still be on its way there, so its number says where it lands, not where it is.
    const row = line.getBoundingClientRect().height
    const top = 14 + (now - 1) * row
    if (top < box.scrollTop || top + row > box.scrollTop + box.clientHeight) box.scrollTop = top - box.clientHeight / 2
  }, [now])

  return (
    <div className="pb">
      <section className="pb-code" aria-label="Editor">
        <header className="bn-head is-code">
          <h3>
            <FileCode2 size={15} aria-hidden="true" />
            hello.py
          </h3>
          <span className="pb-keys" aria-hidden="true">
            Ctrl + Enter
          </span>
          {busy ? (
            <button type="button" className="console-run" onClick={() => { stop.current?.(); setState('idle') }}>
              <Square size={13} aria-hidden="true" /> Stop
            </button>
          ) : (
            <button type="button" className="console-run is-main" data-guide="run" disabled={!code.trim() || locked} onClick={runMine}>
              <Play size={13} aria-hidden="true" /> Run
            </button>
          )}
        </header>
        <div ref={sheet} className="pb-scroll" data-guide="code">
          <CodeEditor label="hello.py, the program of this step" value={code} readOnly={work.kind === 'type' || work.kind === 'outcome'} onChange={edit} onRun={runMine} now={now} bad={bad} mark={mark && mark.line < code.split('\n').length ? mark : undefined} />
          {work.kind === 'write' && work.tail && (
            <div className="pb-tail">
              <p>These lines run after yours:</p>
              <pre>
                {work.tail.map((l, i) => (
                  <CodeLine key={i} line={l} />
                ))}
              </pre>
            </div>
          )}
        </div>
      </section>
      <div className="pb-right">
        <Interpreter traced={traced} player={player} watch={work.kind === 'change' ? work.watch : undefined} source={code} same={ran === code} loading={busy && !traced} waiting={locked} onRun={runMine} />
        <section className="pb-term" aria-label="Terminal" data-guide="terminal" data-guide-clear>
          <header className="bn-head is-code">
            <h3>Terminal</h3>
            <span role="status" className={state === 'failed' || state === 'timeout' ? 'is-bad' : undefined}>
              {[(state === 'loading' && !pythonReady() ? 'Loading' : state === 'failed' || state === 'timeout' ? 'Did not run' : STATE[state]) || (traced && !player.playing ? (traced.error ? 'Stopped by an error' : 'Ran') : ''), pythonName].filter(Boolean).join(' · ')}
            </span>
          </header>
          {guessing ? (
            <form data-guide="predict" className="pb-guess" onSubmit={checkGuess}>
              <label htmlFor={id}>Your prediction{work.expect.length > 1 && `, ${work.expect.length} lines`}</label>
              <textarea
                id={id}
                value={guess}
                rows={work.expect.length}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                maxLength={LIMITS.stdin}
                onChange={(e) => setGuess(cleanText(e.target.value, LIMITS.stdin))}
                onKeyDown={(e) => {
                  // One line needs no new line, so Enter checks it. With more, Ctrl or Cmd is needed.
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing && (work.expect.length === 1 || e.ctrlKey || e.metaKey)) checkGuess(e)
                }}
              />
              <span>
                <button type="submit" className="console-run is-main" disabled={!guess.trim() || busy}>
                  Check and run
                </button>
                <button
                  type="button"
                  className="console-run"
                  disabled={busy}
                  onClick={() =>
                    run(code, () => {
                      say(`This is what it prints. ${work.expect.length > 1 ? 'Go through the lines' : 'Go through it'} with the arrows to see why. You will be asked again before the lesson ends.`)
                      miss()
                    })
                  }
                >
                  I am not sure, run it
                </button>
              </span>
            </form>
          ) : (
            <div className="pb-out" data-guide="predict" tabIndex={0} role="group" aria-label="What the program printed">
              {state === 'loading' && !pythonReady() ? (
                <PythonLoading share={share} />
              ) : state === 'failed' || state === 'timeout' ? (
                <p className="pb-empty" role="alert">{reason ?? STATE[state]}</p>
              ) : traced ? (
                <pre className={traced.error && !player.playing ? 'is-bad' : undefined}>{shown || (player.playing ? '' : at >= 0 && at < count - 1 ? '(Nothing printed yet.)' : '(It printed nothing.)')}</pre>
              ) : busy ? (
                <Placeholder state="loading" shape="code" title="Running the program" />
              ) : (
                <Placeholder state="idle" shape="code" text={pythonReady() ? 'Press Run to see what it prints.' : 'Press Run. It runs on your device, and the first run downloads Python (up to 14 MB).'} />
              )}
            </div>
          )}
          {work.kind === 'write' && expect && (
            <div className="pb-goal">
              <p>It should print{work.input ? ', with the answers typed for you' : ''}:</p>
              <pre>{expect.join('\n')}</pre>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

/** The step last on this bench. Only Reset sets the bench up anew on that same step, so that is how it is told. */
let last: { lesson: string; task: string; visit: number } | undefined

/** The bench of the Python track. Questions between the steps leave the last program where it is. */
export function PythonBench({ lesson, choice }: BenchProps) {
  const { task, visit } = useGuide()
  const [on, setOn] = useState<{ work: Work; visit: number }>(() => ({ work: isWork(task) ? task : lesson.tasks.find(isWork)!, visit }))
  // Not from the visit count alone: the bench is also set up anew when it moves on the page, and the draft must survive that.
  const [reset] = useState(() => (isWork(task) && last?.lesson === lesson.id && last.task === task.id && visit === last.visit + 1 ? visit : undefined))
  useEffect(() => {
    last = { lesson: lesson.id, task: task.id, visit }
  })
  if (isWork(task) && visit !== on.visit) setOn({ work: task, visit })
  return <Program key={on.visit} lesson={lesson.id} work={on.work} choice={choice} startOver={on.visit === reset} />
}
