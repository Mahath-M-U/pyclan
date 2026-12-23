/** Where a callout goes beside the part it is about. */

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export type Side = 'top' | 'bottom' | 'left' | 'right'

export interface Placed {
  x: number
  y: number
  side: Side
  /** How far along the callout's edge the pointer sits. */
  tip: number
}

const GAP = 14
/** What it costs to lie on a part to avoid: more than covering the whole brief of a step. */
const AVOID = 150_000
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, Math.max(min, max)))
/** How far two boxes cross, across and down. */
const cross = (a: Rect, b: Rect) => [Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)]
/** Lying on a part: touching its edge by a few pixels hides nothing in it. */
const lies = (a: Rect, b: Rect) => cross(a, b).every((d) => d > 6)
const overlap = (a: Rect, b: Rect) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))

/**
 * Puts a callout of `size` next to `target`, inside `room`. Of all places that
 * leave the target free it takes the one that covers least of `clear`, the
 * parts the reader has to see now. Lying on any of `avoid`, even a little, costs
 * as much as covering a large part of `clear`: a card on the edge of a box still hides it.
 */
export function placeCallout(target: Rect, size: { w: number; h: number }, room: Rect, clear: Rect[] = [], avoid: Rect[] = []): Placed {
  // Below or above reads best for wide parts, beside for tall ones.
  const order: Side[] = target.w > target.h * 2.5 ? ['bottom', 'top', 'right', 'left'] : ['right', 'left', 'bottom', 'top']
  const cx = target.x + target.w / 2
  const cy = target.y + target.h / 2
  let best: { placed: Placed; cost: number } | undefined
  order.forEach((side, rank) => {
    const flat = side === 'top' || side === 'bottom'
    // In the middle of the target, or level with one of its ends.
    // Flush with an edge of the room too, the last choice: it can leave a part beside the target free.
    const lined = flat ? [cx - size.w / 2, target.x + target.w - size.w, target.x, room.x + room.w - size.w, room.x] : [cy - size.h / 2, target.y, target.y + target.h - size.h]
    lined.forEach((v, i) => {
      const x = flat ? (i > 2 ? v : clamp(v, room.x + 8, room.x + room.w - size.w - 8)) : side === 'right' ? target.x + target.w + GAP : target.x - GAP - size.w
      const y = flat ? (side === 'bottom' ? target.y + target.h + GAP : target.y - GAP - size.h) : clamp(v, room.y + 8, room.y + room.h - size.h - 8)
      const box = { x, y, ...size }
      const outside = size.w * size.h - overlap(box, room)
      const cost = outside * 20 + overlap(box, target) * 10 + clear.reduce((n, c) => n + overlap(box, c), 0) + avoid.reduce((n, a) => n + (lies(box, a) ? AVOID + overlap(box, a) * 3 : 0), 0) + rank * 40 + i * 20
      if (best && best.cost <= cost) return
      best = { cost, placed: { side, x, y, tip: flat ? clamp(cx - x, 20, size.w - 20) : clamp(cy - y, 20, size.h - 20) } }
    })
  })
  return best!.placed
}
