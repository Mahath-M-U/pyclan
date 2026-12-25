import { InfoTip } from './InfoTip'

/** The short answer of a page: 40 to 60 words on what the page is about, first in its notes. The build checks the length and that it follows the heading. */
export function LeadText({ children }: { children: string }) {
  return (
    <span className="infotip-lead" data-lead="">
      {children}
    </span>
  )
}

/** The short answer behind an info button, for a page without other notes (PageMeta). */
export function PageLead({ children, label }: { children: string; label?: string }) {
  return (
    <InfoTip keep label={label}>
      <LeadText>{children}</LeadText>
    </InfoTip>
  )
}
