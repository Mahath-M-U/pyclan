import { useState } from 'react'
import type { ReactNode } from 'react'
import { TriangleAlert } from 'lucide-react'
import { CodeBlock } from '../components/CodeBlock'
import { TabIcon } from '../layout/TabIcon'
import { Reveal } from '../motion/Motion'
import type { Fault } from './callTrace'
import { approachesFor, styleOf } from './data'
import type { SystemId } from './data'
import { LAYER_ICON, NEED, buildOrder, pathOf } from './layers'
import type { Layer, LayerId, Plan } from './plan'
import { isCloud, platformOf } from './services'
import type { Service } from './services'
import { Source } from './shared'

/** One layer: what it is, why it is there, who looks after it, and how it fails. */
export function LayerCard({ l, broken, onBreak }: { l: Layer; broken: boolean; /** Left out where a fault has nothing to show in the call. */ onBreak?: () => void }) {
  const Icon = LAYER_ICON[l.id]
  return (
    <article className="layer-card" key={l.id} aria-labelledby="layer-title">
      <p className="sim-inspect-cat">
        <Icon size={14} aria-hidden="true" /> {l.role}
      </p>
      <h3 id="layer-title">{l.name}</h3>
      <p className="layer-need" data-need={l.need}>
        {NEED[l.need]}
      </p>
      <p>{l.what}</p>
      <dl>
        <div>
          <dt>Why it is there</dt>
          <dd>{l.why}</dd>
        </div>
        <div>
          <dt>Who looks after it</dt>
          <dd>{l.owner}</dd>
        </div>
        <div>
          <dt>Keeping it healthy</dt>
          <dd>{l.upkeep}</dd>
        </div>
      </dl>
      {broken && (
        <Reveal>
          <div className="layer-fail">
            <p>
              <strong>What you see:</strong> {l.fail.sign}
            </p>
            <p>
              <strong>Usual cause:</strong> {l.fail.cause}
            </p>
            <p>
              <strong>Fix:</strong> {l.fail.fix}
            </p>
          </div>
        </Reveal>
      )}
      {onBreak && (
        <button type="button" className="button button-outline" aria-pressed={broken} onClick={onBreak}>
          <TriangleAlert size={15} aria-hidden="true" />
          {broken ? 'Repair this layer' : 'Break this layer'}
        </button>
      )}
      {l.sources.length > 0 && (
        <p className="layer-docs">
          {l.sources.map((a) => (
            <Source key={a.url} a={a} />
          ))}
        </p>
      )}
    </article>
  )
}

