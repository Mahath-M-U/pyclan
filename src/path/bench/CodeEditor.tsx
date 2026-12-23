import type { CSSProperties, KeyboardEvent } from 'react'
import { useId } from 'react'
import { CodeLine } from '../../components/CodeLine'
import { LIMITS, cleanText } from '../../lib/input'

interface CodeEditorProps {
  label: string
  value: string
  onChange: (code: string) => void
  onRun: () => void
  readOnly?: boolean
  /** The line that is running, counted from 1. */
  now?: number
  /** The line an error starts on. */
  bad?: number
  /** A line the guide can point at, counted from 0, and the name it has there. */
  mark?: { line: number; name: string }
}

/** A text box over its own coloured copy: what is typed is plain text, and what is seen has colours and line numbers. */
export function CodeEditor({ label, value, onChange, onRun, readOnly, now, bad, mark }: CodeEditorProps) {
  const id = useId()
  const lines = value.split('\n')
  const cols = Math.max(24, ...lines.map((l) => l.length)) + 2

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
    if (e.metaKey || e.ctrlKey) {
      e.preventDefault()
      onRun()
      return
    }
    // Enter keeps the indentation and adds a level after a colon. Tab still moves focus, so the keyboard never gets stuck here.
    const { value: text, selectionStart } = e.currentTarget
    const line = text.slice(text.lastIndexOf('\n', selectionStart - 1) + 1, selectionStart)
    const indent = (line.match(/^ */)?.[0] ?? '') + (line.trimEnd().endsWith(':') ? '    ' : '')
    if (!indent || readOnly) return
    e.preventDefault()
    // Unlike setting the value, this keeps the browser's undo history.
    document.execCommand('insertText', false, `\n${indent}`)
  }

  return (
    <div className="pb-editor" style={{ '--lines': lines.length, '--cols': cols } as CSSProperties}>
      {now !== undefined && <div className="pb-line is-now" style={{ '--at': now - 1 } as CSSProperties} aria-hidden="true" />}
      {bad !== undefined && <div className="pb-line is-bad" style={{ '--at': bad - 1 } as CSSProperties} aria-hidden="true" />}
      {mark && <div className="pb-line is-mark" data-guide={mark.name} style={{ '--at': mark.line } as CSSProperties} aria-hidden="true" />}
      <pre className="pb-paint" aria-hidden="true">
        {lines.map((line, i) => (
          <span key={i} className="pb-row">
            <i>{i + 1}</i>
            <CodeLine line={line} />
          </span>
        ))}
      </pre>
      <label className="visually-hidden" htmlFor={id}>
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        readOnly={readOnly}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        wrap="off"
        maxLength={LIMITS.code}
        onChange={(e) => onChange(cleanText(e.target.value, LIMITS.code))}
        onKeyDown={onKeyDown}
      />
    </div>
  )
}
