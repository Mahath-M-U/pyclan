/** The words and helpers that titles and descriptions share. It imports no content, so the first load stays small. */
export interface PageSeo {
  title: string
  description: string
}

const BRAND = 'PyClan'
export const DESCRIPTION_LIMIT = 160

export const withBrand = (title: string) => `${title} · ${BRAND}`

/** Cuts at the end of a sentence when one fits, else at a word. */
export function clip(text: string, limit = DESCRIPTION_LIMIT): string {
  if (text.length <= limit) return text
  const start = text.slice(0, limit)
  const sentence = start.lastIndexOf('. ')
  if (sentence > limit * 0.5) return start.slice(0, sentence + 1)
  return `${text.slice(0, text.lastIndexOf(' ', limit - 1)).replace(/[,;:.]$/, '')}…`
}

/** The other tabs of a page, by "route/tab". */
export const TABS: Record<string, PageSeo> = {
  ...Object.fromEntries(
    ([['gcp', 'Google Cloud'], ['aws', 'AWS'], ['azure', 'Azure']] as const).flatMap(([id, name]): [string, PageSeo][] => [
      [`${id}/designs`, { title: `${name} architecture examples to simulate`, description: `Starter ${name} designs for common systems. Open one in the simulator, change it and see its traffic and cost.` }],
      [`${id}/reference`, { title: `${name} services and tiers compared`, description: `Compare ${name} services, then their tiers, editions, pricing models and deployment options, with links to the official documentation.` }],
      [`${id}/sdk`, { title: `${name} with Python: SDK guides and examples`, description: `Use ${name} from Python: set-up, sign-in and step-by-step SDK examples for each service, with links to the official documentation.` }],
      [`${id}/simulator`, { title: `${name} architecture simulator, free`, description: `Design an ${name === 'Google Cloud' ? 'architecture on Google Cloud' : `${name} architecture`} in your browser, send requests through it and see traffic, failures and cost. Free, no account.` }],
      [`${id}/challenges`, { title: `${name} practice challenges`, description: `Hands-on ${name} challenges: build and repair designs in a simulator, with feedback on what to fix.` }],
    ]),
  ),
  'sap/designs': { title: 'SAP integration designs to explore', description: 'Starter designs for SAP S/4HANA with cloud and AI services, stage by stage.' },
  'sap/sdk': { title: 'SAP with Python: SDK guides and examples', description: 'Use SAP systems from Python: step-by-step examples with set-up, sign-in and links to the official documentation.' },
  'sap/simulator': { title: 'SAP process simulator: sell, buy, make, close', description: 'Run SAP S/4HANA processes in your browser: order to cash, procure to pay, plan to produce and record to report, with edge cases.' },
  'sap/challenges': { title: 'SAP practice challenges', description: 'Practise SAP S/4HANA: work through real business process problems and get feedback on each answer.' },
  'infor/designs': { title: 'Infor LN integration designs to explore', description: 'Starter designs for Infor LN with cloud and AI services, stage by stage.' },
  'infor/simulator': { title: 'Infor LN process simulator', description: 'Run Infor LN processes in your browser: order to cash, procure to pay, plan to produce and record to report, with edge cases.' },
  'infor/challenges': { title: 'Infor LN practice challenges', description: 'Practise Infor LN: work through real business process problems and get feedback on each answer.' },
  'auth/simulator': { title: 'OAuth and login flow simulator', description: 'Step through OAuth 2.0, OpenID Connect, session and token flows in your browser, and see what each message carries.' },
  'auth/challenges': { title: 'OAuth and login security challenges', description: 'Practise sign-in and authorisation: read a security problem and choose the setting that fixes it.' },
  'agentic/scenarios': { title: 'Agentic AI use cases for enterprises', description: 'Agentic AI use cases for finance, IT, manufacturing and AI data centres, each with its flow and method.' },
  'agentic/chooser': { title: 'Prompt, RAG, agent or fine-tuning? AI chooser', description: 'Answer a few questions about your task and see which AI method fits, from a single prompt to a team of agents.' },
  'compare/cost': { title: 'Cloud cost comparison: AWS, Azure, Google Cloud', description: 'Compare what the same job costs per month on AWS, Azure and Google Cloud. Every price shows its region, its source and the date it was read.' },
  'compare/within': { title: 'Compare services within one cloud', description: 'Put up to three services of AWS, Azure or Google Cloud side by side: what each is best for, its limits and how it is billed.' },
  'integration/explore': { title: 'Integration map: SAP, Infor and the clouds', description: 'See how Google Cloud, AWS, Azure, SAP, Infor and SaaS products connect to each other, and which routes the vendors document.' },
  'integration/designs': { title: 'Integration starter designs to simulate', description: 'Worked connections between cloud, SAP, Infor and SaaS services, with every layer filled in. Open one, change it and run it.' },
  'integration/styles': { title: 'Integration styles: API, events, batch and more', description: 'The main ways to connect two systems, with when to use each, what it costs you and how it goes wrong.' },
  'integration/agents': { title: 'How to connect AI agents to ERP systems', description: 'Patterns that let an AI agent read from and write to SAP or Infor safely, with the controls each needs and how it goes wrong.' },
  'integration/challenges': { title: 'Integration faults to find and fix', description: 'Practise integration: read what broke between two systems, find the layer at fault and choose the change that fixes it.' },
  'agentic/cost': { title: 'LLM and AI agent cost calculator', description: 'Estimate what an AI agent or language model app costs to run, and see which changes make it cheaper.' },
}

/** The heading of a tab with an address of its own. The first tab of a page has none: it is the page. */
export const tabTitle = (route: string, tab?: string): string | undefined => TABS[`${route}/${tab}`]?.title
