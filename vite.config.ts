import react from '@vitejs/plugin-react'
import { defineConfig, runnerImport } from 'vite'
import type { Plugin } from 'vite'

/** Lists worked out at build time: what each module exports, by the file and the name of the export. */
const LISTS: Record<string, { file: string; name: string }> = {
  'virtual:catalogue': { file: 'src/catalogue/build.ts', name: 'catalogue' },
  'virtual:counts': { file: 'src/catalogue/build.ts', name: 'counts' },
  'virtual:glossary': { file: 'src/glossary/data.ts', name: 'GLOSSARY' },
  'virtual:path': { file: 'src/path/tasks/build.ts', name: 'pathIndex' },
}

/** Works out the lists of every topic and every lesson at build time, so /learn and /learning-path do not load all the content files to show them. */
function lists(): Plugin {
  let root = ''
  return {
    name: 'pyclan:lists',
    configResolved(config) {
      root = config.root
    },
    resolveId: (id) => (id in LISTS ? `\0${id}` : undefined),
    async load(id) {
      const list = id.startsWith('\0') ? LISTS[id.slice(1)] : undefined
      if (!list) return
      const { module, dependencies } = await runnerImport<Record<string, unknown>>(`${root}/${list.file}`, { root, configFile: false, logLevel: 'error' })
      for (const file of dependencies) this.addWatchFile(file.startsWith(root) ? file : `${root}/${file}`)
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(module[list.name]))})`
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), lists()],
  // scripts/prerender.mjs reads the manifest to link each page's own files, then removes it.
  build: { manifest: true },
})
