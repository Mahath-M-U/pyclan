import { ResizeHandle } from '../layout/ResizeHandle'
import { useState } from 'react'
import { runSimulation } from './engine'
import type { RunResult } from './engine'
import { usePlatform } from './platform'
import type { Challenge, CheckContext, Platform } from './platform'
import { groupRank } from './scenarios'
import { Simulator } from './Simulator'
import type { Graph } from './types'

interface CheckResult {
  passed: boolean[]
  error?: string
}

function evaluate(p: Platform, ch: Challenge, graph: Graph): CheckResult {
  const runs: Record<string, RunResult> = {}
  for (const r of ch.runs) {
    const kind = r.start ?? 'client'
    const start = graph.nodes.find((n) => n.kind === kind)
    if (!start) {
      return {
        passed: ch.checks.map(() => false),
        error: kind === 'client' ? 'Add a Users component so the check can send a request.' : `Add a ${p.catalog.storage.name} bucket so the check can upload a file.`,
      }
    }
    runs[r.key] = runSimulation(p, graph, {
      startId: start.id,
      runAs: r.runAs,
      userContinent: r.userContinent,
      zoneOutage: r.zoneOutage,
      question: 'How long do I have to return an item?',
    })
  }
  const ctx: CheckContext = { graph, runs }
  return {
    passed: ch.checks.map((c) => {
      try {
        return c.test(ctx)
      } catch {
        return false
      }
    }),
  }
}

export function Challenges() {
  const [listW, setListW] = useState(() => Math.round(Math.min(320, Math.max(250, window.innerWidth * 0.12))))
  const p = usePlatform()
  const CHALLENGES = p.challenges
  const [activeId, setActiveId] = useState(CHALLENGES[0].id)
  const [graphs, setGraphs] = useState<Record<string, Graph>>({})
  const [results, setResults] = useState<Record<string, CheckResult>>({})
  const [solved, setSolved] = useState<Set<string>>(new Set())

  const ch = CHALLENGES.find((c) => c.id === activeId) ?? CHALLENGES[0]
  const graph = graphs[ch.id] ?? ch.starter()
  const result = results[ch.id]

  const setGraph = (g: Graph) => {
    setGraphs((all) => ({ ...all, [ch.id]: g }))
    setResults((all) => {
      const next = { ...all }
      delete next[ch.id]
      return next
    })
  }

  const check = () => {
    const res = evaluate(p, ch, graph)
    setResults((all) => ({ ...all, [ch.id]: res }))
    if (!res.error && res.passed.every(Boolean)) setSolved((s) => new Set(s).add(ch.id))
  }

  const reset = () => {
    setGraphs((all) => {
      const next = { ...all }
      delete next[ch.id]
      return next
    })
    setResults((all) => {
      const next = { ...all }
      delete next[ch.id]
      return next
    })
  }

  const groups = [...new Set(CHALLENGES.map((c) => c.group ?? ''))].sort((a, b) => groupRank(p, a) - groupRank(p, b))

  return (
    <div className="gcp-challenges" style={{ ['--chl-w' as string]: `${listW}px` }}>
      <nav className="gcp-ch-list" aria-label="Challenges">
        <p className="gcp-ch-progress">
          {solved.size} of {CHALLENGES.length} solved
        </p>
        {groups.map((group) => {
          const items = CHALLENGES.filter((c) => c.group === group)
          const done = items.filter((c) => solved.has(c.id)).length
          return (
            <details key={group} className="gcp-ch-group" open={items.some((c) => c.id === ch.id)}>
              <summary>
                <span>{group}</span>
                <span className="sim-count">
                  {done}/{items.length}
                </span>
              </summary>
              <ul>
                {items.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      className="gcp-ch-item"
                      aria-pressed={c.id === ch.id}
                      onClick={() => setActiveId(c.id)}
                    >
                      <span className="gcp-ch-title">{c.title}</span>
                      <span className="gcp-ch-meta">
                        {c.level}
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

      <div className="gcp-ch-main">
        <section className="gcp-ch-brief" aria-labelledby="gcp-ch-title">
          <div className="gcp-ch-text">
            <p className="sim-inspect-cat">
              {ch.group} · {ch.level}
            </p>
            <h2 id="gcp-ch-title">{ch.title}</h2>
            <p>{ch.brief}</p>
            {ch.runs.length > 0 && (
              <p className="sim-note">
                The check runs: {ch.runs.map((r) => r.label + (r.zoneOutage ? ` (${r.zoneOutage} down)` : '')).join('; ')}.
              </p>
            )}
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
          </div>

          <div className="gcp-ch-side">
            <ol className="gcp-ch-checks">
              {ch.checks.map((c, i) => {
                const state = result ? (result.passed[i] ? 'pass' : 'fail') : 'todo'
                return (
                  <li key={c.label} className={`is-${state}`}>
                    <span className="gcp-ch-mark" aria-hidden="true">
                      {state === 'pass' ? '✓' : state === 'fail' ? '✕' : '○'}
                    </span>
                    <span>
                      {c.label}
                      <span className="visually-hidden">{state === 'pass' ? ': passed' : state === 'fail' ? ': not yet' : ''}</span>
                      {state === 'fail' && <span className="gcp-ch-hint">Hint: {c.hint}</span>}
                    </span>
                  </li>
                )
              })}
            </ol>
            <div className="gcp-ch-actions">
              <button type="button" className="button button-accent" onClick={check}>
                Check my design
              </button>
              <button type="button" className="button button-outline" onClick={reset}>
                Start over
              </button>
            </div>
            <div aria-live="polite">
              {result?.error && <p className="gcp-ch-result is-fail">{result.error}</p>}
              {result && !result.error && result.passed.every(Boolean) && <p className="gcp-ch-result is-pass">Solved. Every check passes.</p>}
              {result && !result.error && !result.passed.every(Boolean) && (
                <p className="gcp-ch-result is-fail">
                  {result.passed.filter(Boolean).length} of {result.passed.length} checks pass. Run the design below to see where it stops.
                </p>
              )}
            </div>
          </div>
        </section>

        <Simulator key={ch.id} graph={graph} onChange={setGraph} title={`Canvas for ${ch.title}`} />
      </div>
    </div>
  )
}
