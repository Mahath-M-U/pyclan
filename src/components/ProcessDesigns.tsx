import { useState } from 'react'
import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { CountChip } from '../layout/ItemLayout'
import { DesignLibrary } from './DesignLibrary'
import type { LibraryFilter } from './DesignLibrary'
import { DesignHead, Practices, RelatedDesigns, TryThis } from './designParts'

/**
 * Starter designs for the simulators that run from settings (SAP, Infor LN
 * and Integration). A design is a set of settings; what it leads to is read
 * from the simulator, so the page and the simulator cannot disagree.
 */

export interface ProcessDesign<S> {
  id: string
  title: string
  category: string
  size: 'single' | 'group' | 'full'
  summary: string
  tryThis: string
  practices: string[]
  /** On a full design: the combinations it is made from, by id. */
  uses?: string[]
  start: S
}

export interface DesignCategoryInfo {
  name: string
  icon: LucideIcon
  color: string
}

export interface DesignRun {
  /** How the simulator sums it up. */
  outcome: string
  steps: { who?: string; what: string }[]
  /** Settings that matter in this design, such as "Credit check: over the limit". */
  settings: string[]
}

interface ProcessDesignsProps<S> {
  designs: ProcessDesign<S>[]
  categories: DesignCategoryInfo[]
  /** What the three sizes are called here. */
  sizes: Record<ProcessDesign<S>['size'], { one: string; many: string }>
  placeholder: string
  /** What the settings of a design are called here. */
  settingsLabel?: string
  run: (start: S) => DesignRun
  /** The run of one design as a picture, shown under "What happens". */
  picture?: (d: ProcessDesign<S>) => ReactNode
  /** More about one design, shown before its good practice. */
  extra?: (d: ProcessDesign<S>) => ReactNode
  onSimulate: (d: ProcessDesign<S>) => void
}

export function ProcessDesigns<S>({ designs, categories, sizes, placeholder, settingsLabel = 'Settings', run, picture, extra, onSimulate }: ProcessDesignsProps<S>) {
  const [sel, setSel] = useState('')
  const info = (name: string) => categories.find((c) => c.name === name)!
  const icon = (name: string) => {
    const Icon = info(name).icon
    return <Icon size={20} />
  }
  const filters: LibraryFilter[] = (['single', 'group', 'full'] as const).map((id) => ({ id, ...sizes[id] }))

  const detail = (id: string, open: (id: string) => void) => {
    const d = designs.find((x) => x.id === id)!
    const r = run(d.start)
    const related = designs.filter((x) => (d.size === 'full' ? d.uses?.includes(x.id) : x.uses?.includes(d.id)))
    return (
      <article className="gcp-detail comp-detail sd-detail" aria-labelledby="sd-detail-title">
        <DesignHead icon={icon(d.category)} color={info(d.category).color} eyebrow={`${d.category} · ${sizes[d.size].one}`} title={d.title} onSimulate={() => onSimulate(d)} />
        <p className="gcp-detail-summary">{d.summary}</p>

        <h4>{settingsLabel}</h4>
        <ul className="sd-parts">
          {r.settings.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>

        <h4>What happens</h4>
        {picture?.(d)}
        <ol className="sd-steps">
          {r.steps.map((s, i) => (
            <li key={i}>
              {s.who && <strong>{s.who}: </strong>}
              {s.what}
            </li>
          ))}
        </ol>
        <p className="sd-outcome">
          <strong>Result:</strong> {r.outcome}
        </p>

        {extra?.(d)}
        <Practices title="Good practice" items={d.practices} />
        <TryThis text={d.tryThis} />
        <RelatedDesigns title={d.size === 'full' ? `${sizes.group.many} in this design` : `${sizes.full.many} that use this`} items={related} onOpen={open} />
      </article>
    )
  }

  return (
    <div className="gcp-learn">
      <h2 className="gcp-h2">
        Starter designs <CountChip count={designs.length} noun="designs" />
      </h2>
      <DesignLibrary
        items={designs.map((d) => ({ id: d.id, title: d.title, category: d.category, tag: d.size, summary: d.summary, icon: icon(d.category), color: info(d.category).color }))}
        categories={categories.map((c) => c.name)}
        filters={filters}
        filterLabel="Size of design"
        listLabel="Designs"
        placeholder={placeholder}
        selected={sel}
        onSelect={setSel}
        detail={detail}
      />
    </div>
  )
}

/** Above a simulator that was opened from a design: which one, and what to try. */
export function LoadedDesign({ design }: { design?: { title: string; tryThis: string } }) {
  if (!design) return null
  return (
    <p className="sd-loaded">
      <strong>{design.title}.</strong> Try this: {design.tryThis}
    </p>
  )
}
