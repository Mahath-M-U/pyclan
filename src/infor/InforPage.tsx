import { CertLabs } from '../components/CertLabs'
import { ActiveMark, TabPanel } from '../motion/Motion'
import { navigate, onNavigate, pathParts } from '../lib/router'
import { SALES_ROWS, PURCHASE_ROWS, SOURCING_ROWS, MAKE_ROWS, LEDGER_ROWS } from './rows'
import { useEffect, useState } from 'react'
import { CodeTip } from '../components/CodeTip'
import { tabTitle } from '../seo/text'
import { PageLead } from '../components/PageLead'
import { PageMeta } from '../components/PageMeta'
import { codeNote } from './codeNotes'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import { ItemIcon } from '../layout/ItemIcon'
import { PROCESS_ICONS, challengeIcon } from '../process/icons'
import { Binary, Bot, Boxes, Calculator, Hand, Info, Landmark, Lightbulb, ListChecks, Lock, Percent, PiggyBank, Scale } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { LayoutGroup } from '../layout/items'
import type { DocLink } from '../explorer/types'
import { LN_CHALLENGES } from './challenges'
import type { LnChallenge, QuestionChallenge } from './challenges'
import { LN_DOCS } from './docs'
import { LessonLink } from '../components/LessonLink'
import { lnProcess, runLn } from './engine'
import { LN_KIT } from './kit'
import { ProcessChallenge } from '../process/ProcessChallenge'
import { ProcessGuide, ProcessPicture, ProcessSimulator } from '../process/ProcessSimulator'
import type { ProcessStart } from '../process/ProcessSimulator'
import { TabIcon } from '../layout/TabIcon'
import { LoadedDesign, ProcessDesigns } from '../components/ProcessDesigns'
import { changedSettings } from '../lib/settings'
import { LN_DESIGNS, LN_DESIGN_CATEGORIES, LN_SIZES } from './designs'
import type { LnDesign } from './designs'
import { ModuleDetail, ModuleGrid } from '../components/ModuleLibrary'
import { ALL_MODULES, moduleFromItem, moduleGroups } from '../components/moduleData'
import { INFOR_MODULES, INFOR_MODULE_COLORS } from './modules'

type Tab = 'learn' | 'designs' | 'simulator' | 'challenges'
const TABS: { id: Tab; label: string }[] = [
  { id: 'learn', label: 'Learn' },
  { id: 'designs', label: 'Starter designs' },
  { id: 'simulator', label: 'Simulator' },
  { id: 'challenges', label: 'Challenges' },
]

function tabFromPath(): Tab {
  const part = pathParts()[1]
  return TABS.some((t) => t.id === part) ? (part as Tab) : 'learn'
}

function DocLinkView({ doc }: { doc?: DocLink }) {
  if (!doc) return null
  return (
    <a className="sim-doc" href={doc.url} target="_blank" rel="noreferrer">
      {doc.label}
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  )
}

function SessionCode({ code }: { code: string }) {
  const note = codeNote(code)
  return (
    <>
      <code>{code}</code>
      {note && <CodeTip note={note} of={code} />}
    </>
  )
}

