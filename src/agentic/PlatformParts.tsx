import { PlatformIcon } from '../components/PlatformIcon'
import { ToggleGroup } from '../components/ToggleGroup'
import { PLATFORMS } from './platforms'
import type { PlatformChoice, Service } from './platforms'
import { READY } from './readyAgents'
import type { ReadyId } from './readyAgents'
import { readDate } from './sources'

/** Chooses whose services the page names. */
export function PlatformBar({ platform, onPlatform }: { platform: PlatformChoice; onPlatform: (p: PlatformChoice) => void }) {
  return (
    <div className="ag-platform">
      <span className="ag-platform-label" aria-hidden="true">
        Platform
      </span>
      <ToggleGroup label="Platform" options={PLATFORMS.map((p) => ({ id: p.id, label: p.name, icon: <PlatformIcon id={p.id} /> }))} on={[platform]} onToggle={onPlatform} />
      {platform === 'general' && <span className="ag-hint">Choose one to see its own services in the diagrams.</span>}
    </div>
  )
}

/** A service's name, linked to the vendor's page or to this site's own. */
export function ServiceName({ s }: { s: Pick<Service, 'name' | 'href'> }) {
  if (s.href.startsWith('/')) return <a href={s.href}>{s.name}</a>
  return (
    <a href={s.href} target="_blank" rel="noreferrer">
      {s.name}
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  )
}

/** What a service does, and the day the vendor's page was read. */
export function ServiceDoes({ s }: { s: Pick<Service, 'does' | 'checked'> }) {
  return (
    <>
      {s.does} {s.checked && <span className="ag-checked">Read {readDate(s.checked)}.</span>}
    </>
  )
}

/** Agents the ERP vendors sell for this work. SAP or Infor alone when that platform is chosen. */
export function ReadyAgents({ ids, platform }: { ids: ReadyId[]; platform: PlatformChoice }) {
  const erp = platform === 'sap' || platform === 'infor'
  const shown = ids.map((id) => READY[id]).filter((a) => !erp || a.platform === platform)
  const vendor = platform === 'sap' ? 'SAP' : 'Infor'
  return (
    <>
      {shown.length === 0 ? (
        <p className="ag-body">We found no ready-made agent for this on the {vendor} pages we read.</p>
      ) : (
        <>
          <dl className="ag-cards">
            {shown.map((a) => (
              <div key={a.name} className="ag-card">
                <dt>
                  <span className="ag-vendor">
                    <PlatformIcon id={a.platform} /> {a.platform === 'sap' ? 'SAP' : 'Infor'}
                    <span className="visually-hidden">: </span>
                  </span>
                  <ServiceName s={{ name: a.name, href: a.url }} />
                </dt>
                <dd>
                  <ServiceDoes s={a} />
                </dd>
                <dd className="ag-status">{a.status}</dd>
              </div>
            ))}
          </dl>
          <p className="ag-note">Check with the vendor what your product, region and contract include. If a ready-made agent does most of the work, build only the rest.</p>
        </>
      )}
    </>
  )
}
