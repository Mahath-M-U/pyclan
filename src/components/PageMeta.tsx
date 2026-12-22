import type { ReactNode } from 'react'
import { AiNotice } from './AiNotice'
import { InfoTip } from './InfoTip'

/** The right end of a page's heading row: the page notes behind an info button, and the AI notice. */
export function PageMeta({ topic, children }: { topic: string; children?: ReactNode }) {
  return (
    <div className="page-meta">
      {children && <InfoTip>{children}</InfoTip>}
      <AiNotice topic={topic} compact />
    </div>
  )
}
