// Runs practice code in a Web Worker, so a slow or endless program can't
// freeze the page and can be stopped. src/lib/pythonRunner.ts starts it.
// vercel.json gives /py/ its own Content-Security-Policy. The page's policy
// also allows WebAssembly, because Safari and Firefox can hold a worker to the
// policy of the page that started it, and Pyodide must compile its .wasm file.
import { loadPyodide } from './pyodide/pyodide.mjs'

const OUTPUT_LIMIT = 20_000
const FILE = 'practice.py'
const python = loadPyodide()

/** Drops Pyodide's own frames, so a traceback starts at the reader's code. */
function readable(message) {
  const start = message.indexOf(`  File "${FILE}"`)
  return start < 0 ? message : `Traceback (most recent call last):\n${message.slice(start)}`
}

// `wantsValue` also sends back what the last expression gives, when it is text. The learning path traces programs that way.
self.onmessage = async ({ data: { code, input, wantsValue } }) => {
  let pyodide
  try {
    pyodide = await python
  } catch (error) {
    self.postMessage({ type: 'failed', text: String(error) })
    return
  }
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
