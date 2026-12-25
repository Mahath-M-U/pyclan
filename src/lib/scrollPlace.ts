import Lenis from 'lenis'
import { readSession, writeSession } from './storage/session'

/**
 * How far down each page the reader was, for this browser tab. The browser
 * remembers this too, but only for Back and Forward, and it gives up when the
 * page's code is still loading and the page is too short to scroll.
 */
const KEY = 'scroll'
/** The oldest places are dropped first. */
const MOST = 60
/** Long enough for the old page to leave and the new one to settle. */
const HOLD = 400
const GIVE_UP = 4000

type Place = [path: string, y: number]

function places(): Place[] {
  const kept = readSession(KEY)
  return Array.isArray(kept) ? kept.filter((p): p is Place => Array.isArray(p) && typeof p[0] === 'string' && typeof p[1] === 'number') : []
}

let seen: Place | undefined
let timer = 0
/** Ends the return that is under way, if there is one. */
let stop: (() => void) | undefined

/** Remembers where the reader is now. Call before the address changes. */
export function keepPlace() {
  window.clearTimeout(timer)
  if (!seen) return
  const [path] = seen
  writeSession(KEY, [...places().filter(([p]) => p !== path), seen].slice(-MOST))
  seen = undefined
}

function onScroll() {
  // While a page is being put back, its scroll is not the reader's.
  if (stop) return
  seen = [window.location.pathname, Math.round(window.scrollY)]
  window.clearTimeout(timer)
  timer = window.setTimeout(keepPlace, 200)
}

export const placeOf = (path: string): number => places().find(([p]) => p === path)?.[1] ?? 0

/** Moves the page at once. Lenis then stops any glide and reads the new position, or its next wheel scroll would start from the old one. */
function jump(top: number) {
  window.scrollTo({ top, behavior: 'instant' })
  Lenis.get(document.documentElement)?.reset()
}

/** Wheel events closer together than this belong to one movement. */
const GAP = 200
/** The longest a trackpad or mouse goes on by itself. */
const MOMENTUM = 1500
let lastWheel = { at: -Infinity, size: 0 }
const sizeOf = (e: WheelEvent) => Math.abs(e.deltaX) + Math.abs(e.deltaY)

/**
 * A trackpad goes on scrolling for a moment after the fingers lift. When a link
 * is clicked in that moment, the rest of the movement belongs to the old page,
 * so it is dropped. A pause or a stronger push is a new scroll and goes through.
 */
function dropMomentum() {
  if (performance.now() - lastWheel.at > GAP) return
  let last = lastWheel
  const inputs = ['touchstart', 'pointerdown', 'keydown'] as const
  const end = () => {
    window.clearTimeout(over)
    window.removeEventListener('wheel', onWheel, true)
    inputs.forEach((type) => window.removeEventListener(type, end, true))
  }
  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey) return // Zooming.
    const next = { at: performance.now(), size: sizeOf(e) }
    if (next.at - last.at > GAP || next.size > last.size * 2 + 30) {
      end()
      return
    }
    last = next
    e.preventDefault()
    e.stopImmediatePropagation()
  }
  const over = window.setTimeout(end, MOMENTUM)
  window.addEventListener('wheel', onWheel, { capture: true, passive: false })
  inputs.forEach((type) => window.addEventListener(type, end, { capture: true, passive: true }))
}

/** Scrolls to `top`, waiting for a page that is still loading to be long enough. The reader's own scrolling ends the wait. */
export function goToPlace(top: number) {
  stop?.()
  dropMomentum()
  if (!top) {
    jump(0)
    return
  }
  const start = performance.now()
  let there = start
  let frame = 0
  const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const
  const end = () => {
    cancelAnimationFrame(frame)
    inputs.forEach((type) => window.removeEventListener(type, end, true))
    stop = undefined
  }
  stop = end
  inputs.forEach((type) => window.addEventListener(type, end, { capture: true, passive: true }))
  const step = () => {
    const now = performance.now()
    const reachable = document.documentElement.scrollHeight - window.innerHeight >= top
    const late = now - start > GIVE_UP
    if (!reachable || Math.abs(window.scrollY - top) > 1) {
      there = now
      if (reachable || late) jump(top)
    }
    if (late || now - there > HOLD) end()
    else frame = requestAnimationFrame(step)
  }
  step()
}

/** Call once, before the first render. */
export function startScrollPlace() {
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('pagehide', keepPlace)
  window.addEventListener(
    'wheel',
    (e) => {
      lastWheel = { at: performance.now(), size: sizeOf(e) }
    },
    { capture: true, passive: true },
  )
  // A reload, or coming back from another site, returns to the same place.
  const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  const top = placeOf(window.location.pathname)
  if (top && !window.location.hash && (entry?.type === 'reload' || entry?.type === 'back_forward')) goToPlace(top)
}
