import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { ArrowRight, Check, ChevronDown, ChevronUp, Info, Lightbulb, LocateFixed, X } from 'lucide-react'
import { CodeLine } from '../../components/CodeLine'
import { CodeText } from '../../components/CodeText'
import { pageTop, useReducedMotion } from './guide'
import { placeCallout } from './place'
import type { Placed, Rect } from './place'

export interface CoachOption {
  label: string
  /** It is code. */
  code?: boolean
  /** How it turned out, once it was tried. */
  state?: 'right' | 'wrong'
}

interface CoachProps {
  /** The lesson's frame: the callout is placed inside it. */
  frame: RefObject<HTMLDivElement | null>
  /** A data-guide name. Without one, or on a small screen, the callout stands at the foot of the lesson. */
  target?: string
  /** It stands above the bench, in the page, and only the ring points. */
  above?: boolean
  step: string
  title: string
  text?: string
  hints: string[]
  /** What went wrong with the last try. */
  feedback?: string
  options?: CoachOption[]
  onOption: (i: number) => void
  /** The bench is showing something. The callout steps aside until it is over. */
  quiet: boolean
  /** Set when the task is done: what it shows. */
  done?: string
  /** That try did not work out, so what it shows is not a success. */
  wrong?: boolean
  /** What the button that goes on says, such as "Go to Build". */
  nextLabel: string
  /** The page is there to be read: the guide only says what for, and the foot of the lesson leads on. */
  plain?: boolean
  onNext: () => void
  /** There is only something to read, so this goes on. */
  onRead?: () => void
  onHide: () => void
  titleRef: RefObject<HTMLHeadingElement | null>
}

/** Under this width there is no room beside anything, so the callout is docked. */
const DOCK_BELOW = 740
const same = (a?: Rect, b?: Rect) => !!a && !!b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h

/** Where a part is on the page, without what is scrolled out of sight inside the bench, such as the end of a long line of code. */
function seen(el: HTMLElement, box: HTMLElement): DOMRect {
  let { left, top, right, bottom } = el.getBoundingClientRect()
  for (let up = el.parentElement; up && up !== box; up = up.parentElement) {
    if (up.scrollWidth <= up.clientWidth && up.scrollHeight <= up.clientHeight) continue
    const style = getComputedStyle(up)
    const r = up.getBoundingClientRect()
    if (style.overflowX !== 'visible') [left, right] = [Math.max(left, r.left), Math.min(right, r.right)]
    if (style.overflowY !== 'visible') [top, bottom] = [Math.max(top, r.top), Math.min(bottom, r.bottom)]
  }
  return new DOMRect(left, top, Math.max(0, right - left), Math.max(0, bottom - top))
}

/** A card beside its target, or on its own in empty space. */
type Spot = Placed | { x: number; y: number; side: 'free'; tip: number }

/** Where something stands inside the frame. */
const within = (el: Element, outer: DOMRect): Rect => {
  const r = el.getBoundingClientRect()
  return { x: r.x - outer.x, y: r.y - outer.y, w: r.width, h: r.height }
}
const shared = (a: Rect, b: Rect) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))
const meet = (a: Rect, b: Rect) => shared(a, b) > 0

/**
 * A place under or over the whole design, for a result that would lie on one of
 * its components if it stood beside the button that was pressed.
 */
function emptySpot(box: HTMLElement, card: HTMLElement, beside: Placed): Spot | undefined {
  const canvas = box.querySelector('[data-guide-spot]')
  if (!canvas) return
  const outer = box.getBoundingClientRect()
  const parts = [...canvas.querySelectorAll('.sim-node')].map((n) => within(n, outer))
  const lain = { x: beside.x, y: beside.y, w: card.offsetWidth, h: card.offsetHeight }
  if (!parts.some((n) => meet(lain, n))) return
  // Measured in the shape it would take there.
  const was = card.classList.contains('is-free')
  card.classList.add('is-free')
  const size = { w: card.offsetWidth, h: card.offsetHeight }
  card.classList.toggle('is-free', was)
  const at = within(canvas, outer)
  const clear = [...box.querySelectorAll('[data-guide-clear]')].map((n) => within(n, outer))
  for (const y of [Math.max(...parts.map((n) => n.y + n.h)) + 16, Math.min(...parts.map((n) => n.y)) - 16 - size.h]) {
    if (y < 8 || y + size.h > at.y + at.h - 8) continue
    for (const x of [at.x + (at.w - size.w) / 2, at.x + 12, at.x + at.w - size.w - 12]) {
      if (x >= 0 && !clear.some((c) => meet({ x, y, ...size }, c))) return { side: 'free', x, y, tip: 0 }
    }
  }
}

