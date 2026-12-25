import { navigate, routeHref } from '../lib/router'
import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { GO_KEYS, SITE_SHORTCUTS, TOOL_SHORTCUTS } from '../config/shortcuts'
import type { Shortcut, ShortcutGroup } from '../config/shortcuts'

const isTyping = (t: EventTarget | null) => {
  const el = t as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
}

const isMac = () => typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform ?? '')

/** How long "G" waits for its letter. */
const GO_WAIT = 1500

/** Keys drawn as a symbol, with the name a screen reader says. */
const SYMBOLS: Record<string, [symbol: string, name: string]> = {
  Left: ['←', 'Left arrow'],
  Up: ['↑', 'Up arrow'],
  Down: ['↓', 'Down arrow'],
  Right: ['→', 'Right arrow'],
  '[': ['[', 'Left bracket'],
  ']': [']', 'Right bracket'],
  '/': ['/', 'Slash'],
  '?': ['?', 'Question mark'],
  '+': ['+', 'Plus'],
  '−': ['−', 'Minus'],
}
const MAC_SYMBOLS: Record<string, [symbol: string, name: string]> = {
  Mod: ['⌘', 'Command'],
  Shift: ['⇧', 'Shift'],
  Enter: ['↩', 'Return'],
  Delete: ['⌫', 'Delete'],
}

function Key({ name }: { name: string }) {
  const symbol = (isMac() && MAC_SYMBOLS[name]) || SYMBOLS[name]
  if (!symbol) return <kbd>{name === 'Mod' ? 'Ctrl' : name}</kbd>
  return (
    <kbd>
      <span aria-hidden="true">{symbol[0]}</span>
      <span className="visually-hidden">{symbol[1]}</span>
    </kbd>
  )
}

function Keys({ keys, either }: Pick<Shortcut, 'keys' | 'either'>) {
  return keys.map((k, i) => (
    <span key={k}>
      {i > 0 && <span className="visually-hidden">{either ? ' or ' : ' and '}</span>}
      <Key name={k} />
    </span>
  ))
}

function Group({ group }: { group: ShortcutGroup }) {
  return (
    <section className="kbd-group">
      <h3>{group.title}</h3>
      {group.note && <p>{group.note}</p>}
      <dl>
        {group.items.map((s) => (
          <div key={s.what} className="kbd-row">
            <dt>{s.what}</dt>
            <dd>
              <Keys keys={s.keys} either={s.either} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/**
 * Site-wide keys: "?" opens this list, "D" switches the theme, and "G" then
 * a letter goes to a section. Keys a simulator handles never reach here.
 */
export function ShortcutsHelp({ onToggleTheme }: { onToggleTheme: () => void }) {
  const [open, setOpen] = useState(false)
  // Built on first use: before that, its headings would come before the h1 of every page.
  const [used, setUsed] = useState(false)
  if (open && !used) setUsed(true)
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const pendingGo = useRef(0)

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (open && !d.open) {
      d.showModal()
      // The title first, not the close button.
      title.current?.focus()
    }
    if (!open && d.open) d.close()
  }, [open])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return
      // Another dialog has the page's attention.
      const top = document.querySelector('dialog:modal')
      if (top && top !== dialog.current) return
      // Shift on its way to a capital letter is not the letter.
      if (e.key === 'Shift' || e.key === 'CapsLock') return
      const key = e.key.toLowerCase()
      if (Date.now() < pendingGo.current) {
        pendingGo.current = 0
        const go = GO_KEYS.find((g) => g.key === key)
        if (go) {
          e.preventDefault()
          setOpen(false)
          navigate(routeHref(go.route))
        }
        return
      }
      if (e.key === '?') {
        e.preventDefault()
        setOpen((o) => !o)
      } else if (key === 'g') {
        pendingGo.current = Date.now() + GO_WAIT
      } else if (key === 'd') {
        onToggleTheme()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onToggleTheme])

  return (
    <>
      <button type="button" className="theme-toggle kbd-toggle" onClick={() => setOpen(true)} aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)">
        <svg viewBox="0 0 20 20" aria-hidden="true" className="kbd-icon">
          <rect x="2" y="5" width="16" height="10" rx="2" />
          <path d="M5 8h1M8 8h1M11 8h1M14 8h1M6 12h8" />
        </svg>
      </button>
      <dialog ref={dialog} className="kbd-dialog" aria-labelledby="kbd-title" aria-describedby="kbd-note" onClose={() => setOpen(false)} onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
        {used && (
          <>
            <header className="kbd-head">
              <div>
                <h2 id="kbd-title" ref={title} tabIndex={-1}>
                  Keyboard shortcuts
                </h2>
                <p id="kbd-note">Single keys pause while you type in a box.</p>
              </div>
              <button type="button" className="side-panel-close" onClick={() => setOpen(false)} aria-label="Close keyboard shortcuts">
                <X size={18} aria-hidden="true" />
              </button>
            </header>
            <div className="kbd-body">
              <div className="kbd-col">
                {SITE_SHORTCUTS.map((g) => (
                  <Group key={g.title} group={g} />
                ))}
                <section className="kbd-group">
                  <h3>Go to a page</h3>
                  <p>
                    Press <Key name="G" />, then the letter.
                  </p>
                  <ul className="kbd-go">
                    {GO_KEYS.map((g) => (
                      <li key={g.key}>
                        <a href={routeHref(g.route)} onClick={() => setOpen(false)}>
                          <Key name={g.key.toUpperCase()} />
                          {g.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
              {TOOL_SHORTCUTS.map((g) => (
                <Group key={g.title} group={g} />
              ))}
            </div>
          </>
        )}
      </dialog>
    </>
  )
}
