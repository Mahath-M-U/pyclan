/**
 * The layout behind every moving flow diagram: groups of parts in rows, joined
 * by right-angled lines that never pass behind a part. It knows only ids, so
 * each page decides what a part is and how it looks.
 */

export interface FlowCells {
  /** Left to right: the starts, one group for each stage, the ends. */
  cells: { stage?: number; nodes: { id: string }[] }[]
  links: { id: string; from: string; to: string }[]
  /** How many links a piece of work crosses to reach each part, for the animation. */
  rank: Map<string, number>
}

/** Without drawn links, each part passes work to the next one. */
function inOrder(cells: FlowCells['cells']): string {
  const ids = cells.flatMap((c) => c.nodes.map((n) => n.id))
  return ids.slice(1).map((id, i) => `${ids[i]}>${id}`).join(' ')
}

/** Reads links written as "a1>1.a 1.a>2.a", and works out how far along the flow each part is. */
export function linksOf(cells: FlowCells['cells'], drawn?: string): Pick<FlowCells, 'links' | 'rank'> {
  const known = new Set(cells.flatMap((c) => c.nodes.map((n) => n.id)))
  const links = (drawn ?? inOrder(cells))
    .split(' ')
    .map((l) => ({ id: l, from: l.split('>')[0], to: l.split('>')[1] }))
    .filter((l) => known.has(l.from) && known.has(l.to))

  const rank = new Map<string, number>()
  const rankOf = (id: string, seen: string[] = []): number => {
    const done = rank.get(id)
    if (done !== undefined) return done
    const before = links.filter((l) => l.to === id && !seen.includes(l.from))
    const r = before.length ? Math.max(...before.map((l) => rankOf(l.from, [...seen, id]))) + 1 : 0
    rank.set(id, r)
    return r
  }
  known.forEach((id) => rankOf(id))
  return { links, rank }
}

export const TILE_W = 116
export const TILE_H = 100
const LANE_PAD = 22
const LANE_W = TILE_W + LANE_PAD * 2
const LANE_HEAD = 44
const TILE_GAP = 46
const ROW_TRACK_GAP = 12

export interface Box {
  x: number
  y: number
  w: number
  h: number
}
type Point = [number, number]

export interface Layout {
  width: number
  height: number
  lanes: (Box & { stage: number })[]
  tiles: Map<string, Box>
  routes: Map<string, Point[]>
}

/** How many groups fit side by side at a readable size, with the rows as even as they can be. */
export function columnsFor(cells: number, width: number): { cols: number; gap: number } {
  const gap = width < 480 ? 40 : 54
  const fit = Math.floor((width / (width < 480 ? 0.65 : 0.8) - gap) / (LANE_W + gap))
  const most = Math.min(cells, Math.max(1, fit))
  return { cols: Math.ceil(cells / Math.ceil(cells / most)), gap }
}

/**
 * Places the groups in rows and draws every link with right angles. Links run
 * only through the gaps between the groups and the space under a row, where no
 * part ever sits, so a line never passes behind a part it does not touch.
 */