function ProcessTable({ rows, caption }: { rows: string[][]; caption: string }) {
  return (
    <div className="gcp-table-wrap">
      <table className="gcp-table">
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Step</th>
            <th scope="col">Who</th>
            <th scope="col">LN session</th>
            <th scope="col">Note</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]}>
              <th scope="row">{r[0]}</th>
              <td>{r[1]}</td>
              <td>{r[2] ? <SessionCode code={r[2]} /> : '–'}</td>
              <td>{r[3]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const OFFLINE = 'Infor’s documentation site was not available when this process was written, so it follows what Infor’s pages say in search results. The session codes were looked up in Infor’s help in December 2026. Check the other details in your own LN.'

interface Topic {
  id: string
  group: string
  title: string
  body: string[]
  doc?: DocLink[]
  table?: { rows: string[][]; caption: string }
  /** A process of the simulator: its picture and edge cases are shown too. */
  process?: string
  /** Its lesson, when it is not the one made from the process. */
  lesson?: string
  note?: string
}

const TOPICS: Topic[] = [
  {
    id: 'what',
    group: 'Start here',
    title: 'What Infor LN is',
    body: [
      'Infor LN is an ERP system (enterprise resource planning: one system for sales, purchasing, warehouses, production and finance) aimed at manufacturers; Infor offers it for industries such as aerospace and defence, automotive and industrial manufacturing.',
      'Infor’s product page says LN was first developed by the Dutch firm Baan Corporation and acquired by Infor in 2006, and that it now runs as a multi-tenant cloud service on AWS.',
      'People who used it earlier still call older releases Baan IV and Baan 5. Wikipedia records a 2005 release named SSA ERP LN 6.1, under SSA Global, which Infor later acquired.',
    ],
    doc: [LN_DOCS.product, LN_DOCS.baanWiki],
    note: 'Baan IV and Baan 5 are named from common usage and Wikipedia, not from an Infor page; treat release names and dates as unverified.',
  },
  {
    id: 'sessions',
    group: 'Start here',
    title: 'Reading session codes',
    body: [
      'Every screen or batch job in LN is a session with a code such as tdsls4100m900. The first letters name the package and module: td for distribution, with sls for sales and pur for purchasing; tf for financials, with acp for accounts payable; wh for warehousing; ci for common invoicing.',
      'Knowing the module from the code tells you which team owns a step, which is most of the battle when an order is stuck.',
    ],
    note: 'The package and module letters are a long-standing LN convention, read here from the session names in Infor’s documentation; this page did not check them against an Infor page that explains the scheme.',
  },
  {
    id: 'mandatory',
    group: 'Key ideas',
    title: 'Order procedures and mandatory steps',
    body: [
      'LN runs sales and purchasing as order procedures: a fixed sequence of activities, some mandatory and some optional. Approving a sales order and approving a purchase order are both mandatory.',
      'Each order type decides which activities apply, so two orders in the same company can follow different procedures.',
    ],
    doc: [LN_DOCS.salesProcedure, LN_DOCS.purchaseProcedure],
  },
  {
    id: 'blocking',
    group: 'Key ideas',
    title: 'Blocking and hold reasons',
    body: [
      'LN puts a sales order on hold with a hold reason, for example when the open order balance exceeds the customer’s credit limit, invoices are overdue, a margin is too low, or an export compliance check fails.',
      'An authorised user releases it in Blocked Sales Order (Lines) (tdsls4520m000). Whether a user may release credit holds is set in their Sales User Profile. A soft release blocks the order again at the next phase if the credit criteria still apply; a firm release does not block again for the same credit reason.',
    ],
    doc: [LN_DOCS.blocking],
  },
  {
    id: 'finance',
    group: 'Key ideas',
    title: 'How logistics reaches Financials',
    body: [
      'In an integrated LN system most postings in Financials come from logistics. For each operational transaction that must be reflected in Financials, such as a warehouse issue, LN creates an integration transaction.',
      'The integration mapping scheme decides which ledger accounts and dimensions each type of integration transaction posts to. One transaction can also be mapped to a different account than the scheme says.',
    ],
    doc: [LN_DOCS.finIntegration],
  },
  {
    id: 'matching',
    group: 'Key ideas',
    title: 'Matching and approving purchase invoices',
    body: [
      'A purchase invoice is matched to receipts or orders before it is approved. Matching compares quantity, unit price and amount; a price difference within tolerance still matches.',
      'If a difference exceeds tolerance, an authorised employee must approve the price difference before the invoice can be approved. Approval gives the invoice the status Approved and creates General Ledger entries. If the company requires payment approval, only payment-approved invoices can be selected for payment.',
    ],
    doc: [LN_DOCS.matchApprove],
  },
  {
    id: 'closing',
    group: 'Key ideas',
    title: 'Closed and Finally Closed',
    body: [
      'A period in LN is closed per module: Accounts Payable, Accounts Receivable and Cash Management first, the General Ledger last. A period with the status Closed can be opened again; Finally Closed is permanent, and the periods before it must be finally closed too.',
      'When something arrives for a closed period, Closed Period Handling decides: post it in the current period, in the next open period, or open the period again.',
    ],
    doc: [LN_DOCS.closePeriods],
  },
  {
    id: 'production-cost',
    group: 'Key ideas',
    title: 'Estimate, actual, variance',
    body: [
      'LN estimates the cost of a production order from the bill of material and the routing, and freezes the estimate when the order is created or released. During the work, issued material and booked hours add up to the actual costs.',
      'Closing the order puts both side by side. A different price for a part or an hour is a price variance. More or less material or time than estimated is an efficiency variance. LN posts the result to Financials, and can also calculate it without closing the order.',
    ],
    doc: [LN_DOCS.closeProduction, LN_DOCS.releaseProduction],
    lesson: '/learning-path/erp-produce/erp-ln-cost',
  },
  {
    id: 'consignment',
    group: 'Key ideas',
    title: 'Consignment: stock you do not own',
    body: [
      'A supplier can put goods into your warehouse that stay the supplier’s until you use them. You order them with a purchase order of type consignment replenishment, and LN keeps them as consigned receipts.',
      'When consignment stock is issued, LN creates a second purchase order of type consignment payment. It tells Financials to pay for the used goods. In Accounts Payable the invoice is entered by hand and matched with that order.',
    ],
    doc: [LN_DOCS.consignment],
    lesson: '/learning-path/erp-trade/erp-consignment',
  },
  {
    id: 'rebates',
    group: 'Key ideas',
    title: 'Rebates and commissions',
    body: [
      'A rebate agreement (tdcms0635m100) says what a customer gets back. LN calculates it for each order (tdcms0240m000), or for the sum of all sales in a period (tdcms1200m000).',
      'Nothing is paid before somebody approves it (tdcms0250m000). If the module is linked with finance, approved rebates are released to Invoicing (tdcms2201m000), which sends the customer the credit.',
    ],
    doc: [LN_DOCS.rebates],
    lesson: '/learning-path/erp-trade/erp-rebates',
  },
  {
    id: 'tax',
    group: 'Key ideas',
    title: 'Tax codes and the tax declaration',
    body: [
      'Each invoice line carries a tax code. For the declaration you define a tax position for each box of the form (tfgld0620m000), and link the tax codes that count towards it.',
      'LN then adds up the tax amounts for each box. A tax declaration master (tfgld1620m000) holds the boxes for one type of declaration and one tax office. The simulator leaves taxes out.',
    ],
    doc: [LN_DOCS.taxDeclaration],
    lesson: '/learning-path/erp-trade/erp-tax',
  },
  { id: 'sales', group: 'Processes', title: 'Order to cash', process: 'o2c', body: ['The sales order procedure, from order entry to invoice and history, and the customer’s payment in Financials.'], doc: [LN_DOCS.salesProcedure], table: { rows: SALES_ROWS, caption: 'Sales order procedure' }, note: OFFLINE.replace('this process was', 'its exceptions were').replace('it follows', 'they follow') },
  { id: 'purchase', group: 'Processes', title: 'Procure to pay', process: 'p2p', body: ['The purchase order procedure, from the request to payment and processing.'], doc: [LN_DOCS.purchaseProcedure, LN_DOCS.matchApprove], table: { rows: PURCHASE_ROWS, caption: 'Purchase order procedure' }, note: OFFLINE.replace('this process was', 'its exceptions were').replace('it follows', 'they follow') },
  { id: 'sourcing', group: 'Processes', title: 'Source to pay', process: 's2p', body: ['Procure to pay with the work before it: asking suppliers for quotations, comparing the answers and agreeing a contract. Orders against the contract take its price, and an evaluation shows whether both sides keep to it.'], doc: [LN_DOCS.rfq, LN_DOCS.contracts, LN_DOCS.requisitions], table: { rows: SOURCING_ROWS, caption: 'Source to pay steps' }, note: OFFLINE },
  { id: 'make', group: 'Processes', title: 'Plan to produce', process: 'plan', lesson: '/learning-path/erp-produce/erp-ln-production', body: ['Enterprise Planning proposes, Job Shop Control makes, Warehousing brings the material and takes the products. The status of the production order says what may be done with it: Created, Printed, Released, Active, Production Completed, Completed, Closed.'], doc: [LN_DOCS.production, LN_DOCS.orderStatus, LN_DOCS.closeProduction], table: { rows: MAKE_ROWS, caption: 'Plan to produce steps' } },
  { id: 'ledger', group: 'Processes', title: 'Record to report', process: 'r2r', body: ['Most entries in the ledger come from logistics, so closing a period is largely a check that everything has arrived: no batch left open, no mapping error, no bank line without a match, and goods received but not invoiced that agree with the ledger.'], doc: [LN_DOCS.closePeriods, LN_DOCS.integrationTransactions, LN_DOCS.grni], table: { rows: LEDGER_ROWS, caption: 'Record to report steps' }, note: OFFLINE },
  {
    id: 'agents',
    group: 'AI and agents',
    title: 'If you build agents on LN processes',
    body: [
      'Start with agents that read and explain: why a sales order is on hold, which purchase invoices cannot be matched and why, which orders are delivered but not released to Invoicing.',
      'Let agents propose, and leave releases, price-difference approvals and payment authorisation to authorised people, as LN’s own user profiles already do.',
      'Give the agent’s technical user only the sessions its tools need, and test on practice data. Never paste real company, customer or supplier data into an outside AI tool without approval.',
    ],
    note: 'pyclan’s suggestions, not Infor guidance.',
  },
]

const TOPIC_ICONS: Record<string, LucideIcon> = { what: Info, sessions: Binary, mandatory: ListChecks, blocking: Hand, finance: Landmark, matching: Scale, closing: Lock, 'production-cost': Calculator, consignment: Boxes, rebates: PiggyBank, tax: Percent, agents: Bot }

function Learn({ onRun }: { onRun: (s: ProcessStart) => void }) {
  const groups: LayoutGroup[] = [
    ...moduleGroups(INFOR_MODULES, 'All LN packages and Infor OS'),
    ...[...new Set(TOPICS.map((t) => t.group))].map((g) => ({ id: g, label: g, items: TOPICS.filter((t) => t.group === g).map((t) => ({ id: t.id, label: t.title, icon: <ItemIcon icon={(t.process && PROCESS_ICONS[t.process]) || (TOPIC_ICONS[t.id] ?? Lightbulb)} />, meta: t.process && `${lnProcess(t.process).cases.length} edge cases` })) })),
  ]
  const [selected, setSelected] = useState(ALL_MODULES)
  const mod = moduleFromItem(INFOR_MODULES, selected)
  const t = TOPICS.find((x) => x.id === selected) ?? TOPICS[0]
  return (
    <div className="sap-learn">
      <h2 className="gcp-h2">
        Learn <CountChip count={TOPICS.length + INFOR_MODULES.length} noun="modules and topics" />
      </h2>
      <ItemLayout listLabel="Topics" groups={groups} selected={selected} onSelect={setSelected}>
        {selected === ALL_MODULES ? (
          <>
            <ModuleGrid mods={INFOR_MODULES} colors={INFOR_MODULE_COLORS} onOpen={setSelected} />
            <CertLabs area="infor" />
          </>
        ) : mod ? (
          <ModuleDetail area="infor" mod={mod} colors={INFOR_MODULE_COLORS} />
        ) : (
        <article className="gcp-detail comp-detail">
          <p className="sim-inspect-cat">{t.group}</p>
          <h3>{t.title}</h3>
          {t.body.map((b) => (
            <p key={b} className="comp-overview">
              {b}
            </p>
          ))}
          {(t.lesson ?? t.process) && <LessonLink href={t.lesson ?? `/learn/infor/${t.process}`} />}
          {t.process && <ProcessGuide kit={LN_KIT} id={t.process} onRun={onRun} />}
          {t.table && <h3 className="sap-h3">Step by step</h3>}
          {t.table && <ProcessTable rows={t.table.rows} caption={t.table.caption} />}
          {t.note && <p className="sim-note">{t.note}</p>}
          {t.doc && (
            <p className="sim-note">
              Sources:{' '}
              {t.doc.map((d, i) => (
                <span key={d.url}>
                  {i > 0 && ', '}
                  <DocLinkView doc={d} />
                </span>
              ))}
            </p>
          )}
        </article>
        )}
      </ItemLayout>
    </div>
  )
}

function QuestionView({ ch, solved, onSolved }: { ch: QuestionChallenge; solved: boolean; onSolved: () => void }) {
  const [choice, setChoice] = useState<number | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const right = submitted && choice === ch.answer
  return (
    <section className="gcp-ch-brief" aria-labelledby="ln-q-title">
      <p className="sim-inspect-cat">
        {ch.group} · {ch.level} · Question
        {solved && ' · Solved'}
      </p>
      <h2 id="ln-q-title">{ch.title}</h2>
      <fieldset className="sap-question">
        <legend>{ch.question}</legend>
        {ch.options.map((o, i) => (
          <label key={o} className="sap-option">
            <input
              type="radio"
              name={ch.id}
              checked={choice === i}
              onChange={() => {
                setChoice(i)
                setSubmitted(false)
              }}
            />
            <span>{o}</span>
          </label>
        ))}
      </fieldset>
      <div className="gcp-ch-actions">
        <button
          type="button"
          className="button button-accent"
          disabled={choice === null}
          onClick={() => {
            setSubmitted(true)
            if (choice === ch.answer) onSolved()
          }}
        >
          Check answer
        </button>
      </div>
      <div aria-live="polite">
        {submitted && (right ? <p className="gcp-ch-result is-pass">Right.</p> : <p className="gcp-ch-result is-fail">Not quite. Try another answer.</p>)}
        {right && <p>{ch.explain}</p>}
      </div>
      <p className="sim-note">
        Read more:{' '}
        {ch.learn.map((d) => (
          <a key={d.url} href={d.url} target="_blank" rel="noreferrer">
            {d.label}
          </a>
        ))}
      </p>
    </section>
  )
}

function Challenges() {
  const [solved, setSolved] = useState<Set<string>>(new Set())
  const [activeId, setActiveId] = useState(LN_CHALLENGES[0].id)
  const ch = LN_CHALLENGES.find((c) => c.id === activeId) ?? LN_CHALLENGES[0]
  const groups: LayoutGroup[] = [...new Set(LN_CHALLENGES.map((c) => c.group))].map((g) => ({
    id: g,
    label: g,
    items: LN_CHALLENGES.filter((c) => c.group === g).map((c) => ({ id: c.id, label: c.title, icon: <ItemIcon icon={challengeIcon(c.id)} />, meta: `${c.level}${c.kind === 'question' ? ' · Question' : ''}${solved.has(c.id) ? ' · Solved' : ''}` })),
  }))
  const markSolved = () => setSolved((s) => new Set(s).add(ch.id))
  const view = (c: LnChallenge) =>
    c.kind === 'case' ? <ProcessChallenge key={c.id} kit={LN_KIT} challenge={c} solved={solved.has(c.id)} onSolved={markSolved} /> : <QuestionView key={c.id} ch={c} solved={solved.has(c.id)} onSolved={markSolved} />
  return (
    <div>
      <h2 className="gcp-h2">
        Challenges <CountChip count={LN_CHALLENGES.length} noun="challenges" /> <span className="count-chip">{solved.size} solved</span>
      </h2>
      <ItemLayout listLabel="Challenges" groups={groups} selected={ch.id} onSelect={setActiveId}>
        {view(ch)}
      </ItemLayout>
    </div>
  )
}

export function InforPage() {
  const [tab, setTab] = useState<Tab>(tabFromPath)
  /** What the simulator opens with: a starter design, or a process or case chosen on the Learn page. */
  const [start, setStart] = useState<{ run: ProcessStart; design?: LnDesign }>()
  const simulate = (run: ProcessStart, design?: LnDesign) => {
    setStart({ run, design })
    navigate('/infor/simulator')
  }
  useEffect(() => {
    const onPath = () => setTab(tabFromPath())
    return onNavigate(onPath)
  }, [])

  return (
    <article className="gcp sap" aria-labelledby="ln-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Infor LN explorer</p>
          <h1 id="ln-title">{tabTitle('infor', tab) ?? 'Infor LN: follow business processes'}</h1>
        </div>
        <PageLead>
          Infor LN is an ERP system for manufacturers, with finance, sales, purchasing, production, service and warehousing in one set of records. Here you follow its main processes step by step, see what each step does and which records it creates, and run cases in a simulator, including the ones that go wrong.
        </PageLead>
        <PageMeta>
          A teaching simulation, not Infor LN itself. It follows Infor’s LN documentation and links each step to its source, but configuration that varies by company is simplified, and each simplification is labelled. Infor and Infor LN are trademarks or registered trademarks of Infor; pyclan is not affiliated with or endorsed by Infor.
        </PageMeta>
      </header>


      <nav className="gcp-tabs" aria-label="Explorer sections">
        {TABS.map((t) => (
          <a key={t.id} aria-current={tab === t.id ? 'page' : undefined} className="gcp-tab" href={`/infor/${t.id}`}>
            <TabIcon id={t.id} />
            {t.label}
            <ActiveMark on={tab === t.id} group="infor-tabs" className="tab-mark" />
          </a>
        ))}
      </nav>

      <TabPanel id={tab}>
        {tab === 'learn' && <Learn onRun={simulate} />}
        {tab === 'designs' && (
          <ProcessDesigns
            designs={LN_DESIGNS}
            categories={LN_DESIGN_CATEGORIES}
            sizes={LN_SIZES}
            placeholder="credit, contract, mapping, history…"
            settingsLabel="Business scenario"
            run={({ process, settings }) => {
              const r = runLn(process, settings)
              const p = lnProcess(process)
              return {
                outcome: r.summary,
                steps: r.steps.map((x) => ({ who: x.role, what: x.title })),
                settings: [p.name, ...changedSettings(p.fields, settings, p.usual)],
              }
            }}
            picture={(d) => <ProcessPicture kit={LN_KIT} start={d.start} />}
            onSimulate={(d) => simulate(d.start, d)}
          />
        )}
        {tab === 'simulator' && (
          <>
            <LoadedDesign design={start?.design} />
            <ProcessSimulator kit={LN_KIT} start={start?.run} note="Numbers and names are invented. The run updates as you change the scenario." />
          </>
        )}
        {tab === 'challenges' && <Challenges />}
      </TabPanel>
    </article>
  )
}
