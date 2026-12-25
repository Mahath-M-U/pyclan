import type { ReactNode } from 'react'
import { AiNotice } from './AiNotice'
import { InfoTip } from './InfoTip'
import { LeadText } from './PageLead'
import { ReportLink } from './ReportLink'
import { usePath } from '../lib/router'

interface PageMetaProps {
  /** The page's short answer, which opens the notes. */
  lead?: string
  children?: ReactNode
  /** Set to false where a MetaBar on the page already has the report link. */
  report?: boolean
}

/** The right end of a page's heading row: the page notes behind an info button, the AI notice and the report link. */
export function PageMeta({ lead, children, report = true }: PageMetaProps) {
  const path = usePath()
  return (
    <div className="page-meta">
      {(lead || children) && (
        <InfoTip keep={!!lead}>
          {lead && <LeadText>{lead}</LeadText>}
          {children && <span>{children}</span>}
        </InfoTip>
      )}
      <AiNotice path={path} />
      {report && <ReportLink title={path} path={path} />}
    </div>
  )
}
