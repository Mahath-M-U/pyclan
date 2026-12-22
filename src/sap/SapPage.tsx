import { ActiveMark, StaggerItem, TabPanel } from '../motion/Motion'
import { navigate, onNavigate, pathParts } from '../lib/router'
import { useEffect, useState } from 'react'
import { PageMeta } from '../components/PageMeta'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import type { LayoutGroup } from '../layout/items'
import type { DocLink } from '../explorer/types'
import { SAP_CHALLENGES } from './challenges'
import type { CaseChallenge, QuestionChallenge, SapChallenge } from './challenges'
import { SAP_DOCS } from './docs'
import { DEFAULT_O2C, DEFAULT_P2P, runO2C, runP2P } from './engine'
import type { Account, O2CSettings, P2PSettings, ProcessId, ProcessResult, StepStatus } from './engine'
import { TabIcon } from '../layout/TabIcon'
import { Choice } from '../components/Choice'
import { LoadedDesign, ProcessDesigns } from '../components/ProcessDesigns'
import { changedSettings } from '../lib/settings'
import { SAP_DESIGNS, SAP_DESIGN_CATEGORIES, SAP_SIZES } from './designs'
import type { SapDesign } from './designs'
import { ResizeHandle } from '../layout/ResizeHandle'
import { ModuleDetail, ModuleGrid } from '../components/ModuleLibrary'
import { ALL_MODULES, moduleFromItem, moduleGroups } from '../components/moduleData'
import { SAP_MODULES, SAP_MODULE_COLORS } from './modules'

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

type Settings = O2CSettings | P2PSettings
type FieldDef = { key: string; label: string; options: [string, string][] }

const O2C_FIELDS: FieldDef[] = [
  { key: 'product', label: 'What is sold', options: [['material', 'A stocked material (10 units)'], ['service', 'A service']] },
  { key: 'stock', label: 'Stock on the requested date', options: [['enough', 'All 10 units'], ['short', 'Only 6 units']] },
  { key: 'partial', label: 'Partial delivery', options: [['false', 'Not allowed: deliver complete'], ['true', 'Allowed']] },
  { key: 'credit', label: 'Credit check', options: [['within', 'Within the credit limit'], ['exceeded', 'Over the credit limit']] },
  { key: 'creditDecision', label: 'Credit analyst’s decision', options: [['none', 'Not decided yet'], ['release', 'Release'], ['reject', 'Reject']] },
  { key: 'customerPays', label: 'Customer payment', options: [['true', 'Paid'], ['false', 'Not paid yet']] },
]

const P2P_FIELDS: FieldDef[] = [
  { key: 'valuation', label: 'Material price control', options: [['moving', 'Moving average price'], ['standard', 'Standard price']] },
  { key: 'received', label: 'Received before the invoice', options: [['10', 'All 10 units'], ['8', '8 units'], ['0', 'Nothing yet']] },
  { key: 'invoicePrice', label: 'Invoice price', options: [['po', '50 a unit, as on the PO'], ['higher', '55 a unit, above tolerance']] },
  { key: 'followUp', label: 'After the invoice', options: [['nothing', 'Nothing'], ['laterReceipt', 'Receive the remaining units'], ['creditMemo', 'Supplier credit memo for missing units'], ['poPrice', 'Buyer changes the PO price']] },
  { key: 'manualBlock', label: 'Manual payment block', options: [['false', 'None'], ['true', 'Set on the invoice header']] },
  { key: 'release', label: 'Release blocked invoice', options: [['none', 'Nobody releases it'], ['auto', 'Automatic release'], ['manual', 'Manual release by an authorised person']] },
  { key: 'paymentRun', label: 'Payment run', options: [['true', 'Runs'], ['false', 'Not run yet']] },
]

const fieldsFor = (p: ProcessId) => (p === 'o2c' ? O2C_FIELDS : P2P_FIELDS)
const run = (p: ProcessId, s: Settings): ProcessResult => (p === 'o2c' ? runO2C(s as O2CSettings) : runP2P(s as P2PSettings))

function parseValue(raw: string, current: unknown): unknown {
  if (typeof current === 'boolean') return raw === 'true'
  if (typeof current === 'number') return Number(raw)
  return raw
}

