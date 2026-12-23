/**
 * Which lessons belong to which module of the learning path. The first ones
 * count towards PyXP. The rest are listed under "More lessons": their progress
 * is kept too, but a score of 100 does not ask for all of them.
 */
import index from 'virtual:lessons'
import type { Area, LessonEntry, LessonId } from '../lesson/types'
import { MODULES } from './modules'
import type { PathModule, Topic } from './modules'

const CLOUDS: Area[] = ['gcp', 'aws', 'azure']
const on = (areas: Area[], ids: string) => ids.split(' ').flatMap((id) => areas.map((a): LessonId => `${a}/${id}`))

/** The lessons of each module, in the order to take them. */
const COUNTED: Record<string, LessonId[]> = {
  'py-first-program': on(['python'], 'hello-python variables-and-types'),
  'py-decisions-loops': on(['python'], 'making-decisions loops'),
  'py-data': on(['python'], 'lists dictionaries comprehensions'),
  'py-functions-errors': on(['python'], 'your-first-functions handling-errors'),
  'py-classes-project': on(['python'], 'classes decorators expense-tracker'),
  'git-first-commit': on(['git'], 'readme-typo'),
  'git-branches-prs': on(['git'], 'review-feedback'),
  'git-main-moved': on(['git'], 'main-moved'),
  'git-conflicts': on(['git'], 'conflict'),
  'git-undo': on(['git'], 'revert hotfix'),
  'cloud-basics': on(CLOUDS, 'gce lb'),
  'cloud-iam': on(CLOUDS, 'iam secret'),
  'cloud-choose': on(CLOUDS, 'run storage sql'),
  'cloud-design': on(CLOUDS, 'pubsub tasks'),
  'cloud-sdk': on(CLOUDS, 'functions'),
  'ai-models': on(['agentic'], 'big-picture next-token context-and-tokens'),
  'ai-agents': on(['agentic'], 'what-is-an-agent tool-calling agent-loop'),
  'ai-rag': on(['agentic'], 'embeddings rag'),
  'ai-patterns': on(['agentic'], 'prompt-chaining routing'),
  'ai-safe': on(['agentic'], 'guardrails evaluation security-risks'),
  'erp-basics': [...on(['sap'], 'fi sd mm'), ...on(['infor'], 'financials sales procurement')],
  'erp-documents': on(['sap', 'infor'], 'o2c p2p'),
  'erp-three-way': on(['sap', 'infor'], 's2p'),
  'erp-compare': on(['sap', 'infor'], 'r2r'),
  'erp-integrate': [...on(['sap'], 'btp is'), ...on(['infor'], 'ion api')],
}

/** Where the other lessons go, by the group they have in their own part of the site. */
const MORE: Record<string, { areas: Area[]; groups: string[] }> = {
  'py-data': { areas: ['python'], groups: ['Data structures'] },
  'py-functions-errors': { areas: ['python'], groups: ['Functions', 'Files & errors'] },
  'py-classes-project': { areas: ['python'], groups: ['Basics', 'Classes & objects', 'Projects'] },
  'git-first-commit': { areas: ['git'], groups: ['Everyday flow'] },
  'git-branches-prs': { areas: ['git'], groups: ['Work with a team'] },
  'git-undo': { areas: ['git'], groups: ['Undo and fix', 'History and releases'] },
  'cloud-basics': { areas: CLOUDS, groups: ['Networking'] },
  'cloud-iam': { areas: CLOUDS, groups: ['Security'] },
  'cloud-choose': { areas: CLOUDS, groups: ['Compute', 'Storage and databases', 'Data and analytics'] },
  'cloud-design': { areas: CLOUDS, groups: ['Integration'] },
  'cloud-sdk': { areas: CLOUDS, groups: ['Agentic AI'] },
  'ai-models': { areas: ['agentic'], groups: ['1. Which AI is which', '2. How models work', '3. Talking to models'] },
  'ai-agents': { areas: ['agentic'], groups: ['5. One agent', '8. Connecting agents'] },
  'ai-rag': { areas: ['agentic'], groups: ['4. Giving models knowledge'] },
  'ai-patterns': { areas: ['agentic'], groups: ['6. Workflow patterns', '7. Agent teams and swarms'] },
  'ai-safe': { areas: ['agentic'], groups: ['9. Cheaper, faster, better', '10. Running it in a company'] },
  'erp-basics': { areas: ['sap', 'infor'], groups: ['Finance', 'Sales and service', 'Order management', 'People and travel'] },
  'erp-documents': { areas: ['sap', 'infor'], groups: ['Processes', 'Supply chain and manufacturing', 'Supply chain', 'Manufacturing and projects'] },
  'erp-three-way': { areas: ['sap', 'infor'], groups: ['Procurement and spend'] },
  'erp-integrate': { areas: ['sap', 'infor'], groups: ['Data and analytics', 'Platform and development', 'Process and AI', 'Infor OS platform'] },
}

const byId = new Map(index.map((l) => [l.id, l]))
const counted = new Map(
  Object.entries(COUNTED).map(([module, ids]) => [
    module,
    ids.map((id) => {
      const entry = byId.get(id)
      if (!entry) throw new Error(`The learning path names a lesson that does not exist: ${id}`)
      return entry
    }),
  ]),
)
const taken = new Set(Object.entries(COUNTED).flatMap(([, ids]) => ids))
const areaOf = (l: LessonEntry) => l.id.slice(0, l.id.indexOf('/')) as Area

const more = new Map(
  Object.entries(MORE).map(([module, { areas, groups }]) => [
    module,
    // The comparison needs both ERP systems, so a reader of one still finds its lesson under documents.
    index.filter((l) => areas.includes(areaOf(l)) && groups.includes(l.group) && (!taken.has(l.id) || (module === 'erp-documents' && l.id.endsWith('/r2r')))),
  ]),
)

const placed = new Set([...taken, ...[...more.values()].flat().map((l) => l.id)])
const lost = index.filter((l) => !placed.has(l.id))
if (lost.length) throw new Error(`Lessons with no module in the learning path: ${lost.map((l) => l.id).join(', ')}`)
const unknown = [...Object.keys(COUNTED), ...Object.keys(MORE)].filter((id) => !MODULES.some((m) => m.id === id))
if (unknown.length) throw new Error(`Lessons for modules that do not exist: ${unknown.join(', ')}`)

export const topicOf = (l: LessonEntry): Topic => {
  const area = areaOf(l)
  return area === 'agentic' ? 'ai' : area
}

/** The lessons for the platforms in the plan, or all of them when the plan has none of the module's. */
function inPlan(lessons: LessonEntry[], topics: Topic[]): LessonEntry[] {
  const chosen = lessons.filter((l) => topics.includes(topicOf(l)))
  return chosen.length ? chosen : lessons
}

export const lessonsFor = (m: PathModule, topics: Topic[]) => inPlan(counted.get(m.id) ?? [], topics)
export const moreLessonsFor = (m: PathModule, topics: Topic[]) => inPlan(more.get(m.id) ?? [], topics)
