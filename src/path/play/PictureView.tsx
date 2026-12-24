import { Suspense, lazy } from 'react'
import { CircleCheck } from 'lucide-react'
import { Placeholder } from '../guide/Placeholder'
import type { Picture } from '../tasks/types'

// Each kind of picture brings its own engine or catalogue, so it loads with the lesson that shows it.
const AgenticPicture = lazy(() => import('./AgenticPicture').then((m) => ({ default: m.AgenticPicture })))
const BlueprintPicture = lazy(() => import('./BlueprintPicture').then((m) => ({ default: m.BlueprintPicture })))
const ProcessView = lazy(() => import('./ProcessView').then((m) => ({ default: m.ProcessView })))
const RunPicture = lazy(() => import('./RunPicture').then((m) => ({ default: m.RunPicture })))
const AuthPicture = lazy(() => import('./AuthPicture').then((m) => ({ default: m.AuthPicture })))
const TopicDemo = lazy(() => import('../../agentic/demos').then((m) => ({ default: m.TopicDemo })))

function draw(of: Picture, whole: boolean) {
  switch (of.type) {
    case 'boxes': {
      if (of.goals)
        return (
          <div className="lp-goals">
            <p className="lp-goals-head">By the end you can</p>
            <ul>
              {of.boxes.map((b) => (
                <li key={b.label}>
                  <CircleCheck size={16} strokeWidth={1.75} aria-hidden="true" />
                  <span>{b.detail}</span>
                </li>
              ))}
            </ul>
          </div>
        )
      const List = of.chain ? 'ol' : 'ul'
      return (
        <List className={of.chain ? 'lp-boxes is-chain' : 'lp-boxes'}>
          {of.boxes.map((b) => (
            <li key={b.label}>
              <strong>{b.label}</strong>
              <span>{b.detail}</span>
            </li>
          ))}
        </List>
      )
    }
    case 'terminal':
      return (
        <pre className="lp-output">{of.lines.join('\n')}</pre>
      )
    case 'agentic':
      return <AgenticPicture id={of.id} whole={whole} />
    case 'blueprint':
      return <BlueprintPicture id={of.id} cloud={of.cloud} whole={whole} />
    case 'process':
      return <ProcessView area={of.area} process={of.process} edge={of.edge} />
    case 'auth':
      return <AuthPicture method={of.method} settings={of.settings} />
    case 'request':
    case 'outage':
      return <RunPicture of={of} />
    case 'demo':
      return <TopicDemo id={of.id} />
  }
}

/** Something to look at. `whole` shows a diagram complete, once the reader has worked out how it goes. */
export function PictureView({ of, whole = false }: { of: Picture; whole?: boolean }) {
  return <Suspense fallback={<Placeholder state="loading" shape="canvas" title="Loading the picture" />}>{draw(of, whole)}</Suspense>
}
