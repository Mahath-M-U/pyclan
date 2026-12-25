import type { ReactNode } from 'react'

/** The heading of a page. A logo or a count, such as "29 stories", stands beside it on the same line but is not part of its text. */
export function PageTitle({ id, logo, count, children }: { id: string; logo?: ReactNode; count?: ReactNode; children: ReactNode }) {
  return (
    <div className="page-title">
      {logo}
      <h1 id={id}>{children}</h1>
      {count && <> {count}</>}
    </div>
  )
}
