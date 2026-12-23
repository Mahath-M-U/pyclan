import { useSyncExternalStore } from 'react'

/**
 * A value kept in this browser under one key and shared by every component
 * that uses it, and by other open tabs. `parse` gets the saved text and must
 * drop anything it does not know. `prerendered` is what the built HTML shows.
 */
export function savedStore<T>(key: string, parse: (raw: string | null) => T, prerendered: T) {
  let state: { value: T } | undefined
  const listeners = new Set<() => void>()
  const announce = () => listeners.forEach((l) => l())

  const read = (): T => {
    if (!state) {
      try {
        state = { value: parse(window.localStorage.getItem(key)) }
      } catch {
        state = { value: parse(null) }
      }
    }
    return state.value
  }

  const write = (value: T) => {
    state = { value }
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Without storage it still works for this visit.
    }
    announce()
  }

  /** Another tab changed the value, so this one follows. A null key means all storage was cleared. */
  const onStorage = (e: StorageEvent) => {
    if (e.key !== key && e.key !== null) return
    state = undefined
    announce()
  }

  const subscribe = (listener: () => void) => {
    if (!listeners.size) window.addEventListener('storage', onStorage)
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
      if (!listeners.size) window.removeEventListener('storage', onStorage)
    }
  }

  return { read, write, use: () => useSyncExternalStore(subscribe, read, () => prerendered) }
}
