/**
 * Titles and descriptions for the items inside pages that load on demand:
 * a learning path module, an AI topic, a cloud service and so on. It imports
 * no content, so each page passes in its own and the first load stays small.
 */
import { clip, withBrand } from './text'
import type { PageSeo } from './text'

const TITLE_LIMIT = 65

/** The longest version that fits in a search result, else the last one. */
function title(...versions: string[]): string {
  const full = versions.map(withBrand)
  return full.find((t) => t.length <= TITLE_LIMIT) ?? full[full.length - 1]
}

/** Names such as "IAM" need their platform; "Amazon S3" already says it, and "Cloud Run" needs only "Google". */
const withPlatform = (name: string, platform: string) =>
  /amazon|aws|azure|google|microsoft|entra|bedrock|sap/i.test(name) ? name : `${name.startsWith('Cloud ') ? platform.replace(/ Cloud$/, '') : platform} ${name}`

export const moduleSeo = (m: { title: string; goal: string }, track: string): PageSeo => ({
  title: title(`${track}: ${m.title}`),
  description: clip(`${m.goal} Free, short ${track} lessons with tasks to solve, key terms and hands-on practice.`),
})

export const topicSeo = (t: { title: string; summary: string }): PageSeo => ({
  // Some topics already have a colon, such as "RAG: retrieval-augmented generation".
  title: t.title.includes(':') ? title(t.title) : title(`${t.title}: agentic AI explained`, `${t.title}: agentic AI`, t.title),
  description: clip(t.summary),
})

export const componentSeo = (c: { name: string; summary: string }, platform: string): PageSeo => {
  const name = withPlatform(c.name, platform)
  return {
    title: title(`${name}: use cases, pricing model and pitfalls`, `${name}: use cases and pricing model`, `${name} explained`),
    description: clip(`${name}: ${c.summary} When to use it, when not to, and how it is billed.`),
  }
}

export const sdkSeo = (g: { summary: string; packages: { label: string }[] }, name: string, platform: string): PageSeo => {
  const full = withPlatform(name, platform)
  return {
    title: title(`${full} with Python: SDK examples, step by step`, `${full} with Python: SDK examples`, `${full} with Python`),
    description: clip(`Use ${full} from Python with ${g.packages.map((p) => p.label).join(' and ')}. ${g.summary}`),
  }
}

export const referenceSeo = (t: { title: string; lede: string }, platform: string): PageSeo => ({
  title: title(`${withPlatform(t.title, platform)}: options compared`, withPlatform(t.title, platform)),
  description: clip(`${withPlatform(t.title, platform)}: ${t.lede}`),
})

export const compareSeo = ({ aws, azure, gcp }: Record<'aws' | 'azure' | 'gcp', string>): PageSeo => ({
  title: title(`${aws} vs ${azure} vs ${gcp}`, `${aws} vs ${azure}`),
  description: clip(`Compare ${aws}, ${azure} and ${gcp} side by side: when to choose each, how they are billed, limits and trade-offs.`),
})

export const costSeo = ({ aws, azure, gcp }: Record<'aws' | 'azure' | 'gcp', string>, job: string): PageSeo => ({
  title: title(`${aws} vs ${azure} vs ${gcp} cost`, `${job}: monthly cloud cost`),
  description: clip(`${job}: estimated monthly cost of ${aws}, ${azure} and ${gcp} at the same traffic, from sourced prices.`),
})

export const agentSeo = (a: { title: string; summary: string }): PageSeo => ({
  title: title(`${a.title}: AI agent prompt, tools and guardrails`, `${a.title}: AI agent prompt and tools`, `${a.title} agent`),
  description: clip(a.summary),
})

export const skillSeo = (s: { title: string; summary: string }): PageSeo => ({
  title: title(`${s.title}: SKILL.md for coding agents`, `${s.title}: SKILL.md`, s.title),
  description: clip(s.summary),
})

export const officialSeo = (o: { title: string; summary: string; publisher: string; kind: 'skill' | 'agent' }): PageSeo => {
  const from = o.title.includes(o.publisher) ? o.title : `${o.title} by ${o.publisher}`
  return { title: title(`${from}: official agent${o.kind === 'skill' ? ' skill' : ''}`, from, o.title), description: clip(`${o.summary} Licence, security check and how to install it.`) }
}

export const storySeo = (s: { title: string; commands: string[] }): PageSeo => ({
  title: title(`Git practice: ${s.title}`, `Git: ${s.title}`),
  description: clip(`Practise Git in your browser: ${s.title.charAt(0).toLowerCase()}${s.title.slice(1)}. Git commands you use: ${s.commands.join(', ')}.`),
})

/** `kind` says what sort of lesson it is, such as "AWS lab" or "Python lesson". */
/** An official file can have the name of one of ours, such as "Code reviewer". Its heading then says who made it. */
export const officialHeading = (o: { title: string; publisher: string }, ours: { title: string }[]) => (ours.some((x) => x.title === o.title) ? `${o.title} by ${o.publisher}` : o.title)

export const lessonSeo = (l: { title: string; summary: string }, kind: string): PageSeo => ({
  // Long titles name the subject first and say more after a colon.
  title: title(`${l.title} (${kind})`, l.title, `${l.title.split(': ')[0]} (${kind})`, l.title.split(': ')[0]),
  description: clip(`${l.summary} A free ${kind} to do in your browser.`),
})

export const styleSeo = (s: { name: string; oneLine: string; how: string }): PageSeo => ({
  title: title(`${s.name}: integration style explained`, `${s.name} explained`),
  description: clip(`${s.name}: ${s.oneLine} ${s.how}`),
})

export const patternSeo = (p: { title: string; summary: string }): PageSeo => ({
  title: title(`${p.title}: integration pattern`, p.title),
  description: clip(p.summary),
})

export const designSeo = (d: { title: string; summary: string; why: string }): PageSeo => ({
  title: title(`${d.title}: integration design`, `${d.title}: design`, d.title),
  description: clip(`${d.summary} ${d.why}`),
})

export const caseSeo = (c: { title: string; brief: string }): PageSeo => ({
  title: title(`${c.title}: integration exercise`, `${c.title}: exercise`, c.title),
  description: clip(c.brief),
})

export const blueprintSeo = (b: { title: string; outcome: string }): PageSeo => ({
  title: title(`${b.title}: architecture blueprint`, `${b.title}: blueprint`, b.title),
  description: clip(b.outcome),
})
