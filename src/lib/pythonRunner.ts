/**
 * Runs Python in the browser with Pyodide, in the worker at public/py/worker.js.
 * Nothing loads until the first run, and the code never leaves the device.
 */

export type RunResult = 'ok' | 'error' | 'stopped' | 'timeout' | 'failed'

interface RunOptions {
  code: string
  /** What input() reads, one line per call. */
  input: string
  onRunning: () => void
  onOutput: (text: string) => void
  onEnd: (result: RunResult) => void
}

type WorkerMessage = { type: 'running' } | { type: 'output'; text: string } | { type: 'done'; ok: boolean } | { type: 'failed'; text: string }

const TIME_LIMIT = 30_000

let worker: Worker | null = null
let endCurrent: ((result: RunResult) => void) | null = null

/** Starts a run and returns a function that stops it. Only one runs at a time, so a new run stops the last. */
export function runPython({ code, input, onRunning, onOutput, onEnd }: RunOptions): () => void {
  endCurrent?.('stopped')
  worker ??= new Worker('/py/worker.js', { type: 'module' })
  const active = worker
  let timer = 0
  let ended = false

  const end = (result: RunResult) => {
    if (ended) return
    ended = true
    window.clearTimeout(timer)
    endCurrent = null
    // Python can't be interrupted from outside, so anything but a normal end drops the worker.
    if (result !== 'ok' && result !== 'error') {
      active.terminate()
      worker = null
    }
    onEnd(result)
  }
  endCurrent = end

  active.onmessage = ({ data }: MessageEvent<WorkerMessage>) => {
    if (data.type === 'running') {
      // The download isn't counted, only the reader's program.
      timer = window.setTimeout(() => end('timeout'), TIME_LIMIT)
      onRunning()
    } else if (data.type === 'output') onOutput(data.text)
    else if (data.type === 'failed') end('failed')
    else end(data.ok ? 'ok' : 'error')
  }
  active.onerror = () => end('failed')
  active.postMessage({ code, input })
  return () => end('stopped')
}
