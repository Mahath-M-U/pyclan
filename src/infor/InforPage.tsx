import { ActiveMark, StaggerItem, TabPanel } from '../motion/Motion'
import { navigate, onNavigate, pathParts } from '../lib/router'
import { useEffect, useState } from 'react'
import { PageMeta } from '../components/PageMeta'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import type { LayoutGroup } from '../layout/items'
import type { DocLink } from '../explorer/types'
import { LN_CHALLENGES } from './challenges'
import type { CaseChallenge, LnChallenge, QuestionChallenge } from './challenges'
import { LN_DOCS } from './docs'
import { DEFAULT_O2C, DEFAULT_P2P, run } from './engine'
import type { O2CSettings, P2PSettings, ProcessId, ProcessResult, StepStatus } from './engine'
import { TabIcon } from '../layout/TabIcon'
import { Choice } from '../components/Choice'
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

type Settings = O2CSettings | P2PSettings
type FieldDef = { key: string; label: string; options: [string, string][] }

const O2C_FIELDS: FieldDef[] = [
  { key: 'item', label: 'Item', options: [['inventory', 'An inventory item, shipped from the warehouse'], ['noninventory', 'A noninventory item']] },
  { key: 'confirmation', label: 'Customer confirmation', options: [['notUsed', 'Not used in the order terms'], ['confirmed', 'Used, and the customer confirmed'], ['waiting', 'Used, waiting for the customer']] },
  { key: 'credit', label: 'Credit check', options: [['within', 'Within the credit limit'], ['over', 'Over the credit limit']] },
  { key: 'release', label: 'Credit hold release', options: [['none', 'Not released'], ['soft', 'Soft release'], ['firm', 'Firm release']] },
  { key: 'releasedBy', label: 'Who releases it', options: [['controller', 'Credit controller with the authority'], ['you', 'You, without the authority']] },
  { key: 'customerPaid', label: 'Customer’s overdue invoices', options: [['false', 'Still unpaid'], ['true', 'Paid, now within the limit']] },
  { key: 'invoicing', label: 'Release to Invoicing', options: [['released', 'Released'], ['notReleased', 'Not released yet']] },
  { key: 'processDelivered', label: 'Process delivered orders', options: [['true', 'Run'], ['false', 'Not run yet']] },
]

const P2P_FIELDS: FieldDef[] = [
  { key: 'receipt', label: 'Received before the invoice', options: [['full', 'All 10 units'], ['partial', '8 of 10 units'], ['none', 'Nothing yet']] },
  { key: 'invoicePrice', label: 'Invoice price', options: [['same', 'Same as the order'], ['within', 'Higher, within tolerance'], ['over', 'Higher, above tolerance']] },
  { key: 'priceApproved', label: 'Price difference', options: [['false', 'Not approved'], ['true', 'Approved by an authorized employee']] },
  { key: 'paymentApproval', label: 'Payment approval in ACP Parameters', options: [['notRequired', 'Not required'], ['required', 'Required']] },
  { key: 'authorized', label: 'Authorized for payment', options: [['false', 'No'], ['true', 'Yes']] },
  { key: 'selected', label: 'Selected for payment', options: [['true', 'Yes'], ['false', 'Not yet']] },
  { key: 'processDelivered', label: 'Process delivered purchase orders', options: [['true', 'Run'], ['false', 'Not run yet']] },
]

const fieldsFor = (p: ProcessId) => (p === 'o2c' ? O2C_FIELDS : P2P_FIELDS)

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

function DocLinkView({ doc }: { doc?: DocLink }) {
  if (!doc) return null
  return (
    <a className="sim-doc" href={doc.url} target="_blank" rel="noreferrer">
      {doc.label}
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  )
}

