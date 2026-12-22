import { ActiveMark, StaggerItem, TabPanel } from '../motion/Motion'
import { navigate, onNavigate, pathParts } from '../lib/router'
import { useEffect, useState } from 'react'
import { PageMeta } from '../components/PageMeta'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import type { LayoutGroup } from '../layout/items'
import type { DocLink } from '../explorer/types'
import { AUTH_CHALLENGES, runCase } from './challenges'
import type { AuthCase, AuthQuestion } from './challenges'
import { ACTOR_LABEL, AUTH_DOCS, METHODS, methodById } from './methods'
import type { AuthMethod, Flow, Settings } from './methods'
import { TabIcon } from '../layout/TabIcon'
import { Choice } from '../components/Choice'
import { ResizeHandle } from '../layout/ResizeHandle'
import { Cookie, Fingerprint, IdCard, Key, KeyRound, FileKey, ShieldCheck, Ticket } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

const METHOD_ICON: Record<string, LucideIcon> = { basic: KeyRound, apikey: Key, session: Cookie, jwt: FileKey, oauth: Ticket, oidc: IdCard, mtls: ShieldCheck, passkey: Fingerprint }
const KIND_COLOR: Record<AuthMethod['kind'], string> = { Authentication: '#3b7dd8', Authorization: '#2f9e7a', Both: '#9b5fc0' }

type Tab = 'learn' | 'simulator' | 'challenges'
const TABS: { id: Tab; label: string }[] = [
  { id: 'learn', label: 'Learn' },
  { id: 'simulator', label: 'Simulator' },
  { id: 'challenges', label: 'Challenges' },
]

function tabFromPath(): Tab {
  const part = pathParts()[1]
  return TABS.some((t) => t.id === part) ? (part as Tab) : 'learn'
}

function Doc({ doc }: { doc?: DocLink }) {
  if (!doc) return null
  return (
    <a className="sim-doc" href={doc.url} target="_blank" rel="noreferrer">
      {doc.label}
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  )
}

// ---------------------------------------------------------------- sequence diagram

const COL = 150
const ROW = 46

