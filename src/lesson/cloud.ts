import { TAUGHT_ELSEWHERE } from '../explorer/lessons'
import type { Platform } from '../explorer/platform'
import type { Kind } from '../explorer/types'
import type { PlatformSdk } from '../sdk/types'
import { pick, question, termsIn, termsOfArea, withoutHint } from './kit'
import type { Area, LessonDoc } from './types'

const TERMS = termsOfArea('Cloud', 'Security and auth', 'Data', 'Integration')
/** "Never put keys in code" is advice, not a job another service would do. */
const isJob = (text: string) => !/^(never|do not|don’t|avoid)\b/i.test(text)

/** The sizes a place names. Two places that share one, such as "Regional" and "Regional, across zones", could both seem right. */
const sizes = (scope: string) => [/region|zones|AZs|Multi-AZ/i, /zone|zonal|\bAZs?\b/i, /global|edge|world/i].map((r) => r.test(scope))
const differs = (a: string, b: string) => sizes(a).some(Boolean) && sizes(b).some(Boolean) && !sizes(a).some((s, i) => s && sizes(b)[i])

const lower = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s)

/** A lesson for every component of a cloud, from its catalog entry, its longer explanation and its Python guide. */
export function cloudLessons(area: Area, p: Platform, sdk: PlatformSdk): LessonDoc[] {
  const kinds = (Object.keys(p.catalog) as Kind[]).filter((k) => k !== 'client' && !TAUGHT_ELSEWHERE.includes(k))
  return kinds.map((kind) => {
    const c = p.catalog[kind]
    const detail = p.details[kind]
    const guide = sdk.guides.find((g) => g.kind === kind)
    const use = [...c.bestFor, ...(detail?.useCases ?? [])]
    const others = kinds.filter((k) => p.catalog[k].category !== c.category).map((k) => p.catalog[k].name)
    const scopes = kinds.map((k) => p.catalog[k].scope).filter((s) => s.length < 40 && differs(s, c.scope))
    const text = [c.summary, detail?.overview, ...use, ...c.avoidWhen, ...c.keyChoices.flatMap((k) => [k.name, k.detail]), ...c.gotchas].join(' ')
    const avoid = c.avoidWhen.filter(isJob)
    return {
      id: `${area}/${kind}`,
      title: c.name,
      kicker: `${p.name} · ${c.category}`,
      summary: c.summary,
      idea: {
        text: detail ? [detail.overview] : [c.summary],
        boxes: [
          ...(c.bestFor[0] ? [{ label: 'Its main job', detail: c.bestFor[0] }] : []),
          { label: 'Where it runs', detail: c.scope },
          { label: 'What you pay for', detail: c.pricingModel },
        ],
      },
      guide: [
        ...(c.bestFor[0] ? [{ title: 'Check that it fits', text: `It suits ${lower(c.bestFor[0])}.${avoid[0] ? ` Look elsewhere in this case: ${lower(avoid[0])}.` : ''}` }] : []),
        ...c.keyChoices.map((k) => ({ title: `Decide: ${lower(k.name)}`, text: k.detail })),
        { title: 'Know what you pay for', text: `Billing: ${c.pricingModel}. Where it runs: ${c.scope}.` },
        ...(c.gotchas[0] ? [{ title: 'Check the usual trap before you ship', text: c.gotchas[0] }] : []),
      ],
      terms: termsIn(text, TERMS),
      examples: guide ? [{ kind: 'read', note: guide.summary, steps: guide.steps.map((s) => ({ title: s.title, text: s.body, code: s.code.split('\n'), shell: s.shell })) }] : [],
      fit: { use, avoid: c.avoidWhen },
      mistakes: c.gotchas,
      quiz: [
        ...(avoid.length && c.bestFor[0] ? question(`Which of these is a good fit for ${c.name}?`, c.bestFor[0], avoid.map(withoutHint), `${c.name} suits this. The other choices are cases for a different service.`) : []),
        ...(use.length ? question(`Your task: ${lower(use.at(-1)!)}. Which service do you look at first?`, c.name, pick(others, 2, kind), c.summary) : []),
        ...question(`${c.name}: where does it run?`, c.scope, pick([...new Set(scopes)], 2, kind), `${c.name}: ${c.scope}.`),
      ],
      exercises: [],
      links: [
        { label: `${c.name} in full`, href: `/${p.route}/learn/${kind}`, what: 'Tiers, similar services and exam notes.' },
        { label: `${p.name} simulator`, href: `/${p.route}/simulator`, what: 'Add it to a design and send traffic through it.' },
        { label: 'The same job on other clouds', href: `/compare/jobs/${kind}`, what: 'Google Cloud, AWS and Azure side by side.' },
      ],
      docs: [...new Map([...c.docs, ...(guide?.docs ?? [])].map((d) => [d.url, d])).values()],
    }
  })
}
