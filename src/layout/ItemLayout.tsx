import { Suspense, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { AnimatePresence, useReducedMotion } from 'motion/react'
import { ResizeHandle } from './ResizeHandle'
import { ItemIcon } from './ItemIcon'
import { ChevronLeft, ChevronRight, LayoutGrid } from 'lucide-react'
import type { LayoutGroup } from './items'
import * as m from 'motion/react-m'
import { ActiveMark } from '../motion/Motion'
import { EASE_OUT } from '../motion/ready'

type ItemSkeletonLayout = 'cards' | 'guide'

interface ItemLayoutProps {
  /** What the list holds, for screen readers and the phone menu: "Topics". */
  listLabel: string
  groups: LayoutGroup[]
  selected: string
  onSelect: (id: string) => void
  /**
   * Each item's own address, for pages where every item has one. The list then
   * uses links, so items open in a new tab and search engines can find them.
   */
  hrefFor?: (id: string) => string
  children: ReactNode
  /** Use the phone menu below 1500px too, for pages whose content needs the width. */
  wide?: boolean
  /** Set to false when the content animates its own changes, such as the course grid. */
  animateItem?: boolean
  skeleton?: ItemSkeletonLayout
}

/** A link when the item has an address, else a button. The router opens links without a reload. */
function ItemControl({ href, onSelect, ...rest }: { href?: string; onSelect: () => void; className: string; 'aria-current'?: 'true'; children: ReactNode }) {
  return href ? <a href={href} {...rest} /> : <button type="button" onClick={onSelect} {...rest} />
}

/**
 * The page's second sidebar: the items of the open section, grouped, with
 * only the chosen item shown beside it. On phones the list becomes one menu
 * above the item, and Previous / Next buttons step through the items.
 */
export function ItemLayout({ listLabel, groups, selected, onSelect, hrefFor, children, wide, animateItem = true, skeleton }: ItemLayoutProps) {
  const shown = groups.filter((g) => g.items.length > 0)
  const flat = shown.flatMap((g) => g.items)
  const index = flat.findIndex((i) => i.id === selected)
  const prev = index > 0 ? flat[index - 1] : undefined
  const next = index >= 0 && index < flat.length - 1 ? flat[index + 1] : undefined
  const count = shown.reduce((n, g) => n + (g.lead ? 0 : g.items.length), 0)
  const listRef = useRef<HTMLElement>(null)
  const mainRef = useRef<HTMLDivElement>(null)
  const [listWidth, setListWidth] = useState(() => Math.round(Math.min(380, Math.max(300, window.innerWidth * 0.18))))
  const first = useRef(true)

  // A new item starts at its top, clear of the site header. The first render
  // keeps the page where it is.
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const el = mainRef.current
    if (!el) return
    const clear = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
    if (el.getBoundingClientRect().top < clear) el.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [selected, mainRef])

  // The list ends at the bottom of the window. At the top of the page it
  // starts lower, below the page's title, so it is shorter there.
  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    let frame = 0
    const fit = () => {
      frame = 0
      const top = Math.min(Math.max(92, list.getBoundingClientRect().top), window.innerHeight / 2)
      list.style.setProperty('--il-top', `${Math.round(top)}px`)
    }
    const queue = () => {
      frame ||= requestAnimationFrame(fit)
    }
    fit()
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
    }
  }, [])

  // The chosen item is always in view in the list: its group opens, and the
  // list (never the page) scrolls to it, clear of the group's sticky heading.
  useLayoutEffect(() => {
    const list = listRef.current
    const row = list?.querySelector<HTMLElement>('.il-item[aria-current="true"]')
    if (!list || !row) return
    const group = row.closest('details')
    if (group) group.open = true
    if (list.scrollHeight <= list.clientHeight) return
    const box = list.getBoundingClientRect()
    const at = row.getBoundingClientRect()
    if (!at.height) return
    const above = at.top - box.top - (group?.querySelector('summary')?.offsetHeight ?? 0)
    const below = at.bottom - box.bottom
    // Some room past the row, so the next one shows too.
    if (above < 0) list.scrollTop += above - 8
    else if (below > 0) list.scrollTop += below + 48
  }, [selected])

  // "[" and "]" step through the items, unless focus is in a field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || t?.closest('input, textarea, select, [contenteditable="true"]')) return
      // An open dialog covers the list.
      if (document.querySelector('dialog:modal')) return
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
    <div className={wide ? 'il il-wide' : 'il'} style={{ '--il-w': `${listWidth}px` } as CSSProperties}>
      <m.nav ref={listRef} layoutScroll layoutRoot className="il-list" aria-label={listLabel}>
        <label className="il-select">
          <span className="il-select-label">
            {listLabel} <span className="sim-count">{count}</span>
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
                    <ItemControl
                      href={hrefFor?.(i.id)}
                      className="il-item"
                      aria-current={i.id === selected ? 'true' : undefined}
                      onSelect={() => onSelect(i.id)}
                    >
                      {(i.icon || g.lead) && <span className="il-item-icon">{i.icon ?? <ItemIcon icon={LayoutGrid} />}</span>}
                      <span className="il-item-label">{i.label}</span>
                      {i.meta && <span className="il-item-meta">{i.meta}</span>}
                      <ActiveMark on={i.id === selected} group={markId} className="fill-mark" />
                    </ItemControl>
                  </li>
                ))}
              </ul>
            )
            return grouped && !g.lead ? (
              <details key={g.id} className="il-group" open>
                <summary>
                  <span>{g.label}</span>
                  <span className="sim-count">{g.items.length}</span>
                </summary>
                {list}
              </details>
            ) : (
              <div key={g.id} className={g.lead ? 'il-group il-lead' : 'il-group'}>
                {list}
              </div>
            )
          })}
        </div>
      </m.nav>

      <ResizeHandle value={listWidth} onChange={setListWidth} min={240} max={560} initial={300} label={`${listListLabel(listLabel)} list`} />

      <div className="il-main" ref={mainRef}>
        {animateItem ? (
          <ItemTransition selected={selected} skeleton={skeleton}>{children}</ItemTransition>
        ) : (
          <Suspense fallback={<ItemSkeleton layout={skeleton} />}>{children}</Suspense>
        )}
        {(prev || next) && (
          <div className="il-pager">
            {prev ? (
              <ItemControl href={hrefFor?.(prev.id)} className="il-pager-btn" onSelect={() => onSelect(prev.id)}>
                <ChevronLeft size={16} aria-hidden="true" />
                <span>
                  <small>Previous</small>
                  {prev.label}
                </span>
              </ItemControl>
            ) : (
              <span />
            )}
            {next && (
              <ItemControl href={hrefFor?.(next.id)} className="il-pager-btn il-pager-next" onSelect={() => onSelect(next.id)}>
                <span>
                  <small>Next</small>
                  {next.label}
                </span>
                <ChevronRight size={16} aria-hidden="true" />
              </ItemControl>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function ReadyItem({ id, onReady, children }: { id: string; onReady: (id: string) => void; children: ReactNode }) {
  useLayoutEffect(() => onReady(id), [id, onReady])
  return children
}

function ItemTransition({ selected, skeleton, children }: { selected: string; skeleton?: ItemSkeletonLayout; children: ReactNode }) {
  const reduced = useReducedMotion()
  const [visible, setVisible] = useState(selected)
  const pending = visible !== selected
  const covered = pending && !reduced
  const item = (
    <Suspense key={selected} fallback={<ItemSkeleton layout={skeleton} />}>
      <ReadyItem id={selected} onReady={setVisible}>{children}</ReadyItem>
    </Suspense>
  )

  return (
    <div className="il-panel-transition" aria-busy={pending || undefined}>
      <div className="il-panel-content" inert={covered}>
        {reduced ? item : (
          <AnimatePresence mode="wait" initial={false}>
            <m.div
              key={selected}
              initial={false}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0.8 }}
              transition={{ duration: 0.15, ease: EASE_OUT }}
            >
              {item}
            </m.div>
          </AnimatePresence>
        )}
      </div>
      {/* The veil covers the outgoing item and clears only after the new item commits. */}
      <AnimatePresence initial={false}>
        {covered && (
          <m.div
            key="skeleton"
            className="il-skeleton-veil"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.12, ease: EASE_OUT } }}
            exit={{ opacity: 0, transition: { duration: 0.18, ease: EASE_OUT } }}
          >
            <ItemSkeleton layout={skeleton} decorative />
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function ItemSkeleton({ layout = 'cards', decorative = false }: { layout?: ItemSkeletonLayout; decorative?: boolean }) {
  return (
    <div
      className={`il-item-skeleton is-${layout}`}
      role={decorative ? undefined : 'status'}
      aria-label={decorative ? undefined : 'Loading section'}
    >
      <span className="il-item-skeleton-kicker" />
      <span className="il-item-skeleton-title" />
      <span className="il-item-skeleton-copy" />
      <span className="il-item-skeleton-copy short" />
      <div className="il-item-skeleton-grid" aria-hidden="true">
        {[0, 1].map((card) => (
          <span className="il-item-skeleton-card" key={card}>
            <i />
            <i />
            <i />
          </span>
        ))}
      </div>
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