type Panel = 'steps' | 'finance'
const PANELS: { id: Panel; label: string }[] = [
  { id: 'steps', label: 'Steps' },
  { id: 'finance', label: 'What reaches Financials' },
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
            <ActiveMark on={panel === t.id} group="infor-run" className="tab-mark" />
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
                  {s.session && <span className="sim-step-tag">{s.session}</span>}
                </p>
                <p className="sim-step-why">{s.why}</p>
                {s.simplified && <p className="sim-step-simplified">Simplified: {s.simplified}</p>}
                <DocLinkView doc={s.doc} />
              </div>
            </StaggerItem>
          ))}
        </ol>
      )}
      {panel === 'finance' &&
        (result.integrations.length === 0 ? (
          <p className="sim-note">Nothing has reached Financials yet. Orders and approvals post nothing.</p>
        ) : (
          <ul className="sap-flow">
            {result.integrations.map((x) => (
              <li key={x.step}>
                <strong>{x.step}</strong>
                <span className="sap-note">{x.what}</span>
              </li>
            ))}
          </ul>
        ))}
      </TabPanel>
    </section>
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
              <td>{r[2] ? <code>{r[2]}</code> : '–'}</td>
              <td>{r[3]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const SALES_ROWS = [
  ['Create the order', 'Sales', 'tdsls4100m900', 'Also from contracts, quotations or EDI'],
  ['Approve', 'Sales', 'tdsls4211m000', 'Mandatory'],
  ['Print acknowledgement', 'Sales', 'tdsls4401m000', 'Optional'],
  ['Release to Warehousing', 'Sales', 'tdsls4246m000', 'Creates a warehousing order; never for direct deliveries'],
  ['Ship', 'Warehouse', '', 'Confirmed shipments are reported back to Sales'],
  ['Release to Invoicing', 'Sales', 'tdsls4247m000', 'Lines become Confirmed in Invoicing'],
  ['Compose, print and post invoices', 'Invoicing', 'cisli2200m000', 'Lines become Invoiced in Sales'],
  ['Process delivered orders', 'Sales', 'tdsls4223m000', 'Moves orders to history'],
]

const PURCHASE_ROWS = [
  ['Create the order', 'Buyer', 'tdpur4100m900', 'Manual, copied or automatic'],
  ['Approve', 'Buyer', '', 'Mandatory'],
  ['Print', 'Buyer', 'tdpur4401m000', 'Mandatory only if sent by mail or EDI'],
  ['Release to Warehousing', 'Buyer', 'tdpur4246m000', 'The warehouse knows what to expect'],
  ['Receive', 'Warehouse', 'tdpur4106m000', 'Inbound and inspection in Warehousing'],
  ['Register the invoice', 'Accounts payable', 'tfacp2600m000', ''],
  ['Match and approve', 'Accounts payable', 'tfacp2280m000, tfacp2107m000', 'Approved invoices create General Ledger entries'],
  ['Authorize for payment', 'Authorized user', 'tfacp1142m000', 'Only if ACP Parameters require it'],
  ['Select for payment', 'Cash management', 'tfcmg1220m000', ''],
  ['Process delivered orders', 'Buyer', 'tdpur4223m000', 'Required for every purchase order'],
]

interface Topic {
  id: string
  group: string
  title: string
  body: string[]
  doc?: DocLink[]
  table?: { rows: string[][]; caption: string }
  note?: string
}

const TOPICS: Topic[] = [
  {
    id: 'what',
    group: 'Start here',
    title: 'What Infor LN is',
    body: [
      'Infor LN is an ERP system (enterprise resource planning: one system for sales, purchasing, warehouses, production and finance) aimed at manufacturers; Infor offers it for industries such as aerospace and defense, automotive and industrial manufacturing.',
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
      'An authorized user releases it in Blocked Sales Order (Lines) (tdsls4520m000). Whether a user may release credit holds is set in their Sales User Profile. A soft release blocks the order again at the next phase if the credit criteria still apply; a firm release does not block again for the same credit reason.',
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
      'If a difference exceeds tolerance, an authorized employee must approve the price difference before the invoice can be approved. Approval gives the invoice the status Approved and creates General Ledger entries. If the company requires payment approval, only payment-approved invoices can be selected for payment.',
    ],
    doc: [LN_DOCS.matchApprove],
  },
  { id: 'sales', group: 'Processes', title: 'Sales order procedure', body: ['From order entry to invoice and history.'], doc: [LN_DOCS.salesProcedure], table: { rows: SALES_ROWS, caption: 'Sales order procedure' } },
  { id: 'purchase', group: 'Processes', title: 'Purchase order procedure', body: ['From order to payment and processing.'], doc: [LN_DOCS.purchaseProcedure, LN_DOCS.matchApprove], table: { rows: PURCHASE_ROWS, caption: 'Purchase order procedure' } },
  {
    id: 'agents',
    group: 'AI and agents',
    title: 'If you build agents on LN processes',
    body: [
      'Start with agents that read and explain: why a sales order is on hold, which purchase invoices cannot be matched and why, which orders are delivered but not released to Invoicing.',
      'Let agents propose, and leave releases, price-difference approvals and payment authorization to authorized people, as LN’s own user profiles already do.',
      'Give the agent’s technical user only the sessions its tools need, and test on practice data. Never paste real company, customer or supplier data into an outside AI tool without approval.',
    ],
    note: 'pyclan’s suggestions, not Infor guidance.',
  },
]

function Learn({ onTry }: { onTry: () => void }) {
  const groups: LayoutGroup[] = [
    ...moduleGroups(INFOR_MODULES, 'All LN packages and Infor OS'),
    ...[...new Set(TOPICS.map((t) => t.group))].map((g) => ({ id: g, label: g, items: TOPICS.filter((t) => t.group === g).map((t) => ({ id: t.id, label: t.title })) })),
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
          <ModuleGrid mods={INFOR_MODULES} colors={INFOR_MODULE_COLORS} onOpen={setSelected} />
        ) : mod ? (
          <ModuleDetail mod={mod} colors={INFOR_MODULE_COLORS} />
        ) : (
        <article className="gcp-detail comp-detail">
          <p className="sim-inspect-cat">{t.group}</p>
          <h3>{t.title}</h3>
          {t.body.map((b) => (
            <p key={b} className="comp-overview">
              {b}
            </p>
          ))}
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
          {t.table && (
            <button type="button" className="button button-accent" onClick={onTry}>
              Run it in the simulator
            </button>
          )}
        </article>
        )}
      </ItemLayout>
    </div>
  )
}

