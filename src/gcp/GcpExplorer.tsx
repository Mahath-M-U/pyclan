import { useEffect, useState } from 'react'
import { AiNotice } from '../components/AiNotice'
import { GcpChallenges } from './GcpChallenges'
import { GcpLearn } from './GcpLearn'
import { Simulator } from './Simulator'
import { clonePattern, PATTERNS } from './patterns'
import type { Graph } from './types'

type Tab = 'learn' | 'simulator' | 'challenges'
const TABS: { id: Tab; label: string }[] = [
  { id: 'learn', label: 'Learn' },
  { id: 'simulator', label: 'Simulator' },
  { id: 'challenges', label: 'Challenges' },
]

function tabFromHash(): Tab {
  const part = window.location.hash.split('/')[2]
  return TABS.some((t) => t.id === part) ? (part as Tab) : 'learn'
}

export function GcpExplorer() {
  const [tab, setTab] = useState<Tab>(tabFromHash)
  const [graph, setGraph] = useState<Graph>(() => clonePattern('rag-chatbot'))
  const [patternId, setPatternId] = useState('rag-chatbot')

  useEffect(() => {
    const onHash = () => setTab(tabFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = (next: Tab) => {
    window.location.hash = `#/gcp/${next}`
  }

  const openPattern = (id: string) => {
    setPatternId(id)
    setGraph(clonePattern(id))
    go('simulator')
  }

  const pattern = PATTERNS.find((p) => p.id === patternId)

  return (
    <article className="gcp" aria-labelledby="gcp-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Google Cloud explorer</p>
          <h1 id="gcp-title">Design and run cloud systems</h1>
          <p className="page-lede">
            Learn what each Google Cloud service does, wire them into a system, grant access, and send a request
            through it to see every step, log line, delay and cost. Heavy on agentic AI: RAG, agents and tools.
          </p>
        </div>
      </header>

      <AiNotice topic="This explorer" />
      <p className="gcp-disclaimer">
        A teaching simulation, not Google Cloud itself. It follows Google’s documentation and links every step to its
        source, but times and costs are illustrative and some behaviour is simplified (each simplification is labelled).
      </p>

      <nav className="gcp-tabs" aria-label="Explorer sections">
        {TABS.map((t) => (
          <a key={t.id} aria-current={tab === t.id ? 'page' : undefined} className="gcp-tab" href={`#/gcp/${t.id}`}>
            {t.label}
          </a>
        ))}
      </nav>

      {tab === 'learn' && <GcpLearn onOpenPattern={openPattern} />}

      {tab === 'simulator' && (
        <div className="gcp-sim-wrap">
          <div className="gcp-pattern-bar">
            <label className="sim-field">
              <span>Start from a pattern</span>
              <select value={patternId} onChange={(e) => openPattern(e.target.value)}>
                {PATTERNS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                    {p.agentic ? ' (agentic)' : ''}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="button button-outline" onClick={() => setGraph(clonePattern(patternId))}>
              Reset
            </button>
            <button type="button" className="button button-outline" onClick={() => setGraph({ nodes: [], edges: [] })}>
              Empty canvas
            </button>
            {pattern && (
              <p className="gcp-pattern-try">
                <strong>Try this:</strong> {pattern.tryThis}
              </p>
            )}
          </div>
          <Simulator graph={graph} onChange={setGraph} title="Simulator" />
          <p className="gcp-wide-note">The simulator works best on a wide screen. On a phone, scroll the canvas sideways.</p>
        </div>
      )}

      {tab === 'challenges' && <GcpChallenges />}
    </article>
  )
}
