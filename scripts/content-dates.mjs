/**
 * Writes src/seo/dates.json: the day each page's content last changed, for the
 * sitemap and the page's structured data. One file holds the text of many
 * pages, so the date comes from the lines of the page's own entry, by git blame.
 *
 * Vercel and CI build from a shallow clone, where blame would give every line
 * the date of the newest commit. There the script changes nothing, and the
 * committed file is used. A full clone brings it up to date on every build.
 *
 * A page that is put together from many sources (a hub, a tab, a table of all
 * services) has no rule here and gets no date: a wrong one is worse than none.
 */
import { execFile, execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { promisify } from 'node:util'
import { parseSync } from 'vite'

const ROOT = new URL('../', import.meta.url).pathname
const OUT = `${ROOT}src/seo/dates.json`
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()

let shallow = true
try {
  shallow = git('rev-parse', '--is-shallow-repository') !== 'false'
} catch {
  // Not a git repository: a downloaded copy of the source.
}
if (shallow) {
  console.log('content-dates: no full git history here, so src/seo/dates.json stays as it is')
  process.exit(0)
}

/**
 * Where the text of each page is. `by` is the property that names an entry of a
 * list, `keys` says that the entries are the properties of the constant, at that
 * depth, and `call` that each is made by a function whose first argument names it.
 * `also` adds a constant that every entry of the rule shows.
 */
const clouds = ['gcp', 'aws', 'azure']
const RULES = [
  { files: ['data/lessons.ts', 'data/courses.ts'], in: ['lessons', 'courses'], by: 'slug', page: (id) => `/learn/${id}` },
  { files: ['data/cheatsheet.ts'], in: ['cheatSections'], by: 'id', page: (id) => `/cheatsheet/${id}` },
  { files: ['data/idioms.ts'], in: ['idioms'], by: 'id', page: (id) => `/idioms/${id}` },
  { files: ['data/legal.ts'], in: ['legalPages'], keys: 1, also: 'LAST_UPDATED', page: (id) => `/${id}` },
  { files: ['data/agentSkills.ts'], in: ['AGENT_SKILLS'], by: 'id', page: (id) => `/skills/${id}` },
  { files: ['agents/data.ts'], in: ['AGENTS'], by: 'id', page: (id) => `/agents/${id}` },
  { files: ['data/official.ts'], in: ['OFFICIAL_SKILLS', 'OFFICIAL_AGENTS'], by: 'path', page: (path) => `official/${path}` },
  { files: ['git/stories.ts', 'git/moreStories.ts', 'git/deepStories.ts'], in: ['CORE_STORIES', 'MORE_STORIES', 'DEEP_STORIES'], by: 'id', page: (id) => `/git/${id}` },
  { files: ['', 'Compare', 'Extra', 'Lessons', 'Models', 'Teams'].map((x) => `agentic/topics${x}.ts`), in: /_TOPICS(_TEXT)?$/, by: 'id', page: (id) => `/agentic/learn/${id}` },
  { files: ['Compare', 'Extra', 'Lessons', 'Models', 'Teams'].map((x) => `agentic/practice${x}.ts`), in: /_PRACTICE$/, keys: 1, page: (id) => `/agentic/learn/${id}` },
  ...clouds.flatMap((c) => [
    { files: [`platforms/${c}/catalog.ts`, `platforms/${c}/details.ts`], in: /^CATALOG$|_DETAILS$/, keys: 1, page: (kind) => `/${c}/learn/${kind}` },
    { files: [`platforms/${c}/catalog.ts`], in: ['CATALOG'], keys: 1, page: (kind) => `/compare/jobs/${kind}` },
    { files: [`platforms/${c}/reference.ts`], in: /_REFERENCE$/, by: 'id', page: (id) => `/${c}/reference/${id}` },
  ]),
  ...[...clouds, 'sap'].map((c) => ({ files: [`sdk/${c}.ts`], in: /_SDK$/, by: 'kind', page: (kind) => `/${c}/sdk/${kind}` })),
  { files: ['compare/guide.ts'], in: ['GUIDE', 'ALSO'], keys: 1, page: (kind) => `/compare/jobs/${kind}` },
  { files: ['compare/guide.ts'], in: ['COST_NOTES'], keys: 1, page: (kind) => `/compare/cost/${kind}` },
  { files: ['explorer/pricing.ts'], in: ['PRICE_BOOK'], keys: 2, page: (kind) => `/compare/cost/${kind}` },
  { files: ['integration/data.ts'], in: ['STYLES'], by: 'id', page: (id) => `/integration/styles/${id}` },
  { files: ['integration/styleGuides.ts'], in: ['GUIDES'], keys: 1, page: (id) => `/integration/styles/${id}` },
  { files: ['integration/agentPatterns.ts'], in: ['AGENT_PATTERNS'], by: 'id', page: (id) => `/integration/agents/${id}` },
  { files: ['integration/connectDesigns.ts'], in: ['CONNECT_DESIGNS'], by: 'id', page: (id) => `/integration/designs/${id}` },
  { files: ['integration/connectCases.ts'], in: ['WRITTEN'], by: 'id', page: (id) => `/integration/challenges/${id}` },
  { files: ['blueprints/data.ts', 'blueprints/erpDesigns.ts', 'blueprints/platformDesigns.ts'], in: /_DESIGNS$/, by: 'id', page: (id) => `/blueprints/${id}` },
  { files: ['path/modules.ts'], in: ['MODULES'], by: 'id', page: (id) => `/learning-path/${id}` },
  { files: ['path/more/modules.ts'], in: ['MORE'], call: 'module', page: (id) => `/learning-path/${id}` },
  // A lesson's address starts with its module, so these go by the lesson's id.
  { files: ['aiBuild', 'aiMeasure', 'cloudBuild', 'cloudRun', 'erpPeople', 'erpProduce', 'erpTrade', 'git', 'pythonData', 'pythonLarger', 'pythonTools'].map((x) => `path/more/${x}.ts`), in: /./, by: 'id', named: /\//, page: (id) => `lesson/${id}` },
  ...[...clouds, 'sap', 'infor'].map((c) => ({ files: [`path/tasks/certs/${c}.ts`], in: ['LESSONS'], by: 'id', page: (id) => `lesson/${c}-cert/${id}` })),
  { files: ['certsCloud', 'certsErp', 'certsErpAsks'].map((x) => `path/depth/content/${x}.ts`), in: /./, keys: 1, named: /-cert\//, page: (id) => `lesson/${id}` },
]

const nameOf = (key) => key?.name ?? key?.value
const unwrap = (node) => (/^TS(As|Satisfies)Expression$/.test(node?.type) ? unwrap(node.expression) : node)

/** The entries of one constant, each with its place in the file. */
function entries(rule, init) {
  const found = []
  const properties = (node, depth) => {
    for (const p of unwrap(node)?.properties ?? []) {
      if (p.type !== 'Property') continue
      if (depth > 1) properties(p.value, depth - 1)
      else found.push([nameOf(p.key), p])
    }
  }
  const walk = (node) => {
    if (!node || typeof node !== 'object') return
    if (Array.isArray(node)) return node.forEach(walk)
    if (rule.by && node.type === 'ObjectExpression') {
      const name = node.properties.find((p) => p.type === 'Property' && nameOf(p.key) === rule.by)?.value
      // Some names are templates that start with a constant of the same file: `${REVIEW}/comment-analyzer.md`.
      const text = name?.type === 'TemplateLiteral' ? name.quasis.map((q, i) => q.value.cooked + (name.expressions[i] ? (rule.constants[name.expressions[i].name] ?? '?') : '')).join('') : name?.value
      // An entry's own parts can have ids too, so the search stops here.
      if (typeof text === 'string') return found.push([text, node])
    }
    if (rule.call && node.type === 'CallExpression' && node.callee.name === rule.call) return found.push([node.arguments[0].value, node])
    for (const value of Object.values(node)) walk(value)
  }
  if (rule.keys) properties(init, rule.keys)
  else walk(init)
  return found.filter(([name]) => !rule.named || rule.named.test(name))
}

/** The day each line was last changed, where its author was. A line that is not committed yet counts as today. */
async function blame(file) {
  const { stdout } = await promisify(execFile)('git', ['blame', '-w', '-M', '--line-porcelain', '--', file], { cwd: ROOT, maxBuffer: 1 << 28 })
  const days = []
  let time = 0
  for (const line of stdout.split('\n')) {
    if (line.startsWith('author-time ')) time = Number(line.slice(12))
    else if (line.startsWith('author-tz ')) {
      const [, sign, h, m] = line.match(/([+-])(\d\d)(\d\d)/)
      days.push(new Date((time + (sign === '-' ? -1 : 1) * (h * 3600 + m * 60)) * 1000).toISOString().slice(0, 10))
    }
  }
  return days
}

async function read(file) {
  const path = `src/${file}`
  const source = readFileSync(ROOT + path, 'utf8')
  const starts = [0]
  for (let i = source.indexOf('\n'); i >= 0; i = source.indexOf('\n', i + 1)) starts.push(i + 1)
  const lineAt = (offset) => starts.findLastIndex((s) => s <= offset)
  const constants = parseSync(path, source).program.body.flatMap((n) => (n.declaration ?? n).declarations ?? [])
  const days = await blame(path)
  return { constants, newest: ({ start, end }) => days.slice(lineAt(start), lineAt(end - 1) + 1).sort().at(-1) }
}

const files = new Map([...new Set(RULES.flatMap((r) => r.files))].map((f) => [f, read(f)]))
const dates = {}
for (const rule of RULES) {
  let count = 0
  for (const name of rule.files) {
    const { constants, newest } = await files.get(name)
    const texts = Object.fromEntries(constants.map((c) => [c.id.name, c.init?.value]))
    const extra = rule.also && newest(constants.find((c) => c.id.name === rule.also))
    for (const c of constants.filter((c) => (rule.in instanceof RegExp ? rule.in.test(c.id.name) : rule.in.includes(c.id.name)))) {
      for (const [id, node] of entries({ ...rule, constants: texts }, c.init)) {
        const page = rule.page(id)
        dates[page] = [dates[page], newest(node), extra].filter(Boolean).sort().at(-1)
        count++
      }
    }
  }
  if (!count) throw new Error(`content-dates: nothing found in ${rule.files.join(', ')}. Was a constant renamed?`)
}

const text = `${JSON.stringify(Object.fromEntries(Object.entries(dates).sort(([a], [b]) => (a < b ? -1 : 1))), null, 2)}\n`
writeFileSync(OUT, text)
console.log(`content-dates: ${Object.keys(dates).length} dates written to src/seo/dates.json`)
