// A plain text scan of the CSS in src, so the app's micro-animations stay one set.
// Run: node scripts/check-motion.mjs
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const src = fileURLToPath(new URL('../src/', import.meta.url))
const files = readdirSync(src, { recursive: true }).filter((f) => /\.(css|tsx?)$/.test(f))
/** Comments out, line numbers kept. */
const read = (f) => readFileSync(join(src, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '))
const css = files.filter((f) => f.endsWith('.css')).map((f) => ({ f, text: read(f) }))
const lineOf = (text, index) => text.slice(0, index).split('\n').length

const problems = []
const bad = (f, text, index, why) => problems.push(`src/${f}:${lineOf(text, index)} ${why}`)

/** Properties that move the layout when they change. */
const LAYOUT = /^(width|height|min-width|min-height|max-width|max-height|inline-size|block-size|top|left|right|bottom|inset.*|margin.*|padding.*|gap|flex-basis|grid-template.*|font-size|all)$/
/** Layout transitions that stay, each with its reason. */
const ALLOWED = [
  { file: 'App.css', selector: 'details::details-content', prop: 'height', why: 'opening and closing a disclosure' },
  { file: 'integration/integration.css', selector: 'progress-value', prop: 'inline-size', why: 'a <progress> fill has no transform' },
  // The rubber band of a toggle group: an empty box out of the flow, so only itself is laid
  // out again, and a transform would bend its corners and edge as it stretched.
  { file: 'App.css', selector: '.toggle-band', prop: 'left', why: 'the rubber band stretches' },
  { file: 'App.css', selector: '.toggle-band', prop: 'right', why: 'the rubber band stretches' },
]
/** Animations that explain something or wait for something, and the PyXP opening. They keep their own times. */
const OWN_TIME = /^(sim-flow|flow-march|flow-cross|flow-arrive|scene-(fill|pile|cross|lost|arrive|drop)|lm-pile|lm-flash|pm-go|gd-fill|gd-pulse|target-flash|caret-blink|pyload-move|ph-shine|more-fade|travel|il-item-shimmer|page-skeleton-shimmer|tab-skeleton-breathe|pyxp-score-in)$/
/** One-off entrances, pops and shakes that the shared mo-* set replaced. */
const GONE = /^(card-in|con-rise|gd-in|scene-in|pb-pop|gb-in(-\w+)?|pop|as-yes|lm-shake|scene-shake|as-no|flow-bump|node-pulse)$/
/** Loaded with the Python runner, which is changed only with it. */
const SKIP = ['components/PythonLoading.css']

const TIME = /(?<![\w.-])(\d*\.?\d+)m?s\b/g
/** A time written as var(--dur-*, fallback) is a token. */
const withoutTokens = (value) => value.replace(/var\(--dur-[\w-]+(,[^)]*)?\)/g, 'TOKEN')

/** The selector of the rule around a declaration. */
function selectorAt(text, index) {
  const open = text.lastIndexOf('{', index)
  const before = Math.max(text.lastIndexOf('}', open), text.lastIndexOf('{', open - 1), text.lastIndexOf(';', open))
  return text.slice(before + 1, open).replace(/\s+/g, ' ').trim()
}

const motion = css.find((c) => c.f === 'motion/motion.css').text
const shared = new Set([...motion.matchAll(/\.(mo-[\w-]+)|@keyframes (mo-[\w-]+)/g)].map((m) => m[1] ?? m[2]))

for (const f of files) {
  const text = read(f)
  // Every mo- class or keyframe used anywhere has to be one the shared file has.
  const uses = f.endsWith('.css')
    ? /(?:\.|animation(?:-name)?:\s*)(mo-[\w-]+)/g
    : /(?<=(?:['"`]|['"`][^'"`\n]*\s))(mo-[\w-]+)(?=['"`\s])/g
  for (const m of text.matchAll(uses)) if (!shared.has(m[1])) bad(f, text, m.index, `${m[1]} is not in motion/motion.css`)
}

for (const { f, text } of css) {
  if (SKIP.includes(f)) continue

  for (const m of text.matchAll(/(?<![\w-])transition(-property|-duration)?\s*:\s*([^;{}]+)/g)) {
    const value = m[2].trim()
    if (value.startsWith('none') || /!important/.test(value)) continue
    const selector = selectorAt(text, m.index)
    const items = m[1] === '-duration' ? [] : value.split(/,(?![^(]*\))/).map((i) => i.trim().split(/\s+/)[0])
    for (const prop of items) {
      if (LAYOUT.test(prop) && !ALLOWED.some((a) => a.file === f && a.prop === prop && selector.includes(a.selector))) bad(f, text, m.index, `transition on ${prop} (${selector}) moves the layout`)
      if (prop === 'box-shadow' || prop === 'filter') bad(f, text, m.index, `transition on ${prop} (${selector})`)
    }
    const raw = withoutTokens(value).match(TIME)
    if (raw) bad(f, text, m.index, `transition with ${raw.join(', ')} (${selector}): use a --dur- token`)
  }

  for (const m of text.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g)) {
    const [, name, body] = m
    if (GONE.test(name)) bad(f, text, m.index, `@keyframes ${name}: use the mo- set`)
    const moved = [...body.matchAll(/(?<![\w-])([\w-]+)\s*:/g)].map((d) => d[1]).filter((p) => LAYOUT.test(p))
    if (moved.length) bad(f, text, m.index, `@keyframes ${name} moves the layout (${[...new Set(moved)].join(', ')})`)
  }

  for (const m of text.matchAll(/(?<![\w-])animation(-name|-duration)?\s*:\s*([^;{}]+)/g)) {
    const value = m[2].trim()
    if (value === 'none' || value.startsWith('none') || /!important/.test(value)) continue
    const name = m[1] === '-duration' ? undefined : value.split(/\s+/).find((w) => /^[a-z][\w-]*$/i.test(w) && !/^(linear|ease|ease-in|ease-out|ease-in-out|infinite|alternate|reverse|forwards|backwards|both|running|paused|steps)$/.test(w))
    if (name && GONE.test(name)) bad(f, text, m.index, `animation ${name}: use the mo- set`)
    if (name && !OWN_TIME.test(name) && !name.startsWith('mo-') && withoutTokens(value).match(TIME)) bad(f, text, m.index, `animation ${name} has its own time: use a --dur- token`)
  }
}

if (problems.length) {
  console.log(problems.join('\n'))
  console.log(`\n${problems.length} motion problems`)
  process.exit(1)
}
console.log(`Motion is in order: ${css.length} CSS files, ${shared.size} shared names.`)
