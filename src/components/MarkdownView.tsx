import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Code2, Eye, FileText } from 'lucide-react'
import { CodeBlock } from './CodeBlock'
import { ToggleGroup } from './ToggleGroup'
import './markdown-view.css'

/*
 * A Markdown file as a viewer shows it, with its source a click away. It reads
 * what this site's skill and agent files use: front matter, headings, lists,
 * paragraphs, fenced code, inline code and bold. Everything becomes React
 * elements, so no HTML in a file is ever run.
 */

type Block =
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | { kind: 'code'; lang: string; lines: string[] }
  | { kind: 'text'; text: string }

const ITEM = /^(?:[-*]|\d+\.)\s+/

function frontMatter(lines: string[]): { fields: [string, string][]; rest: string[] } {
  const end = lines[0] === '---' ? lines.indexOf('---', 1) : -1
  if (end < 0) return { fields: [], rest: lines }
  const fields = lines.slice(1, end).flatMap((line): [string, string][] => {
    const at = line.indexOf(':')
    return at > 0 ? [[line.slice(0, at), line.slice(at + 1).trim()]] : []
  })
  return { fields, rest: lines.slice(end + 1) }
}

function blocks(lines: string[]): Block[] {
  const out: Block[] = []
  let open = false // whether the next line may join the block before it
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const last = out[out.length - 1]
    const heading = /^(#{1,3})\s+(.*)$/.exec(line)
    if (line.startsWith('```')) {
      const code: string[] = []
      while (++i < lines.length && !lines[i].startsWith('```')) code.push(lines[i])
      out.push({ kind: 'code', lang: line.slice(3).trim(), lines: code })
      open = false
    } else if (heading) {
      out.push({ kind: 'heading', level: heading[1].length, text: heading[2] })
      open = false
    } else if (ITEM.test(line)) {
      const ordered = /^\d/.test(line)
      const text = line.replace(ITEM, '')
      if (open && last?.kind === 'list' && last.ordered === ordered) last.items.push(text)
      else out.push({ kind: 'list', ordered, items: [text] })
      open = true
    } else if (!line.trim()) {
      open = false
    } else if (open && last?.kind === 'text') {
      last.text += ` ${line.trim()}`
    } else {
      out.push({ kind: 'text', text: line.trim() })
      open = true
    }
  }
  return out
}

/** `code` and **bold** inside a line. */
const inline = (text: string): ReactNode[] =>
  text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, i) =>
    part.startsWith('`') && part.length > 1 ? <code key={i}>{part.slice(1, -1)}</code> : part.startsWith('**') && part.length > 4 ? <strong key={i}>{part.slice(2, -2)}</strong> : part,
  )

function Rendered({ source }: { source: string }) {
  const { fields, rest } = frontMatter(source.split('\n'))
  return (
    <div className="md-body">
      {fields.length > 0 && (
        <dl className="md-front" aria-label="Front matter">
          {fields.map(([key, value]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {blocks(rest).map((b, i) => {
        if (b.kind === 'heading') {
          // The page has its own h1 and h2, so the file's headings sit below them.
          const Tag = (['h3', 'h4', 'h5'] as const)[b.level - 1]
          return (
            <Tag key={i} className={`md-h${b.level}`}>
              {inline(b.text)}
            </Tag>
          )
        }
        if (b.kind === 'list') {
          const List = b.ordered ? 'ol' : 'ul'
          return (
            <List key={i}>
              {b.items.map((item, n) => (
                <li key={n}>{inline(item)}</li>
              ))}
            </List>
          )
        }
        if (b.kind === 'code') return <CodeBlock key={i} code={b.lines} label={b.lang || 'text'} plain />
        return <p key={i}>{inline(b.text)}</p>
      })}
    </div>
  )
}

export function MarkdownView({ source, label }: { source: string; label: string }) {
  const [view, setView] = useState<'preview' | 'source'>('preview')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 1600)
    return () => window.clearTimeout(timer)
  }, [copied])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(source)
      setCopied(true)
    } catch {
      // Clipboard can be blocked; the source view stays selectable.
    }
  }

  return (
    <figure className="md-view">
      <figcaption className="md-bar">
        <span className="md-name">
          <FileText size={15} aria-hidden="true" />
          {label}
        </span>
        <ToggleGroup
          label={`How to show ${label}`}
          options={[
            { id: 'preview', label: 'Preview', icon: <Eye size={14} aria-hidden="true" /> },
            { id: 'source', label: 'Source', icon: <Code2 size={14} aria-hidden="true" /> },
          ]}
          on={[view]}
          onToggle={setView}
          animateSelection="rubber"
        />
        <button type="button" className="text-button md-copy" onClick={copy}>
          {copied ? 'Copied' : 'Copy'}
          <span className="visually-hidden"> {label}</span>
        </button>
      </figcaption>
      {view === 'preview' ? <Rendered source={source} /> : <pre className="md-source">{source}</pre>}
      <span className="visually-hidden" aria-live="polite">
        {copied ? 'Copied to clipboard' : ''}
      </span>
    </figure>
  )
}
