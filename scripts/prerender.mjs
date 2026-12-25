// Writes one HTML file per page into dist/, with the page's own title,
// description, canonical address, structured data and content, so search
// engines, link previews and AI crawlers can read it without running
// JavaScript. Also writes sitemap.xml, llms.txt (a plain list of the pages for
// AI tools), Markdown copies of the Python content, the shell for addresses
// that are not prerendered (app.html) and the not-found page (404.html). Runs after
// `vite build`; vercel.json decides which addresses use the shell.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const dist = join(root, 'dist')
const temp = join(root, 'node_modules/.prerender')

process.env.NODE_ENV = 'production'
await build({
  root,
  logLevel: 'warn',
  build: { ssr: 'src/entry-prerender.tsx', outDir: temp, emptyOutDir: true, copyPublicDir: false, manifest: false },
})
const { files, pages, prepare, render, SITE } = await import(pathToFileURL(join(temp, 'entry-prerender.js')).href)
await prepare()

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

const template = readFileSync(join(dist, 'index.html'), 'utf8')

const manifest = JSON.parse(readFileSync(join(dist, '.vite/manifest.json'), 'utf8'))

/** Link tags for a page that loads on demand. Without its styles, the page would move when they arrive. */
function assetLinks(files) {
  const styles = new Set()
  const scripts = new Set()
  const visit = (key) => {
    const chunk = manifest[key]
    if (!chunk) throw new Error(`prerender: ${key} is not in the build manifest`)
    if (scripts.has(chunk.file)) return
    scripts.add(chunk.file)
    chunk.css?.forEach((css) => styles.add(css))
    chunk.imports?.forEach(visit)
  }
  files.forEach(visit)
  return [
    ...[...styles].map((href) => `<link rel="stylesheet" crossorigin href="/${href}">`),
    ...[...scripts].map((href) => `<link rel="modulepreload" crossorigin href="/${href}">`),
  ].filter((tag) => !template.includes(tag.match(/href="([^"]+)"/)[1]))
}

/** Replaces exactly one match, so a change to index.html can't silently drop a tag. */
function swap(html, pattern, replacement) {
  const count = html.match(new RegExp(pattern, 'g'))?.length ?? 0
  if (count !== 1) throw new Error(`prerender: expected one match for ${pattern} in index.html, found ${count}`)
  return html.replace(pattern, () => replacement)
}

const setMeta = (html, attribute, name, content) =>
  swap(html, new RegExp(`<meta\\s+${attribute}="${name}"\\s+content="[^"]*"\\s*/?>`), `<meta ${attribute}="${name}" content="${escape(content)}" />`)

function write(file, html) {
  const target = join(dist, file)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, html)
}

const urlOf = (path) => SITE + path
const markdownPath = (path) => (path === '/cheatsheet' ? '/python-cheat-sheet.md' : `${path}.md`)

const seen = { title: new Map(), description: new Map() }
const warnings = []

for (const page of pages) {
  const { path, seo, markdown } = page
  const url = urlOf(path)
  const { html: content, jsonLd, files } = render(page)
  if (!/<h1[\s>]/.test(content)) throw new Error(`prerender: ${path} has no <h1>`)
  if (content.includes('gcp-loading')) throw new Error(`prerender: ${path} rendered its loading line instead of the page`)
  if (content.includes('aria-label="Loading tab content"')) throw new Error(`prerender: ${path} rendered a tab skeleton instead of its content`)

  for (const key of ['title', 'description']) {
    if (seen[key].has(seo[key])) throw new Error(`prerender: ${path} and ${seen[key].get(seo[key])} have the same ${key}`)
    seen[key].set(seo[key], path)
  }
  if (seo.title.length > 65) warnings.push(`${path}: title has ${seo.title.length} characters`)
  if (seo.description.length > 160) warnings.push(`${path}: description has ${seo.description.length} characters`)

  let html = swap(template, /<title>[^<]*<\/title>/, `<title>${escape(seo.title)}</title>`)
  html = setMeta(html, 'name', 'description', seo.description)
  html = setMeta(html, 'property', 'og:title', seo.title)
  html = setMeta(html, 'property', 'og:description', seo.description)
  html = setMeta(html, 'name', 'twitter:title', seo.title)
  html = setMeta(html, 'name', 'twitter:description', seo.description)
  // "<" is escaped so that no text can close the script element.
  const data = JSON.stringify(jsonLd).replaceAll('<', '\\u003c')
  const alternate = markdown ? `    <link rel="alternate" type="text/markdown" href="${escape(urlOf(markdownPath(path)))}" />\n` : ''
  html = swap(
    html,
    /<\/head>/,
    `  <link rel="canonical" href="${escape(url)}" />\n    <meta property="og:url" content="${escape(url)}" />\n    <script type="application/ld+json">${data}</script>\n${alternate}${assetLinks(files).map((tag) => `    ${tag}\n`).join('')}  </head>`,
  )
  // The Content-Security-Policy blocks style attributes in HTML. The app sets them when it starts.
  const body = content.replace(/ style="[^"]*"/g, '')
  html = swap(html, /<div id="root"><\/div>/, `<div id="root">${body}</div>`)
  html = swap(html, /<noscript>[\s\S]*?<\/noscript>/, '<noscript><p>The simulators, consoles and search on this page need JavaScript.</p></noscript>')
  write(path === '/' ? 'index.html' : `${path.slice(1)}/index.html`, html)
  if (markdown) write(markdownPath(path).slice(1), markdown)
}

for (const [path, text] of files) write(path.slice(1), text)

write('app.html', template)
write('404.html', swap(template, /<\/head>/, '  <meta name="robots" content="noindex" />\n  </head>'))
write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
    .map(({ path, lastmod }) => `  <url><loc>${escape(SITE + path)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`)
    .join('\n')}\n</urlset>\n`,
)
const groups = Map.groupBy(pages, (page) => page.group)
write(
  'llms.txt',
  [
    '# PyClan Learn',
    '',
    '> A free, interactive place to learn Python, with a cheat sheet, short tutorials and code that runs in the browser, plus practice for Git, cloud, AI and ERP systems. No account, no ads and no tracking.',
    '',
    'Most of the content was generated with AI and may contain mistakes. The Python examples are run to check what they print. Lessons and content are dedicated to the public domain under CC0 1.0.',
    '',
    ...[...groups].flatMap(([group, list]) => [
      `## ${group}`,
      '',
      ...list.map(({ path, seo, markdown }) => `- [${seo.title.replace(/ · PyClan$/, '')}](${urlOf(markdown ? markdownPath(path) : path)}): ${seo.description}`),
      '',
    ]),
  ].join('\n'),
)
rmSync(temp, { recursive: true, force: true })
rmSync(join(dist, '.vite'), { recursive: true, force: true })
for (const warning of warnings) console.warn(`prerender: ${warning}`)
console.log(`prerender: ${pages.length} pages, sitemap.xml and llms.txt written`)
