import { ResizeHandle } from '../layout/ResizeHandle'
import { useId, useMemo, useState } from 'react'
import * as m from 'motion/react-m'
import { SidebarMark } from '../motion/Motion'
import { evaluate } from './evaluate'
import type { CheckResult } from './evaluate'
import { usePlatform } from './platform'
import { groupRank } from './scenarios'
import { Simulator } from './Simulator'
import type { Graph, Kind } from './types'
import { KindIcon } from './KindIcon'
import { ItemIcon } from '../layout/ItemIcon'
import { Bot, Network } from 'lucide-react'

export function Challenges() {
  const markId = useId()
  const [listW, setListW] = useState(() => Math.round(Math.min(320, Math.max(250, window.innerWidth * 0.12))))
  const p = usePlatform()
  const CHALLENGES = p.challenges
  const [activeId, setActiveId] = useState(CHALLENGES[0].id)
  const [graphs, setGraphs] = useState<Record<string, Graph>>({})
  const [results, setResults] = useState<Record<string, CheckResult>>({})
  const [solved, setSolved] = useState<Set<string>>(new Set())

  const ch = CHALLENGES.find((c) => c.id === activeId) ?? CHALLENGES[0]
  const starter = useMemo(() => ch.starter(), [ch])
  const graph = graphs[ch.id] ?? starter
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

  const groups = [...new Set(CHALLENGES.map((c) => c.group ?? ''))].sort((a, b) => groupRank(p, a) - groupRank(p, b))

  // A group about one component takes its icon; the others join several.
  const groupIcon = (group: string) => {
    const kind = (Object.keys(p.catalog) as Kind[]).find((k) => p.catalog[k].name === group)
    return kind ? <KindIcon kind={kind} size={16} /> : <ItemIcon icon={/agentic/i.test(group) ? Bot : Network} />
  }

  return (
    <div className="gcp-challenges" style={{ ['--chl-w' as string]: `${listW}px` }}>
      <m.nav layoutScroll layoutRoot className="gcp-ch-list" aria-label="Challenges">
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
                      <span className="il-item-icon">{groupIcon(group)}</span>
                      <span className="gcp-ch-title">{c.title}</span>
                      <span className="gcp-ch-meta">
                        {c.level}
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

      <div className="gcp-ch-main">
        <Simulator
          key={ch.id}
          graph={graph}
          onChange={setGraph}
          title={`Canvas for ${ch.title}`}
          challenge={{ ch, result, onCheck: check, onReset: () => setGraph(ch.starter()) }}
        />
      </div>
    </div>
  )
}
