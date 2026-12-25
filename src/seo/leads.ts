/**
 * The 40 to 60 words that open the page notes beside the heading of an item
 * page: what the thing is, then when to use it. Readers get the short answer first, and search and answer
 * engines can quote it. Each one is put together from sentences the item already
 * has, so it can't say anything the page does not. It imports no content: every
 * page passes in its own. The build checks the length (src/entry-prerender.tsx).
 */
export const LEAD_WORDS = { least: 40, most: 60 }

const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length
const sentences = (text: string) => text.match(/.+?[.!?](?=\s|$)|.+$/gs)?.map((s) => s.trim()) ?? []

/** Whole sentences from the parts, in order, until there are enough words. A part stops at the first sentence that does not fit, because the next one may lean on it. */
export function lead(...parts: (string | undefined)[]): string {
  const taken: string[] = []
  let words = 0
  for (const part of parts) {
    for (const s of sentences(part ?? '')) {
      if (words >= LEAD_WORDS.least) return taken.join(' ')
      if (taken.includes(s)) continue
      if (words + countWords(s) > LEAD_WORDS.most) break
      taken.push(s)
      words += countWords(s)
    }
  }
  return taken.join(' ')
}

/** Names keep their capital in the middle of a sentence. */
const NAMES = /^(Windows|Python|Kubernetes|Fabric|Spark|Terraform|Azure|Amazon|Google|Microsoft|Git|Claude|Gemini|Postgres|Django|Sentry|Cloud Run|Lambda|Snowflake|Databricks|Salesforce|Infor|Joule|Foundry|Slack|Hugging|Supabase|Pydantic|Docker)\b/
const lower = (text: string) => (/^[A-Z][a-z’ ]/.test(text) && !NAMES.test(text) ? text[0].toLowerCase() + text.slice(1) : text)
const list = (items: string[], last = 'and') => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} ${last} ${items.at(-1)}`)
const end = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`)

export const componentLead = (c: { summary: string; bestFor: string[]; pricingModel: string }, overview?: string) =>
  lead(c.summary, c.bestFor.length ? `Good for ${end(list(c.bestFor.slice(0, 2).map(lower)))}` : undefined, overview, `How it is billed: ${end(lower(c.pricingModel))}`)

export const referenceLead = (t: { lede: string; options: { name: string; choose: string }[] }, services: boolean) =>
  lead(
    t.lede,
    `The options compared here are ${list(t.options.map((o) => o.name))}.`,
    ...t.options.map((o) => (services ? `${o.name} suits ${end(lower(o.choose.split('. ')[0]))}` : `When to choose ${o.name}: ${end(lower(o.choose))}`)),
  )

export const sdkLead = (g: { summary: string; note?: string; packages: { label: string }[]; steps: { title: string }[] }, name: string) =>
  lead(g.summary, `This guide uses ${name} from Python with ${list(g.packages.map((p) => p.label))}, in ${g.steps.length} steps.`, `The steps are: ${list(g.steps.map((s) => lower(s.title)))}.`, 'Each step has code to copy and links to the official documentation it was written from.', g.note)

export const cheatLead = (s: { intro: string; tip?: string; inPractice?: string; mistakes?: string[]; python_version?: string }) =>
  lead(s.intro, s.tip, s.inPractice, ...(s.mistakes ?? []).map((x) => `A common mistake: ${end(lower(x))}`), `The examples on this page show what they print${s.python_version ? ` and are for Python ${s.python_version}` : ''}.`)

export const idiomLead = (i: { why: string }) =>
  lead(i.why, 'This page shows the Pythonic version beside the one to avoid, so you can compare them line by line.', 'Both do the same job.', 'It links to the source it is based on, to read more.')

export const topicLead = (t: { summary: string; body: string[]; terms?: [string, string][] }) => lead(t.summary, ...t.body, ...(t.terms ?? []).map(([term, meaning]) => `${term}: ${end(lower(meaning))}`))

export const storyLead = (s: { ticket: { body: string }; commands: string[]; steps: unknown[] }) =>
  lead(
    `Practise ${list(s.commands.slice(0, 4).map((c) => `git ${c}`))} on a real kind of task.`,
    s.ticket.body,
    `You work through ${s.steps.length} steps in a terminal in your browser and watch the repository graph change.`,
    'Hints are there when you need one, and nothing can break.',
  )

