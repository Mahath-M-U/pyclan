import './tab-skeleton.css'

export type TabSkeletonLayout = 'article' | 'library' | 'canvas' | 'diagram' | 'table'

function Bone({ kind = 'line' }: { kind?: string }) {
  return <span className={`tab-bone tab-bone-${kind}`} />
}

function Rows({ count }: { count: number }) {
  return <div className="tab-skeleton-rows">{Array.from({ length: count }, (_, i) => <Bone key={i} />)}</div>
}

function Diagram() {
  return <div className="tab-skeleton-canvas"><Bone kind="node" /><Bone kind="node" /><Bone kind="node" /></div>
}

function Canvas() {
  return (
    <>
      <div className="tab-skeleton-tools"><Bone kind="tool" /><Bone kind="tool" /><Bone kind="tool" /></div>
      <div className="tab-skeleton-workspace">
        <div className="tab-skeleton-box tab-skeleton-palette"><Bone kind="heading" /><Rows count={6} /></div>
        <Diagram />
        <div className="tab-skeleton-box tab-skeleton-inspector"><Bone kind="heading" /><Rows count={4} /></div>
      </div>
    </>
  )
}

function Library() {
  return (
    <div className="tab-skeleton-library">
      <div className="tab-skeleton-box tab-skeleton-palette"><Bone kind="heading" /><Rows count={7} /></div>
      <div className="tab-skeleton-cards">
        {[0, 1, 2, 3].map((i) => (
          <div className="tab-skeleton-box tab-skeleton-card" key={i}>
            <Bone kind="icon" />
            <div><Bone kind="heading" /><Bone /></div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function TabSkeleton({ layout = 'article', label = 'Loading tab content' }: { layout?: TabSkeletonLayout; label?: string }) {
  return (
    <div className={`tab-skeleton is-${layout}`} role="status" aria-label={label}>
      <div className="tab-skeleton-shapes" aria-hidden="true">
        {layout === 'canvas' ? <Canvas /> : layout === 'diagram' ? <Diagram /> : (
          <>
            <Bone kind="title" />
            {layout === 'library' ? <Library /> : (
              <div className="tab-skeleton-box"><Bone kind="heading" /><Rows count={layout === 'table' ? 6 : 3} /></div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
