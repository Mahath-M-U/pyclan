/**
 * What git add -p needs: the changes of one file as hunks, the way Git prints
 * them, and the file with only the chosen hunks in it.
 */

type Op = { kind: ' ' | '-' | '+'; text: string }

/** The shortest list of steps from one text to the other. */
export function diffOps(a: string, b: string): Op[] {
  const x = a.split('\n')
  const y = b.split('\n')
  const n = x.length
  const m = y.length
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = x[i] === y[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const out: Op[] = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (x[i] === y[j]) {
      out.push({ kind: ' ', text: x[i++] })
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) out.push({ kind: '-', text: x[i++] })
    else out.push({ kind: '+', text: y[j++] })
  }
  while (i < n) out.push({ kind: '-', text: x[i++] })
  while (j < m) out.push({ kind: '+', text: y[j++] })
  return out
}

/** A hunk: from its first changed line to its last, as places in the list of steps. */
export interface Hunk {
  file: string
  from: number
  to: number
}

const CONTEXT = 3

/** Runs of changed lines that touch each other. Git cannot split further than this. */
function runsOf(ops: Op[], from = 0, to = ops.length - 1): [number, number][] {
  const out: [number, number][] = []
  for (let k = from; k <= to; k++) {
    if (ops[k].kind === ' ') continue
    const last = out[out.length - 1]
    if (last && last[1] === k - 1) last[1] = k
    else out.push([k, k])
  }
  return out
}

/** The hunks of a file. Changes that stand close together share one, as in Git. */
export function hunksOf(file: string, before: string, after: string): Hunk[] {
  const out: Hunk[] = []
  for (const [from, to] of runsOf(diffOps(before, after))) {
    const last = out[out.length - 1]
    if (last && from - last.to - 1 <= 2 * CONTEXT) last.to = to
    else out.push({ file, from, to })
  }
  return out
}

/** The parts of a hunk after s, or the hunk alone when it cannot be split. */
export function splitHunk(h: Hunk, before: string, after: string): Hunk[] {
  return runsOf(diffOps(before, after), h.from, h.to).map(([from, to]) => ({ file: h.file, from, to }))
}

/** The hunk as Git shows it, with up to three lines around it. */
export function showHunk(h: Hunk, before: string, after: string): string[] {
  const ops = diffOps(before, after)
  let start = h.from
  while (start > 0 && h.from - start < CONTEXT && ops[start - 1].kind === ' ') start--
  let end = h.to
  while (end < ops.length - 1 && end - h.to < CONTEXT && ops[end + 1].kind === ' ') end++
  const part = ops.slice(start, end + 1)
  const lines = (list: Op[], without: '+' | '-') => list.filter((o) => o.kind !== without).length
  const at = (without: '+' | '-') => {
    const n = lines(part, without)
    const first = lines(ops.slice(0, start), without) + (n ? 1 : 0)
    return n === 1 ? `${first}` : `${first},${n}`
  }
  return [`@@ -${at('+')} +${at('-')} @@`, ...part.map((o) => o.kind + o.text)]
}

/** The old text with only the taken hunks changed. */
export function applyHunks(taken: Hunk[], before: string, after: string): string {
  return diffOps(before, after)
    .flatMap((o, k) => {
      const inside = taken.some((h) => k >= h.from && k <= h.to)
      return o.kind === ' ' || (o.kind === '+') === inside ? [o.text] : []
    })
    .join('\n')
}