function SettingsForm({ process, settings, onChange, editable }: { process: ProcessId; settings: Settings; onChange: (s: Settings) => void; editable?: string[] }) {
  const values = settings as unknown as Record<string, unknown>
  return (
    <div className="sap-form">
      {fieldsFor(process).map((f) => {
        const locked = editable ? !editable.includes(f.key) : false
        return (
          <Choice
            key={f.key}
            label={
              <>
                {f.label}
                {locked && <span className="sap-fixed"> · fixed by the case</span>}
              </>
            }
            value={String(values[f.key])}
            disabled={locked}
            options={f.options.map(([v, l]) => [String(v), l] as [string, string])}
            onChange={(raw) => onChange({ ...settings, [f.key]: parseValue(raw, values[f.key]) } as Settings)}
          />
        )
      })}
    </div>
  )
}

const ICON: Record<StepStatus, string> = { done: '✓', blocked: '!', stopped: '■', skipped: '–', info: 'i' }
const CLASS: Record<StepStatus, string> = { done: 'ok', blocked: 'failed', stopped: 'warning', skipped: 'skipped', info: 'info' }
const ACCOUNT_ORDER: Account[] = ['Bank', 'Receivables (customer)', 'Inventory', 'GR/IR clearing', 'Payables (supplier)', 'Sales revenue', 'Cost of goods sold', 'Price differences']

function DocLinkView({ doc }: { doc?: DocLink }) {
  if (!doc) return null
  return (
    <a className="sim-doc" href={doc.url} target="_blank" rel="noreferrer">
      {doc.label}
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  )
}

type Panel = 'steps' | 'documents' | 'journal' | 'balances'
const PANELS: { id: Panel; label: string }[] = [
  { id: 'steps', label: 'Steps' },
  { id: 'documents', label: 'Document flow' },
  { id: 'journal', label: 'Journal entries' },
  { id: 'balances', label: 'Balances' },
]

