import type { Kind } from '../explorer/types'
import { linksOf } from '../lib/flowLayout'
import type { FlowCells } from '../lib/flowLayout'
import type { Blueprint } from './data'

/**
 * The diagram of each blueprint: who or what starts it, who or what it ends
 * with, and which part passes work to which. The parts themselves come from
 * the blueprint's stages, so names and icons follow the chosen cloud.
 *
 * In `links`, "3.docai" is the document AI part of stage 3, "3.x" and "3.y"
 * are the stage's first and second non-cloud parts, "a1" is the first start
 * and "z1" the first end.
 */

export type ActorIcon = 'people' | 'sap' | 'infor' | 'machine' | 'system' | 'document'
type Actor = [ActorIcon, string]

interface DiagramSpec {
  start: Actor[]
  end: Actor[]
  links: string
}

const SAP: Actor = ['sap', 'SAP S/4HANA or ECC']
const INFOR: Actor = ['infor', 'Infor LN']
const people = (name: string): Actor => ['people', name]

const DIAGRAMS: Record<string, DiagramSpec> = {
  'ap-automation': { start: [people('Suppliers')], end: [SAP], links: 'a1>1.storage 1.storage>2.functions 2.functions>2.tasks 2.tasks>3.docai 3.docai>4.run 3.docai>5.x 4.run>5.x 5.x>z1' },
  'erp-analytics': { start: [SAP], end: [people('Finance and operations')], links: 'a1>1.x 1.x>2.bigquery 2.bigquery>3.workflows 3.workflows>3.bigquery 3.bigquery>4.run 4.run>4.gemini 4.run>z1' },
  'finance-assistant': { start: [people('Finance staff')], end: [['document', 'Answer with sources']], links: 'a1>1.run 1.run>2.embeddings 2.embeddings>2.vectorsearch 1.run>3.agent 3.agent>3.bigquery 2.vectorsearch>4.gemini 3.bigquery>4.gemini 4.gemini>z1' },
  'order-status-agent': { start: [people('Customers')], end: [INFOR], links: 'a1>1.apigw 1.apigw>1.run 1.run>2.agent 2.agent>2.gemini 2.agent>3.x 3.x>4.memorystore 3.x>z1' },
  'payment-alerts': { start: [SAP], end: [people('Payment reviewer')], links: 'a1>1.x 1.x>1.pubsub 1.pubsub>2.functions 2.functions>2.bigquery 2.functions>3.tasks 3.tasks>3.run 3.run>z1' },
  'group-consolidation': { start: [INFOR, SAP], end: [people('Group finance')], links: 'a1>1.x a2>2.x 1.x>3.workflows 2.x>3.workflows 3.workflows>3.bigquery 3.bigquery>4.run 4.run>z1' },
  'supplier-portal': { start: [people('Suppliers')], end: [INFOR], links: 'a1>1.lb 1.lb>1.run 1.run>2.memorystore 1.run>3.tasks 3.tasks>3.x 3.x>z1' },
  'kyc-onboarding': { start: [people('Applicants')], end: [SAP], links: 'a1>1.storage 1.storage>2.workflows 2.workflows>2.docai 2.workflows>3.run 3.run>4.x 4.x>z1' },
  'cash-application': { start: [['system', 'Bank']], end: [SAP], links: 'a1>1.storage 1.storage>2.functions 2.functions>2.gemini 2.functions>3.run 2.functions>4.x 3.run>4.x 4.x>z1' },
  'master-data-sync': { start: [SAP, INFOR], end: [SAP, INFOR], links: 'a1>1.x a2>1.y 1.x>2.pubsub 1.y>2.pubsub 2.pubsub>3.workflows 3.workflows>3.firestore 3.workflows>4.run 4.run>4.x 4.run>4.y 4.x>z1 4.y>z2' },
  'demand-forecast': { start: [INFOR], end: [INFOR], links: 'a1>1.x 1.x>1.bigquery 1.bigquery>2.workflows 2.workflows>2.bigquery 2.bigquery>3.run 3.run>4.x 4.x>z1' },
  'one-sign-in': { start: [people('Staff')], end: [SAP, INFOR], links: 'a1>1.x 1.x>1.iam 1.iam>2.iam 1.x>3.x 3.x>z1 3.x>z2 2.iam>4.iam 4.iam>4.secret' },
  'expense-checks': { start: [people('Staff')], end: [SAP], links: 'a1>1.run 1.run>1.storage 1.storage>2.functions 2.functions>2.docai 2.functions>3.functions 3.functions>3.gemini 3.functions>4.run 4.run>4.sql 4.run>5.tasks 5.tasks>5.x 5.x>z1' },
  'month-end-commentary': { start: [SAP], end: [people('Report readers')], links: 'a1>1.x 1.x>1.bigquery 1.bigquery>2.workflows 2.workflows>2.bigquery 2.bigquery>3.gemini 3.gemini>4.run 4.run>5.pubsub 5.pubsub>5.functions 5.functions>z1' },
  'usage-billing': { start: [['system', 'Your products']], end: [SAP, people('Customers')], links: 'a1>1.apigw 1.apigw>1.pubsub 1.pubsub>2.functions 2.functions>2.bigquery 2.bigquery>3.workflows 3.workflows>3.bigquery 3.bigquery>4.x 3.bigquery>5.run 5.run>5.memorystore 4.x>z1 5.run>z2' },
  'claim-intake': { start: [people('Customers')], end: [people('Claims handler')], links: 'a1>1.apigw 1.apigw>1.storage 1.storage>2.functions 2.functions>2.docai 2.functions>3.workflows 3.workflows>3.firestore 3.workflows>4.gemini 4.gemini>5.run 5.run>5.sql 5.run>z1' },
  'web-shop-orders': { start: [people('Shoppers')], end: [SAP, people('Customer')], links: 'a1>1.cdn 1.cdn>1.lb 1.lb>1.run 1.run>2.run 2.run>2.sql 2.run>3.tasks 3.tasks>4.functions 4.functions>4.x 4.x>5.pubsub 5.pubsub>5.functions 4.x>z1 5.functions>z2' },
  'product-finder': { start: [INFOR, people('Shoppers')], end: [['document', 'Matching products']], links: 'a1>1.functions 1.functions>1.embeddings 1.embeddings>1.vectorsearch a1>2.x 2.x>2.pubsub 2.pubsub>2.sql a2>3.run 3.run>3.embeddings 3.embeddings>3.vectorsearch 1.vectorsearch>3.vectorsearch 3.vectorsearch>4.sql 2.sql>4.sql 4.sql>4.memorystore 4.sql>z1' },
  'dealer-ordering': { start: [people('Dealers')], end: [INFOR], links: 'a1>1.apigw 1.apigw>1.iam 1.apigw>2.run 2.run>2.secret 2.run>3.tasks 3.tasks>4.functions 4.functions>4.x 4.functions>5.sql 4.x>z1' },
  'mail-triage': { start: [['system', 'Mail system']], end: [people('Sender')], links: 'a1>1.apigw 1.apigw>1.functions 1.functions>2.tasks 2.tasks>3.functions 3.functions>3.gemini 3.functions>4.embeddings 4.embeddings>4.vectorsearch 4.vectorsearch>4.gemini 4.gemini>5.run 5.run>5.firestore 5.run>z1' },
  'delivery-tracking': { start: [SAP, ['system', 'Carriers']], end: [people('Customers')], links: 'a1>1.x 1.x>1.pubsub 1.pubsub>3.functions a2>2.apigw 2.apigw>2.functions 2.functions>2.secret 2.functions>2.tasks 2.tasks>3.functions 3.functions>3.firestore 3.firestore>4.run 3.functions>4.pubsub 4.run>z1 4.pubsub>z1' },
  'machine-maintenance': { start: [['machine', 'Machines']], end: [INFOR], links: 'a1>1.x 1.x>1.pubsub 1.pubsub>2.functions 2.functions>2.memorystore 1.pubsub>3.bigquery 2.functions>4.run 3.bigquery>4.run 4.run>5.tasks 5.tasks>5.functions 5.functions>5.x 5.x>z1' },
  'quality-reports': { start: [INFOR], end: [people('Engineers')], links: 'a1>1.x 1.x>1.storage 1.storage>2.functions 2.functions>2.docai 2.functions>2.firestore 2.functions>3.embeddings 3.embeddings>3.vectorsearch 3.vectorsearch>4.run 4.run>4.gemini 4.run>z1' },
  'service-desk': { start: [people('Staff')], end: [['document', 'Answer with links']], links: 'a1>1.apigw 1.apigw>1.functions 1.functions>2.firestore 1.functions>3.embeddings 3.embeddings>3.vectorsearch 3.vectorsearch>4.gemini 4.gemini>5.tasks 5.tasks>5.x 4.gemini>z1' },
  'joiner-mover-leaver': { start: [SAP], end: [people('Manager')], links: 'a1>1.x 1.x>1.pubsub 1.pubsub>2.workflows 2.workflows>2.functions 2.functions>3.iam 3.iam>3.x 2.functions>4.tasks 4.tasks>4.functions 4.functions>5.run 3.x>5.run 5.run>5.sql 5.run>z1' },
  'contract-search': { start: [['document', 'Signed contracts']], end: [people('Legal and purchasing')], links: 'a1>1.storage 1.storage>2.functions 2.functions>2.docai 2.functions>2.firestore 2.functions>3.embeddings 3.embeddings>3.vectorsearch 3.vectorsearch>4.run 4.run>4.gemini 4.run>z1' },
  'access-review': { start: [SAP, INFOR], end: [people('Auditors')], links: 'a1>1.x a2>1.x 1.x>1.functions 1.functions>1.storage 1.storage>2.bigquery 2.bigquery>3.workflows 3.workflows>3.bigquery 3.bigquery>4.run 4.run>4.sql 4.run>5.storage 5.storage>z1' },
  'credit-release': { start: [SAP], end: [SAP], links: 'a1>1.x 1.x>1.pubsub 1.pubsub>2.functions 2.functions>2.bigquery 2.functions>3.gemini 3.gemini>4.run 4.run>4.sql 4.run>5.tasks 5.tasks>5.x 5.x>z1' },
  'cash-position': { start: [['system', 'Banks']], end: [people('Treasury')], links: 'a1>1.x 1.x>1.storage 1.storage>2.functions 2.functions>2.firestore 2.functions>3.tasks 3.tasks>3.x 3.x>4.bigquery 4.bigquery>5.run 5.run>z1' },
  'regulatory-reporting': { start: [SAP], end: [['system', 'Regulator']], links: 'a1>1.x 1.x>1.bigquery 1.bigquery>2.workflows 2.workflows>2.functions 2.workflows>3.bigquery 3.bigquery>4.run 4.run>4.sql 4.run>5.storage 5.storage>z1' },
  'customer-view': { start: [SAP, ['system', 'CRM and tickets']], end: [people('Sales and service')], links: 'a1>1.x a2>1.y 1.x>1.pubsub 1.y>1.pubsub 1.pubsub>2.functions 2.functions>2.firestore 2.functions>3.sql 3.sql>4.run 4.run>4.memorystore 4.run>z1' },
  returns: { start: [people('Customers')], end: [people('Customers')], links: 'a1>1.run 1.run>1.storage 1.run>2.functions 2.functions>2.sql 2.functions>3.tasks 3.tasks>3.x 3.x>4.x 4.x>4.pubsub 4.pubsub>5.functions 5.functions>5.x 5.functions>z1' },
  'purchase-approval': { start: [people('Employees')], end: [SAP], links: 'a1>1.run 1.run>2.embeddings 2.embeddings>2.vectorsearch 2.vectorsearch>2.gemini 2.gemini>3.workflows 3.workflows>3.sql 3.workflows>4.tasks 4.tasks>4.functions 4.functions>5.x 5.x>z1' },
  'warehouse-robots': { start: [SAP], end: [SAP, people('Supervisors')], links: 'a1>1.x 1.x>1.y 1.y>2.pubsub 2.pubsub>2.gke 2.gke>2.firestore 2.gke>3.x 3.x>4.tasks 4.tasks>4.functions 4.functions>4.x 4.x>z1 2.gke>5.bigquery 5.bigquery>5.run 5.run>z2' },
  'time-to-payroll': { start: [people('Employees')], end: [SAP], links: 'a1>1.apigw 1.apigw>1.pubsub 1.pubsub>2.functions 2.functions>2.sql 2.functions>3.run 3.run>4.workflows 4.workflows>4.x 4.x>z1' },
  'erp-security-events': { start: [SAP, ['system', 'Cloud audit logs']], end: [people('Security analysts')], links: 'a1>1.x 1.x>1.pubsub a2>1.pubsub 1.pubsub>2.storage 1.pubsub>3.functions 3.functions>3.bigquery 3.functions>4.tasks 4.tasks>4.run 4.run>z1' },
  's4-migration': { start: [['sap', 'SAP ECC']], end: [['sap', 'SAP S/4HANA']], links: 'a1>1.x 1.x>1.bigquery 1.bigquery>2.run 2.run>2.sql 2.sql>3.storage 3.storage>3.x 3.x>z1 3.x>4.workflows 4.workflows>4.bigquery 4.bigquery>5.run' },
  'clean-core-app': { start: [SAP, people('App users')], end: [SAP], links: 'a1>1.x 1.x>1.pubsub 1.pubsub>2.run a2>2.run 2.run>3.sql 2.run>4.x 4.secret>4.x 4.x>z1' },
  'cloud-cost-chargeback': { start: [['system', 'Clouds']], end: [SAP, people('Teams')], links: 'a1>1.x 1.x>1.storage 1.storage>2.workflows 2.workflows>2.bigquery 2.bigquery>3.run 2.bigquery>3.functions 3.run>4.tasks 4.tasks>4.x 4.x>z1 3.run>z2 3.functions>z2' },
  'quote-to-order': { start: [people('Sales engineers')], end: [INFOR], links: 'a1>1.run 1.run>1.firestore 1.run>2.functions 2.functions>2.x 2.functions>3.workflows 3.workflows>3.tasks 3.tasks>4.gemini 4.gemini>4.storage 4.storage>5.functions 5.functions>5.x 5.x>z1' },
  'edi-schedules': { start: [['system', 'Large customers']], end: [INFOR, ['system', 'Large customers']], links: 'a1>1.x 1.x>1.storage 1.storage>2.functions 2.functions>2.firestore 2.functions>3.workflows 3.workflows>3.sql 3.workflows>4.tasks 4.tasks>4.x 4.x>z1 4.x>5.x 5.x>5.functions 5.functions>5.y 5.y>z2' },
  'field-service': { start: [people('Customers')], end: [INFOR], links: 'a1>1.apigw 1.apigw>1.run 1.run>2.embeddings 2.embeddings>2.vectorsearch 2.vectorsearch>2.gemini 2.gemini>3.run 3.run>3.x 3.run>4.firestore 4.firestore>4.storage 4.firestore>5.tasks 5.tasks>5.x 5.x>z1' },
  'shop-floor': { start: [INFOR], end: [INFOR], links: 'a1>1.x 1.x>2.x 2.x>3.pubsub 3.pubsub>4.functions 4.functions>4.sql 4.functions>5.tasks 5.tasks>5.x 5.x>z1' },
  'shortage-warning': { start: [INFOR, ['system', 'Suppliers and carriers']], end: [people('Buyers')], links: 'a1>1.x 1.x>1.bigquery a2>2.pubsub 2.pubsub>2.functions 1.bigquery>3.workflows 2.functions>3.workflows 3.workflows>4.gemini 4.gemini>5.run 5.run>5.sql 5.run>z1' },
  'engineering-changes': { start: [people('Engineering')], end: [INFOR], links: 'a1>1.x 1.x>1.storage 1.storage>2.workflows 2.workflows>2.x 2.workflows>3.run 3.run>3.sql 3.run>4.tasks 4.tasks>5.functions 5.functions>5.x 5.x>z1' },
  'project-costs': { start: [INFOR], end: [people('Management')], links: 'a1>1.x 1.x>1.bigquery 1.bigquery>2.workflows 2.workflows>3.functions 3.functions>3.sql 3.functions>4.run 4.run>5.gemini 5.gemini>5.storage 5.storage>z1' },
  'ln-lakehouse': { start: [INFOR], end: [people('Analysts')], links: 'a1>1.x 1.x>2.functions 2.functions>2.storage 2.storage>3.workflows 3.workflows>3.bigquery 3.bigquery>4.bigquery 4.bigquery>5.run 5.run>z1' },
  'e-invoicing': { start: [SAP, INFOR], end: [['system', 'Customers and tax authority'], ['system', 'Each ERP']], links: 'a1>1.x a2>1.y 1.x>2.pubsub 1.y>2.pubsub 2.pubsub>2.functions 2.functions>3.workflows 3.workflows>3.secret 3.workflows>3.x 3.x>z1 3.workflows>4.run 4.run>4.sql 4.run>5.storage 4.run>5.x 5.x>z2' },
  'sanctions-screening': { start: [SAP, INFOR, ['document', 'Official lists']], end: [SAP, INFOR], links: 'a1>1.x a2>1.y 1.x>1.pubsub 1.y>1.pubsub a3>2.functions 2.functions>2.storage 1.pubsub>3.run 2.storage>3.run 3.run>3.sql 3.run>4.tasks 4.tasks>4.x 4.x>5.functions 5.functions>5.x 5.functions>5.y 5.x>z1 5.y>z2' },
  'lot-recall': { start: [SAP, INFOR], end: [people('Recall team')], links: 'a1>1.x a2>1.y 1.x>1.pubsub 1.y>1.pubsub 1.pubsub>2.functions 2.functions>2.bigquery 2.bigquery>3.run 3.run>4.tasks 4.tasks>4.x 4.tasks>4.y 3.run>5.storage 5.storage>z1' },
  'carbon-report': { start: [SAP, INFOR], end: [['document', 'Annual report']], links: 'a1>1.x a2>1.y 1.x>1.storage 1.y>1.storage 1.storage>2.functions 2.functions>2.gemini 2.functions>2.firestore 2.functions>3.workflows 3.workflows>3.bigquery 3.bigquery>4.run 4.run>5.storage 5.storage>z1' },
  'privacy-requests': { start: [people('Person asking')], end: [people('Person asking')], links: 'a1>1.run 1.run>1.iam 1.run>2.workflows 2.workflows>2.functions 2.functions>2.x 2.functions>2.y 2.functions>3.sql 3.sql>3.x 3.x>4.storage 3.x>5.tasks 5.tasks>5.x 4.storage>z1' },
  'intercompany-orders': { start: [['sap', 'Sales company on SAP']], end: [['infor', 'Factory on Infor LN'], ['sap', 'Sales company on SAP'], people('Finance')], links: 'a1>1.x 1.x>2.pubsub 2.pubsub>2.workflows 2.workflows>2.firestore 2.workflows>3.x 3.x>z1 3.x>4.functions 4.functions>4.x 4.x>z2 4.functions>5.bigquery 5.bigquery>5.run 5.run>z3' },
  'group-stock': { start: [SAP, INFOR, people('Planners')], end: [SAP, INFOR], links: 'a1>1.x a2>1.y 1.x>2.pubsub 1.y>2.pubsub 2.pubsub>2.functions 2.functions>2.firestore 2.functions>3.sql 3.sql>3.memorystore 3.memorystore>4.run a3>4.run 4.run>5.tasks 5.tasks>5.x 5.tasks>5.y 5.x>z1 5.y>z2' },
  'erp-api-layer': { start: [['system', 'Apps and partners']], end: [SAP, INFOR], links: 'a1>1.apigw 1.apigw>1.iam 1.apigw>2.run 2.run>2.firestore 2.run>4.memorystore 2.run>4.tasks 4.tasks>3.functions 2.run>3.functions 3.functions>3.secret 3.functions>3.x 3.functions>3.y 3.x>z1 3.y>z2' },
  'cross-erp-agent': { start: [people('Group buyers')], end: [['document', 'Draft request']], links: 'a1>1.run 1.run>1.iam 1.run>2.agent 2.agent>2.gemini 2.agent>3.functions 3.functions>3.x 3.functions>3.y 2.agent>4.vectorsearch 3.functions>5.firestore 4.vectorsearch>5.firestore 5.firestore>5.x 5.x>z1' },
  'erp-archive': { start: [SAP, INFOR], end: [people('Auditors')], links: 'a1>1.x a2>1.x 1.x>2.workflows 2.workflows>2.functions 2.workflows>3.storage 3.storage>4.bigquery 4.bigquery>4.run 4.run>z1 3.storage>5.tasks 5.tasks>5.x' },
  'loan-application': { start: [people('Applicants')], end: [people('Applicants')], links: 'a1>1.run 1.run>1.storage 1.storage>2.functions 2.functions>2.docai 2.functions>3.workflows 3.workflows>3.sql 3.workflows>3.x 3.workflows>4.tasks 4.tasks>4.x 4.x>5.bigquery 4.x>z1' },
  'call-notes': { start: [people('Callers')], end: [people('Service team')], links: 'a1>1.x 1.x>1.storage 1.storage>2.functions 2.functions>2.x 2.functions>3.gemini 3.gemini>4.run 4.run>4.sql 4.run>5.bigquery 4.run>z1' },
  'cross-cloud-analytics': { start: [people('Analysts')], end: [people('Report readers')], links: 'a1>1.run 1.run>1.firestore 1.run>3.bigquery 2.iam>2.x 2.x>3.bigquery 2.x>4.workflows 4.workflows>4.storage 3.bigquery>5.memorystore 4.storage>5.memorystore 5.memorystore>5.x 5.x>z1' },
  'cloud-event-bridge': { start: [['system', 'App in another cloud']], end: [['system', 'Apps and reports']], links: 'a1>1.x 1.x>2.pubsub 2.iam>2.pubsub 2.pubsub>3.functions 3.functions>3.memorystore 3.functions>4.bigquery 3.functions>4.run 3.functions>5.tasks 5.tasks>5.x 4.bigquery>z1 4.run>z1' },
  'cloud-file-exchange': { start: [['system', 'Partners and subsidiaries']], end: [['system', 'Receiving system'], people('Operations')], links: 'a1>1.x 1.x>1.y 1.y>2.storage 2.storage>3.functions 3.functions>3.x 3.functions>4.pubsub 4.pubsub>z1 3.functions>5.workflows 5.workflows>5.firestore 5.firestore>5.run 5.run>z2' },
  'legacy-replacement': { start: [people('Users')], end: [people('Project team')], links: 'a1>1.lb 1.lb>1.apigw 1.apigw>2.run 2.run>2.sql 2.run>3.functions 3.functions>3.x 1.apigw>3.x 2.sql>4.pubsub 4.pubsub>5.bigquery 3.x>5.bigquery 5.bigquery>z1' },
  'second-region': { start: [people('Users')], end: [people('Service owners')], links: 'a1>1.lb 1.lb>2.run 1.lb>2.x 2.run>3.sql 2.run>3.storage 3.sql>3.x 2.x>3.x 3.sql>4.workflows 3.storage>4.workflows 4.workflows>4.x 4.x>5.tasks 5.tasks>5.x 5.x>z1' },
  'referral-letters': { start: [people('Referring doctors')], end: [people('Patients')], links: 'a1>1.storage 1.storage>2.functions 2.functions>2.docai 2.functions>3.gemini 3.gemini>3.tasks 3.tasks>4.run 4.run>4.sql 4.run>5.apigw 5.apigw>5.x 5.x>z1' },
  'permit-applications': { start: [people('Citizens')], end: [people('Citizens')], links: 'a1>1.cdn 1.cdn>1.run 1.run>2.functions 2.functions>2.storage 2.functions>3.workflows 3.workflows>3.tasks 3.tasks>4.x 4.x>4.sql 4.x>5.pubsub 5.pubsub>5.x 5.x>z1' },
}

