import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { LIMITS, cleanText } from '../input'

/**
 * Code and text the reader types, kept in IndexedDB: database "pyclan", store
 * "drafts". The privacy and cookies pages (src/data/legal.ts) describe it.
 * When the browser blocks or fills the database, the text stays in memory.
 */
const DB = 'pyclan'
const STORE = 'drafts'
const CHANNEL = 'pyclan:drafts'
/** The most that is kept: characters in one draft, and drafts in all. The oldest go first. */
const MAX = { chars: LIMITS.code, drafts: 200 } as const
/** A draft is written once the reader stops typing for this long. */
const WAIT = 400

/** The drafts typed or read back on this visit that differ from where their editor started. */
const memory = new Map<string, string>()
/** Keys the reader has written on this visit: a read that comes back later must not replace them. */
const written = new Set<string>()
const asked = new Set<string>()
/** Writes that wait for a pause in the typing. No text means the draft is deleted. */
const pending = new Map<string, { text?: string; timer: number }>()
const listeners = new Set<() => void>()
/** Goes up when everything is cleared, so a read that started before is dropped. */
let cleared = 0
let db: IDBDatabase | undefined
let opening: Promise<IDBDatabase | undefined> | undefined
let channel: BroadcastChannel | undefined

const emit = () => listeners.forEach((l) => l())

/** Nothing here when the database is blocked, or when the page is being built. */
function open(): Promise<IDBDatabase | undefined> {
  opening ??= new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB, 1)
      request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'key' }).createIndex('at', 'at')
      request.onsuccess = () => {
        db = request.result
        const gone = () => {
          db?.close()
          db = opening = undefined
        }
        db.onversionchange = gone
        db.onclose = gone
        resolve(db)
      }
      request.onerror = () => resolve(undefined)
    } catch {
      resolve(undefined)
    }
  })
  return opening
}

function trim(base: IDBDatabase) {
  try {
    const store = base.transaction(STORE, 'readwrite').objectStore(STORE)
    const count = store.count()
    count.onsuccess = () => {
      let over = count.result - MAX.drafts
      if (over <= 0) return
      const oldest = store.index('at').openKeyCursor()
      oldest.onsuccess = () => {
        const cursor = oldest.result
        if (!cursor || over-- <= 0) return
        store.delete(cursor.primaryKey)
        cursor.continue()
      }
    }
  } catch {
    // The database closed in between. The next write trims.
  }
}

function put(base: IDBDatabase, key: string, text: string | undefined) {
  try {
    const tx = base.transaction(STORE, 'readwrite')
    if (text === undefined) tx.objectStore(STORE).delete(key)
    else {
      tx.objectStore(STORE).put({ key, text, at: Date.now() })
      tx.oncomplete = () => trim(base)
    }
    tx.commit?.()
  } catch {
    // Full or closed storage: the text is still in memory.
  }
}

function flush(key: string) {
  const job = pending.get(key)
  if (!job) return
  window.clearTimeout(job.timer)
  pending.delete(key)
  // With the database open the write starts at once, so it still happens while the page is leaving.
  if (db) put(db, key, job.text)
  else void open().then((base) => base && put(base, key, job.text))
}

const flushAll = () => [...pending.keys()].forEach(flush)
const onHidden = () => document.visibilityState === 'hidden' && flushAll()

function save(key: string, text: string, initial: string) {
  written.add(key)
  const same = text === initial
  if (same) memory.delete(key)
  else memory.set(key, text)
  window.clearTimeout(pending.get(key)?.timer)
  pending.set(key, { text: same ? undefined : text.slice(0, MAX.chars), timer: window.setTimeout(() => flush(key), WAIT) })
  emit()
}

function load(key: string) {
  if (asked.has(key) || written.has(key)) return
  asked.add(key)
  const age = cleared
  void open().then((base) => {
    if (!base) return
    try {
      const request = base.transaction(STORE).objectStore(STORE).get(key)
      request.onsuccess = () => {
        const text: unknown = (request.result as { text?: unknown } | undefined)?.text
        // What was typed while this was on its way wins.
        if (typeof text !== 'string' || written.has(key) || age !== cleared) return
        memory.set(key, cleanText(text, MAX.chars))
        emit()
      }
    } catch {
      asked.delete(key)
    }
  })
}

/** Drops what this tab holds, so open editors go back to where they started. */
function drop() {
  cleared++
  pending.forEach((job) => window.clearTimeout(job.timer))
  pending.clear()
  memory.clear()
  emit()
}

// Listeners are added by the first editor, never at import: the build has no real window.
function subscribe(listener: () => void) {
  if (!listeners.size) {
    window.addEventListener('pagehide', flushAll)
    document.addEventListener('visibilitychange', onHidden)
    if (!channel && typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(CHANNEL)
      // Another tab cleared the drafts. Without this, a waiting write here would bring one back.
      channel.onmessage = drop
    }
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Deletes every draft, here and in other tabs. False when the database would not do it. */
export async function clearDrafts(): Promise<boolean> {
  drop()
  if (typeof BroadcastChannel !== 'undefined') {
    const tell = new BroadcastChannel(CHANNEL)
    tell.postMessage('cleared')
    tell.close()
  }
  const base = await open()
  if (!base) return true
  return new Promise((resolve) => {
    try {
      const tx = base.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).clear()
      tx.oncomplete = () => resolve(true)
      tx.onabort = () => resolve(false)
    } catch {
      resolve(false)
    }
  })
}

/** How many drafts there are and how large. `onDevice` is false when they only last as long as the page. */
export async function draftStats(): Promise<{ count: number; bytes: number; onDevice: boolean }> {
  const measure = (texts: string[], onDevice: boolean) => ({ count: texts.length, bytes: new Blob(texts).size, onDevice })
  const held = () => measure([...memory.values()], false)
  flushAll()
  const base = await open()
  if (!base) return held()
  return new Promise((resolve) => {
    try {
      const all = base.transaction(STORE).objectStore(STORE).getAll()
      all.onsuccess = () => resolve(measure((all.result as { text?: unknown }[]).map((d) => String(d.text ?? '')), true))
      all.onerror = () => resolve(held())
    } catch {
      resolve(held())
    }
  })
}

/**
 * Text the reader writes, kept on their device so it is still there next time.
 * `key` names the editor, such as "path:python/loops:write-1". Only text that
 * differs from `initial` is kept, and `reset` goes back to it.
 */
export function useDraft(key: string, initial: string): [value: string, set: (v: string) => void, reset: () => void] {
  // The value is looked up by key on every render, so a new key never shows or saves another editor's text.
  const value = useSyncExternalStore(
    subscribe,
    () => memory.get(key) ?? initial,
    () => initial,
  )
  useEffect(() => load(key), [key])
  const set = useCallback((v: string) => save(key, v, initial), [key, initial])
  const reset = useCallback(() => {
    save(key, initial, initial)
    flush(key)
  }, [key, initial])
  return [value, set, reset]
}
