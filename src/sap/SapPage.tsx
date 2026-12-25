import { CertLabs } from '../components/CertLabs'
import { ActiveMark, SidebarMark, TabPanel } from '../motion/Motion'
import * as m from 'motion/react-m'
import { navigate, onNavigate, pathParts, usePath } from '../lib/router'
import { sdkLead } from '../seo/leads'
import { O2C_ROWS, P2P_ROWS, S2P_ROWS, MAKE_ROWS, R2R_ROWS } from './rows'
import { useEffect, useId, useState } from 'react'
import { tabTitle } from '../seo/text'
import { PageLead } from '../components/PageLead'
import { PageMeta } from '../components/PageMeta'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import { ItemIcon } from '../layout/ItemIcon'
import { PROCESS_ICONS, challengeIcon } from '../process/icons'
import { ArrowRightLeft, Boxes, Building, CalendarCheck, CalendarPlus, FileSignature, Factory, Landmark, Link2, LockOpen, PackageSearch, Percent, PiggyBank, Scale, ShieldCheck, Sparkles } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { LayoutGroup } from '../layout/items'
import type { DocLink } from '../explorer/types'
import { SAP_CHALLENGES } from './challenges'
import type { QuestionChallenge, SapChallenge } from './challenges'
import { SAP_DOCS } from './docs'
import { runSap, sapProcess } from './engine'
import { SAP_KIT } from './kit'
import { ProcessChallenge } from '../process/ProcessChallenge'
import { ProcessGuide, ProcessPicture, ProcessSimulator } from '../process/ProcessSimulator'
import type { ProcessStart } from '../process/ProcessSimulator'
import { TabIcon } from '../layout/TabIcon'
import { cloudTabs } from '../tabContents'
import { SAP_SDK } from '../sdk/sap'
import { LessonLink } from '../components/LessonLink'
import { LoadedDesign, ProcessDesigns } from '../components/ProcessDesigns'
import { changedSettings } from '../lib/settings'
import { SAP_DESIGNS, SAP_DESIGN_CATEGORIES, SAP_SIZES } from './designs'
import type { SapDesign } from './designs'
import { ResizeHandle } from '../layout/ResizeHandle'
import { ModuleDetail, ModuleGrid } from '../components/ModuleLibrary'
import { ALL_MODULES, moduleFromItem, moduleGroups } from '../components/moduleData'
import { SAP_MODULES, SAP_MODULE_COLORS } from './modules'