// ---------------------------------------------------------------- the parts

export interface DiagramNode {
  id: string
  /** The stage it belongs to, from 0; nothing for a start or an end. */
  stage?: number
  kind?: Kind
  actor?: ActorIcon
  /** A stage's non-cloud part, or the name of a start or an end. */
  label?: string
}

export interface Diagram extends FlowCells {
  cells: { stage?: number; nodes: DiagramNode[] }[]
}

export function diagramOf(b: Blueprint): Diagram {
  const spec = DIAGRAMS[b.id]
  const actors = (list: Actor[], key: string) => list.map(([actor, label], i): DiagramNode => ({ id: `${key}${i + 1}`, actor, label }))
  const cells: Diagram['cells'] = [
    { nodes: actors(spec?.start ?? [], 'a') },
    ...b.stages.map((s, i) => ({
      stage: i,
      nodes: [
        ...s.kinds.map((kind): DiagramNode => ({ id: `${i + 1}.${kind}`, stage: i, kind })),
        ...(s.other ?? []).map((label, k): DiagramNode => ({ id: `${i + 1}.${'xy'[k] ?? k}`, stage: i, label })),
      ],
    })),
    { nodes: actors(spec?.end ?? [], 'z') },
  ].filter((c) => c.nodes.length > 0)

  return { cells, ...linksOf(cells, spec?.links) }
}
