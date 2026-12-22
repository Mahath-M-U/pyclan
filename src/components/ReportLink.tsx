import { Flag } from 'lucide-react'
import { reportUrl } from '../lib/report'

export function ReportLink({ title, path }: { title: string; path: string }) {
  return (
    <a className="report-link" href={reportUrl(title, path)} target="_blank" rel="noreferrer">
      <Flag aria-hidden="true" />
      Report a mistake
      <span className="visually-hidden"> on GitHub (opens in a new tab)</span>
    </a>
  )
}
