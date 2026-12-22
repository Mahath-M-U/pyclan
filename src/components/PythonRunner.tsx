import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Play, Square } from 'lucide-react'
import { runPython } from '../lib/pythonRunner'
import type { RunResult } from '../lib/pythonRunner'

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

/** A small editor for one practice task, with a button that runs the code on the reader's device. */
export function PythonRunner({ starter = [], task }: { starter?: string[]; task: string }) {
  const id = useId()
  const [code, setCode] = useState(() => (starter.length ? `${starter.join('\n')}\n\n` : ''))
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [state, setState] = useState<State>('idle')
  const stop = useRef<(() => void) | null>(null)
  const busy = state === 'loading' || state === 'running'
  const asksForInput = /\binput\s*\(/.test(code)

  // Leaving the tab or the course stops a program that is still running.
  useEffect(() => () => stop.current?.(), [])

  const run = () => {
    if (busy || !code.trim()) return
    setOutput('')
    setState('loading')
    stop.current = runPython({
      code,
      input: asksForInput ? input : '',
      onRunning: () => setState('running'),
      onOutput: (text) => setOutput((shown) => shown + text),
      onEnd: (result) => {
        stop.current = null
        setState(result)
      },
    })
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

  return (
    <div className="pyrun">
      <label className="pyrun-label" htmlFor={`${id}-code`}>
        Your code<span className="visually-hidden"> for: {task}</span>
      </label>
      <textarea
        id={`${id}-code`}
        className="pyrun-code"
        value={code}
        rows={Math.min(18, Math.max(4, code.split('\n').length + 1))}
        placeholder="# Write your answer here"
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        onChange={(e) => setCode(e.target.value)}
        onKeyDown={onKeyDown}
      />
      {asksForInput && (
        <>
          <label className="pyrun-label" htmlFor={`${id}-input`}>
            What the user types, one line for each input()
          </label>
          <textarea id={`${id}-input`} className="pyrun-code" value={input} rows={2} spellCheck={false} onChange={(e) => setInput(e.target.value)} />
        </>
      )}
      <div className="pyrun-actions">
        {busy ? (
          <button type="button" className="button button-outline" onClick={() => stop.current?.()}>
            <Square aria-hidden="true" /> Stop
          </button>
        ) : (
          <button type="button" className="button button-accent" disabled={!code.trim()} onClick={run}>
            <Play aria-hidden="true" /> Run in browser
          </button>
        )}
        <span className="pyrun-status" role="status">
          {state === 'ok' && !output ? 'Finished. Your code printed nothing.' : STATUS[state]}
        </span>
      </div>
      {output && (
        <pre className="pyrun-output" tabIndex={0} aria-label="Output">
          {output}
        </pre>
      )}
    </div>
  )
}