function RunView({ result }: { result: ProcessResult }) {
  const [panel, setPanel] = useState<Panel>('steps')
  const failed = result.outcome === 'blocked' || result.outcome === 'stopped'
  return (
    <section className="sim-results" aria-label="Process run">
      <div className={`sim-summary${failed ? ' is-failed' : ''}`} aria-live="polite">
        <p className="sim-summary-title">{result.summary}</p>
      </div>
      <div className="sim-tabs" role="tablist" aria-label="Run details">
        {PANELS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={panel === t.id} className="sim-tab" onClick={() => setPanel(t.id)}>
            {t.label}
            <ActiveMark on={panel === t.id} group="sap-run" className="tab-mark" />
          </button>
        ))}
      </div>
      <TabPanel id={panel} order={PANELS.map((t) => t.id)}>

      {panel === 'steps' && (
        <ol className="sim-steps">
          {result.steps.map((s, i) => (
            <StaggerItem key={i} index={i} className={`sim-step is-${CLASS[s.status]}`}>
              <span className="sim-step-icon" aria-hidden="true">
                {ICON[s.status]}
              </span>
              <div>
                <p className="sim-step-title">
                  <strong>{s.role}:</strong> {s.title}
                  {s.transaction && <span className="sim-step-time">{s.transaction}</span>}
                  {s.app && <span className="sim-step-tag">{s.app}</span>}
                </p>
                <p className="sim-step-why">{s.why}</p>
                {s.simplified && <p className="sim-step-simplified">Simplified: {s.simplified}</p>}
                <DocLinkView doc={s.doc} />
              </div>
            </StaggerItem>
          ))}
        </ol>
      )}

      {panel === 'documents' && (
        <ol className="sap-flow">
          {result.documents.map((d) => (
            <li key={d.type + d.number}>
              <strong>{d.type}</strong> <span className="sap-num">{d.number}</span>
              <span className="sap-note">{d.note}</span>
            </li>
          ))}
        </ol>
      )}

      {panel === 'journal' &&
        (result.journal.length === 0 ? (
          <p className="sim-note">Nothing has posted to accounting yet. Orders and deliveries post nothing.</p>
        ) : (
          <div className="gcp-table-wrap">
            <table className="gcp-table sap-journal">
              <thead>
                <tr>
                  <th scope="col">Step</th>
                  <th scope="col">Account</th>
                  <th scope="col">Debit</th>
                  <th scope="col">Credit</th>
                </tr>
              </thead>
              <tbody>
                {result.journal.flatMap((e, i) =>
                  e.lines.map((l, j) => (
                    <tr key={`${i}-${j}`} className={j === 0 ? 'sap-entry-start' : undefined}>
                      {j === 0 ? <th scope="row" rowSpan={e.lines.length}>{e.step}</th> : null}
                      <td>{l.account}</td>
                      <td>{l.debit || ''}</td>
                      <td>{l.credit || ''}</td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
        ))}

      {panel === 'balances' && (
        <>
          <div className="gcp-table-wrap">
            <table className="gcp-table">
              <thead>
                <tr>
                  <th scope="col">Account</th>
                  <th scope="col">Balance</th>
                </tr>
              </thead>
              <tbody>
                {ACCOUNT_ORDER.filter((a) => result.balances[a] !== undefined).map((a) => {
                  const v = result.balances[a] ?? 0
                  return (
                    <tr key={a}>
                      <th scope="row">{a}</th>
                      <td>{v === 0 ? '0 (cleared)' : v > 0 ? `${v} debit` : `${-v} credit`}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="sim-note">Every journal entry balances: debits equal credits. A clearing account such as GR/IR should end at zero when goods and invoice match.</p>
        </>
      )}
      </TabPanel>
    </section>
  )
}

const O2C_ROWS = [
  ['Sales order', 'Sales representative', 'VA01', 'Sales order', 'Nothing'],
  ['Credit and availability checks', 'System, credit analyst', '', 'Credit case if blocked', 'Nothing'],
  ['Outbound delivery', 'Shipping specialist', 'VL01N', 'Delivery', 'Nothing'],
  ['Goods issue', 'Shipping specialist', 'VL02N', 'Material document', 'Cost of goods sold to inventory'],
  ['Billing', 'Billing clerk', 'VF01', 'Billing document', 'Receivables to sales revenue'],
  ['Incoming payment', 'Accounts receivable', 'F-28', 'Journal entry', 'Bank to receivables'],
]

const P2P_ROWS = [
  ['Purchase requisition', 'Requester', 'ME51N', 'Requisition', 'Nothing'],
  ['Purchase order', 'Purchaser', 'ME21N', 'Purchase order', 'Nothing'],
  ['Goods receipt', 'Warehouse clerk', 'MIGO', 'Material document', 'Inventory to GR/IR clearing'],
  ['Supplier invoice', 'Accounts payable clerk', 'MIRO', 'Supplier invoice', 'GR/IR clearing to payables'],
  ['Release blocked invoice', 'Accounts payable', 'MRBR', 'Removes the payment block', 'Nothing'],
  ['Payment run', 'Accounts payable', 'F110', 'Payment document', 'Payables to bank'],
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

const IDEAS: { title: string; body: string; doc: DocLink }[] = [
  { title: 'Logistics posts to finance', body: 'Goods issue and billing create accounting documents automatically: goods issue debits cost of goods sold and credits stock; billing debits the customer and credits revenue.', doc: SAP_DOCS.sdIntegration },
  { title: 'Credit check', body: 'An order that takes a customer over the limit in their credit segment is blocked, and a credit case goes to a credit analyst, who releases, rejects or rechecks it.', doc: SAP_DOCS.credit },
  { title: 'Available to promise', body: 'When stock is short on the requested date, ATP proposes later dates. Whether the customer gets part now depends on the order’s delivery agreements.', doc: SAP_DOCS.atp },
  { title: 'Three-way match and tolerances', body: 'Purchase order, goods receipt and invoice must agree. Above a tolerance the invoice still posts, but the whole invoice is blocked for payment.', doc: SAP_DOCS.variances },
  { title: 'GR/IR clearing', body: 'Goods receipt credits GR/IR and the invoice debits it. When quantities and values match, the account clears to zero; a balance means something is still missing.', doc: SAP_DOCS.postings },
  { title: 'Releasing blocked invoices', body: 'Automatic release deletes blocking reasons that are no longer valid, such as after a later delivery, a credit memo or a PO price change. A manual header block always needs a separate release.', doc: SAP_DOCS.release },
]

const CHAIN = {
  title: 'A process is a chain of documents',
  body: 'In SAP S/4HANA a business process is a chain of documents. Each step creates a document that refers to the one before it, so you can follow an order or a purchase from start to finish. Some steps also post to accounting, and that is where operations and finance meet.',
}

function Learn({ onTry }: { onTry: () => void }) {
  const groups: LayoutGroup[] = [
    ...moduleGroups(SAP_MODULES, 'All SAP modules'),
    {
      id: 'ideas',
      label: 'Key ideas',
      items: [{ id: 'chain', label: CHAIN.title }, ...IDEAS.map((i, n) => ({ id: `idea-${n}`, label: i.title }))],
    },
    {
      id: 'processes',
      label: 'Processes',
      items: [
        { id: 'o2c', label: 'Order to cash', meta: `${O2C_ROWS.length} steps` },
        { id: 'p2p', label: 'Procure to pay', meta: `${P2P_ROWS.length} steps` },
      ],
    },
    { id: 'ai', label: 'AI', items: [{ id: 'ai', label: 'Where SAP Business AI fits' }] },
  ]
  const [selected, setSelected] = useState(ALL_MODULES)
  const mod = moduleFromItem(SAP_MODULES, selected)
  const idea = selected.startsWith('idea-') ? IDEAS[Number(selected.slice(5))] : undefined
  const count = groups.reduce((n, g) => n + g.items.length, 0)

  return (
    <div className="sap-learn">
      <h2 className="gcp-h2">
        Learn <CountChip count={count - 1} noun="modules and topics" />
      </h2>
      <ItemLayout listLabel="Topics" groups={groups} selected={selected} onSelect={setSelected}>
        {selected === ALL_MODULES ? (
          <ModuleGrid mods={SAP_MODULES} colors={SAP_MODULE_COLORS} onOpen={setSelected} />
        ) : mod ? (
          <ModuleDetail mod={mod} colors={SAP_MODULE_COLORS} />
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
              <DocLinkView doc={idea.doc} />
            </>
          )}
          {selected === 'o2c' && (
            <>
              <p className="sim-inspect-cat">Process</p>
              <h3>Order to cash</h3>
              <p className="comp-overview">From a customer’s order to the money in the bank. For a service there is no shipping, and billing starts from the order.</p>
              <ProcessTable rows={O2C_ROWS} caption="Order to cash steps" />
              <TcodeNote />
              <button type="button" className="button button-accent" onClick={onTry}>
                Run a process in the simulator
              </button>
            </>
          )}
          {selected === 'p2p' && (
            <>
              <p className="sim-inspect-cat">Process</p>
              <h3>Procure to pay</h3>
              <p className="comp-overview">From a department’s request to paying the supplier. The invoice is paid by the payment program only if nothing blocks it.</p>
              <ProcessTable rows={P2P_ROWS} caption="Procure to pay steps" />
              <TcodeNote />
              <button type="button" className="button button-accent" onClick={onTry}>
                Run a process in the simulator
              </button>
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
              <li>Give the agent’s technical user only the authorizations its tools need; SAP controls who may delete invoice blocking reasons with authorization objects.</li>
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
      Transaction codes are the classic SAP GUI ones. MRBR is named by SAP Learning, and ME21N and ME22N appear in the title of an SAP Help page. The others are long-established codes that could not be checked line by line against SAP documentation, so confirm them in your own system. In SAP Fiori the same steps have apps, such as Manage Documented Credit Decisions and Release Blocked Invoices.
    </p>
  )
}

function Simulator({ design }: { design?: SapDesign }) {
  const [process, setProcess] = useState<ProcessId>(design?.start.process ?? 'o2c')
  const [settings, setSettings] = useState<Record<ProcessId, Settings>>({ o2c: DEFAULT_O2C, p2p: DEFAULT_P2P, ...(design && { [design.start.process]: design.start.settings }) })
  const result = run(process, settings[process])
  return (
    <>
      <LoadedDesign design={design} />
      <div className="sap-sim">
        <div className="sap-sim-controls">
          <Choice<ProcessId>
            label="Process"
            value={process}
            options={[
              ['o2c', 'Order to cash'],
              ['p2p', 'Procure to pay'],
            ]}
            onChange={setProcess}
          />
          <SettingsForm process={process} settings={settings[process]} onChange={(s) => setSettings((all) => ({ ...all, [process]: s }))} />
          <button type="button" className="button button-outline" onClick={() => setSettings((all) => ({ ...all, [process]: process === 'o2c' ? DEFAULT_O2C : DEFAULT_P2P }))}>
            Reset
          </button>
          <p className="sim-note">Amounts are invented and taxes are left out. The run updates as you change a setting.</p>
        </div>
        <RunView key={process} result={result} />
      </div>
    </>
  )
}

function CaseView({ ch, solved, onSolved }: { ch: CaseChallenge; solved: boolean; onSolved: () => void }) {
  const [settings, setSettings] = useState<Settings>(ch.start)
  const [checked, setChecked] = useState<boolean[] | null>(null)
  const result = run(ch.process, settings)
  const check = () => {
    const passed = ch.checks.map((c) => c.test(result))
    setChecked(passed)
    if (passed.every(Boolean)) onSolved()
  }
  return (
    <>
      <section className="gcp-ch-brief" aria-labelledby="sap-ch-title">
        <p className="sim-inspect-cat">
          {ch.group} · {ch.level}
          {solved && ' · Solved'}
        </p>
        <h2 id="sap-ch-title">{ch.title}</h2>
        <p>{ch.brief}</p>
        <ol className="gcp-ch-checks">
          {ch.checks.map((c, i) => {
            const state = checked ? (checked[i] ? 'pass' : 'fail') : 'todo'
            return (
              <li key={c.label} className={`is-${state}`}>
                <span className="gcp-ch-mark" aria-hidden="true">
                  {state === 'pass' ? '✓' : state === 'fail' ? '✕' : '○'}
                </span>
                <span>
                  {c.label}
                  {state === 'fail' && <span className="gcp-ch-hint">Hint: {c.hint}</span>}
                </span>
              </li>
            )
          })}
        </ol>
        <SettingsForm
          process={ch.process}
          settings={settings}
          editable={ch.editable}
          onChange={(s) => {
            setSettings(s)
            setChecked(null)
          }}
        />
        <div className="gcp-ch-actions">
          <button type="button" className="button button-accent" onClick={check}>
            Check
          </button>
          <button
            type="button"
            className="button button-outline"
            onClick={() => {
              setSettings(ch.start)
              setChecked(null)
            }}
          >
            Start over
          </button>
        </div>
        <div aria-live="polite">
          {checked && (checked.every(Boolean) ? <p className="gcp-ch-result is-pass">Solved. Every check passes.</p> : <p className="gcp-ch-result is-fail">{checked.filter(Boolean).length} of {checked.length} checks pass. Read the run below to see where it stops.</p>)}
        </div>
        <p className="sim-note">
          Read more:{' '}
          {ch.learn.map((d, i) => (
            <span key={d.url}>
              {i > 0 && ', '}
              <a href={d.url} target="_blank" rel="noreferrer">
                {d.label}
              </a>
            </span>
          ))}
        </p>
      </section>
      <RunView result={result} />
    </>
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
  const [listW, setListW] = useState(() => Math.round(Math.min(320, Math.max(250, window.innerWidth * 0.12))))
  const [activeId, setActiveId] = useState(SAP_CHALLENGES[0].id)
  const [solved, setSolved] = useState<Set<string>>(new Set())
  const ch = SAP_CHALLENGES.find((c) => c.id === activeId) ?? SAP_CHALLENGES[0]
  const groups = [...new Set(SAP_CHALLENGES.map((c) => c.group))]
  const markSolved = () => setSolved((s) => new Set(s).add(ch.id))
  const view = (c: SapChallenge) =>
    c.kind === 'case' ? <CaseView key={c.id} ch={c} solved={solved.has(c.id)} onSolved={markSolved} /> : <QuestionView key={c.id} ch={c} solved={solved.has(c.id)} onSolved={markSolved} />
  return (
    <div className="gcp-challenges" style={{ ['--chl-w' as string]: `${listW}px` }}>
      <nav className="gcp-ch-list" aria-label="Challenges">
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
                      <span className="gcp-ch-title">{c.title}</span>
                      <span className="gcp-ch-meta">
                        {c.level}
                        {c.kind === 'question' && ' · Question'}
                        {solved.has(c.id) && <span className="gcp-ch-done"> · Solved</span>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )
        })}
      </nav>
      <ResizeHandle value={listW} onChange={setListW} min={230} max={480} initial={260} label="challenge list" />
      <div className="gcp-ch-main">{view(ch)}</div>
    </div>
  )
}

export function SapPage() {
  const [tab, setTab] = useState<Tab>(tabFromPath)
  const [design, setDesign] = useState<SapDesign>()
  useEffect(() => {
    const onPath = () => setTab(tabFromPath())
    return onNavigate(onPath)
  }, [])

  return (
    <article className="gcp sap" aria-labelledby="sap-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">SAP explorer</p>
          <h1 id="sap-title">Follow SAP business processes</h1>
        </div>
        <PageMeta topic="This explorer">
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

      <TabPanel id={tab} order={TABS.map((t) => t.id)}>
        {tab === 'learn' && <Learn onTry={() => navigate('/sap/simulator')} />}
        {tab === 'designs' && (
          <ProcessDesigns
            designs={SAP_DESIGNS}
            categories={SAP_DESIGN_CATEGORIES}
            sizes={SAP_SIZES}
            placeholder="credit, price, partial, block…"
            run={({ process, settings }) => {
              const r = run(process, settings)
              return {
                outcome: r.summary,
                steps: r.steps.map((x) => ({ who: x.role, what: x.title })),
                settings: [process === 'o2c' ? 'Order to cash' : 'Procure to pay', ...changedSettings(fieldsFor(process), settings, process === 'o2c' ? DEFAULT_O2C : DEFAULT_P2P)],
              }
            }}
            onSimulate={(d) => {
              setDesign(d)
              navigate('/sap/simulator')
            }}
          />
        )}
        {tab === 'simulator' && <Simulator design={design} />}
        {tab === 'challenges' && <Challenges />}
      </TabPanel>
    </article>
  )
}
