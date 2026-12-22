import type { ComponentInfo } from '../explorer/platform'
import type { Kind } from '../explorer/types'
import { FOOTER, SITE } from '../lib/markdown'
import type { Blueprint } from './data'

/** One blueprint, or all of them, as Markdown with the part names of the chosen cloud. */
export function blueprintsMarkdown(list: Blueprint[], platformName: string, catalog: Record<Kind, ComponentInfo>): string {
  const one = list.length === 1
  const h = one ? '##' : '###'
  const out = one ? [] : ['# Blueprints', '', `${SITE}/blueprints`, '', `Part names are those of ${platformName}.`, '']
  for (const b of list) {
    out.push(`${one ? '#' : '##'} ${b.title}`, '', `${SITE}/blueprints/${b.id}`, '', `_${b.industry} · ${platformName}_`, '')
    out.push(`**Problem:** ${b.problem}`, '', `**Outcome:** ${b.outcome}`, '')
    out.push(`${h} Step by step`, '')
    b.stages.forEach((s, i) => {
      const parts = [...s.kinds.map((k) => catalog[k].name), ...(s.other ?? [])].join(', ')
      out.push(`${i + 1}. **${s.name}** (${parts}): ${s.what}`)
    })
    out.push('', `${h} Decisions to make`, '', ...b.decisions.map((d) => `- **${d.question}** ${d.options}`), '')
    out.push(`${h} Controls`, '', ...b.controls.map((c) => `- ${c}`), '')
    out.push(`${h} What drives the cost`, '', ...b.costDrivers.map((c) => `- ${c}`), '')
    if (b.guides?.length) out.push(`${h} Guidance it follows`, '', ...b.guides.map((g) => `- [${g.label}](${g.url})`), '')
  }
  return [...out, ...FOOTER].join('\n')
}
