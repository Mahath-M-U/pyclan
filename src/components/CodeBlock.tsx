import { useEffect, useState } from 'react'
import { CodeLine } from './CodeLine'

interface CodeBlockProps {
  code: string[]
  label?: string
  shell?: boolean
  /** Plain text with no highlighting or prompt, for Markdown and config files. */
  plain?: boolean
}

export function CodeBlock({ code, label, shell = false, plain = false }: CodeBlockProps) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 1600)
    return () => window.clearTimeout(timer)
  }, [copied])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code.join('\n'))
      setCopied(true)
    } catch {
      // Clipboard can be blocked (http, permissions); the code stays selectable.
    }
  }

  return (
    <figure className={plain ? 'codeblock codeblock-plain' : 'codeblock'}>
      <figcaption className="codeblock-bar">
        <span>{label ?? (shell ? 'Terminal' : 'Python')}</span>
        <button type="button" className={`copy-button${copied ? ' is-copied' : ''}`} onClick={copy}>
          {copied ? 'Copied' : 'Copy'}
          <span className="visually-hidden"> code{label ? `: ${label}` : ''}</span>
        </button>
      </figcaption>
      <pre className="codeblock-code">
        {code.map((line, index) =>
          plain ? (
            <code key={index}>{line}</code>
          ) : shell ? (
            <code key={index}>
              <span className="tok-comment">$ </span>
              {line}
            </code>
          ) : (
            <CodeLine key={index} line={line} />
          ),
        )}
      </pre>
      <span className="visually-hidden" aria-live="polite">
        {copied ? 'Copied to clipboard' : ''}
      </span>
    </figure>
  )
}