function Simulator({ design }: { design?: LnDesign }) {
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
              ['o2c', 'Sales order'],
              ['p2p', 'Purchase order'],
            ]}
            onChange={setProcess}
          />
          <SettingsForm process={process} settings={settings[process]} onChange={(s) => setSettings((all) => ({ ...all, [process]: s }))} />
          <button type="button" className="button button-outline" onClick={() => setSettings((all) => ({ ...all, [process]: process === 'o2c' ? DEFAULT_O2C : DEFAULT_P2P }))}>
            Reset
          </button>
          <p className="sim-note">The run updates as you change a setting. Some settings only matter in some cases, such as who releases a credit hold.</p>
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
      <section className="gcp-ch-brief" aria-labelledby="ln-ch-title">
        <p className="sim-inspect-cat">
          {ch.group} · {ch.level}
          {solved && ' · Solved'}
        </p>
        <h2 id="ln-ch-title">{ch.title}</h2>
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
    items: LN_CHALLENGES.filter((c) => c.group === g).map((c) => ({ id: c.id, label: c.title, meta: `${c.level}${c.kind === 'question' ? ' · Question' : ''}${solved.has(c.id) ? ' · Solved' : ''}` })),
  }))
  const markSolved = () => setSolved((s) => new Set(s).add(ch.id))
  const view = (c: LnChallenge) =>
    c.kind === 'case' ? <CaseView key={c.id} ch={c} solved={solved.has(c.id)} onSolved={markSolved} /> : <QuestionView key={c.id} ch={c} solved={solved.has(c.id)} onSolved={markSolved} />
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
  const [design, setDesign] = useState<LnDesign>()
  useEffect(() => {
    const onPath = () => setTab(tabFromPath())
    return onNavigate(onPath)
  }, [])

  return (
    <article className="gcp sap" aria-labelledby="ln-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Infor LN explorer</p>
          <h1 id="ln-title">Follow Infor LN order procedures</h1>
        </div>
        <PageMeta topic="This explorer">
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

      <TabPanel id={tab} order={TABS.map((t) => t.id)}>
        {tab === 'learn' && <Learn onTry={() => navigate('/infor/simulator')} />}
        {tab === 'designs' && (
          <ProcessDesigns
            designs={LN_DESIGNS}
            categories={LN_DESIGN_CATEGORIES}
            sizes={LN_SIZES}
            placeholder="credit, invoice, tolerance, history…"
            run={({ process, settings }) => {
              const r = run(process, settings)
              return {
                outcome: r.summary,
                steps: r.steps.map((x) => ({ who: x.role, what: x.title })),
                settings: [process === 'o2c' ? 'Sales order' : 'Purchase order', ...changedSettings(fieldsFor(process), settings, process === 'o2c' ? DEFAULT_O2C : DEFAULT_P2P)],
              }
            }}
            onSimulate={(d) => {
              setDesign(d)
              navigate('/infor/simulator')
            }}
          />
        )}
        {tab === 'simulator' && <Simulator design={design} />}
        {tab === 'challenges' && <Challenges />}
      </TabPanel>
    </article>
  )
}
