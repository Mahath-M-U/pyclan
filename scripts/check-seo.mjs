// Checks the built site the way a crawler sees it, and fails the build when a
// page in sitemap.xml
//   - has no h1, more than one, or one that another page has too
//   - has no title, or one that another page has too
//   - has no canonical address, or one that is not its own
//   - links, itself or through a view of a page, to an address of this site that has no HTML of its own: it would
//     get the empty shell (app.html) or the not-found page.
// It follows vercel.json, so a redirect or a rewrite to a real page is fine.
// Runs after scripts/prerender.mjs. To check another checkout: node scripts/check-seo.mjs <its folder>
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = resolve(process.argv[2] ?? join(import.meta.dirname, '..'))
const dist = join(root, 'dist')
const { redirects = [], rewrites = [] } = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'))

/** vercel.json's patterns: ":name" is one part, ":name(a|b)" one of these, ":name*" any number of parts. */
const matcher = ({ source, destination }) => {
  const names = []
  const pattern = source.replace(/\/:(\w+)(\([^)]*\))?(\*)?/g, (_, name, choice, many) => {
    names.push(name)
    const part = choice ? `(?:${choice.slice(1, -1)})` : '[^/]+'
    return many ? `(?:/(${part}(?:/${part})*))?` : `/(${part})`
  })
  const regex = new RegExp(`^${pattern}$`)
  return (path) => {
    const found = path.match(regex)
    return found && names.reduce((to, name, i) => to.replace(`:${name}`, found[i + 1] ?? ''), destination)
  }
}
const redirected = redirects.map(matcher)
const rewritten = rewrites.map(matcher)

const isFile = (path) => existsSync(path) && statSync(path).isFile()
const fileOf = (path) => [path, `${path}/index.html`].map((p) => join(dist, p)).find(isFile)

/** Why a crawler finds nothing at this address, or undefined when it does. */
function deadEnd(path) {
  if (fileOf(path) || redirected.some((to) => to(path))) return
  for (const to of rewritten) {
    const target = to(path)
    // A rewrite to a file that is not there falls through to the next one.
    if (target && fileOf(target)) return target === '/app.html' ? 'gets the empty shell' : undefined
  }
  return 'is not found'
}

const unescape = (text) => text.replaceAll('&quot;', '"').replaceAll('&#x27;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&')
const textOf = (html) => unescape(html.replace(/<!--.*?-->/gs, '').replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim()

const problems = { h1: [], title: [], canonical: [], link: [] }
const owners = { h1: new Map(), title: new Map() }
const dead = new Map()

function follow(html, path) {
  for (const [, href] of html.matchAll(/<a\s[^>]*?href="(\/(?!\/)[^"]*)"/g)) {
    const target = new URL(unescape(href), 'https://site.invalid').pathname
    if (!dead.has(target)) dead.set(target, { why: deadEnd(target), from: path })
  }
}

const urls = [...readFileSync(join(dist, 'sitemap.xml'), 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => unescape(m[1]))
if (!urls.length) throw new Error('check-seo: the sitemap is empty')

for (const url of urls) {
  const path = new URL(url).pathname
  const file = fileOf(path)
  if (!file) {
    problems.link.push(`${path} is in the sitemap but has no HTML`)
    continue
  }
  const html = readFileSync(file, 'utf8').replace(/<(script|style|noscript)\b.*?<\/\1>/gs, '')

  const headings = [...html.matchAll(/<h1[\s>].*?<\/h1>/gs)].map((m) => textOf(m[0]))
  const titles = [...html.slice(0, html.indexOf('</head>')).matchAll(/<title>(.*?)<\/title>/gs)].map((m) => textOf(m[1]))
  for (const [kind, found] of [['h1', headings], ['title', titles]]) {
    if (found.length !== 1 || !found[0]) problems[kind].push(`${path} has ${found.length} ${kind} elements with text, not one`)
    else owners[kind].set(found[0], [...(owners[kind].get(found[0]) ?? []), path])
  }

  const canonical = [...html.matchAll(/<link rel="canonical" href="([^"]*)"/g)].map((m) => unescape(m[1]))
  if (canonical.length !== 1 || canonical[0] !== url) problems.canonical.push(`${path} names ${canonical.join(' and ') || 'no address'} as canonical`)

  follow(html, path)
}
// The views the pages link to are crawled as well, though they are not in the sitemap.
for (const [target] of dead) {
  const file = fileOf(target)
  if (file?.endsWith('.html') && !urls.includes(new URL(target, urls[0]).href)) follow(readFileSync(file, 'utf8'), target)
}
for (const kind of ['h1', 'title']) {
  for (const [text, paths] of owners[kind]) if (paths.length > 1) problems[kind].push(...paths.map((path) => `${path} shares its ${kind} "${text}" with ${paths.length - 1} other page(s)`))
}
for (const [target, { why, from }] of dead) if (why) problems.link.push(`${target} ${why} (linked from ${from})`)

const summary = Object.entries(problems).map(([kind, list]) => `${kind} ${list.length}`).join(', ')
if (Object.values(problems).some((list) => list.length)) {
  for (const list of Object.values(problems)) {
    for (const line of list.slice(0, 15)) console.error(`check-seo: ${line}`)
    if (list.length > 15) console.error(`check-seo: … and ${list.length - 15} more like this`)
  }
  console.error(`check-seo: ${urls.length} pages, problems: ${summary}`)
  process.exit(1)
}
console.log(`check-seo: ${urls.length} pages, ${dead.size} addresses linked, no problems`)