/** Still beside its target, but moved up or down until it lies on none of the design, where the pointer can still reach. */
function slid(box: HTMLElement, card: HTMLElement, target: Rect, beside: Placed): Placed | undefined {
  if (beside.side !== 'left' && beside.side !== 'right') return
  const outer = box.getBoundingClientRect()
  const parts = [...box.querySelectorAll('.sim-node')].map((n) => within(n, outer))
  const size = { w: card.offsetWidth, h: card.offsetHeight }
  if (!parts.some((n) => meet({ x: beside.x, y: beside.y, ...size }, n))) return
  const clear = [...box.querySelectorAll('[data-guide-clear]')].map((n) => within(n, outer))
  const tools = box.querySelector('.sim-view-tools')
  for (const y of [Math.max(...parts.map((n) => n.y + n.h)) + 8, Math.min(...parts.map((n) => n.y)) - 8 - size.h]) {
    const tip = Math.max(10, Math.min(target.y + target.h / 2 - y, size.h - 10))
    const moved = { x: beside.x, y, ...size }
    // The ring stands 5px out from the target, so the pointer may reach that far.
    if (y < 8 || y + tip < target.y - 5 || y + tip > target.y + target.h + 5 || (tools && meet(moved, within(tools, outer)))) continue
    // A strip as deep as the padding of a box hides nothing in it.
    if (clear.reduce((n, c) => n + shared(moved, c), 0) <= size.w * 16) return { ...beside, y, tip }
  }
}

/** Scrolls the lists around a part, and not the page, until the part shows. */
function reveal(el: Element, box: HTMLElement) {
  const group = el.closest('details')
  if (group) group.open = true
  for (let up = el.parentElement; up && up !== box; up = up.parentElement) {
    if (up.scrollHeight <= up.clientHeight || !/auto|scroll/.test(getComputedStyle(up).overflowY)) continue
    const part = el.getBoundingClientRect()
    const list = up.getBoundingClientRect()
    if (part.top < list.top) up.scrollTop -= list.top - part.top + 8
    else if (part.bottom > list.bottom) up.scrollTop += part.bottom - list.bottom + 8
  }
}

/** The part on show, measured against the frame. It follows whatever moves the part: scrolling inside the bench, a panel that opens, a dragged tile. */
function useTarget(frame: RefObject<HTMLDivElement | null>, name: string | undefined) {
  const [rect, setRect] = useState<Rect>()
  const [wide, setWide] = useState(true)
  /** Where the things to keep clear stand, once they have come to rest: a zoom moves them and leaves the target. */
  const [crowd, setCrowd] = useState('')
  useEffect(() => {
    let last: Rect | undefined
    let id = 0
    let stood = ''
    let still = 0
    const look = () => {
      id = requestAnimationFrame(look)
      const box = frame.current
      if (!box) return
      const outer = box.getBoundingClientRect()
      setWide(outer.width >= DOCK_BELOW)
      const now = [...box.querySelectorAll('.sim-node, .sim-view-tools')].map((n) => Object.values(within(n, outer)).map((v) => Math.round(v / 8)).join()).join(';')
      still = now === stood ? still + 1 : 0
      stood = now
      if (still === 12) setCrowd(now)
      const el = name ? box.querySelector<HTMLElement>(`[data-guide~="${CSS.escape(name)}"]`) : null
      const r = el && seen(el, box)
      const next = r && r.width > 0 && r.height > 0 ? { x: Math.round(r.x - outer.x), y: Math.round(r.y - outer.y), w: Math.round(r.width), h: Math.round(r.height) } : undefined
      if (next === last || same(next, last)) return
      last = next
      setRect(next)
    }
    look()
    return () => cancelAnimationFrame(id)
  }, [frame, name])
  return { rect, wide, crowd }
}

