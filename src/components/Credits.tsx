import { useId } from 'react'
import type { ReactNode } from 'react'
import { BookOpen, FileText, FolderGit2, LayoutGrid, Scale } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import './skill-install.css'

const ICONS = { github: FolderGit2, docs: BookOpen, licence: Scale, file: FileText, more: LayoutGrid } satisfies Record<string, LucideIcon>

export interface CreditLink {
  icon: keyof typeof ICONS
  label: string
  href: string
}

/** Who made a skill or agent and under what terms, with links to its source and documentation. */
export function Credits({ children, links }: { children: ReactNode; links: CreditLink[] }) {
  const title = useId()
  return (
    <section className="credits" aria-labelledby={title}>
      <h3 id={title}>Credits and links</h3>
      {children}
      <ul>
        {links.map(({ icon, label, href }) => {
          const Icon = ICONS[icon]
          return (
            <li key={href + label}>
              <a href={href} target="_blank" rel="noreferrer">
                <Icon size={15} aria-hidden="true" />
                {label}
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** The credits of PyClan's own skills and agents. */
export function OwnCredits({ kind, file, github, docs }: { kind: 'skill' | 'agent'; file?: string; github: string; docs: [string, string][] }) {
  return (
    <Credits
      links={[
        { icon: 'github', label: 'Source on GitHub', href: github },
        ...(file ? [{ icon: 'file' as const, label: 'Raw file', href: file }] : []),
        ...docs.map(([label, href]) => ({ icon: 'docs' as const, label: `Docs: ${label}`, href })),
      ]}
    >
      <p>
        Written for PyClan with AI. It is in the public domain (<a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noreferrer">CC0 1.0</a>): use and change it freely, no credit needed. Read this {kind} before you use it, because your tool will follow what it says.
      </p>
    </Credits>
  )
}
