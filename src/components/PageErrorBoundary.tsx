import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

/** True when the browser could not load one of the page's code files, as happens to an open tab after a new release. */
export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error)
  return /dynamically imported module|Importing a module script failed|Failed to fetch|error loading dynamically|ChunkLoadError/i.test(message)
}

/**
 * Keeps one page's failure from blanking the whole site: the header, the
 * sidebar and the footer stay, and the page shows what happened and how to
 * get it back.
 */
export class PageErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Page failed to render', error, info.componentStack)
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    const updated = isChunkLoadError(error)
    return (
      <section className="page-error" role="alert">
        <h1>{updated ? 'PyClan was updated' : 'This page didn’t load'}</h1>
        <p>
          {updated
            ? 'A newer version of the site went live while this tab was open, so this page’s files changed. Reload to get the latest version.'
            : 'Something went wrong while showing this page. Reloading usually fixes it.'}
        </p>
        <div className="page-actions">
          <button type="button" className="button button-accent" onClick={() => window.location.reload()}>
            Reload the page
          </button>
          <a className="button button-outline" href="#/">
            Go to the home page
          </a>
        </div>
      </section>
    )
  }
}
