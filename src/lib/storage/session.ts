import { useCallback, useSyncExternalStore } from 'react'

/**
 * View state kept in sessionStorage, for this tab only. Every key starts with
 * "pyclan:". When the browser blocks storage it lasts as long as the page.
 */
const PREFIX = 'pyclan:'
/** A view is a few words. Anything much longer was not written here. */
const MAX = 10_000

/** What is stored under each key that was asked for, parsed once so it keeps its identity. */
const cache = new Map<string, unknown>()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function read(key: string): unknown {
  if (!cache.has(key)) {
    let value: unknown
    try {
      const raw = window.sessionStorage.getItem(key)
      if (raw !== null && raw.length <= MAX) value = JSON.parse(raw)
    } catch {
      // Blocked or damaged: there is nothing to go back to.
    }
    cache.set(key, value)
  }
  return cache.get(key)
}

/** Whether what was read back has the shape of the initial value. */
function fits(value: unknown, like: unknown): boolean {
  if (value === undefined) return false
  if (like === null || like === undefined) return value === null || ['string', 'number', 'boolean'].includes(typeof value)
  if (Array.isArray(like)) return Array.isArray(value) && (!like.length || value.every((v) => fits(v, like[0])))
  if (typeof like === 'object') return !!value && typeof value === 'object' && !Array.isArray(value) && Object.entries(like).every(([k, v]) => fits((value as Record<string, unknown>)[k], v))
  return typeof value === typeof like
}

function write(key: string, value: unknown) {
  cache.set(key, value)
  try {
    if (value === undefined) window.sessionStorage.removeItem(key)
    else window.sessionStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Without storage it is still remembered until the page is left.
  }
  emit()
}

/** What is kept under a key, for code outside React. The caller checks its shape. */
export const readSession = (key: string): unknown => read(PREFIX + key)
export const writeSession = (key: string, value: unknown) => write(PREFIX + key, value)

function storedKeys(): string[] {
  try {
    return Object.keys(window.sessionStorage).filter((k) => k.startsWith(PREFIX))
  } catch {
    return []
  }
}

/** How many views are remembered, and how large they are. */
export function sessionStats(): { count: number; bytes: number } {
  const held = [...cache].filter(([, v]) => v !== undefined).map(([k]) => k)
  const keys = [...new Set([...storedKeys(), ...held])]
  return { count: keys.length, bytes: new Blob(keys.map((k) => JSON.stringify(read(k)) ?? '')).size }
}

/** Forgets every remembered view. What is open goes back to how it starts. */
export function clearSession() {
  const keys = storedKeys()
  cache.clear()
  try {
    keys.forEach((k) => window.sessionStorage.removeItem(k))
  } catch {
    // Storage is blocked, so nothing was kept there.
  }
  emit()
}

/**
 * Like useState, but remembered for this browser tab: which step or view the
 * reader had open. What is read back must have the same shape as `initial`;
 * a caller with a fixed set of values still checks that it is one of them.
 */
export function useSessionState<T>(key: string, initial: T): [T, (v: T) => void] {
  const full = key.startsWith(PREFIX) ? key : PREFIX + key
  const kept = useSyncExternalStore(
    subscribe,
    () => {
      const value = read(full)
      return fits(value, initial) ? (value as T) : undefined
    },
    () => undefined,
  )
  const set = useCallback((v: T) => write(full, v), [full])
  return [kept === undefined ? initial : kept, set]
}
