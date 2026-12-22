// Copies the files Pyodide needs at run time next to public/py/worker.js, so
// the practice runner loads Python from this site and not from a CDN. Runs
// before `npm run dev` and `npm run build`; the copies are not committed.
import { cpSync, mkdirSync } from 'node:fs'

const from = new URL('../node_modules/pyodide/', import.meta.url)
const to = new URL('../public/py/pyodide/', import.meta.url)

mkdirSync(to, { recursive: true })
for (const file of ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) {
  cpSync(new URL(file, from), new URL(file, to))
}
