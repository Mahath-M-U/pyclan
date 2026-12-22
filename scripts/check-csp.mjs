// Fails the build if an inline <script> in dist/index.html is not allowed
// by the sha256 hashes in vercel.json's Content-Security-Policy. Without
// this check, editing the theme script in index.html would silently break
// it in production, because the browser would block it.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8')
const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
const csp = config.headers
  .flatMap((rule) => rule.headers)
  .find((header) => header.key === 'Content-Security-Policy')?.value

if (!csp) {
  console.error('check-csp: no Content-Security-Policy found in vercel.json')
  process.exit(1)
}

// JSON-LD is data, not code: browsers never run it, so the CSP doesn't apply to it.
const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1])
let failed = false
for (const body of inline) {
  const hash = `'sha256-${createHash('sha256').update(body).digest('base64')}'`
  if (!csp.includes(hash)) {
    console.error(`check-csp: inline script is not in the CSP. Add ${hash} to script-src in vercel.json.`)
    failed = true
  }
}
if (failed) process.exit(1)
console.log(`check-csp: ${inline.length} inline script(s) allowed by the CSP`)