export const compareLead = (names: Record<'aws' | 'azure' | 'gcp', string>, job: string, guide: { difference: string; choose: Record<'aws' | 'azure' | 'gcp', string> }) =>
  lead(`${job}: ${names.aws} on AWS, ${names.azure} on Azure, and ${names.gcp} on Google Cloud.`, guide.difference, `Choose AWS when ${lower(guide.choose.aws)}`, `Choose Azure when ${lower(guide.choose.azure)}`, `Choose Google Cloud when ${lower(guide.choose.gcp)}`)

export const costLead = (names: Record<'aws' | 'azure' | 'gcp', string>, note?: string) =>
  lead(
    `This page estimates what one month costs with ${names.aws} on AWS, ${names.azure} on Azure and ${names.gcp} on Google Cloud.`,
    'Pick a traffic level to compare the totals.',
    'Each price shows its region, its source and the date it was read.',
    note,
    'Data sent out to the internet is left out, so use the figures to compare, not to budget.',
  )

export const agentLead = (a: { summary: string; description: string; outputs: string[] }) =>
  lead(a.summary, a.description, a.outputs.length ? `It gives back ${end(lower(a.outputs[0]))}` : undefined, 'The page lists its tools, guardrails and tests.')

export const skillLead = (s: { summary: string; description: string }) =>
  lead(s.summary, s.description, 'It is a SKILL.md file to download for Claude Code, Codex or GitHub Copilot.', 'Change the tool names in it to match your project.')

export const officialLead = (o: { summary: string; when: string; publisher: string; licence: string; kind: 'skill' | 'agent' }) =>
  lead(o.summary, `Use it when ${end(lower(o.when))}`, `${o.publisher} publishes this ${o.kind === 'agent' ? 'agent' : 'skill'} under ${o.licence}.`, 'This page shows how to install it and what a security check found.', 'We link to it and do not change it.')

export const moduleLead = (m: { goal: string; terms: { term: string; meaning: string }[] }, lessons: number) =>
  lead(m.goal, `This module has ${lessons === 1 ? 'one lesson' : `${lessons} short lessons`} with tasks to solve.`, ...m.terms.map((t) => `${t.term}: ${end(lower(t.meaning))}`))

/** `idea` is the first thing the lesson explains. */
export const lessonLead = (l: { summary: string; tasks: { teach?: { text?: string[] } }[] }) =>
  lead(l.summary, ...(l.tasks.find((t) => t.teach?.text)?.teach?.text ?? []).map((t) => t.replaceAll('`', '')), 'You practise each step in your browser, with hints, and check yourself at the end.', 'It is free and needs no account.', 'You can stop at any step and go on later.')

export const styleLead = (s: { oneLine: string; how: string; useWhen: string[]; freshness: string }) =>
  lead(s.oneLine, s.how, s.useWhen[0] && `Use it when ${end(lower(s.useWhen[0]))}`, s.freshness)

export const patternLead = (p: { summary: string; useWhen: string; example: string }) => lead(p.summary, `Use it when ${end(lower(p.useWhen))}`, `Example: ${p.example}`)

export const designLead = (d: { summary: string; why: string; practices: string[] }) =>
  lead(d.summary, d.why, 'The design shows every layer the connection needs, from identity to network, and which team looks after each one.', ...d.practices.map(end))

export const caseLead = (c: { brief: string; steps?: unknown[] }) =>
  lead(
    c.brief,
    c.steps ? `You make ${c.steps.length} decisions in this exercise, one for each layer of the connection, and see why each other choice would fail.` : 'You read the error, find the layer it comes from and choose the fix, and see why the other choices do not help.',
    'It runs in your browser and nothing is stored.',
    'Each layer of the connection is shown, from identity to network.',
  )

export const blueprintLead = (b: { outcome: string; stages: { name: string }[] }) =>
  lead(b.outcome, `It runs in ${b.stages.length} stages: ${list(b.stages.map((s) => lower(s.name)))}.`, 'You can see the design on Google Cloud, AWS or Azure.', 'Each stage names the services it uses and what they do.', 'Use it as a starting point for your own design.')

export const courseLead = (c: { summary: string; minutes: number }, l: { model: { idea: string }; sections: { title: string }[] }) =>
  lead(c.summary, l.model.idea, `This free tutorial takes about ${c.minutes} minutes and covers ${list(l.sections.map((s) => lower(s.title)))}.`, 'You run the code in your browser, solve exercises and check yourself with a short quiz.')
