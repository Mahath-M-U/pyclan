import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { ResizeHandle } from './ResizeHandle'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { LayoutGroup } from './items'
import * as m from 'motion/react-m'
import { useAnimate } from 'motion/react-mini'
import { ActiveMark } from '../motion/Motion'
import { EASE_OUT } from '../motion/ready'

interface ItemLayoutProps {
  /** What the list holds, for screen readers and the phone menu: "Topics". */
  listLabel: string
  groups: LayoutGroup[]
  selected: string
  onSelect: (id: string) => void
  children: ReactNode
  /** Use the phone menu below 1500px too, for pages whose content needs the width. */
  wide?: boolean
  /** Set to false when the content animates its own changes, such as the course grid. */
  animateItem?: boolean
}

/**
 * The page's second sidebar: the items of the open section, grouped, with
 * only the chosen item shown beside it. On phones the list becomes one menu
 * above the item, and Previous / Next buttons step through the items.
 */
export function ItemLayout({ listLabel, groups, selected, onSelect, children, wide, animateItem = true }: ItemLayoutProps) {
  const shown = groups.filter((g) => g.items.length > 0)
  const flat = shown.flatMap((g) => g.items)
  const index = flat.findIndex((i) => i.id === selected)
  const prev = index > 0 ? flat[index - 1] : undefined
  const next = index >= 0 && index < flat.length - 1 ? flat[index + 1] : undefined
  const [mainRef, animate] = useAnimate<HTMLDivElement>()
  const [listWidth, setListWidth] = useState(() => Math.round(Math.min(380, Math.max(300, window.innerWidth * 0.18))))
  const first = useRef(true)

  // A new item starts at its top: the item pane scrolls on its own on wide
  // screens, and the page scrolls on phones. The first render keeps both.
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const el = mainRef.current
    if (!el) return
    el.scrollTop = 0
    if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' })
  }, [selected, mainRef])

  // The new item eases in. This animates the content in place instead of
  // remounting it, so anything typed or chosen inside it is kept.
  const lastItem = useRef(selected)
  useLayoutEffect(() => {
    const el = mainRef.current
    if (lastItem.current === selected) return
    lastItem.current = selected
    if (!el || !animateItem) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const parts = [...el.children].filter((c) => !c.classList.contains('il-pager'))
    if (!parts.length) return
    animate(parts, still ? { opacity: [0, 1] } : { opacity: [0, 1], transform: ['translateY(12px)', 'none'] }, { duration: 0.28, ease: EASE_OUT })
  }, [selected, animateItem, animate, mainRef])

  // On wide screens the list and the item fill the rest of the screen below
  // the page heading, so the page itself stays put and each pane scrolls.
  const rootRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = rootRef.current
    if (!el) return
    const fit = () => {
      // offsetTop ignores transforms, so a page still sliding in measures right.
      let top = 0
      for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) top += e.offsetTop
      const v = `${top}px`
      if (el.style.getPropertyValue('--il-top') !== v) el.style.setProperty('--il-top', v)
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(document.body)
    window.addEventListener('resize', fit)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', fit)
    }
  }, [])

  // "[" and "]" step through the items, unless focus is in a field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || t?.closest('input, textarea, select, [contenteditable="true"]')) return
      const to = e.key === '[' ? prev : e.key === ']' ? next : undefined
      if (!to) return
      e.preventDefault()
      onSelect(to.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [prev, next, onSelect])

  const markId = useId()
  const grouped = shown.length > 1

  return (
    <div ref={rootRef} className={wide ? 'il il-wide' : 'il'} style={{ '--il-w': `${listWidth}px` } as CSSProperties}>
      <m.nav layoutScroll layoutRoot className="il-list" aria-label={listLabel}>
        <label className="il-select">
          <span className="il-select-label">
            {listLabel} <span className="sim-count">{flat.length}</span>
          </span>
          <select value={index >= 0 ? selected : ''} onChange={(e) => e.target.value && onSelect(e.target.value)}>
            {index < 0 && <option value="">Choose one</option>}
            {grouped
              ? shown.map((g) => (
                  <optgroup key={g.id} label={g.label}>
                    {g.items.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.label}
                      </option>
                    ))}
                  </optgroup>
                ))
              : flat.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.label}
                  </option>
                ))}
          </select>
        </label>

        <div className="il-groups">
          {shown.map((g) => {
            const list = (
              <ul>
                {g.items.map((i) => (
                  <li key={i.id}>
                    <button
                      type="button"
                      className="il-item"
                      aria-current={i.id === selected ? 'true' : undefined}
                      onClick={() => onSelect(i.id)}
                    >
                      <span className="il-item-label">{i.label}</span>
                      {i.meta && <span className="il-item-meta">{i.meta}</span>}
                      <ActiveMark on={i.id === selected} group={markId} className="fill-mark" />
                    </button>
                  </li>
                ))}
              </ul>
            )
            return grouped ? (
              <details key={g.id} className="il-group" open>
                <summary>
                  <span>{g.label}</span>
                  <span className="sim-count">{g.items.length}</span>
                </summary>
                {list}
              </details>
            ) : (
              <div key={g.id} className="il-group">
                {list}
              </div>
            )
          })}
        </div>
      </m.nav>

      <ResizeHandle value={listWidth} onChange={setListWidth} min={240} max={560} initial={300} label={`${listListLabel(listLabel)} list`} />

      <m.div layoutScroll className="il-main" ref={mainRef}>
        {children}
        {(prev || next) && (
          <div className="il-pager">
            {prev ? (
              <button type="button" className="il-pager-btn" onClick={() => onSelect(prev.id)}>
                <ChevronLeft size={16} aria-hidden="true" />
                <span>
                  <small>Previous</small>
                  {prev.label}
                </span>
              </button>
            ) : (
              <span />
            )}
            {next && (
              <button type="button" className="il-pager-btn il-pager-next" onClick={() => onSelect(next.id)}>
                <span>
                  <small>Next</small>
                  {next.label}
                </span>
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </m.div>
    </div>
  )
}

const listListLabel = (l: string) => l.toLowerCase()

/** The page title with a count chip in place of a descriptive line. */
export function CountChip({ count, noun }: { count: number; noun: string }) {
  return (
    <span className="count-chip">
      {count} {noun}
    </span>
  )
}
