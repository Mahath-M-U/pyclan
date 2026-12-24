import { useEffect, useState } from 'react'

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'pyclan:theme'
const META_COLORS: Record<Theme, string> = { dark: '#0c0c0e', light: '#ffffff' }

function systemTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

function storedTheme(): Theme | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META_COLORS[theme])
}

/**
 * Follows the device's light or dark setting until the person picks one
 * with the switch; that choice is then remembered in local storage.
 * index.html applies the same logic before React loads, so there's no
 * flash of the wrong theme.
 */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => storedTheme() ?? systemTheme())

  useEffect(() => {
    apply(theme)
  }, [theme])

  // Paper is white, so pages always print in the light colours.
  useEffect(() => {
    const toPaper = () => (document.documentElement.dataset.theme = 'light')
    const toScreen = () => apply(theme)
    window.addEventListener('beforeprint', toPaper)
    window.addEventListener('afterprint', toScreen)
    return () => {
      window.removeEventListener('beforeprint', toPaper)
      window.removeEventListener('afterprint', toScreen)
    }
  }, [theme])

  // Keep following the device setting while no explicit choice is stored.
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: light)')
    const onChange = () => {
      if (!storedTheme()) setTheme(systemTheme())
    }
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const toggle = () => {
    setTheme((current) => {
      const next: Theme = current === 'dark' ? 'light' : 'dark'
      try {
        window.localStorage.setItem(STORAGE_KEY, next)
      } catch {
        // Without storage the switch still works for this visit.
      }
      return next
    })
  }

  /** Forgets the choice, so the page follows the device again at once. */
  const reset = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Without storage there was nothing to remove.
    }
    setTheme(systemTheme())
  }

  return { theme, toggle, reset }
}
