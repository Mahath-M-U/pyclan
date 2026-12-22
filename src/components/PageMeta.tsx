import type { ReactNode } from 'react'
import { AiNotice } from './AiNotice'
import { InfoTip } from './InfoTip'
import { ReportLink } from './ReportLink'
import { usePath } from '../lib/router'

interface PageMetaProps {
  topic: string
  children?: ReactNode
  /** Set to false where a MetaBar on the page already has the report link. */
  report?: boolean
}

/** The right end of a page's heading row: the page notes behind an info button, the AI notice and the report link. */
export function PageMeta({ topic, children, report = true }: PageMetaProps) {
  const path = usePath()
  return (
    <div className="page-meta">
      {children && <InfoTip>{children}</InfoTip>}
      <AiNotice topic={topic} compact />
      {report && <ReportLink title={path} path={path} />}
    </div>
  )
}
