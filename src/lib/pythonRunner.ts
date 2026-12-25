/**
 * Runs Python in the browser with Pyodide, in the worker at public/py/worker.js.
 * Nothing loads until the first run, and the code never leaves the device.
 */
import { useSyncExternalStore } from 'react'

export type RunResult = 'ok' | 'error' | 'stopped' | 'timeout' | 'failed'

interface RunOptions {
  code: string
  /** What input() reads, one line per call. */
  input: string
  /** How much of Python has been downloaded, from 0 to 1. Called only while it loads. */
  onProgress?: (share: number) => void
  onRunning: () => void
  onOutput: (text: string) => void
  /** Gets what the last expression gives, when it is text. */
  onValue?: (text: string) => void
  /** `reason` says in plain words why Python could not load. */
  onEnd: (result: RunResult, reason?: string) => void
}

type WorkerMessage =
  | { type: 'progress'; share: number }
  /** `version` is missing when the browser still has an older worker file. */
  | { type: 'ready'; version?: string }
  | { type: 'running' }
  | { type: 'output'; text: string }
  | { type: 'value'; text: string }
  | { type: 'done'; ok: boolean }
  | { type: 'failed'; text: string }

const TIME_LIMIT = 30_000
/** The download has stopped when nothing arrives for this long. */
const STALL_LIMIT = 30_000
/** Once everything is here, a slow phone still needs time to compile it. */
const START_LIMIT = 90_000

const WORKER_URL = '/py/worker.js'

interface TrustedTypePolicyFactory {
  createPolicy(name: string, rules: { createScriptURL: (url: string) => string }): { createScriptURL(url: string): unknown }
}

/**
 * The CSP requires Trusted Types, so a script URL must come from a policy.
 * This one allows the practice worker and nothing else.
 */
const workerPolicy = (globalThis as unknown as { trustedTypes?: TrustedTypePolicyFactory }).trustedTypes?.createPolicy('pyclan-worker', {
  createScriptURL: (url) => {
    if (url !== WORKER_URL) throw new TypeError(`Blocked script URL: ${url}`)
    return url
  },
})

function startWorker(): Worker {
  const url = workerPolicy ? (workerPolicy.createScriptURL(WORKER_URL) as string) : WORKER_URL
  return new Worker(url, { type: 'module' })
}

/** What went wrong while loading, in words that say what to do. */
function reasonFor(text: string): string {
  if (typeof WebAssembly === 'undefined') return 'This browser has WebAssembly switched off, and Python needs it. On an iPhone or a Mac, Lockdown Mode does that. Try another browser.'
  if (/unsafe-eval|content security policy|CSP/i.test(text)) return 'The page is older than the site. Reload the page and run it again.'
  if (/stalled/.test(text)) return 'The download stopped. Check your connection and run it again.'
  if (/memory/i.test(text)) return 'This device has too little free memory for Python. Close some tabs and run it again.'
  return 'Python could not load. Check your connection and run it again.'
}

/** Python on its way or ready in one worker. It is shared by all runs, and stopping a run does not stop the download. */
interface Python {
  worker: Worker
  ready: boolean
  share: number
  /** The run that waits for it or uses it. */
  onMessage?: (message: WorkerMessage) => void
}

let python: Python | null = null

function drop(p: Python) {
  p.worker.terminate()
  if (python === p) python = null
}

function load(again = true): Python {
  const p: Python = { worker: startWorker(), ready: false, share: 0 }
  let timer = 0
  const fail = (text: string) => {
    window.clearTimeout(timer)
    const run = p.onMessage
    drop(p)
    // One more try by itself: a short break in the connection is the usual cause.
    if (!p.ready && again && !/stalled|unsafe-eval/.test(text) && typeof WebAssembly !== 'undefined') {
      python = load(false)
      python.onMessage = run
    } else run?.({ type: 'failed', text })
  }
  const watch = () => {
    window.clearTimeout(timer)
    timer = window.setTimeout(() => fail('stalled'), p.share < 1 ? STALL_LIMIT : START_LIMIT)
  }
  watch()
  p.worker.onmessage = ({ data }: MessageEvent<WorkerMessage>) => {
    if (data.type === 'failed') return fail(data.text)
    if (data.type === 'progress') {
      p.share = data.share
      watch()
    } else if (data.type === 'ready') {
      p.ready = ready = true
      version = data.version ?? ''
      for (const tell of waiting) tell()
      window.clearTimeout(timer)
    }
    p.onMessage?.(data)
  }
  p.worker.onerror = (e) => fail(e.message ?? '')
  return p
}

/** Whether Python has been downloaded, so another run starts at once. */
export const pythonReady = () => ready
let ready = false

let version = ''
const waiting = new Set<() => void>()
const subscribe = (tell: () => void) => {
  waiting.add(tell)
  return () => void waiting.delete(tell)
}

/** The Python that runs the code, as it names itself, such as "Python 3.14.2". Empty until it has loaded, and then it shows at once. */
export const usePythonName = () => useSyncExternalStore(subscribe, () => version && `Python ${version}`, () => '')

let endCurrent: ((result: RunResult) => void) | null = null

/** Starts a run and returns a function that stops it. Only one runs at a time, so a new run stops the last. */
export function runPython({ code, input, onProgress, onRunning, onOutput, onValue, onEnd }: RunOptions): () => void {
  endCurrent?.('stopped')
  python ??= load()
  let timer = 0
  let started = false
  let ended = false

  const end = (result: RunResult, reason?: string) => {
    if (ended) return
    ended = true
    window.clearTimeout(timer)
    endCurrent = null
    if (python) {
      python.onMessage = undefined
      // Python can't be interrupted from outside, so a program that was cut off takes its worker with it. A download goes on.
      if (started && result !== 'ok' && result !== 'error') drop(python)
    }
    onEnd(result, reason)
  }
  endCurrent = end

  const start = () => {
    started = true
    python!.worker.postMessage({ code, input, wantsValue: !!onValue })
  }
  python.onMessage = (data) => {
    if (data.type === 'progress') onProgress?.(data.share)
    else if (data.type === 'ready') start()
    else if (data.type === 'running') {
      // The download isn't counted, only the reader's program.
      timer = window.setTimeout(() => end('timeout'), TIME_LIMIT)
      onRunning()
    } else if (data.type === 'output') onOutput(data.text)
    else if (data.type === 'value') onValue?.(data.text)
    else if (data.type === 'failed') end('failed', reasonFor(data.text))
    else end(data.ok ? 'ok' : 'error')
  }
  if (python.ready) start()
  else if (python.share) onProgress?.(python.share)
  return () => end('stopped')
}
