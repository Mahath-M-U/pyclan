import type { ReactNode } from 'react'
import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { CodeText } from '../../components/CodeText'

interface StepsProps {
  steps: { name: string; what: string }[]
  /** The picture with one step picked out. */
  children: (at: number) => ReactNode
}

/** A walk through a picture: one step in words at a time, with its part of the picture lit. */
export function Steps({ steps, children }: StepsProps) {
  const [at, setAt] = useState(0)
  return (
    <div className="lp-walk">
      <div className="lp-walk-now">
        <div aria-live="polite">
          <h3>
            {at + 1}. {steps[at].name}
          </h3>
          <p>
            <CodeText text={steps[at].what} />
          </p>
        </div>
        <div className="lp-walk-go" role="group" aria-label="Steps of the picture">
          <button type="button" disabled={at === 0} onClick={() => setAt(at - 1)} aria-label="Previous step">
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <span>
            {at + 1} of {steps.length}
          </span>
          <button type="button" disabled={at === steps.length - 1} onClick={() => setAt(at + 1)} aria-label="Next step">
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
      {children(at)}
    </div>
  )
}
