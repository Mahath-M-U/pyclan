import { navigate } from '../lib/router'
import { useEffect, useRef, useState } from 'react'
import { GO_KEYS, SHORTCUTS } from '../config/shortcuts'

const isTyping = (t: EventTarget | null) => {
  const el = t as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
}

/**
 * Site-wide keys: "?" opens this list, "D" switches the theme, and "G" then
 * a letter goes to a section. Keys a simulator handles never reach here.
 */
export function ShortcutsHelp({ onToggleTheme }: { onToggleTheme: () => void }) {
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const pendingGo = useRef(0)

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return
      const key = e.key.toLowerCase()
      if (Date.now() < pendingGo.current) {
        pendingGo.current = 0
        const go = GO_KEYS.find((g) => g.key === key)
        if (go) {
          e.preventDefault()
          navigate(`/${go.route}`)
        }
        return
      }
      if (e.key === '?') {
        e.preventDefault()
        setOpen((o) => !o)
      } else if (key === 'g') {
        pendingGo.current = Date.now() + 1500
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
      <dialog ref={dialog} className="kbd-dialog" aria-labelledby="kbd-title" onClose={() => setOpen(false)} onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
        <div className="kbd-body">
          <div className="kbd-head">
            <h2 id="kbd-title">Keyboard shortcuts</h2>
            <button type="button" className="button button-outline" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
          {SHORTCUTS.map((g) => (
            <section key={g.title} className="kbd-group">
              <h3>{g.title}</h3>
              {g.note && <p className="sim-note">{g.note}</p>}
              <dl>
                {g.items.map((i) => (
                  <div key={i.what} className="kbd-row">
                    <dt>
                      {i.keys.map((k) => (k.includes(' ') ? <span key={k}> {k} </span> : <kbd key={k}>{k}</kbd>))}
                    </dt>
                    <dd>{i.what}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
          <section className="kbd-group">
            <h3>Go to a section: G, then</h3>
            <dl className="kbd-go">
              {GO_KEYS.map((g) => (
                <div key={g.key} className="kbd-row">
                  <dt>
                    <kbd>{g.key.toUpperCase()}</kbd>
                  </dt>
                  <dd>{g.label}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </dialog>
    </>
  )
}
