import { useState } from 'react'
import { Play, RotateCcw } from 'lucide-react'
import { CodeLine } from './CodeLine'

interface RunExampleProps {
  code: string[]
  /** What the code prints. Without it, the example cannot be run here. */
  output?: string[]
  /** Terminal commands instead of Python. */
  shell?: boolean
  /** A short line under the output, such as "Your commit IDs will differ." */
  note?: string
  /** The file name in the title bar. */
  file?: string
}

/**
 * A worked example shown like an editor and a terminal. The output stays
 * hidden until the reader presses Run, so they predict it first.
 */
export function RunExample({ code, output, shell = false, note, file }: RunExampleProps) {
  const [ran, setRan] = useState(false)
  const name = file ?? (shell ? 'terminal' : 'example.py')
  const canRun = output !== undefined

  return (
    <figure className="console">
      <figcaption className="console-bar">
        <span className="console-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span className="console-file">{name}</span>
        {canRun && (
          <button type="button" className="console-run" onClick={() => setRan((r) => !r)} aria-pressed={ran}>
            {ran ? <RotateCcw size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
            {ran ? 'Hide output' : 'Run'}
          </button>
        )}
      </figcaption>
      <pre className="console-code">
        {code.map((line, i) =>
          shell ? (
            <code key={i}>
              <span className="console-prompt">$ </span>
              {line}
            </code>
          ) : (
            <CodeLine key={i} line={line} />
          ),
        )}
      </pre>
      <div className="console-out" aria-live="polite">
        {!canRun ? (
          <p className="console-hint">This example waits for you to type, so run it in your own terminal.</p>
        ) : ran ? (
          <>
            {!shell && (
              <code className="console-cmd">
                <span className="console-prompt">$ </span>python3 {name}
              </code>
            )}
            {output.length ? output.map((line, i) => <code key={i}>{line || ' '}</code>) : <code className="console-hint">(prints nothing)</code>}
            {note && <span className="console-note">{note}</span>}
          </>
        ) : (
          <p className="console-hint">Predict what it prints, then press Run.</p>
        )}
      </div>
    </figure>
  )
}
