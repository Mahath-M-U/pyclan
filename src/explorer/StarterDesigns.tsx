import { useState } from 'react'
import { DesignLibrary } from '../components/DesignLibrary'
import { DesignHead, Practices, RelatedDesigns, TryThis } from '../components/designParts'
import { CountChip } from '../layout/ItemLayout'
import { CATEGORY_KIND, SIZE_LABEL, groupsIn, systemsWith } from './designs'
import { KindIcon } from './KindIcon'
import { firstSentence } from './Learn'
import { DESIGN_CATEGORIES, usePlatform } from './platform'
import type { DesignSize, Pattern } from './platform'
import type { Kind } from './types'

const SIZES = (['component', 'group', 'system'] as DesignSize[]).map((id) => ({ id, ...SIZE_LABEL[id] }))

const kindsIn = (d: Pattern): Kind[] => [...new Set(d.graph.nodes.map((n) => n.kind))].filter((k) => k !== 'client')

/** The icon of a design: the component itself, or its category's. */
const iconOf = (d: Pattern): Kind => (d.size === 'component' ? (d.id.replace('component-', '') as Kind) : CATEGORY_KIND[d.category])

/** Starter designs: single components, reusable groups and full designs, by use case. Each opens in the simulator. */
export function StarterDesigns({ onOpenPattern }: { onOpenPattern: (id: string) => void }) {
  const { patterns, catalog } = usePlatform()
  const [sel, setSel] = useState('')
  return (
    <div className="gcp-learn">
      <section aria-labelledby="gcp-patterns-title">
        <h2 id="gcp-patterns-title" className="gcp-h2">
          Starter designs <CountChip count={patterns.length} noun="designs" />
        </h2>
        <DesignLibrary
          items={patterns.map((d) => ({
            id: d.id,
            title: d.title,
            category: d.category,
            tag: d.size,
            summary: firstSentence(d.summary),
            icon: <KindIcon kind={iconOf(d)} size={20} />,
            cat: catalog[iconOf(d)].category,
            words: `${d.summary} ${kindsIn(d).map((k) => catalog[k].name).join(' ')}`,
          }))}
          categories={DESIGN_CATEGORIES}
          filters={SIZES}
          filterLabel="Size of design"
          listLabel="Designs"
          placeholder="cache, upload, agent, checkout…"
          selected={sel}
          onSelect={setSel}
          detail={(id, open) => <DesignDetail design={patterns.find((d) => d.id === id)!} onOpen={open} onSimulate={() => onOpenPattern(id)} />}
        />
      </section>
    </div>
  )
}

function DesignDetail({ design: d, onOpen, onSimulate }: { design: Pattern; onOpen: (id: string) => void; onSimulate: () => void }) {
  const { patterns, catalog } = usePlatform()
  return (
    <article className="gcp-detail comp-detail sd-detail" aria-labelledby="sd-detail-title">
      <DesignHead icon={<KindIcon kind={iconOf(d)} size={20} />} cat={catalog[iconOf(d)].category} eyebrow={`${d.category} · ${SIZE_LABEL[d.size].one}`} title={d.title} onSimulate={onSimulate} />
      <p className="gcp-detail-summary">{d.summary}</p>

      <h4>Components</h4>
      <ul className="sd-parts">
        {kindsIn(d).map((k) => (
          <li key={k} data-cat={catalog[k].category}>
            <KindIcon kind={k} size={14} />
            {catalog[k].name}
          </li>
        ))}
      </ul>

      <Practices title={d.size === 'component' ? 'Decisions you make' : 'Good practice'} items={d.bestPractices} />
      <TryThis text={d.tryThis} />
      <RelatedDesigns
        title={d.size === 'system' ? 'Component groups in this design' : 'Full designs that use this group'}
        items={d.size === 'system' ? groupsIn(d, patterns) : systemsWith(d, patterns)}
        onOpen={onOpen}
      />
    </article>
  )
}
