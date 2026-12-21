import { useEffect, useState } from 'react'
import { clearPattern, peekPattern } from '../lib/handoff'
import { AiNotice } from '../components/AiNotice'
import { Challenges } from './Challenges'
import { Learn } from './Learn'
import { PlatformContext } from './platform'
import type { Platform, Scenario } from './platform'
import { Simulator } from './Simulator'
import { ScenarioPicker } from './ScenarioPicker'
import { scenariosFor } from './scenarios'
import type { Graph } from './types'
import { TabIcon } from '../layout/TabIcon'
import { Eraser, LayoutGrid, RotateCcw, Workflow } from 'lucide-react'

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

/** One platform's explorer: Learn, Simulator and Challenges. */
export function Explorer({ platform }: { platform: Platform }) {
  const scenarios = scenariosFor(platform)
  // A blueprint can hand over a starting design to open in the simulator.
  const [start] = useState<Scenario>(() => scenarios.find((x) => x.id === `design:${peekPattern()}`) ?? scenarios[0])
  useEffect(() => clearPattern(), [])
  const [tab, setTab] = useState<Tab>(tabFromHash)
  const [scenario, setScenario] = useState<Scenario>(start)
  const [graph, setGraph] = useState<Graph>(() => start.graph())
  const [picking, setPicking] = useState(false)

  useEffect(() => {
    const onHash = () => setTab(tabFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = (next: Tab) => {
    window.location.hash = `#/${platform.route}/${next}`
  }

  const openScenario = (s: Scenario) => {
    setScenario(s)
    setGraph(s.graph())
    setPicking(false)
    go('simulator')
  }

  const openPattern = (id: string) => {
    const s = scenarios.find((x) => x.id === `design:${id}`)
    if (s) openScenario(s)
  }


  return (
    <PlatformContext.Provider value={platform}>
    <article className="gcp" aria-labelledby="gcp-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">{platform.name} explorer</p>
          <h1 id="gcp-title">{platform.title}</h1>
        </div>
      </header>

      <AiNotice topic="This explorer" />
      <p className="gcp-disclaimer">{platform.disclaimer}</p>

      <nav className="gcp-tabs" aria-label="Explorer sections">
        {TABS.map((t) => (
          <a key={t.id} aria-current={tab === t.id ? 'page' : undefined} className="gcp-tab" href={`#/${platform.route}/${t.id}`}>
            <TabIcon id={t.id} />
            {t.label}
          </a>
        ))}
      </nav>

      {tab === 'learn' && <Learn onOpenPattern={openPattern} />}

      {tab === 'simulator' && (
        <div className="gcp-sim-wrap">
          <div className="gcp-pick-current">
            <button type="button" className="button button-accent" onClick={() => setPicking(true)}>
              <LayoutGrid aria-hidden="true" />
              Choose a scenario
            </button>
            <button type="button" className="button button-outline" onClick={() => setGraph(scenario.graph())}>
              <RotateCcw aria-hidden="true" />
              Reset
            </button>
            <button type="button" className="button button-outline" onClick={() => setGraph({ nodes: [], edges: [] })}>
              <Eraser aria-hidden="true" />
              Empty canvas
            </button>
            <a className="button button-outline" href="#/integration">
              <Workflow aria-hidden="true" />
              Cross-platform integration
            </a>
            <p>
              <strong>
                {scenario.group}: {scenario.title}.
              </strong>{' '}
              {scenario.tryThis && <>Try this: {scenario.tryThis}</>}
            </p>
          </div>
          <ScenarioPicker open={picking} onClose={() => setPicking(false)} onPick={openScenario} />
          <Simulator graph={graph} onChange={setGraph} title="Simulator" />
          <p className="gcp-wide-note">The simulator works best on a wide screen. On a phone, scroll the canvas sideways.</p>
        </div>
      )}

      {tab === 'challenges' && <Challenges />}
    </article>
    </PlatformContext.Provider>
  )
}
