import type { ReactNode } from 'react'
import './placeholder.css'

export interface PlaceholderProps {
  /** Loading moves; idle stands still and says what Run will show. */
  state: 'loading' | 'idle'
  shape: 'rows' | 'table' | 'cards' | 'code' | 'chart' | 'canvas'
  title?: string
  text?: string
  action?: ReactNode
}

/** How many ghost blocks each shape is made of. Where each one stands is in the CSS. */
const BLOCKS: Record<PlaceholderProps['shape'], number> = { rows: 5, table: 12, cards: 3, code: 6, chart: 8, canvas: 5 }

/**
 * Holds the place of something that is not there yet, at about its size, so the
 * page does not jump when it arrives. Loading is filled blocks with a passing
 * shine. Idle is dashed outlines that stand still, under a sentence.
 */
export function Placeholder({ state, shape, title, text, action }: PlaceholderProps) {
  const loading = state === 'loading'
  return (
    <div className={`ph ph-${shape} is-${state}`} aria-busy={loading || undefined} role={loading ? 'status' : undefined}>
      {loading ? (
        <span className="visually-hidden">{title ?? text ?? 'Loading'}</span>
      ) : (
        (title || text || action) && (
          <div className="ph-say">
            {title && <p className="ph-title">{title}</p>}
            {text && <p>{text}</p>}
            {action}
          </div>
        )
      )}
      <div className="ph-ghost" aria-hidden="true">
        {Array.from({ length: BLOCKS[shape] }, (_, i) => (
          <i key={i} />
        ))}
      </div>
    </div>
  )
}
