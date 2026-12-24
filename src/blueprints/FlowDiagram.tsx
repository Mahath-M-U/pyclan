import { useMemo } from 'react'
import type { ComponentProps } from 'react'
import { AppWindow, Building2, Cpu, Factory, FileText, Plug, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { FlowGraph } from '../components/FlowGraph'
import { KindIcon } from '../explorer/KindIcon'
import type { ComponentInfo } from '../explorer/platform'
import type { Kind } from '../explorer/types'
import { diagramOf } from './diagram'
import type { ActorIcon } from './diagram'
import type { Blueprint } from './data'

type CloudId = 'gcp' | 'aws' | 'azure'

const ACTOR_ICON: Record<ActorIcon, LucideIcon> = { people: Users, sap: Building2, infor: Factory, machine: Cpu, system: AppWindow, document: FileText }

/** Shorter names for the non-cloud parts, so they fit a tile. The text under the diagram keeps the full one. */
const SHORT: Record<string, string | Record<CloudId, string>> = {
  'BigQuery Connector for SAP, AppFlow or Data Factory SAP CDC': { gcp: 'BigQuery Connector for SAP', aws: 'Amazon AppFlow', azure: 'Data Factory SAP CDC' },
  'ABAP SDK publishing to Pub/Sub, or SAP Event Mesh': { gcp: 'ABAP SDK for Google Cloud', aws: 'SAP Event Mesh', azure: 'SAP Event Mesh' },
  'SAP API or SAP Integration Suite': 'SAP API or Integration Suite',
  'SAP Integration Suite or a replication connector': 'SAP replication',
  'A documented SAP replication route': 'SAP replication',
  'Infor ION API gateway or SAP API': 'ERP API gateway',
  'Microsoft Entra ID or another identity provider': 'Identity provider',
  'SAML or OpenID Connect single sign-on': 'SAML or OpenID Connect',
  'Item and order data from Infor LN': 'Item and order data',
  'SAP and Infor LN exports': 'ERP exports',
}

interface FlowDiagramProps {
  b: Blueprint
  cloud: CloudId
  platformName: string
  catalog: Record<Kind, ComponentInfo>
  /** Picks out one stage, counted from 0. */
  stage?: number
  /** Lets the page drive the diagram, see FlowGraph. A part may be named by its place, as in "3.b". */
  drive?: ComponentProps<typeof FlowGraph>['drive']
}

/** A blueprint as a moving diagram, with the part names and icons of the chosen cloud. */
export function FlowDiagram({ b, cloud, platformName, catalog, stage, drive }: FlowDiagramProps) {
  const diagram = useMemo(() => diagramOf(b), [b])
  const nodes = diagram.cells.flatMap((c) => c.nodes)
  const named = useMemo(() => {
    const byPlace = (id: string) => {
      const [n, part] = id.split('.')
      const k = part?.length === 1 ? 'abcdef'.indexOf(part) : -1
      return (k < 0 ? undefined : diagram.cells.find((c) => c.stage === Number(n) - 1)?.nodes[k]?.id) ?? id
    }
    return drive && { ...drive, now: drive.now.map(byPlace), past: drive.past.map(byPlace), out: drive.out.map(byPlace) }
  }, [drive, diagram])

  return (
    <FlowGraph
      flow={diagram}
      stages={b.stages}
      stage={stage}
      drive={named}
      label={`Diagram of ${b.title} on ${platformName}.`}
      look={(id) => {
        const n = nodes.find((x) => x.id === id)!
        if (n.kind) {
          const { name, category } = catalog[n.kind]
          return { name, cat: category, icon: <KindIcon kind={n.kind} size={20} />, link: { href: `/${cloud}/learn/${n.kind}`, label: `Read about ${name}` } }
        }
        const Icon = n.actor ? ACTOR_ICON[n.actor] : Plug
        const short = SHORT[n.label!]
        const name = short === undefined ? n.label! : typeof short === 'string' ? short : short[cloud]
        return { name, full: n.label, cat: n.actor ? 'Your users' : 'Integration', icon: <Icon size={20} strokeWidth={1.8} />, outside: !!n.actor }
      }}
    />
  )
}