function Sequence({ flow }: { flow: Flow }) {
  const x = (a: string) => 75 + flow.actors.indexOf(a as never) * COL
  const width = flow.actors.length * COL
  const height = 50 + flow.messages.length * ROW + 10
  return (
    <div className="auth-seq-scroll">
      <svg width={width} height={height} role="img" aria-label="Sequence of messages; the same steps are listed below">
        {flow.actors.map((a) => (
          <g key={a}>
            <rect x={x(a) - 62} y={4} width={124} height={28} rx={8} className="auth-actor" />
            <text x={x(a)} y={23} textAnchor="middle" className="auth-actor-label">
              {ACTOR_LABEL[a]}
            </text>
            <line x1={x(a)} y1={32} x2={x(a)} y2={height} className="auth-life" />
          </g>
        ))}
        {flow.messages.map((m, i) => {
          const y = 60 + i * ROW
          const x1 = x(m.from)
          const x2 = x(m.to)
          if (x1 === x2)
            return (
              <g key={i} className={`auth-msg is-${m.status}`}>
                <path d={`M${x1},${y - 6} h26 v14 h-26`} className="auth-arrow" />
                <text x={x1 + 32} y={y + 4} className="auth-msg-label">
                  {m.label}
                </text>
              </g>
            )
          const dir = x2 > x1 ? 1 : -1
          return (
            <g key={i} className={`auth-msg is-${m.status}`}>
              <line x1={x1} y1={y} x2={x2 - dir * 6} y2={y} className="auth-arrow" />
              <path d={`M${x2},${y} l${-dir * 8},-5 v10 z`} className="auth-head" />
              <text x={(x1 + x2) / 2} y={y - 7} textAnchor="middle" className="auth-msg-label">
                {m.label.length > 44 ? `${m.label.slice(0, 42)}…` : m.label}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

const OUTCOME: Record<Flow['outcome'], string> = { allowed: 'Allowed', denied: 'Refused', breached: 'Breached' }
const ICON = { ok: '✓', fail: '✕', warn: '!', attack: '☠' } as const

function FlowView({ flow }: { flow: Flow }) {
  return (
    <section className="sim-results auth-results" aria-label="Simulated exchange">
      <div className={`sim-summary${flow.outcome === 'breached' ? ' is-failed' : ''}`} aria-live="polite">
        <p className="sim-summary-title">
          {OUTCOME[flow.outcome]}. {flow.summary}
        </p>
      </div>
      {flow.warnings.length > 0 && (
        <ul className="auth-warnings">
          {flow.warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
      <Sequence flow={flow} />
      <ol className="sim-steps">
        {flow.messages.map((m, i) => (
          <StaggerItem key={i} index={i} className={`sim-step is-${m.status === 'ok' ? 'ok' : m.status === 'warn' ? 'warning' : 'failed'}`}>
            <span className="sim-step-icon" aria-hidden="true">
              {ICON[m.status]}
            </span>
            <div>
              <p className="sim-step-title">
                <strong>
                  {ACTOR_LABEL[m.from]} → {ACTOR_LABEL[m.to]}:
                </strong>{' '}
                {m.label}
                {m.status === 'attack' && <span className="sim-step-tag">attack</span>}
              </p>
              {m.detail && <p className="auth-detail"><code>{m.detail}</code></p>}
              {m.why && <p className="sim-step-why">{m.why}</p>}
              <Doc doc={m.doc} />
            </div>
          </StaggerItem>
        ))}
      </ol>
    </section>
  )
}

function Fields({ method, settings, onChange, fixed = [] }: { method: AuthMethod; settings: Settings; onChange: (s: Settings) => void; fixed?: string[] }) {
  return (
    <div className="sap-form">
      {method.fields.map((f) => (
        <Choice
          key={f.key}
          label={
            <>
              {f.label}
              {fixed.includes(f.key) && <span className="sap-fixed"> · fixed by the case</span>}
            </>
          }
          value={settings[f.key]}
          disabled={fixed.includes(f.key)}
          options={f.options as [string, string][]}
          onChange={(v) => onChange({ ...settings, [f.key]: v })}
        />
      ))}
    </div>
  )
}

// ---------------------------------------------------------------- tabs

const BASICS =
  'Authentication answers “who is this?”: a password, a passkey, a certificate or a login at an identity provider. Authorization answers “what may they do?”: scopes on a token, roles, or checks in your code. Most systems combine one of each, for example social login to sign in and OAuth scopes to call APIs.'

function Learn({ onTry }: { onTry: (id: string) => void }) {
  const groups: LayoutGroup[] = [
    {
      id: 'start',
      label: 'Start here',
      items: [
        { id: 'all', label: 'All methods', meta: `${METHODS.length}` },
        { id: 'basics', label: 'Authentication and authorization' },
        { id: 'choose', label: 'Which method when' },
      ],
    },
    { id: 'methods', label: 'Methods', items: METHODS.map((m) => ({ id: m.id, label: m.name, meta: m.kind })) },
  ]
  const [selected, setSelected] = useState('all')
  const m = METHODS.find((x) => x.id === selected)

  return (
    <div className="sap-learn">
      <h2 className="gcp-h2">
        Learn <CountChip count={METHODS.length} noun="methods" />
      </h2>
      <ItemLayout listLabel="Topics" groups={groups} selected={selected} onSelect={setSelected}>
        {selected === 'all' ? (
          <div className="lib-grid-wrap">
            <p className="comp-overview">{BASICS}</p>
            {(['Authentication', 'Authorization', 'Both'] as const).map((kind) => {
              const list = METHODS.filter((x) => x.kind === kind)
              if (list.length === 0) return null
              return (
                <section key={kind} className="lib-group" aria-label={kind}>
                  <h3 className="lib-group-title">
                    {kind === 'Both' ? 'Authentication and authorization' : kind} <span className="sim-count">{list.length}</span>
                  </h3>
                  <ul className="lib-grid">
                    {list.map((x) => {
                      const Icon = METHOD_ICON[x.id] ?? KeyRound
                      return (
                        <li key={x.id}>
                          <button type="button" className="lib-tile" style={{ ['--cat' as string]: KIND_COLOR[kind] }} onClick={() => setSelected(x.id)}>
                            <span className="lib-tile-icon" aria-hidden="true">
                              <Icon size={20} strokeWidth={1.75} />
                            </span>
                            <span className="lib-tile-text">
                              <span className="lib-tile-name">{x.name}</span>
                              <span className="lib-tile-sum">{(x.summary.match(/^.*?[.!?](\s|$)/)?.[0] ?? x.summary).trim()}</span>
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )
            })}
          </div>
        ) : (
        <article className="gcp-detail comp-detail">
          {selected === 'basics' && (
            <>
              <p className="sim-inspect-cat">Start here</p>
              <h3>Authentication and authorization</h3>
              <p className="comp-overview">{BASICS}</p>
            </>
          )}
          {selected === 'choose' && (
            <>
              <p className="sim-inspect-cat">Start here</p>
              <h3>Which method when</h3>
            <div className="gcp-table-wrap">
              <table className="gcp-table">
                <thead>
                  <tr>
                    <th scope="col">Method</th>
                    <th scope="col">Answers</th>
                    <th scope="col">Use it for</th>
                    <th scope="col">Avoid it for</th>
                  </tr>
                </thead>
                <tbody>
                  {METHODS.map((m) => (
                    <tr key={m.id}>
                      <th scope="row">{m.name}</th>
                      <td>{m.kind === 'Both' ? 'Who and what' : m.kind === 'Authentication' ? 'Who' : 'What'}</td>
                      <td>{m.useFor.join('; ')}</td>
                      <td>{m.avoidFor.join('; ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
          {m && (
            <>
              <p className="sim-inspect-cat">{m.kind}</p>
              <h3>{m.name}</h3>
              <p className="comp-overview">{m.summary}</p>
              <div className="comp-cols">
                <div>
                  <h4>Use it for</h4>
                  <ul>
                    {m.useFor.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4>Choose something else for</h4>
                  <ul>
                    {m.avoidFor.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <h4>Watch out for</h4>
              <ul>
                {m.watchFor.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
              <h4>Official documentation</h4>
              {m.docs.map((d) => (
                <Doc key={d.url} doc={d} />
              ))}
              <p>
                <button type="button" className="button button-accent" onClick={() => onTry(m.id)}>
                  Simulate it
                </button>
              </p>
            </>
          )}
        </article>
        )}
      </ItemLayout>
    </div>
  )
}

function Simulator({ methodId, setMethodId }: { methodId: string; setMethodId: (id: string) => void }) {
  const method = methodById(methodId)
  const [settings, setSettings] = useState<Record<string, Settings>>({})
  const s = settings[method.id] ?? method.defaults
  return (
    <div className="sap-sim">
      <div className="sap-sim-controls">
        <label className="sim-field">
          <span>Method</span>
          <select value={method.id} onChange={(e) => setMethodId(e.target.value)}>
            {METHODS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        <p className="sim-note">{method.summary}</p>
        <Fields method={method} settings={s} onChange={(n) => setSettings((all) => ({ ...all, [method.id]: n }))} />
        <button type="button" className="button button-outline" onClick={() => setSettings((all) => ({ ...all, [method.id]: method.defaults }))}>
          Reset
        </button>
        <p className="sim-note">The exchange updates as you change a setting. Values such as tokens are shortened.</p>
      </div>
      <FlowView flow={method.run(s)} />
    </div>
  )
}

function CaseView({ ch, onSolved }: { ch: AuthCase; onSolved: () => void }) {
  const method = methodById(ch.method)
  const [s, setS] = useState<Settings>(ch.start)
  const [checked, setChecked] = useState<boolean[] | null>(null)
  const flow = runCase(ch, s)
  return (
    <>
      <section className="gcp-ch-brief" aria-labelledby="auth-ch-title">
        <p className="sim-inspect-cat">
          {ch.group} · {ch.level} · {method.name}
        </p>
        <h2 id="auth-ch-title">{ch.title}</h2>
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
        <Fields
          method={method}
          settings={s}
          fixed={ch.fixed}
          onChange={(n) => {
            setS(n)
            setChecked(null)
          }}
        />
        <div className="gcp-ch-actions">
          <button
            type="button"
            className="button button-accent"
            onClick={() => {
              const passed = ch.checks.map((c) => c.test(flow, s))
              setChecked(passed)
              if (passed.every(Boolean)) onSolved()
            }}
          >
            Check
          </button>
          <button
            type="button"
            className="button button-outline"
            onClick={() => {
              setS(ch.start)
              setChecked(null)
            }}
          >
            Start over
          </button>
        </div>
        <div aria-live="polite">
          {checked && (checked.every(Boolean) ? <p className="gcp-ch-result is-pass">Solved. Every check passes.</p> : <p className="gcp-ch-result is-fail">{checked.filter(Boolean).length} of {checked.length} checks pass.</p>)}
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
      <FlowView flow={flow} />
    </>
  )
}

function QuestionView({ ch, onSolved }: { ch: AuthQuestion; onSolved: () => void }) {
  const [choice, setChoice] = useState<number | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const right = submitted && choice === ch.answer
  return (
    <section className="gcp-ch-brief" aria-labelledby="auth-q-title">
      <p className="sim-inspect-cat">
        {ch.group} · {ch.level} · Question
      </p>
      <h2 id="auth-q-title">{ch.title}</h2>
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
  const [activeId, setActiveId] = useState(AUTH_CHALLENGES[0].id)
  const [solved, setSolved] = useState<Set<string>>(new Set())
  const ch = AUTH_CHALLENGES.find((c) => c.id === activeId) ?? AUTH_CHALLENGES[0]
  const groups = [...new Set(AUTH_CHALLENGES.map((c) => c.group))]
  const markSolved = () => setSolved((x) => new Set(x).add(ch.id))
  return (
    <div className="gcp-challenges" style={{ ['--chl-w' as string]: `${listW}px` }}>
      <nav className="gcp-ch-list" aria-label="Challenges">
        <p className="gcp-ch-progress">
          {solved.size} of {AUTH_CHALLENGES.length} solved
        </p>
        {groups.map((group) => {
          const items = AUTH_CHALLENGES.filter((c) => c.group === group)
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
      <div className="gcp-ch-main">{ch.kind === 'case' ? <CaseView key={ch.id} ch={ch} onSolved={markSolved} /> : <QuestionView key={ch.id} ch={ch} onSolved={markSolved} />}</div>
    </div>
  )
}

export function AuthPage() {
  const [tab, setTab] = useState<Tab>(tabFromPath)
  const [methodId, setMethodId] = useState(METHODS[0].id)
  useEffect(() => {
    const onPath = () => setTab(tabFromPath())
    return onNavigate(onPath)
  }, [])
  return (
    <article className="gcp auth" aria-labelledby="auth-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Auth explorer</p>
          <h1 id="auth-title">How login and access really work</h1>
        </div>
        <PageMeta topic="This explorer">
          A teaching simulation. Each step follows the relevant RFC, OpenID or W3C specification, or an OWASP cheat sheet, and links to it. Tokens and headers are shortened, and real systems have more settings than shown here. For production, use a well-maintained library or identity provider rather than writing this yourself.
        </PageMeta>
      </header>

      <nav className="gcp-tabs" aria-label="Explorer sections">
        {TABS.map((t) => (
          <a key={t.id} aria-current={tab === t.id ? 'page' : undefined} className="gcp-tab" href={`/auth/${t.id}`}>
            <TabIcon id={t.id} />
            {t.label}
            <ActiveMark on={tab === t.id} group="auth-tabs" className="tab-mark" />
          </a>
        ))}
      </nav>
      <TabPanel id={tab} order={TABS.map((t) => t.id)}>
        {tab === 'learn' && (
          <Learn
            onTry={(id) => {
              setMethodId(id)
              navigate('/auth/simulator')
            }}
          />
        )}
        {tab === 'simulator' && <Simulator methodId={methodId} setMethodId={setMethodId} />}
        {tab === 'challenges' && <Challenges />}
      </TabPanel>
      <p className="sim-note">Sources used across this explorer: {Object.values(AUTH_DOCS).map((d) => d.label).join('; ')}.</p>
    </article>
  )
}
