import { useEffect, useState } from 'react'
import { AiNotice } from '../components/AiNotice'
import { Challenges } from './Challenges'
import { Learn } from './Learn'
import { PlatformContext } from './platform'
import type { Platform, Scenario } from './platform'
import { Simulator } from './Simulator'
import { ScenarioPicker } from './ScenarioPicker'
import { scenariosFor } from './scenarios'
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

/** One platform's explorer: Learn, Simulator and Challenges. */
export function Explorer({ platform }: { platform: Platform }) {
  const scenarios = scenariosFor(platform)
  const [tab, setTab] = useState<Tab>(tabFromHash)
  const [scenario, setScenario] = useState<Scenario>(scenarios[0])
  const [graph, setGraph] = useState<Graph>(() => scenarios[0].graph())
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
          <p className="page-lede">{platform.lede}</p>
        </div>
      </header>

      <AiNotice topic="This explorer" />
      <p className="gcp-disclaimer">{platform.disclaimer}</p>

      <nav className="gcp-tabs" aria-label="Explorer sections">
        {TABS.map((t) => (
          <a key={t.id} aria-current={tab === t.id ? 'page' : undefined} className="gcp-tab" href={`#/${platform.route}/${t.id}`}>
            {t.label}
          </a>
        ))}
      </nav>

      {tab === 'learn' && <Learn onOpenPattern={openPattern} />}

      {tab === 'simulator' && (
        <div className="gcp-sim-wrap">
          <div className="gcp-pick-current">
            <button type="button" className="button button-accent" onClick={() => setPicking(true)}>
              Choose a scenario
            </button>
            <button type="button" className="button button-outline" onClick={() => setGraph(scenario.graph())}>
              Reset
            </button>
            <button type="button" className="button button-outline" onClick={() => setGraph({ nodes: [], edges: [] })}>
              Empty canvas
            </button>
            <button type="button" className="button button-outline integration-soon" title="Coming soon: connect services from Google Cloud, AWS and Azure in one design" aria-disabled="true" aria-describedby="integration-soon-note" onClick={(e) => e.preventDefault()}>
              Cross-platform integration <span className="sidenav-badge">Coming soon</span>
            </button>
            <p>
              <strong>
                {scenario.group}: {scenario.title}.
              </strong>{' '}
              {scenario.tryThis && <>Try this: {scenario.tryThis}</>}
            </p>
          </div>
          <p id="integration-soon-note" className="visually-hidden">
            Coming soon: connect services from Google Cloud, AWS and Azure in one design and simulate calls between them.
          </p>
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
