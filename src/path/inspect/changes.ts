import type { InspectGroup, InspectRow } from './types'

/** A row is told apart by its key, and by which one it is when the key comes more than once. */
const named = (rows: InspectRow[]) => {
  const seen = new Map<string, number>()
  return rows.map((row) => {
    const n = seen.get(row.key) ?? 0
    seen.set(row.key, n + 1)
    return { id: `${row.key}\n${n}`, row }
  })
}

const unmarked = (row: InspectRow): InspectRow => {
  const copy = { ...row }
  delete copy.change
  return copy
}

/**
 * Marks what is new, changed or gone since the last moment. Rows are compared
 * by group id and key. With no earlier moment, nothing is marked. A row that was
 * already gone before is not shown again.
 */
export function markChanges(before: InspectGroup[] | undefined, after: InspectGroup[]): InspectGroup[] {
  if (!before) return after
  return after.map((group) => {
    const was = new Map(named(before.find((g) => g.id === group.id)?.rows.filter((r) => r.change !== 'gone') ?? []).map((x) => [x.id, x.row]))
    const rows: InspectRow[] = named(group.rows).map(({ id, row }) => {
      const old = was.get(id)
      was.delete(id)
      if (!old) return { ...row, change: 'new' }
      return old.value === row.value ? unmarked(row) : { ...row, change: 'changed' }
    })
    // What is left was there before and is not now. It stays for one moment, struck out.
    return { ...group, rows: [...rows, ...[...was.values()].map((r): InspectRow => ({ ...r, change: 'gone' }))] }
  })
}
