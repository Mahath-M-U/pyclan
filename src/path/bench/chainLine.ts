import type { CSSProperties } from 'react'

/**
 * A chain reads from top to bottom. A long one goes on in a second column where
 * there is room, so it needs to know how many rows the first column has, and
 * which box starts the second one, so no line is drawn into it from above.
 */
export function lineOf(count: number) {
  const rows = count > 6 ? Math.ceil(count / 2) : count
  return {
    split: count > 6 ? ' is-split' : '',
    style: { '--as-rows': rows } as CSSProperties,
    top: (i: number) => (count > 6 && i === rows ? ' is-top' : ''),
  }
}
