import type { Platform } from '../../../explorer/platform'
import { actionsFor, minimalRoles } from '../../../explorer/scenarios'
import { SIMILAR } from '../../../explorer/similar'
import type { ComponentKind } from '../../../explorer/tiers'
import type { Kind } from '../../../explorer/types'
import { withoutHint } from '../../../lesson/kit'
import { AWS } from '../../../platforms/aws'
import { AZURE } from '../../../platforms/azure'
import { GCP } from '../../../platforms/gcp'
import type { CloudId, PathLesson } from '../../tasks/types'
import { DEPTH as AWS_DEPTH } from '../content/aws'
import { BASICS as AWS_BASICS } from '../content/awsBasics'
import { DEPTH as AZURE_DEPTH } from '../content/azure'
import { BASICS as AZURE_BASICS } from '../content/azureBasics'
import { merge } from '../content/cloudKit'
import { DEPTH as GCP_DEPTH } from '../content/gcp'
import { BASICS as GCP_BASICS } from '../content/gcpBasics'
import type { Basics, Depth, Link } from '../types'

/** A component lesson says in depth what the simulator's own data knows about the service, after what was written for it. */

const CLOUD: Record<CloudId, { p: Platform; written: Record<string, Partial<Depth>>; basics: Record<string, Basics> }> = {
  gcp: { p: GCP, written: GCP_DEPTH, basics: GCP_BASICS },
  aws: { p: AWS, written: AWS_DEPTH, basics: AWS_BASICS },
  azure: { p: AZURE, written: AZURE_DEPTH, basics: AZURE_BASICS },
}

const sentence = (text: string) => (/[.?!]$/.test(text) ? text : `${text}.`)

function derived(p: Platform, kind: Kind): Partial<Depth> {
  const info = p.catalog[kind]
  const detail = p.details[kind]
  const tiers = p.tiers[kind as ComponentKind]
  const actions = actionsFor(p, kind)
  const title = (id: string) => p.roles.find((r) => r.id === id)?.title ?? id
  // One line for each different set of grants, so four HTTP methods do not repeat one rule.
  const grants = new Map<string, string>()
  for (const a of actions) {
    if (!a.roles?.length || a.rolesFor === 'app') continue
    const need = minimalRoles(a).map(title).join(' and ')
    if (!grants.has(need)) grants.set(need, `${a.title}: needs ${need}${a.permission ? ` (${a.permission})` : ''}.`)
  }
  const links: Link[] = [...info.docs, ...(tiers?.docs ?? [])]
  return {
    tradeoffs: (tiers?.settings ?? []).slice(0, 2).flatMap((s) =>
      s.options.slice(0, 2).map(([name, cost, speed, limits]) => ({
        choice: `${s.setting}: ${name}`,
        gain: [speed, limits].filter((x) => x !== 'No difference').join('. '),
        cost,
      })),
    ),
    notFor: [
      // Advice such as "Never share keys" is not a job another service would do.
      ...info.avoidWhen.filter((a) => !/^(never|do not|don’t|avoid)\b/i.test(a)).map((a) => sentence(withoutHint(a))),
      ...(SIMILAR[kind as ComponentKind] ?? []).map((s) => `${s.when} Look at ${p.catalog[s.kind].name}.`),
    ],
    security: [...grants.values()].slice(0, 3),
    cost: [`Billing model: ${info.pricingModel.charAt(0).toLowerCase()}${info.pricingModel.slice(1)}.`],
    senior: detail?.examAngle.length ? [{ ask: 'What decides if this is the right pick?', answer: detail.examAngle.join(' ') }] : [],
    links: links.filter((l, i) => links.findIndex((x) => x.url === l.url) === i).slice(0, 7),
  }
}

export function depthOf(lesson: PathLesson): Depth | undefined {
  const [cloud, id] = lesson.id.split('/') as [CloudId, string]
  const of = CLOUD[cloud]
  if (!of) return undefined
  const written = of.written[lesson.id]
  // The two "build a design" lessons are about no single service, so all of theirs is written.
  if (!(id in of.p.catalog)) return written && merge({}, written)
  return merge(derived(of.p, id as Kind), { ...written, basics: of.basics[lesson.id] })
}
