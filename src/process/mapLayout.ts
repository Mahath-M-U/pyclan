import type { MapNode, ProcessMapDef } from './types'

/** Where everything on a process picture goes: lanes from top to bottom, progress from left to right. */

export const NODE_W = 132
export const NODE_H = 50
const GAP_X = 28
const GAP_Y = 16
const PAD = 13

export interface Box {
  x: number
  y: number
  /** Which line of nodes it is on, counted from the top of the picture. */
  row: number
  node: MapNode
}

export interface MapLayout {
  width: number
  height: number
  lanes: { label: string; y: number; height: number }[]
  boxes: Map<string, Box>
  /** The way from one node to the next, as an SVG path with right angles. */
  route: (from: string, to: string) => string
}

type Point = [number, number]

/** A line through these points, with its corners rounded. */
function rounded(points: Point[]): string {
  const p = points.filter(([x, y], i) => i === 0 || x !== points[i - 1][0] || y !== points[i - 1][1])
  let d = `M${p[0]}`
  for (let i = 1; i < p.length; i++) {
    const [x, y] = p[i]
    const next = p[i + 1]
    if (!next) {
      d += `L${x},${y}`
      break
    }
    const [px, py] = p[i - 1]
    const inLen = Math.abs(x - px) + Math.abs(y - py)
    const outLen = Math.abs(next[0] - x) + Math.abs(next[1] - y)
    const r = Math.min(8, inLen / 2, outLen / 2)
    d += `L${x - Math.sign(x - px) * r},${y - Math.sign(y - py) * r}Q${x},${y} ${x + Math.sign(next[0] - x) * r},${y + Math.sign(next[1] - y) * r}`
  }
  return d
}

export function layoutOf(map: ProcessMapDef): MapLayout {
  const boxes = new Map<string, Box>()
  const taken = new Set<string>()
  const lanes: MapLayout['lanes'] = []
  let y = 0
  let row = 0
  map.lanes.forEach((label, lane) => {
    const inLane = map.nodes.filter((n) => n.lane === lane)
    const filled = new Map<number, number>()
    // The usual way takes the top line of its lane; exceptions go below it, or beside it where there is room.
    for (const n of [...inLane.filter((x) => x.main), ...inLane.filter((x) => !x.main)]) {
      const line = filled.get(n.col) ?? 0
      filled.set(n.col, line + 1)
      boxes.set(n.id, { x: n.col * (NODE_W + GAP_X) + GAP_X / 2, y: y + PAD + line * (NODE_H + GAP_Y), row: row + line, node: n })
      taken.add(`${row + line}:${n.col}`)
    }
    const lines = Math.max(1, ...filled.values())
    const height = PAD * 2 + lines * NODE_H + (lines - 1) * GAP_Y
    lanes.push({ label, y, height })
    y += height
    row += lines
  })
  const cols = Math.max(...map.nodes.map((n) => n.col)) + 1

  const clear = (r: number, a: number, b: number) => {
    for (let c = Math.min(a, b) + 1; c < Math.max(a, b); c++) if (taken.has(`${r}:${c}`)) return false
    return true
  }

  const route = (from: string, to: string): string => {
    const a = boxes.get(from)!
    const b = boxes.get(to)!
    const [ca, cb] = [a.node.col, b.node.col]
    const [ya, yb] = [a.y + NODE_H / 2, b.y + NODE_H / 2]
    if (ca === cb) {
      const x = a.x + NODE_W / 2
      const [lo, hi] = [Math.min(a.row, b.row), Math.max(a.row, b.row)]
      let free = true
      for (let r = lo + 1; r < hi; r++) if (taken.has(`${r}:${ca}`)) free = false
      if (free) return rounded(b.row > a.row ? [[x, a.y + NODE_H], [x, b.y]] : [[x, a.y], [x, b.y + NODE_H]])
      const side = a.x + NODE_W + GAP_X / 2
      return rounded([[a.x + NODE_W, ya], [side, ya], [side, yb], [b.x + NODE_W, yb]])
    }
    // Forwards it leaves on the right and arrives on the left; backwards the other way round.
    const on = cb > ca
    const out = on ? a.x + NODE_W : a.x
    const into = on ? b.x : b.x + NODE_W
    const near = on ? out + GAP_X / 2 : out - GAP_X / 2
    const far = on ? into - GAP_X / 2 : into + GAP_X / 2
    if (clear(b.row, ca, cb)) return rounded([[out, ya], [near, ya], [near, yb], [into, yb]])
    if (clear(a.row, ca, cb)) return rounded([[out, ya], [far, ya], [far, yb], [into, yb]])
    // Something is in the way on both lines, so it goes between them.
    const between = yb > ya ? b.y - GAP_Y / 2 : b.y + NODE_H + GAP_Y / 2
    return rounded([[out, ya], [near, ya], [near, between], [far, between], [far, yb], [into, yb]])
  }

  return { width: cols * (NODE_W + GAP_X), height: y, lanes, boxes, route }
}
