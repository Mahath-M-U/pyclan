/**
 * Titles and descriptions for the items inside pages that load on demand:
 * a learning path module, an AI topic, a cloud service and so on. It imports
 * no content, so each page passes in its own and the first load stays small.
 */
import { clip, withBrand } from './pageSeo'
import type { PageSeo } from './pageSeo'

const TITLE_LIMIT = 65

/** The longest version that fits in a search result, else the last one. */
function title(...versions: string[]): string {
  const full = versions.map(withBrand)
  return full.find((t) => t.length <= TITLE_LIMIT) ?? full[full.length - 1]
}

/** Names such as "IAM" need their platform; "Amazon S3" already says it. */
const withPlatform = (name: string, platform: string) => (/amazon|aws|azure|google|microsoft|entra|bedrock|sap/i.test(name) ? name : `${platform} ${name}`)

export const moduleSeo = (m: { title: string; goal: string }, track: string): PageSeo => ({
  title: title(`${track}: ${m.title}`),
  description: clip(`${m.goal} A free step-by-step ${track} module with key terms, an example and a question to check yourself.`),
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

export const agentSeo = (a: { title: string; summary: string }): PageSeo => ({
  title: title(`${a.title}: AI agent prompt, tools and guardrails`, `${a.title}: AI agent prompt and tools`, `${a.title} agent`),
  description: clip(a.summary),
})

export const skillSeo = (s: { title: string; summary: string }): PageSeo => ({
  title: title(`${s.title}: SKILL.md for coding agents`, `${s.title}: SKILL.md`, s.title),
  description: clip(s.summary),
})

export const storySeo = (s: { title: string; skills: string[] }): PageSeo => ({
  title: title(`Git practice: ${s.title}`),
  description: clip(`Practise Git in your browser: ${s.title.charAt(0).toLowerCase()}${s.title.slice(1)}. Commands you use: ${s.skills.join(', ')}.`),
})
