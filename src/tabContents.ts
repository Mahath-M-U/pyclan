import type { ComponentType } from 'react'
import { lazyPage } from './lib/lazyPage'

// The same entry points serve browser navigation and each prerendered tab.
function tab<P extends object>(file: string, load: () => Promise<ComponentType<P>>) {
  return Object.assign(lazyPage(load), { file })
}

export const cloudTabs = {
  designs: tab('src/explorer/StarterDesigns.tsx', () => import('./explorer/StarterDesigns').then((m) => m.StarterDesigns)),
  reference: tab('src/explorer/ReferencePage.tsx', () => import('./explorer/ReferencePage').then((m) => m.Reference)),
  sdk: tab('src/sdk/SdkPage.tsx', () => import('./sdk/SdkPage').then((m) => m.SdkPage)),
  simulator: tab('src/explorer/Simulator.tsx', () => import('./explorer/Simulator').then((m) => m.Simulator)),
  challenges: tab('src/explorer/Challenges.tsx', () => import('./explorer/Challenges').then((m) => m.Challenges)),
}

export const integrationTabs = {
  connect: tab('src/integration/ConnectTab.tsx', () => import('./integration/ConnectTab').then((m) => m.ConnectTab)),
  designs: tab('src/integration/DesignsTab.tsx', () => import('./integration/DesignsTab').then((m) => m.DesignsTab)),
  explore: tab('src/integration/ExplorePairs.tsx', () => import('./integration/ExplorePairs').then((m) => m.ExplorePairs)),
  challenges: tab('src/integration/Stories.tsx', () => import('./integration/Stories').then((m) => m.Stories)),
  styles: tab('src/integration/StylesTab.tsx', () => import('./integration/StylesTab').then((m) => m.StylesTab)),
}

export const agenticTabs = {
  cost: tab('src/agentic/CostLab.tsx', () => import('./agentic/CostLab').then((m) => m.CostLab)),
}

type TabEntry = { file: string; preload: () => Promise<void> }

const cloud: Partial<Record<string, TabEntry>> = cloudTabs
const integration: Partial<Record<string, TabEntry>> = integrationTabs

export function tabContentForPath(path: string): TabEntry | undefined {
  const [, route, section] = path.split('/')
  if (route === 'aws' || route === 'gcp' || route === 'azure') return Object.hasOwn(cloud, section) ? cloud[section] : undefined
  if (route === 'integration') return Object.hasOwn(integration, section) ? integration[section] : section === 'agents' ? undefined : integrationTabs.connect
  if (route === 'agentic' && section === 'cost') return agenticTabs.cost
  if (route === 'sap' && section === 'sdk') return cloudTabs.sdk
}

export function preloadTabContents() {
  return Promise.all([...Object.values(cloudTabs), ...Object.values(integrationTabs), ...Object.values(agenticTabs)].map((entry) => entry.preload()))
}
