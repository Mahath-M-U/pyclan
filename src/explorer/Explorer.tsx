import { ActiveMark, TabPanel } from '../motion/Motion'
import { navigate, onNavigate, pathParts } from '../lib/router'
import { useEffect, useState } from 'react'
import { clearPattern, peekPattern } from '../lib/handoff'
import { PageMeta } from '../components/PageMeta'
import { Learn } from './Learn'
import { PlatformContext } from './platform'
import type { Platform, Scenario } from './platform'
import { ScenarioPicker } from './ScenarioPicker'
import { designScenario, scenariosFor } from './scenarios'
import type { Graph } from './types'
import { TabIcon } from '../layout/TabIcon'
import { SDK_BY_PLATFORM } from '../sdk'
import { cloudTabs } from '../tabContents'
import { Eraser, LayoutGrid, RotateCcw, Workflow } from 'lucide-react'

type Tab = 'learn' | 'designs' | 'reference' | 'sdk' | 'simulator' | 'challenges'
const { challenges: Challenges, designs: StarterDesigns, reference: Reference, sdk: SdkPage, simulator: Simulator } = cloudTabs
const TABS: { id: Tab; label: string }[] = [
  { id: 'learn', label: 'Learn' },
  { id: 'designs', label: 'Starter designs' },
  { id: 'reference', label: 'Reference' },
  { id: 'sdk', label: 'Python SDK' },
  { id: 'simulator', label: 'Simulator' },
  { id: 'challenges', label: 'Challenges' },
]

function tabFromPath(): Tab {
  const part = pathParts()[1]
  return TABS.some((t) => t.id === part) ? (part as Tab) : 'learn'
}

/** One platform's explorer: Learn, Simulator and Challenges. */
export function Explorer({ platform }: { platform: Platform }) {
  const findDesign = (id: string | null) => {
    const pt = platform.patterns.find((x) => x.id === id)
    return pt && designScenario(pt)
  }
  // A blueprint can hand over a starting design to open in the simulator.
  const [start] = useState<Scenario>(() => findDesign(peekPattern()) ?? findDesign('rag-chatbot') ?? scenariosFor(platform)[0])
  useEffect(() => clearPattern(), [])
  const [tab, setTab] = useState<Tab>(tabFromPath)
  const [scenario, setScenario] = useState<Scenario>(start)
  const [graph, setGraph] = useState<Graph>(() => start.graph())
  const [picking, setPicking] = useState(false)

  useEffect(() => {
    const onPath = () => setTab(tabFromPath())
    return onNavigate(onPath)
  }, [])

  const go = (next: Tab) => {
    navigate(`/${platform.route}/${next}`)
  }

  const openScenario = (s: Scenario) => {
    setScenario(s)
    setGraph(s.graph())
    setPicking(false)
    go('simulator')
  }

  const openPattern = (id: string) => {
    const s = findDesign(id)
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
        <PageMeta topic="This explorer">
          {platform.disclaimer}
        </PageMeta>
      </header>


      <nav className="gcp-tabs" aria-label="Explorer sections">
        {TABS.filter((t) => t.id !== 'sdk' || SDK_BY_PLATFORM[platform.route]).map((t) => (
          <a key={t.id} aria-current={tab === t.id ? 'page' : undefined} className="gcp-tab" href={`/${platform.route}/${t.id}`}>
            <TabIcon id={t.id} />
            {t.label}
            <ActiveMark on={tab === t.id} group={`${platform.route}-tabs`} className="tab-mark" />
          </a>
        ))}
      </nav>

      <TabPanel id={tab} skeleton={tab === 'simulator' ? 'canvas' : 'library'}>
        {tab === 'learn' && <Learn />}
        {tab === 'designs' && <StarterDesigns onOpenPattern={openPattern} />}
        {tab === 'reference' && <Reference />}
        {tab === 'sdk' && SDK_BY_PLATFORM[platform.route] && (
          <SdkPage
            host={{
              base: `/${platform.route}/sdk`,
              name: platform.name,
              sdk: SDK_BY_PLATFORM[platform.route],
              describe: (kind) => {
                const info = platform.catalog[kind as keyof typeof platform.catalog]
                return info && { name: info.name, group: info.category }
              },
              groupOrder: platform.categoryOrder,
              icon: true,
            }}
          />
        )}
  
        {tab === 'simulator' && (
          <div className="gcp-sim-wrap">
            <ScenarioPicker open={picking} onClose={() => setPicking(false)} onPick={openScenario} />
            <Simulator
              graph={graph}
              onChange={setGraph}
              title="Simulator"
              canFix
              scenarioControls={
                <>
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
                  <a className="button button-outline" href="/integration">
                    <Workflow aria-hidden="true" />
                    Cross-platform integration
                  </a>
                  <p>
                    <strong>{scenario.group}: {scenario.title}.</strong>{' '}
                    {scenario.tryThis && <>Try this: {scenario.tryThis}</>}
                  </p>
                </>
              }
            />
            <p className="gcp-wide-note">The simulator works best on a wide screen. On a phone, scroll the canvas sideways.</p>
          </div>
        )}
  
        {tab === 'challenges' && <Challenges />}
      </TabPanel>
    </article>
    </PlatformContext.Provider>
  )
}