export function layOut(d: FlowCells, cols: number, gap: number, tileH = TILE_H): Layout {
  const at = new Map<string, { row: number; col: number; index: number }>()
  d.cells.forEach((c, i) => c.nodes.forEach((n, index) => at.set(n.id, { row: Math.floor(i / cols), col: i % cols, index })))
  const rows = Math.ceil(d.cells.length / cols)

  const kindOf = (from: string, to: string) => {
    const a = at.get(from)!
    const b = at.get(to)!
    if (a.row === b.row && a.col === b.col) return Math.abs(a.index - b.index) === 1 ? 'next' : 'side'
    return a.row === b.row && b.col === a.col + 1 ? 'across' : 'under'
  }

  // Lines that share a gap or the space under a row each get their own track; lines from one part share theirs.
  const tracks = new Map<string, string[]>()
  const claim = (where: string, who: string) => {
    const list = tracks.get(where) ?? []
    if (!list.includes(who)) list.push(who)
    tracks.set(where, list)
  }
  for (const l of d.links) {
    const kind = kindOf(l.from, l.to)
    if (kind === 'next' || kind === 'side') continue
    claim(`gap${at.get(l.from)!.col + 1}`, `from ${l.from}`)
    if (kind === 'under') {
      claim(`gap${at.get(l.to)!.col}`, `to ${l.to}`)
      claim(`row${at.get(l.from)!.row}`, l.from)
    }
  }

  const stack = (n: number) => n * tileH + (n - 1) * TILE_GAP
  const laneX = (col: number) => gap + col * (LANE_W + gap)
  const tiles = new Map<string, Box>()
  const lanes: Layout['lanes'] = []
  const under: number[] = []
  let y = 12
  for (let row = 0; row < rows; row++) {
    const inRow = d.cells.slice(row * cols, (row + 1) * cols)
    const h = LANE_HEAD + Math.max(...inRow.map((c) => stack(c.nodes.length))) + LANE_PAD
    inRow.forEach((c, col) => {
      if (c.stage !== undefined) lanes.push({ stage: c.stage, x: laneX(col), y, w: LANE_W, h })
      const top = y + LANE_HEAD + (h - LANE_HEAD - LANE_PAD - stack(c.nodes.length)) / 2
      c.nodes.forEach((n, i) => tiles.set(n.id, { x: laneX(col) + LANE_PAD, y: top + i * (tileH + TILE_GAP), w: TILE_W, h: tileH }))
    })
    y += h
    under[row] = y
    const lines = tracks.get(`row${row}`)?.length ?? 0
    y += row < rows - 1 ? 36 + lines * ROW_TRACK_GAP : lines ? 16 + lines * ROW_TRACK_GAP : 0
  }

  const gapX = (col: number, who: string) => {
    const list = tracks.get(`gap${col}`)!
    return laneX(col) - gap + ((list.indexOf(who) + 1) * gap) / (list.length + 1)
  }
  const routes = new Map<string, Point[]>()
  for (const l of d.links) {
    const a = tiles.get(l.from)!
    const b = tiles.get(l.to)!
    const from = at.get(l.from)!
    const to = at.get(l.to)!
    const ay = a.y + a.h / 2
    const by = b.y + b.h / 2
    const kind = kindOf(l.from, l.to)
    if (kind === 'next') {
      const x = a.x + a.w / 2
      routes.set(l.id, a.y < b.y ? [[x, a.y + a.h], [x, b.y]] : [[x, a.y], [x, b.y + b.h]])
    } else if (kind === 'side') {
      const x = a.x + a.w + 14
      routes.set(l.id, [[a.x + a.w, ay], [x, ay], [x, by], [b.x + b.w, by]])
    } else {
      const out = gapX(from.col + 1, `from ${l.from}`)
      if (kind === 'across') routes.set(l.id, ay === by ? [[a.x + a.w, ay], [b.x, by]] : [[a.x + a.w, ay], [out, ay], [out, by], [b.x, by]])
      else {
        const into = gapX(to.col, `to ${l.to}`)
        const low = under[from.row] + 16 + tracks.get(`row${from.row}`)!.indexOf(l.from) * ROW_TRACK_GAP
        routes.set(l.id, [[a.x + a.w, ay], [out, ay], [out, low], [into, low], [into, by], [b.x, by]])
      }
    }
  }
  return { width: gap + cols * (LANE_W + gap), height: y + 12, lanes, tiles, routes }
}

/** A link between two parts of which at least one was moved by hand: the shortest right-angled way. */
export function freeRoute(a: Box, b: Box): Point[] {
  const ax = a.x + a.w / 2
  const ay = a.y + a.h / 2
  const bx = b.x + b.w / 2
  const by = b.y + b.h / 2
  const acrossFrom = (x1: number, x2: number): Point[] => [[x1, ay], [(x1 + x2) / 2, ay], [(x1 + x2) / 2, by], [x2, by]]
  const downFrom = (y1: number, y2: number): Point[] => [[ax, y1], [ax, (y1 + y2) / 2], [bx, (y1 + y2) / 2], [bx, y2]]
  if (b.x >= a.x + a.w + 16) return acrossFrom(a.x + a.w, b.x)
  if (b.y >= a.y + a.h) return downFrom(a.y + a.h, b.y)
  if (b.y + b.h <= a.y) return downFrom(a.y, b.y + b.h)
  return acrossFrom(a.x, b.x + b.w)
}

/** An SVG path through the points, with rounded corners. */
export function pathOf(points: Point[], radius = 8): string {
  const p = points.filter((q, i) => i === 0 || q[0] !== points[i - 1][0] || q[1] !== points[i - 1][1])
  let d = `M${p[0][0]} ${p[0][1]}`
  for (let i = 1; i < p.length - 1; i++) {
    const [px, py] = p[i - 1]
    const [x, y] = p[i]
    const [nx, ny] = p[i + 1]
    const before = Math.hypot(x - px, y - py)
    const after = Math.hypot(nx - x, ny - y)
    const r = Math.min(radius, before / 2, after / 2)
    d += ` L${x - ((x - px) / before) * r} ${y - ((y - py) / before) * r} Q${x} ${y} ${x + ((nx - x) / after) * r} ${y + ((ny - y) / after) * r}`
  }
  const end = p[p.length - 1]
  return `${d} L${end[0]} ${end[1]}`
}
