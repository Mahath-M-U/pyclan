// Copies the files Pyodide needs at run time next to public/py/worker.js, so
// the practice runner loads Python from this site and not from a CDN. Runs
// before `npm run dev` and `npm run build`; the copies are not committed.
// Their folder has the version in its name, so browsers can keep the files for
// good (vercel.json). current.mjs says which version it is and is always checked.
import { cpSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'

const from = new URL('../node_modules/pyodide/', import.meta.url)
const { version } = JSON.parse(readFileSync(new URL('package.json', from), 'utf8'))
const root = new URL('../public/py/pyodide/', import.meta.url)
const to = new URL(`${version}/`, root)

// Only this script writes here. What is left of an earlier version goes.
rmSync(root, { recursive: true, force: true })
mkdirSync(to, { recursive: true })
for (const file of ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) {
  cpSync(new URL(file, from), new URL(file, to))
}

// The sizes of the files the worker fetches, so it can say how far the download is.
const sizes = Object.fromEntries(['pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'].map((file) => [file, statSync(new URL(file, to)).size]))
writeFileSync(new URL('current.mjs', root), `export { loadPyodide } from './${version}/pyodide.mjs'\nexport default ${JSON.stringify(sizes)}\n`)