type Tab = 'learn' | 'designs' | 'sdk' | 'simulator' | 'challenges'
const { sdk: SdkPage } = cloudTabs
const TABS: { id: Tab; label: string }[] = [
  { id: 'learn', label: 'Learn' },
  { id: 'designs', label: 'Starter designs' },
  { id: 'sdk', label: 'Python SDK' },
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

/** The processes on the Learn page: what each is, step by step. */
const PROCESSES: { id: string; body: string; rows: string[][]; lesson?: string }[] = [
  { id: 'o2c', body: 'From a customer’s order to the money in the bank. For a service there is no shipping, and billing starts from the order.', rows: O2C_ROWS },
  { id: 'p2p', body: 'From a department’s request to paying the supplier. The invoice is paid by the payment program only if nothing blocks it.', rows: P2P_ROWS },
  { id: 's2p', body: 'Procure to pay with the work before and after it: finding suppliers, comparing quotations, agreeing a contract, and judging how the supplier did. A saving is won in the negotiation and lost again if people buy outside the contract.', rows: S2P_ROWS },
  { id: 'plan', body: 'From a forecast or an order to finished goods in stock. Three postings tell finance what happened: parts go out, hours are confirmed, products come in. What is left on the order at the end is the variance.', rows: MAKE_ROWS, lesson: '/learning-path/erp-produce/erp-plan-to-produce' },
  { id: 'r2r', body: 'From a single journal entry to a closed month, financial statements and the figures of the group. Closing is mostly a hunt for what is missing, counted twice or in the wrong month.', rows: R2R_ROWS },
]

function ProcessTable({ rows, caption }: { rows: string[][]; caption: string }) {
  return (
    <div className="gcp-table-wrap">
      <table className="gcp-table">
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Step</th>
            <th scope="col">Who</th>
            <th scope="col">Classic transaction</th>
            <th scope="col">Creates</th>
            <th scope="col">Posts to accounting</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]}>
              <th scope="row">{r[0]}</th>
              <td>{r[1]}</td>
              <td>{r[2] ? <code>{r[2]}</code> : '–'}</td>
              <td>{r[3]}</td>
              <td>{r[4]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** A small example of what goes to accounting, one moment per line. */
function PostingTable({ of, rows }: { of: string; rows: [when: string, debit: string, credit: string][] }) {
  return (
    <>
      <h3 className="sap-h3">Example: {of}</h3>
      <div className="gcp-table-wrap">
        <table className="gcp-table">
          <caption className="visually-hidden">What is posted for {of}</caption>
          <thead>
            <tr>
              <th scope="col">When</th>
              <th scope="col">Debit</th>
              <th scope="col">Credit</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([when, debit, credit]) => (
              <tr key={when}>
                <th scope="row">{when}</th>
                <td>{debit}</td>
                <td>{credit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

interface Idea {
  title: string
  icon: LucideIcon
  body: string
  doc: DocLink
  /** What is posted and when, in a small example. */
  example?: { of: string; rows: [when: string, debit: string, credit: string][] }
  lesson?: string
}

const IDEAS: Idea[] = [
  { title: 'Logistics posts to finance', icon: Landmark, body: 'Goods issue and billing create accounting documents automatically: goods issue debits cost of goods sold and credits stock; billing debits the customer and credits revenue.', doc: SAP_DOCS.sdIntegration },
  { title: 'Credit check', icon: ShieldCheck, body: 'An order that takes a customer over the limit in their credit segment is blocked, and a credit case goes to a credit analyst, who releases, rejects or rechecks it.', doc: SAP_DOCS.credit },
  { title: 'Available to promise', icon: PackageSearch, body: 'When stock is short on the requested date, ATP proposes later dates. Whether the customer gets part now depends on the order’s delivery agreements.', doc: SAP_DOCS.atp },
  { title: 'Three-way match and tolerances', icon: Scale, body: 'Purchase order, goods receipt and invoice must agree. Above a tolerance the invoice still posts, but the whole invoice is blocked for payment.', doc: SAP_DOCS.variances },
  { title: 'GR/IR clearing', icon: ArrowRightLeft, body: 'Goods receipt credits GR/IR and the invoice debits it. When quantities and values match, the account clears to zero; a balance means something is still missing.', doc: SAP_DOCS.postings },
  { title: 'Contracts and release orders', icon: FileSignature, body: 'A purchase contract fixes a price for a quantity or a value over a period, but it orders nothing. Each release order takes the price from the contract and is added to its release documentation, which shows how much of the target is used.', doc: SAP_DOCS.contracts },
  { title: 'Posting periods', icon: CalendarCheck, body: 'Every entry belongs to a period, and periods are opened and closed for each account type. Subledgers such as customers and suppliers close first, the general ledger last. Special periods 13 to 16 hold year-end corrections.', doc: SAP_DOCS.periods },
  { title: 'Accruals', icon: CalendarPlus, body: 'A cost belongs to the month in which it arises, not the month of the bill. An accrual posts an estimate now and is reversed when the next month starts, so the real invoice does not count twice.', doc: SAP_DOCS.accruals },
  { title: 'Releasing blocked invoices', icon: LockOpen, body: 'Automatic release deletes blocking reasons that are no longer valid, such as after a later delivery, a credit memo or a PO price change. A manual header block always needs a separate release.', doc: SAP_DOCS.release },
  {
    title: 'Standard cost and variance',
    icon: Factory,
    body: 'Finished goods go into stock at a fixed standard cost, whatever they really cost. The production order collects the real costs, and settlement moves the difference to a variance account. So a dear month shows up as a variance, and not as a new price in the stock.',
    doc: SAP_DOCS.settleOrder,
    example: { of: '100 laptops started, 98 finished, at a standard cost of 520', rows: [['Parts are issued', 'Material consumption 46,000', 'Raw materials 46,000'], ['Hours are confirmed', 'Hours on the order 6,900', 'Hours of the work centre 6,900'], ['98 go into stock', 'Finished goods 50,960', 'Factory output 50,960'], ['The order is settled', 'Production variance 1,940', 'Factory output 1,940']] },
    lesson: '/learning-path/erp-produce/erp-product-cost',
  },
  {
    title: 'Consignment stock',
    icon: Boxes,
    body: 'The supplier’s goods lie in your warehouse and still belong to the supplier. The purchase order uses item category K, and the goods receipt goes into a special stock without a value. The debt arises when you use something. Withdrawals are settled at regular intervals, without an invoice from the supplier.',
    doc: SAP_DOCS.consignment,
    example: { of: '100 filters at 12 are delivered, and 30 are used', rows: [['100 arrive', 'Nothing', 'Nothing'], ['30 are used', 'Material consumption 360', 'Consignment liabilities 360'], ['The month is settled', 'Consignment liabilities 360', 'Payables (supplier) 360']] },
    lesson: '/learning-path/erp-trade/erp-consignment',
  },
  {
    title: 'Rebates with condition contracts',
    icon: PiggyBank,
    body: 'A rebate is paid later, when a customer has bought enough. Each invoice already sets the expected share aside as an accrual, so the month of the sale carries the cost. The settlement of the condition contract pays the customer and dissolves the accrual.',
    doc: SAP_DOCS.settlementManagement,
    example: { of: '3 per cent back on sales of 10,000', rows: [['Billing', 'Rebates granted 300', 'Accrued rebates 300'], ['Settlement', 'Accrued rebates 300', 'Receivables (customer) 300']] },
    lesson: '/learning-path/erp-trade/erp-rebates',
  },
  {
    title: 'Tax codes and VAT',
    icon: Percent,
    body: 'The tax code on each line decides the rate, the account and the box in the tax return. Tax on sales is a debt to the tax office, and tax on purchases is a claim against it. Only the difference is paid, so VAT is not a cost for the company. The simulator leaves taxes out.',
    doc: SAP_DOCS.taxReporting,
    example: { of: 'A sale of 1,000 and a purchase of 600, both at 18 per cent', rows: [['Sale', 'Receivables 1,180', 'Revenue 1,000, output tax 180'], ['Purchase', 'Inventory 600, input tax 108', 'Payables 708'], ['Tax return', 'Output tax 180', 'Input tax 108, tax office 72']] },
    lesson: '/learning-path/erp-trade/erp-tax',
  },
  {
    title: 'Leases in the balance sheet',
    icon: Building,
    body: 'Under IFRS 16 a rented office is an asset, the right to use it, and a debt, the payments still to come. The debt is their value of today. Each payment is split into interest and repayment, and the right of use is written off evenly. SAP calculates and posts this from the lease contract.',
    doc: SAP_DOCS.leases,
    example: { of: 'Three yearly payments of 10,000 at 5 per cent', rows: [['The lease begins', 'Right of use 27,232', 'Lease liability 27,232'], ['First payment', 'Interest 1,362, lease liability 8,638', 'Bank 10,000'], ['Each year', 'Depreciation expense 9,077', 'Accumulated depreciation 9,077']] },
    lesson: '/learning-path/erp-trade/erp-leases',
  },
]

const CHAIN = {
  title: 'A process is a chain of documents',
  body: 'In SAP S/4HANA a business process is a chain of documents. Each step creates a document that refers to the one before it, so you can follow an order or a purchase from start to finish. Some steps also post to accounting, and that is where operations and finance meet.',
}

function Learn({ onRun }: { onRun: (s: ProcessStart) => void }) {
  const groups: LayoutGroup[] = [
    ...moduleGroups(SAP_MODULES, 'All SAP modules'),
    {
      id: 'ideas',
      label: 'Key ideas',
      items: [{ id: 'chain', label: CHAIN.title, icon: <ItemIcon icon={Link2} /> }, ...IDEAS.map((i, n) => ({ id: `idea-${n}`, label: i.title, icon: <ItemIcon icon={i.icon} /> }))],
    },
    {
      id: 'processes',
      label: 'Processes',
      items: PROCESSES.map((p) => ({ id: p.id, label: sapProcess(p.id).name, icon: <ItemIcon icon={PROCESS_ICONS[p.id]} />, meta: `${sapProcess(p.id).cases.length} edge cases` })),
    },
    { id: 'ai', label: 'AI', items: [{ id: 'ai', label: 'Where SAP Business AI fits', icon: <ItemIcon icon={Sparkles} /> }] },
  ]
  const [selected, setSelected] = useState(ALL_MODULES)
  const mod = moduleFromItem(SAP_MODULES, selected)
  const idea = selected.startsWith('idea-') ? IDEAS[Number(selected.slice(5))] : undefined
  const process = PROCESSES.find((p) => p.id === selected)
  const count = groups.reduce((n, g) => n + g.items.length, 0)

  return (
    <div className="sap-learn">
      <h2 className="gcp-h2">
        Learn <CountChip count={count - 1} noun="modules and topics" />
      </h2>
      <ItemLayout listLabel="Topics" groups={groups} selected={selected} onSelect={setSelected}>
        {selected === ALL_MODULES ? (
          <>
            <ModuleGrid mods={SAP_MODULES} colors={SAP_MODULE_COLORS} onOpen={setSelected} />
            <CertLabs area="sap" />
          </>
        ) : mod ? (
          <ModuleDetail area="sap" mod={mod} colors={SAP_MODULE_COLORS} />
        ) : (
        <article className="gcp-detail comp-detail">
          {selected === 'chain' && (
            <>
              <p className="sim-inspect-cat">Key idea</p>
              <h3>{CHAIN.title}</h3>
              <p className="comp-overview">{CHAIN.body}</p>
            </>
          )}
          {idea && (
            <>
              <p className="sim-inspect-cat">Key idea</p>
              <h3>{idea.title}</h3>
              <p className="comp-overview">{idea.body}</p>
              {idea.lesson && <LessonLink href={idea.lesson} />}
              {idea.example && <PostingTable of={idea.example.of} rows={idea.example.rows} />}
              <DocLinkView doc={idea.doc} />
            </>
          )}
          {process && (
            <>
              <p className="sim-inspect-cat">Process</p>
              <h3>{sapProcess(process.id).name}</h3>
              <p className="comp-overview">{process.body}</p>
              <LessonLink href={process.lesson ?? `/learn/sap/${process.id}`} />
              <ProcessGuide kit={SAP_KIT} id={process.id} onRun={onRun} />
              <h3 className="sap-h3">Step by step</h3>
              <ProcessTable rows={process.rows} caption={`${sapProcess(process.id).name} steps`} />
              <TcodeNote />
            </>
          )}
          {selected === 'ai' && (
            <>
              <p className="sim-inspect-cat">AI</p>
              <h3>Where SAP Business AI fits</h3>
              <p className="comp-overview">SAP Learning describes Joule as SAP’s AI copilot, built into SAP applications. It names these features for the two processes:</p>
          <ul className="sap-list">
              <li>
                <strong>Sales:</strong> streamlined sales order completion with recommendations (suggests values for missing fields in incomplete orders), AI-assisted smart summarization of Fiori object pages, and Joule for checking sales order status and handling billing posting issues. <DocLinkView doc={SAP_DOCS.aiSales} />
              </li>
              <li>
                <strong>Procurement:</strong> guided buying, sourcing item and supply prediction, material group recommendations and invoice object recommendations. <DocLinkView doc={SAP_DOCS.aiProcurement} />
              </li>
            </ul>
            <h3 className="sap-h3">If you build your own agents on these processes</h3>
            <p className="sim-note">pyclan’s suggestions, not SAP guidance:</p>
            <ul className="sap-list">
              <li>Start with agents that read and explain: why an order is blocked, why GR/IR has a balance, which invoices wait on a goods receipt.</li>
              <li>Let agents propose, and leave decisions that move money or accept a variance (credit release, invoice release, payment) to an authorised person.</li>
              <li>Give the agent’s technical user only the authorisations its tools need; SAP controls who may delete invoice blocking reasons with authorisation objects.</li>
              <li>Test against practice data; never paste real company, customer or supplier data into an outside AI tool without approval.</li>
            </ul>
            </>
          )}
        </article>
        )}
      </ItemLayout>
    </div>
  )
}

function TcodeNote() {
  return (
    <p className="sim-note">
      Transaction codes are the classic SAP GUI ones. Each was looked up in SAP’s own documentation in December 2026. Your role may not have all of them, and some, above all in purchasing and closing, are replaced by apps in newer releases. In SAP Fiori the same steps have apps, such as Manage Documented Credit Decisions and Release Blocked Invoices.
    </p>
  )
}

function QuestionView({ ch, solved, onSolved }: { ch: QuestionChallenge; solved: boolean; onSolved: () => void }) {
  const [choice, setChoice] = useState<number | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const right = submitted && choice === ch.answer
  return (
    <section className="gcp-ch-brief" aria-labelledby="sap-q-title">
      <p className="sim-inspect-cat">
        {ch.group} · {ch.level} · Question
        {solved && ' · Solved'}
      </p>
      <h2 id="sap-q-title">{ch.title}</h2>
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
  const markId = useId()
  const [listW, setListW] = useState(() => Math.round(Math.min(320, Math.max(250, window.innerWidth * 0.12))))
  const [activeId, setActiveId] = useState(SAP_CHALLENGES[0].id)
  const [solved, setSolved] = useState<Set<string>>(new Set())
  const ch = SAP_CHALLENGES.find((c) => c.id === activeId) ?? SAP_CHALLENGES[0]
  const groups = [...new Set(SAP_CHALLENGES.map((c) => c.group))]
  const markSolved = () => setSolved((s) => new Set(s).add(ch.id))
  const view = (c: SapChallenge) =>
    c.kind === 'case' ? <ProcessChallenge key={c.id} kit={SAP_KIT} challenge={c} solved={solved.has(c.id)} onSolved={markSolved} /> : <QuestionView key={c.id} ch={c} solved={solved.has(c.id)} onSolved={markSolved} />
  return (
    <div className="gcp-challenges" style={{ ['--chl-w' as string]: `${listW}px` }}>
      <m.nav layoutScroll layoutRoot className="gcp-ch-list" aria-label="Challenges">
        <p className="gcp-ch-progress">
          {solved.size} of {SAP_CHALLENGES.length} solved
        </p>
        {groups.map((group) => {
          const items = SAP_CHALLENGES.filter((c) => c.group === group)
          return (
            <details key={group} className="gcp-ch-group" open={items.some((c) => c.id === ch.id)}>
              <summary>
                <span>{group}</span>
                <span className="sim-count">
                  {items.filter((c) => solved.has(c.id)).length}/{items.length}
                </span>
              </summary>
              <ul>
                {items.map((c) => (
                  <li key={c.id}>
                    <button type="button" className="gcp-ch-item" aria-pressed={c.id === ch.id} onClick={() => setActiveId(c.id)}>
                      <span className="il-item-icon">
                        <ItemIcon icon={challengeIcon(c.id)} />
                      </span>
                      <span className="gcp-ch-title">{c.title}</span>
                      <span className="gcp-ch-meta">
                        {c.level}
                        {c.kind === 'question' && ' · Question'}
                        {solved.has(c.id) && <span className="gcp-ch-done"> · Solved</span>}
                      </span>
                      <SidebarMark on={c.id === ch.id} group={markId} />
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )
        })}
      </m.nav>
      <ResizeHandle value={listW} onChange={setListW} min={230} max={480} initial={260} label="challenge list" />
      <div className="gcp-ch-main">{view(ch)}</div>
    </div>
  )
}

export function SapPage() {
  const [tab, setTab] = useState<Tab>(tabFromPath)
  /** What the simulator opens with: a starter design, or a process or case chosen on the Learn page. */
  const [start, setStart] = useState<{ run: ProcessStart; design?: SapDesign }>()
  const simulate = (run: ProcessStart, design?: SapDesign) => {
    setStart({ run, design })
    navigate('/sap/simulator')
  }
  usePath()
  const guide = tab === 'sdk' ? SAP_SDK.guides.find((g) => g.kind === pathParts()[2]) : undefined
  useEffect(() => {
    const onPath = () => setTab(tabFromPath())
    return onNavigate(onPath)
  }, [])

  return (
    <article className="gcp sap" aria-labelledby="sap-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">SAP explorer</p>
          <h1 id="sap-title">{guide ? `${guide.title ?? guide.kind} with Python` : (tabTitle('sap', tab) ?? 'SAP S/4HANA: follow business processes')}</h1>
        </div>
        <PageLead>
          {guide
            ? sdkLead(guide, guide.title ?? guide.kind)
            : 'SAP S/4HANA is an ERP system: one set of records for a company’s finance, sales, purchasing, production and stock. Here you follow its main processes, such as order to cash and procure to pay, see which document each step creates, and run cases in a simulator, including the ones that go wrong.'}
        </PageLead>
        <PageMeta>
          A teaching simulation, not SAP itself. It follows SAP Learning and links each step to its source, but amounts are invented, taxes are left out, and configuration that varies by company is simplified (each simplification is labelled). SAP and SAP S/4HANA are trademarks or registered trademarks of SAP SE in Germany and other countries; pyclan is not affiliated with or endorsed by SAP.
        </PageMeta>
      </header>


      <nav className="gcp-tabs" aria-label="Explorer sections">
        {TABS.map((t) => (
          <a key={t.id} aria-current={tab === t.id ? 'page' : undefined} className="gcp-tab" href={`/sap/${t.id}`}>
            <TabIcon id={t.id} />
            {t.label}
            <ActiveMark on={tab === t.id} group="sap-tabs" className="tab-mark" />
          </a>
        ))}
      </nav>

      <TabPanel id={tab} skeleton={tab === 'simulator' ? 'canvas' : 'library'}>
        {tab === 'learn' && <Learn onRun={simulate} />}
        {tab === 'designs' && (
          <ProcessDesigns
            designs={SAP_DESIGNS}
            categories={SAP_DESIGN_CATEGORIES}
            sizes={SAP_SIZES}
            placeholder="credit, contract, accrual, block…"
            settingsLabel="Business scenario"
            run={({ process, settings }) => {
              const r = runSap(process, settings)
              const p = sapProcess(process)
              return {
                outcome: r.summary,
                steps: r.steps.map((x) => ({ who: x.role, what: x.title })),
                settings: [p.name, ...changedSettings(p.fields, settings, p.usual)],
              }
            }}
            picture={(d) => <ProcessPicture kit={SAP_KIT} start={d.start} />}
            onSimulate={(d) => simulate(d.start, d)}
          />
        )}
        {tab === 'simulator' && (
          <>
            <LoadedDesign design={start?.design} />
            <ProcessSimulator kit={SAP_KIT} start={start?.run} note="Amounts are invented and taxes are left out. The run updates as you change the scenario." />
          </>
        )}
        {tab === 'sdk' && <SdkPage host={{ base: '/sap/sdk', name: 'SAP', sdk: SAP_SDK }} />}
        {tab === 'challenges' && <Challenges />}
      </TabPanel>
    </article>
  )
}
