import { useSyncExternalStore } from 'react'

// Kept while the site is open and shared by every diagram, so changing the speed on one changes it on all.
let chosen: number | undefined
const listeners = new Set<() => void>()

export const flowSpeed = () => chosen

function setSpeed(v: number) {
  chosen = v
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** A request through a cloud design has a lot to read at every stop, so it starts at half speed. */
export const CLOUD_SPEED = 0.5

/** A graph of several systems or stages (an AI system, an integration, a chain of documents) starts at three-quarter speed. */
export const COMPOSITE_SPEED = 0.75

/** How fast a diagram plays: 1 is normal, 2 is twice as fast. `usual` holds until the reader chooses a speed. */
export function useFlowSpeed(usual = 1): [number, (v: number) => void] {
  return [useSyncExternalStore(subscribe, flowSpeed, () => undefined) ?? usual, setSpeed]
}
