// Runs practice code in a Web Worker, so a slow or endless program can't
// freeze the page and can be stopped. src/lib/pythonRunner.ts starts it.
// vercel.json gives /py/ its own Content-Security-Policy. The page's policy
// also allows WebAssembly, because Safari and Firefox can hold a worker to the
// policy of the page that started it, and Pyodide must compile its .wasm file.
import { loadPyodide } from './pyodide/pyodide.mjs'
import SIZES from './pyodide/sizes.mjs'

const OUTPUT_LIMIT = 20_000
const FILE = 'practice.py'

// Counts the bytes of the big files as they arrive, so the page can show how far the download is.
const total = Object.values(SIZES).reduce((a, b) => a + b, 0)
let loaded = 0
let told = -1
const failed = (error) => self.postMessage({ type: 'failed', text: String(error?.message ?? error) })
const download = self.fetch.bind(self)
self.fetch = async (what, options) => {
  const name = new URL(what.url ?? what, self.location.href).pathname.split('/').pop()
  // Pyodide waits forever when one of its files does not arrive, so a failure is told from here.
  const response = await download(what, options).catch((error) => {
    failed(error)
    throw error
  })
  if (!response.ok) failed(`${name} answered ${response.status}`)
  if (!(name in SIZES) || !response.ok || !response.body) return response
  const counted = response.body.pipeThrough(
    new TransformStream({
      transform(chunk, controller) {
        loaded += chunk.byteLength
        const share = Math.min(1, loaded / total)
        if (share - told >= 0.01 || share === 1) {
          told = share
          self.postMessage({ type: 'progress', share })
        }
        controller.enqueue(chunk)
      },
    }),
  )
  // The type stays, because WebAssembly is compiled while it streams in only when it says application/wasm.
  return new Response(counted, { status: response.status, headers: { 'Content-Type': response.headers.get('Content-Type') ?? '' } })
}

/** The smallest WebAssembly module there is. Compiling it throws where the browser or a security policy forbids WebAssembly, and Pyodide would wait forever there. */
function start() {
  new WebAssembly.Module(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]))
  return loadPyodide()
}
const python = (async () => start())()
python.then((pyodide) => self.postMessage({ type: 'ready', version: pyodide.runPython('import platform; platform.python_version()') })).catch(failed)

/** Drops Pyodide's own frames, so a traceback starts at the reader's code. */
function readable(message) {
  const start = message.indexOf(`  File "${FILE}"`)
  return start < 0 ? message : `Traceback (most recent call last):\n${message.slice(start)}`
}

// `wantsValue` also sends back what the last expression gives, when it is text. The learning path traces programs that way.
self.onmessage = async ({ data: { code, input, wantsValue } }) => {
  // The page sends a program only after 'ready'.
  const pyodide = await python
  self.postMessage({ type: 'running' })

  let waiting = ''
  let sent = 0
  let lastSent = 0
  const flush = () => {
    if (waiting) self.postMessage({ type: 'output', text: waiting })
    waiting = ''
    lastSent = Date.now()
  }
  // Output goes out in batches, so a program that prints in a loop can't flood the page.
  const show = (text) => {
    if (sent >= OUTPUT_LIMIT) return
    sent += text.length
    waiting += sent >= OUTPUT_LIMIT ? `${text}\n… output cut here\n` : text
    if (Date.now() - lastSent > 50) flush()
  }
  const stream = () => {
    const decoder = new TextDecoder()
    return {
      write: (bytes) => {
        show(decoder.decode(bytes, { stream: true }))
        return bytes.length
      },
    }
  }
  const lines = input ? input.split('\n') : []
  pyodide.setStdout(stream())
  pyodide.setStderr(stream())
  pyodide.setStdin({
    stdin: () => {
      const line = lines.shift()
      if (line === undefined) return null
      show(`${line}\n`) // As if typed in a terminal.
      return `${line}\n`
    },
  })

  // Fresh names for each run, as when a file is run again.
  const globals = pyodide.toPy({ __name__: '__main__' })
  let ok = true
  try {
    const value = await pyodide.runPythonAsync(code, { globals, filename: FILE })
    if (wantsValue && typeof value === 'string') self.postMessage({ type: 'value', text: value })
    pyodide.runPython('import sys; sys.stdout.flush(); sys.stderr.flush()')
  } catch (error) {
    ok = false
    show(readable(error.message))
  } finally {
    globals.destroy()
  }
  flush()
  self.postMessage({ type: 'done', ok })
}
