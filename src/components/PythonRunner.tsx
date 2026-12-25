import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Eraser, Play, RotateCcw, Square } from 'lucide-react'
import { pythonReady, runPython, usePythonName } from '../lib/pythonRunner'
import { LIMITS, cleanText } from '../lib/input'
import { useDraft } from '../lib/storage/drafts'
import type { RunResult } from '../lib/pythonRunner'
import { PythonLoading } from './PythonLoading'

type State = 'idle' | 'loading' | 'running' | RunResult

const STATUS: Record<State, string> = {
  idle: '',
  loading: 'Loading Python…',
  running: 'Running…',
  ok: 'Finished',
  error: 'Stopped by an error',
  stopped: 'Stopped',
  timeout: 'Stopped after 30 seconds. Is there a loop that never ends?',
  failed: 'Python could not load. Check your connection and try again.',
}

interface PythonRunnerProps {
  starter?: string[]
  task: string
  /** Lines that run after the reader's code, to use what they wrote. */
  tail?: string[]
  /** What is typed at the prompts, when the task decides that and not the reader. */
  typed?: string
  /** Called when a run is over, with everything it printed. */
  onDone?: (output: string, result: RunResult) => void
}

/** A short, stable name for an editor, made from what it asks and what it starts with. */
function nameOf(parts: unknown): string {
  let hash = 0x811c9dc5
  for (const c of JSON.stringify(parts)) hash = Math.imul(hash ^ c.codePointAt(0)!, 0x01000193)
  return `py:${(hash >>> 0).toString(36)}`
}

/** A small editor for one practice task, with a button that runs the code on the reader's device. */
export function PythonRunner({ starter = [], task, tail, typed, onDone }: PythonRunnerProps) {
  const id = useId()
  const draft = nameOf([task, starter, tail])
  const begin = starter.length ? `${starter.join('\n')}\n\n` : ''
  // What is typed is kept on this device, so it is still here next time.
  const [code, setCode, startOver] = useDraft(draft, begin)
  const [input, setInput] = useDraft(`${draft}:stdin`, '')
  const [output, setOutput] = useState('')
  const [state, setState] = useState<State>('idle')
  const [share, setShare] = useState(0)
  const [reason, setReason] = useState<string>()
  const stop = useRef<(() => void) | null>(null)
  const busy = state === 'loading' || state === 'running'
  const asksForInput = typed === undefined && /\binput\s*\(/.test(code)

  // Leaving the tab or the course stops a program that is still running.
  useEffect(() => () => stop.current?.(), [])

  const run = () => {
    if (busy || !code.trim()) return
    setOutput('')
    setState('loading')
    setShare(0)
    setReason(undefined)
    let printed = ''
    stop.current = runPython({
      code: tail ? `${code}\n\n${tail.join('\n')}\n` : code,
      input: typed ?? (asksForInput ? input : ''),
      onProgress: setShare,
      onRunning: () => setState('running'),
      onOutput: (text) => {
        printed += text
        setOutput(printed)
      },
      onEnd: (result, why) => {
        stop.current = null
        setReason(why)
        setState(result)
        onDone?.(printed, result)
      },
    })
  }

  // Through the browser's own editing, so Ctrl + Z still brings the reader's code back.
  const restart = () => {
    const box = document.getElementById(`${id}-code`) as HTMLTextAreaElement
    box.focus()
    box.select()
    if (!document.execCommand(begin ? 'insertText' : 'delete', false, begin)) startOver()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
    if (e.metaKey || e.ctrlKey) {
      e.preventDefault()
      run()
      return
    }
    // Enter keeps the indentation and adds a level after a colon. Tab still
    // moves focus, so the keyboard never gets stuck in the editor.
    const { value, selectionStart } = e.currentTarget
    const line = value.slice(value.lastIndexOf('\n', selectionStart - 1) + 1, selectionStart)
    const indent = (line.match(/^ */)?.[0] ?? '') + (line.trimEnd().endsWith(':') ? '    ' : '')
    if (!indent) return
    e.preventDefault()
    // Unlike setting the value, this keeps the browser's undo history.
    document.execCommand('insertText', false, `\n${indent}`)
  }

  const pythonName = usePythonName()
  const ended = state === 'ok' || state === 'error' || state === 'stopped' || state === 'timeout' || state === 'failed'

  return (
    <div className="pyrun console">
      <div className="console-bar">
        <span className="console-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <label className="console-file" htmlFor={`${id}-code`}>
          practice.py<span className="visually-hidden">, your code for: {task}</span>
        </label>
        <span className="console-keys" aria-hidden="true">Ctrl + Enter to run</span>
        {code !== begin && !busy && (
          <button type="button" className="console-clear" title="Go back to the starting code" onClick={restart}>
            <RotateCcw size={13} aria-hidden="true" /> Start over
          </button>
        )}
        {busy ? (
          <button type="button" className="console-run" onClick={() => stop.current?.()}>
            <Square size={14} aria-hidden="true" /> Stop
          </button>
        ) : (
          <button type="button" className="console-run" disabled={!code.trim()} onClick={run}>
            <Play size={14} aria-hidden="true" /> Run
          </button>
        )}
      </div>
      <textarea
        id={`${id}-code`}
        className="pyrun-code"
        value={code}
        rows={Math.min(18, Math.max(4, code.split('\n').length + 1))}
        placeholder="# Write your answer here"
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        maxLength={LIMITS.code}
        onChange={(e) => setCode(cleanText(e.target.value, LIMITS.code))}
        onKeyDown={onKeyDown}
      />
      {asksForInput && (
        <div className="pyrun-stdin">
          <label className="pyrun-label" htmlFor={`${id}-input`}>
            Standard input: what the user types, one line for each input()
          </label>
          <textarea id={`${id}-input`} className="pyrun-code" value={input} rows={2} spellCheck={false} maxLength={LIMITS.stdin} onChange={(e) => setInput(cleanText(e.target.value, LIMITS.stdin))} />
        </div>
      )}
      <div className="console-out pyrun-terminal" tabIndex={output ? 0 : undefined} aria-label="Terminal output">
        <div className="pyrun-terminal-bar">
          <span>Terminal{pythonName && ` · ${pythonName}`}</span>
          {(output || ended) && !busy && (
            <button type="button" className="console-clear" onClick={() => { setOutput(''); setState('idle') }}>
              <Eraser size={13} aria-hidden="true" /> Clear
            </button>
          )}
        </div>
        {state === 'idle' && !output ? (
          <p className="console-hint">{pythonName ? 'Press Run. Your code runs on your device.' : 'Press Run. Your code runs on your device, and the first run downloads Python (up to 14 MB).'}</p>
        ) : (
          <>
            <code className="console-cmd">
              <span className="console-prompt">$ </span>python3 practice.py
            </code>
            {state === 'loading' && !pythonReady() && <PythonLoading share={share} />}
            {output && <pre className={`pyrun-output${state === 'error' ? ' is-error' : ''}`}>{output}</pre>}
          </>
        )}
        <span className={`pyrun-status${state === 'error' || state === 'timeout' || state === 'failed' ? ' is-error' : ''}`} role="status">
          {state === 'ok' && !output ? 'Finished. Your code printed nothing.' : state === 'ok' ? 'Process finished' : state === 'loading' && !pythonReady() ? '' : (state === 'failed' && reason) || STATUS[state]}
        </span>
      </div>
    </div>
  )
}