/** The callout that leads through a lesson: it points at one part of the bench and says what to do there. */
export function Coach({ frame, target, above = false, step, title, text, hints, feedback, options, onOption, quiet, done, wrong = false, nextLabel, plain = false, onNext, onRead, onHide, titleRef }: CoachProps) {
  const { rect, wide, crowd } = useTarget(frame, target)
  const reduced = useReducedMotion()
  const card = useRef<HTMLDivElement>(null)
  const tall = useRef(0)
  const [placed, setPlaced] = useState<Spot>()
  const [shown, setShown] = useState(0)
  /** Goes up when the reader asks where it is, so the ring pulses again. */
  const [asked, setAsked] = useState(0)
  const inline = above && wide
  const docked = inline || !wide || !rect
  // On a phone the card lies on the lower end of the bench, so the reader can fold it to its title. A new step opens it again.
  const page = `${step} ${title} ${done !== undefined}`
  const [foldedOn, setFoldedOn] = useState<string>()
  // A step that is only read stands in the page and hides nothing, so it has nothing to fold.
  const foldable = !wide && !quiet && !onRead && !plain
  const folded = foldable && foldedOn === page

  useLayoutEffect(() => {
    const el = card.current
    const box = frame.current
    if (docked || !el || !box || !rect) return
    const place = () => {
      const outer = box.getBoundingClientRect()
      // A part can count more than once: data-guide-clear="3" on the brief, which says what the step is for.
      const clear = [...box.querySelectorAll<HTMLElement>('[data-guide-clear]')].flatMap((part) => Array<Rect>(Math.max(1, Number(part.dataset.guideClear) || 1)).fill(within(part, outer)))
      // The canvas controls count many times over: a card on them takes them away, where one on the design only hides it.
      const tools = box.querySelector('.sim-view-tools')
      if (tools) clear.push(...Array<Rect>(12).fill(within(tools, outer)))
      // The reader adds from the list and then has to see where the part goes, so the card keeps off the design.
      const nodes = [...box.querySelectorAll('.sim-node')].map((node) => within(node, outer))
      const free = el.classList.contains('is-free')
      el.classList.remove('is-free')
      const beside = placeCallout(rect, { w: el.offsetWidth, h: el.offsetHeight }, { x: 0, y: 0, w: box.clientWidth, h: box.clientHeight + 80 }, clear, nodes)
      // A result is read, not acted on, so it need not stand beside anything.
      const next = (done ? emptySpot(box, el, beside) : undefined) ?? slid(box, el, rect, beside) ?? beside
      el.classList.toggle('is-free', free)
      setPlaced((was) => (was && was.x === next.x && was.y === next.y && was.side === next.side && was.tip === next.tip ? was : next))
    }
    place()
    const watch = new ResizeObserver(place)
    watch.observe(el)
    return () => watch.disconnect()
  }, [docked, rect, frame, quiet, done, crowd])

  // Focus that was in the callout when it stepped aside comes back with it.
  const inside = useRef(false)
  useLayoutEffect(() => {
    if (quiet || !inside.current || document.activeElement !== document.body) return
    titleRef.current?.focus({ preventScroll: true })
  }, [quiet, titleRef])

  // A part further down a list, or in a closed one, is brought out once for each step.
  useEffect(() => {
    if (!target) return
    let again = 0
    const timer = window.setTimeout(() => {
      const box = frame.current
      if (!box) return
      const find = () => box.querySelector(`[data-guide~="${CSS.escape(target)}"]`)
      const el = find()
      if (el) return reveal(el, box)
      if (!target.startsWith('add-')) return
      box.querySelector<HTMLButtonElement>('[data-guide-more][aria-expanded="false"]')?.click()
      again = window.setTimeout(() => {
        const late = find()
        if (late) reveal(late, box)
      }, 60)
    }, 60)
    return () => {
      window.clearTimeout(timer)
      window.clearTimeout(again)
    }
  }, [target, frame])

  // A step brings its part and the callout into view, and only when they are not: a page that jumps is hard to follow.
  const ready = docked || !!placed
  useEffect(() => {
    if (!target || quiet || !ready) return
    const timer = window.setTimeout(() => {
      const parts = [frame.current?.querySelector(`[data-guide~="${CSS.escape(target)}"]`), frame.current?.querySelector('[data-guide-keep]'), docked && !inline ? null : card.current].filter((x) => !!x).map((x) => x.getBoundingClientRect())
      if (!parts.length) return
      // On a phone the callout covers the lower end of the screen.
      const head = pageTop()
      const foot = docked && !inline ? (card.current?.offsetHeight ?? 0) + 16 : 0
      const top = Math.min(...parts.map((r) => r.top)) - head
      const bottom = Math.max(...parts.map((r) => r.bottom)) - window.innerHeight + foot + 24
      // When both do not fit, the top matters more.
      const by = top < 0 ? top : bottom > 0 ? Math.min(bottom, top) : 0
      if (by) window.scrollBy({ top: by, behavior: reduced ? 'instant' : 'smooth' })
    }, 60)
    return () => window.clearTimeout(timer)
  }, [target, frame, reduced, quiet, docked, inline, ready])

  const goThere = () => {
    const el = frame.current?.querySelector<HTMLElement>(`[data-guide~="${CSS.escape(target!)}"]`)
    const inside = el?.matches('button, input, select, textarea, a, [tabindex]') ? el : el?.querySelector<HTMLElement>('button:not(:disabled), input, select, textarea, a[href], [tabindex="0"]')
    inside?.focus()
    setAsked((n) => n + 1)
  }

  // Above the bench it keeps its height while something runs, so the bench does not jump.
  useLayoutEffect(() => {
    const el = card.current
    if (!inline || !el || !quiet) return
    el.style.minHeight = `${tall.current}px`
    return () => {
      el.style.minHeight = ''
    }
  }, [inline, quiet])
  useLayoutEffect(() => {
    if (inline && !quiet) tall.current = card.current?.offsetHeight ?? 0
  })

  /** What stands beside the title: above a wide bench they share one row. */
  let words: ReactNode
  let body: ReactNode
  if (quiet) {
    words = <p>Watch what happens below.</p>
  } else if (done) {
    words = (
      <p className={wrong ? 'gd-hint' : 'gd-done'} role="status">
        {wrong ? <Lightbulb size={16} aria-hidden="true" /> : <Check size={16} strokeWidth={2.6} aria-hidden="true" />}
        <span>
          <CodeText text={done} />
        </span>
      </p>
    )
    body = (
      <div className="gd-actions">
        <button type="button" className="button button-accent gd-next" onClick={onNext}>
          {nextLabel}
          <ArrowRight aria-hidden="true" />
        </button>
      </div>
    )
  } else {
    // Under the answers when there are some, so that they stay where they were pressed.
    const said = (
      <div className="gd-said" aria-live="polite">
        {feedback && (
          <p className="gd-feedback">
            <Info size={16} aria-hidden="true" />
            <span>
              <CodeText text={feedback} />
            </span>
          </p>
        )}
        {hints.slice(0, shown).map((h) => (
          <p key={h} className="gd-hint">
            <Lightbulb size={15} aria-hidden="true" />
            <span>
              <CodeText text={h} />
            </span>
          </p>
        ))}
      </div>
    )
    words = (
      <>
        {text && (
          <p>
            <CodeText text={text} />
          </p>
        )}
        {!options && said}
      </>
    )
    body = (
      <>
        {options && (
          <ul className={options.some((o) => o.code) ? 'gd-options is-code' : 'gd-options'}>
            {options.map((o, i) => (
              <li key={o.label}>
                <button type="button" className={o.state ? `is-${o.state}` : undefined} disabled={!!o.state} onClick={() => onOption(i)}>
                  {o.code ? <CodeLine line={o.label} /> : <CodeText text={o.label} />}
                  {o.state && <span className="visually-hidden">{o.state === 'right' ? ', right' : ', tried'}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
        {options && said}
        <div className="gd-actions">
          {onRead && (
            <button type="button" className="button button-accent" onClick={onRead}>
              {nextLabel}
              <ArrowRight aria-hidden="true" />
            </button>
          )}
          {shown < hints.length && (
            <button type="button" className="gd-help" data-guide-hint onClick={() => setShown(shown + 1)}>
              <Lightbulb size={16} aria-hidden="true" />
              {shown ? 'Another hint' : 'Need a hint?'}
            </button>
          )}
          {target && !onRead && (
            <button type="button" className="gd-there" onClick={goThere}>
              <LocateFixed size={16} aria-hidden="true" />
              Show me where
            </button>
          )}
        </div>
      </>
    )
  }

  if (quiet && !inline) return null
  return (
    <>
      {rect && !done && !quiet && <div key={asked} className="gd-ring" aria-hidden="true" style={{ left: rect.x - 5, top: rect.y - 5, width: rect.w + 10, height: rect.h + 10 }} />}
      <section
        ref={card}
        className={`gd-card${inline ? ' is-inline' : docked ? ' is-docked' : ` is-${placed?.side ?? 'bottom'}`}${done && !wrong ? ' is-done' : ''}${options?.some((o) => o.code) ? ' is-wide' : ''}${folded ? ' is-folded' : ''}${plain ? ' is-plain' : ''}`}
        aria-label="Guide"
        style={docked ? undefined : { left: placed?.x ?? 0, top: placed?.y ?? 0, visibility: placed ? undefined : 'hidden' }}
        onFocus={() => {
          inside.current = true
        }}
        onBlur={() => {
          inside.current = false
        }}
      >
        {!docked && placed && placed.side !== 'free' && <span className="gd-tip" aria-hidden="true" style={placed.side === 'top' || placed.side === 'bottom' ? { left: placed.tip } : { top: placed.tip }} />}
        <div className="gd-words">
          <p className="gd-step">{step}</p>
          <h2 ref={titleRef} tabIndex={-1}>
            <CodeText text={title} />
          </h2>
          {words}
        </div>
        {foldable && (
          <button type="button" className="gd-fold" onClick={() => setFoldedOn(folded ? undefined : page)} aria-expanded={!folded} aria-label="Guide text">
            {folded ? <ChevronUp size={18} aria-hidden="true" /> : <ChevronDown size={18} aria-hidden="true" />}
          </button>
        )}
        {!plain && (
          <>
            <button type="button" className="gd-close" onClick={onHide} aria-label="Hide the guide">
              <X size={16} aria-hidden="true" />
            </button>
            {body}
          </>
        )}
      </section>
    </>
  )
}
