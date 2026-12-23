import { ArrowRight } from 'lucide-react'
import { CATALOG as AWS } from '../platforms/aws/catalog'
import { CATALOG as AZURE } from '../platforms/azure/catalog'
import { CATALOG as GCP } from '../platforms/gcp/catalog'
import { KindIcon } from './KindIcon'
import { usePlatform } from './platform'
import type { Platform } from './platform'
import { SERVICE_TOPICS } from './reference'
import { SIMILAR } from './similar'
import type { ComponentKind } from './tiers'
import './learn.css'

const CLOUDS: { id: Platform['id']; name: string; catalog: Platform['catalog'] }[] = [
  { id: 'aws', name: 'AWS', catalog: AWS },
  { id: 'azure', name: 'Azure', catalog: AZURE },
  { id: 'gcp', name: 'Google Cloud', catalog: GCP },
]

/** Each choice of tier, class or setting, with its effect on cost, speed and storage. */
export function ComponentTierTable({ kind }: { kind: ComponentKind }) {
  const p = usePlatform()
  const { settings, note } = p.tiers[kind]
  const topics = p.reference.filter((t) => t.kind === kind)
  return (
    <section className="tier-section" aria-labelledby="tier-title">
      <h4 id="tier-title">Tiers and settings that change cost, speed or storage</h4>
      {note && <p className="tier-note">{note}</p>}
      {settings.length > 0 && (
        <div className="tier-wrap" role="region" aria-labelledby="tier-title" tabIndex={0}>
          <table className="tier-table">
            <thead>
              <tr>
                <th scope="col">Option</th>
                <th scope="col">Cost</th>
                <th scope="col">Speed</th>
                <th scope="col">Storage, limits and notes</th>
              </tr>
            </thead>
            {settings.map((s) => (
              <tbody key={s.setting}>
                <tr className="tier-setting">
                  <th scope="rowgroup" colSpan={4}>
                    <span>{s.setting}</span>
                  </th>
                </tr>
                {s.options.map(([name, cost, speed, limits]) => (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    <td data-label="Cost">{cost}</td>
                    <td data-label="Speed">{speed}</td>
                    <td data-label="Storage, limits and notes">{limits}</td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      )}
      {topics.length > 0 && (
        <p className="tier-more">
          Compare in detail:{' '}
          {topics.map((t, i) => (
            <span key={t.id}>
              {i > 0 && ', '}
              <a href={`/${p.route}/reference/${t.id}`}>{t.title}</a>
            </span>
          ))}
        </p>
      )}
    </section>
  )
}

/** Links to components that do a similar job here, and to the closest match on the other clouds. */
export function SimilarComponents({ kind }: { kind: ComponentKind }) {
  const p = usePlatform()
  const topic = SERVICE_TOPICS.find((t) => t.kinds.includes(kind))
  return (
    <section className="similar" aria-labelledby="similar-title">
      <h4 id="similar-title">Similar components, and when to pick them</h4>
      <ul className="similar-list">
        {SIMILAR[kind].map((s) => (
          <li key={s.kind}>
            <a href={`/${p.route}/learn/${s.kind}`} className="similar-link">
              <span className="similar-name">
                <KindIcon kind={s.kind} size={16} />
                {p.catalog[s.kind].name}
                <ArrowRight size={14} aria-hidden="true" />
              </span>
              <span className="similar-when">{s.when}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="tier-more">
        Closest match on other clouds:{' '}
        {CLOUDS.filter((c) => c.id !== p.id).map((c, i) => (
          <span key={c.id}>
            {i > 0 && ', '}
            <a href={`/${c.id}/learn/${kind}`}>{c.catalog[kind].name}</a> ({c.name})
          </span>
        ))}
      </p>
      {topic && (
        <p className="tier-more">
          Side by side: <a href={`/${p.route}/reference/${topic.id}`}>{topic.title}</a>
        </p>
      )}
    </section>
  )
}