function Steps({ p, onShow }: { p: Plan; onShow: (id: LayerId) => void }) {
  return (
    <ol className="con-steps">
      {buildOrder(p).map((l) => {
        const Icon = LAYER_ICON[l.id]
        return (
          <li key={l.id}>
            <button type="button" className="con-step-icon" onClick={() => onShow(l.id)} aria-label={`Show on the picture: ${l.role}`} title="Show on the picture">
              <Icon size={16} aria-hidden="true" />
            </button>
            <div>
              <p>{l.setup}</p>
              <p className="con-step-who">{l.owner}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/** The system an approach list knows this service’s platform by. */
const systemOf = (s: Service): SystemId | undefined => (s.platform === 'other' ? undefined : s.platform)

/** What to build, in order, with the two services and any ready-made route beside it. */
export function Setup({ p, onShow }: { p: Plan; onShow: (id: LayerId) => void }) {
  const [a, b] = [systemOf(p.from), systemOf(p.to)]
  const ready = a && b && a !== b ? approachesFor(a, b).filter((x) => x.style !== 'identity') : []
  return (
    <div className="con-setup">
      <Steps p={p} onShow={onShow} />
      <div className="con-aside">
        <section>
          <h3>The two services</h3>
          {[p.from, p.to].map((s) => (
            <div key={s.id} className="con-about">
              <p>
                <strong>{s.name}.</strong> {s.summary}
              </p>
              <p className="con-end-links">
                <Source a={s.doc} />
                {s.kind && isCloud(s.platform) && <a href={`/${s.platform}/learn/${s.kind}`}>Learn about it here</a>}
              </p>
            </div>
          ))}
        </section>
        {ready.length > 0 && (
          <section>
            <h3>Before you build it yourself</h3>
            <p>
              Vendors document these ready-made routes between {platformOf(p.from.platform).name} and {platformOf(p.to.platform).name}. One may save you some of the layers.
            </p>
            <ul className="con-ready">
              {ready.slice(0, 6).map((x) => (
                <li key={x.id}>
                  <strong>{x.name}</strong> <span>{styleOf(x.style).name}</span>
                  <Source a={x.source} />
                </li>
              ))}
            </ul>
          </section>
        )}
        <a className="button button-outline" href="/integration/styles/compare">
          <TabIcon id="styles" />
          Is a direct call the right style?
        </a>
      </div>
    </div>
  )
}

/** Every layer with its owner and routine, for one team or for all. */
export function Care({ p, onShow }: { p: Plan; onShow: (id: LayerId) => void }) {
  const [owner, setOwner] = useState<string | null>(null)
  const owners = [...new Set(p.layers.map((l) => l.owner))]
  const rows = p.layers.filter((l) => !owner || l.owner === owner)
  return (
    <>
      <div className="chip-row" role="group" aria-label="Who looks after it">
        <button type="button" className="chip" aria-pressed={!owner} onClick={() => setOwner(null)}>
          Everyone <span className="chip-count">{p.layers.length}</span>
        </button>
        {owners.map((o) => (
          <button key={o} type="button" className="chip" aria-pressed={owner === o} onClick={() => setOwner(o)}>
            {o} <span className="chip-count">{p.layers.filter((l) => l.owner === o).length}</span>
          </button>
        ))}
      </div>
      <Rows p={p} rows={rows} onShow={onShow} heads={['Who looks after it', 'Keeping it healthy']} cells={(l) => [l.owner, l.upkeep]} />
      <p className="sim-note">Owners and routines are pyclan’s suggestion. Agree your own before you go live, as every layer without an owner is one that nobody renews.</p>
    </>
  )
}

/** How each layer fails, and a way to see it happen in the call. */
export function Faults({ p, onShow, onTry }: { p: Plan; onShow: (id: LayerId) => void; onTry: (f: Fault) => void }) {
  return (
    <Rows
      p={p}
      rows={[...pathOf(p), p.layers.find((l) => l.id === 'watch')!]}
      onShow={onShow}
      heads={['What you see', 'Usual cause', 'Fix', 'Try it']}
      cells={(l) => [
        l.fail.sign,
        l.fail.cause,
        l.fail.fix,
        l.id === 'watch' ? (
          'Nothing stops, so there is nothing to see: that is the danger.'
        ) : (
          <button type="button" className="button button-outline con-try" onClick={() => onTry(l.id as Fault)}>
            <TriangleAlert size={14} aria-hidden="true" />
            See it happen
            <span className="visually-hidden">: {l.name}</span>
          </button>
        ),
      ]}
    />
  )
}

export function Code({ p }: { p: Plan }) {
  return (
    <>
      <p className="sim-note">Replace the names in capitals and the sample names with your own. The code shows the sign-in only; add a timeout, retries and logging.</p>
      {p.snippets.map((c) => (
        <CodeBlock key={c.title} label={c.title} code={c.lines} shell={c.kind === 'shell'} plain={c.kind === 'plain'} />
      ))}
    </>
  )
}

function Rows({ p, rows, heads, cells, onShow }: { p: Plan; rows: Layer[]; heads: string[]; cells: (l: Layer) => ReactNode[]; onShow: (id: LayerId) => void }) {
  return (
    <div className="con-table-wrap">
      <table className="con-table">
        <caption className="visually-hidden">
          {p.from.name} to {p.to.name}
        </caption>
        <thead>
          <tr>
            <th scope="col">Layer</th>
            {heads.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((l) => (
            <tr key={l.id}>
              <th scope="row">
                <button type="button" className="text-button" onClick={() => onShow(l.id)}>
                  {l.name}
                </button>
                <small>{l.role}</small>
              </th>
              {cells(l).map((c, i) => (
                <td key={heads[i]} data-label={heads[i]}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
