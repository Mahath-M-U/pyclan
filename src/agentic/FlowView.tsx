import { useMemo } from 'react'
import type { ComponentProps, CSSProperties } from 'react'
import { FlowGraph } from '../components/FlowGraph'
import { PARTS, flowOf } from './flowSpec'
import type { FlowSpec } from './flowSpec'
import { PLATFORM_COLOR, serviceIcon } from './PlatformIcons'
import { ServiceDoes, ServiceName } from './PlatformParts'
import { platformName, roleOf, serviceFor, stackOf } from './platforms'
import type { PlatformChoice } from './platforms'
import { TOPICS } from './topics'

interface FlowProps {
  spec: FlowSpec
  title: string
  /** Names this platform's services on the diagram and in the steps. */
  platform: PlatformChoice
  /** The topic the flow explains, when it is one. */
  topic?: string
  /** Leaves out the steps and services below the diagram, for pages that show them their own way. */
  diagramOnly?: boolean
  /** Picks out one stage, counted from 0. */
  stage?: number
  /** Lets the page drive the diagram, see FlowGraph. */
  drive?: ComponentProps<typeof FlowGraph>['drive']
}

/** A flow as a moving diagram, with its stages in words below and the services it needs. */
export function Flow({ spec, title, platform, topic, diagramOnly = false, stage, drive }: FlowProps) {
  const { flow, parts } = useMemo(() => flowOf(spec), [spec])
  const named = platform !== 'general' && [...parts].some(([id, p]) => serviceFor(platform, p, !id.includes('.')))
  const stack = platform !== 'general' ? stackOf(platform, spec, topic) : undefined
  const on = platformName(platform)
  return (
    <>
      {named && (
        <p className="ag-legend" style={{ '--cat': PLATFORM_COLOR[platform] } as CSSProperties}>
          Parts in this colour use {on} services. Grey parts are people, documents, other systems or your own steps.
        </p>
      )}
      <FlowGraph
        flow={flow}
        stages={spec.stages}
        stage={stage}
        drive={drive}
        label={`Diagram: ${title}${platform === 'general' ? '' : ` on ${on}`}.`}
        tileHeight={named ? 142 : undefined}
        look={(id) => {
          const part = parts.get(id)!
          const [kind, name, about] = part
          const [Icon, cat] = PARTS[kind]
          const outside = !id.includes('.')
          const t = about && TOPICS.find((x) => x.id === about)
          const service = serviceFor(platform, part, outside)
          // A person stays a person, whichever service waits for the decision.
          const own = service && platform !== 'general' && kind !== 'human' ? serviceIcon(platform, roleOf(part)!) : undefined
          return { name, cat, service: service?.name, color: !named ? undefined : service ? PLATFORM_COLOR[platform] : 'var(--ink-soft)', icon: own ?? <Icon size={20} strokeWidth={1.8} />, outside, link: t ? { href: `/agentic/learn/${t.id}`, label: `Read: ${t.title}` } : undefined }
        }}
      />
      {!diagramOnly && (
        <>
          <h3 className="gcp-h2">Step by step</h3>
          <ol className="bp-flow">
            {spec.stages.map((s, i) => (
              <li key={s.name} className="bp-stage">
                <span className="bp-step" aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <p className="bp-stage-name">{s.name}</p>
                  <p className="bp-parts">
                    {s.parts
                      .map((p) => {
                        const service = serviceFor(platform, p, false)
                        return service ? `${p[1]}: ${service.name}` : p[1]
                      })
                      .join(' · ')}
                  </p>
                  <p>{s.what}</p>
                </div>
              </li>
            ))}
          </ol>
        </>
      )}
      {stack && (
        <>
          <h3 className="gcp-h2">What to use on {on}</h3>
          {stack.inside && <p className="ag-body">There is nothing to set up here: this happens inside the model. What you choose is the model.</p>}
          <dl className="ag-cards is-many">
            {stack.used.map(({ service, role, for: jobs }) => (
              <div key={service.name} className="ag-card">
                <dt>
                  {platform !== 'general' && (
                    <span className="ag-service-icon" style={{ '--cat': PLATFORM_COLOR[platform] } as CSSProperties} aria-hidden="true">
                      {serviceIcon(platform, role, 16)}
                    </span>
                  )}
                  <ServiceName s={service} />
                </dt>
                <dd>
                  <ServiceDoes s={service} />
                </dd>
                <dd className="ag-used">For: {jobs.join(', ')}</dd>
              </div>
            ))}
          </dl>
          {stack.missing.length > 0 && (
            <p className="ag-note">
              On the {on} pages we read we found no service of its own for: {stack.missing.join(', ')}.{platform === 'sap' || platform === 'infor' ? ' Many companies use the one from their cloud for this.' : ' You can build it in your own code.'}
            </p>
          )}
        </>
      )}
    </>
  )
}
