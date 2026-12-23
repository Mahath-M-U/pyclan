import { useEffect, useRef, useState } from 'react'
import { KindIcon } from './KindIcon'
import type { Category, Kind } from './types'
import { LIMITS, cleanQuery } from '../lib/input'

interface AddMenuProps {
  /** What the list is for, shown as its heading. */
  title: string
  kinds: Kind[]
  catalog: Record<Kind, { name: string; category: Category }>
  categoryOrder: Category[]
  left: number
  top: number
  onPick: (kind: Kind) => void
  onClose: () => void
}

export const ADD_MENU = { width: 250, height: 380 }

/** A list of components on the canvas, to add one where the reader pointed. */
export function AddMenu({ title, kinds, catalog, categoryOrder, left, top, onPick, onClose }: AddMenuProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  const found = kinds.filter((k) => !needle || `${catalog[k].name} ${catalog[k].category}`.toLowerCase().includes(needle))

  useEffect(() => {
    ref.current?.querySelector('input')?.focus({ preventScroll: true })
    // The canvas can reach below the window; bring the whole list into view.
    ref.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [])

  // A press outside closes the list. Losing focus is not enough to go by: Safari does not focus a button when it is clicked.
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })
  useEffect(() => {
    const onDown = (e: globalThis.PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) close.current()
    }
    document.addEventListener('pointerdown', onDown, true)
    return () => document.removeEventListener('pointerdown', onDown, true)
  }, [])

  return (
    <div
      ref={ref}
      className="sim-add-menu"
      role="dialog"
      aria-label={title}
      tabIndex={-1}
      style={{ left, top, width: ADD_MENU.width, maxHeight: ADD_MENU.height }}
      onClick={(e) => e.stopPropagation()}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) onClose()
      }}
      onKeyDown={(e) => {
        // The canvas shortcuts wait while the list is open.
        e.stopPropagation()
        if (e.key === 'Escape') return onClose()
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
        e.preventDefault()
        const items = [...e.currentTarget.querySelectorAll<HTMLElement>('input, button')]
        const at = items.indexOf(document.activeElement as HTMLElement)
        items[(at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
      }}
    >
      <div className="sim-add-menu-head">
        <p className="sim-add-menu-title">{title}</p>
        <input
          type="search"
          value={query}
          maxLength={LIMITS.query}
          onChange={(e) => setQuery(cleanQuery(e.target.value))}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || !found.length) return
            e.preventDefault()
            onPick(found[0])
          }}
          placeholder="Search components"
          aria-label="Search components"
        />
      </div>
      {!found.length && <p className="sim-add-menu-cat">Nothing called “{query}” can be added here.</p>}
      {categoryOrder.map((cat) => {
        const list = found.filter((k) => catalog[k].category === cat)
        if (!list.length) return null
        return (
          <div key={cat} role="group" aria-label={cat}>
            <p className="sim-add-menu-cat">{cat}</p>
            {list.map((k) => (
              <button key={k} type="button" data-cat={cat} onClick={() => onPick(k)}>
                <KindIcon kind={k} size={16} />
                {catalog[k].name}
              </button>
            ))}
          </div>
        )
      })}
    </div>
  )
}
