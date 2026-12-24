// Copies the files Pyodide needs at run time next to public/py/worker.js, so
// the practice runner loads Python from this site and not from a CDN. Runs
// before `npm run dev` and `npm run build`; the copies are not committed.
import { cpSync, mkdirSync, statSync, writeFileSync } from 'node:fs'

const from = new URL('../node_modules/pyodide/', import.meta.url)
const to = new URL('../public/py/pyodide/', import.meta.url)

mkdirSync(to, { recursive: true })
for (const file of ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) {
  cpSync(new URL(file, from), new URL(file, to))
}

// The sizes of the files the worker fetches, so it can say how far the download is.
const sizes = Object.fromEntries(['pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'].map((file) => [file, statSync(new URL(file, to)).size]))
writeFileSync(new URL('sizes.mjs', to), `export default ${JSON.stringify(sizes)}\n`)
