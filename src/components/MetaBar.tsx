import { CalendarCheck, CircleCheck, CircleDashed } from 'lucide-react'
import type { ContentMeta } from '../data/contentMeta'
import { ReportLink } from './ReportLink'

function readableDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

/** One topic's review details, each shown only when it is set, and a link to report a mistake in it. */
export function MetaBar({ title, path, meta }: { title: string; path: string; meta: ContentMeta }) {
  return (
    <ul className="meta-bar" aria-label="About this page">
      {meta.python_version && <li>Python {meta.python_version}</li>}
      {meta.verified !== undefined && (
        <li className={meta.verified ? 'is-verified' : undefined}>
          {meta.verified ? <CircleCheck aria-hidden="true" /> : <CircleDashed aria-hidden="true" />}
          {meta.verified ? 'Examples verified' : 'Examples not verified yet'}
        </li>
      )}
      {meta.last_reviewed && (
        <li>
          <CalendarCheck aria-hidden="true" />
          Reviewed <time dateTime={meta.last_reviewed}>{readableDate(meta.last_reviewed)}</time>
        </li>
      )}
      <li>
        <ReportLink title={title} path={path} />
      </li>
    </ul>
  )
}
