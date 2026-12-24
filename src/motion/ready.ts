let ready = false

/** Loads the animation code. Until it arrives, pages show at once with no entrance. */
export const loadFeatures = () =>
  import('./features').then((m) => {
    ready = true
    return m.default
  })

/**
 * The starting state of an entrance. It is off until the animation code has
 * loaded, so nothing can be left invisible if that file is slow or fails.
 */
export const from = <T,>(state: T): T | false => (ready ? state : false)

export const EASE_OUT = [0.22, 1, 0.36, 1] as const

/** In seconds. The same times as --dur-press, --dur-change and --dur-enter in index.css. */
export const DUR = { press: 0.12, change: 0.18, enter: 0.24 } as const
