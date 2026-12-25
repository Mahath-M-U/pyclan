import './path-skeleton.css'

/** One grey bar. `w` is its width: a number is in pixels, never wider than its box. */
function Bar({ w, h = 12, round }: { w: number | string; h?: number; round?: boolean }) {
  return <span className="page-skeleton-bar" style={{ width: w, height: h, borderRadius: round ? 999 : undefined }} />
}

function LessonCard({ row }: { row?: boolean }) {
  return (
    <div className={`psk-box psk-card${row ? ' is-row' : ''}`}>
      <Bar w={32} h={32} round />
      <span className="psk-lines is-tight">
        <Bar w={170} h={15} />
        <Bar w={60} h={10} />
      </span>
      <span className="psk-lines psk-card-text">
        <Bar w="94%" />
        <Bar w="70%" />
      </span>
    </div>
  )
}

function Notes({ rows }: { rows: number }) {
  return (
    <div className="psk-box psk-notes">
      <Bar w={90} h={16} />
      {Array.from({ length: rows }, (_, i) => (
        <span className="psk-lines" key={i}>
          <Bar w={110} h={14} />
          <Bar w="96%" />
          <Bar w="62%" />
        </span>
      ))}
    </div>
  )
}

/**
 * A module: its head, its lessons as cards, and the terms. The address says which
 * shape it has. Python and Git modules are a few cards with the terms below. The
 * others start with a project, and have the terms at the side. Cloud and ERP
 * modules have a tab for each platform.
 */
export function ModuleSkeleton({ id }: { id: string }) {
  const track = id.split('-')[0]
  const short = track === 'py' || track === 'git'
  const tabs = track === 'cloud' ? 3 : track === 'erp' ? 2 : 0
  return (
    <div className="psk" aria-hidden="true">
      <div className="psk-up">
        <Bar w={118} h={14} />
      </div>
      <div className="psk-box psk-head">
        <div className="psk-what">
          <Bar w={40} h={40} />
          <span className="psk-lines">
            <Bar w={130} />
            <Bar w={380} h={30} />
            <Bar w={520} h={14} />
          </span>
        </div>
        <div className="psk-lines psk-now">
          <Bar w={150} h={16} />
          <Bar w="100%" h={4} />
          <Bar w="100%" h={40} round />
        </div>
      </div>
      <div className={`psk-cols${short ? ' is-short' : ''}`}>
        <div>
          {tabs > 0 && (
            <div className="psk-tabs">
              {Array.from({ length: tabs }, (_, i) => (
                <Bar key={i} w={84} h={16} />
              ))}
            </div>
          )}
          {!short && (
            <>
              <LessonCard row />
              <div className="psk-group-name">
                <Bar w={130} h={18} />
              </div>
            </>
          )}
          <div className="psk-cards">
            {Array.from({ length: short ? 3 : 6 }, (_, i) => (
              <LessonCard key={i} />
            ))}
          </div>
        </div>
        <div className="psk-more">
          <Notes rows={3} />
          <Notes rows={2} />
        </div>
      </div>
    </div>
  )
}

/** The workspace of a lesson: its phases, the guide, the idea to read first, and the foot. */
export function LessonWorkSkeleton() {
  return (
    <div className="psk psk-work" aria-hidden="true">
      <div className="psk-top">
        <div className="psk-phases">
          {[78, 56, 38, 76, 40].map((w) => (
            <span key={w}>
              <Bar w={24} h={24} round />
              <Bar w={w} h={13} />
            </span>
          ))}
        </div>
        <div className="psk-tools">
          <Bar w={62} h={14} />
          <Bar w={110} h={34} />
        </div>
      </div>
      <div className="psk-box psk-guide">
        <Bar w={420} h={15} />
        <Bar w={150} h={34} round />
      </div>
      <div className="psk-box psk-idea">
        <div className="psk-idea-tabs">
          {[58, 86, 100, 84, 72].map((w) => (
            <Bar key={w} w={w} h={13} />
          ))}
        </div>
        <div className="psk-idea-body">
          <span className="psk-lines">
            <Bar w={640} h={24} />
            <Bar w={820} h={14} />
            <Bar w={480} h={14} />
          </span>
          <span className="psk-lines">
            <Bar w={130} h={14} />
            <Bar w={600} h={14} />
          </span>
          <div className="psk-pairs">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Bar key={i} w="100%" h={64} />
            ))}
          </div>
          <Bar w={560} />
          <div className="psk-turn">
            <Bar w={220} h={12} />
            <Bar w={150} h={40} round />
          </div>
        </div>
      </div>
      <div className="psk-box psk-foot">
        <Bar w={140} h={16} />
        <span>
          <Bar w={100} h={40} round />
          <Bar w={160} h={40} round />
        </span>
      </div>
    </div>
  )
}

/** A lesson, before its title is known. */
export function LessonSkeleton() {
  return (
    <>
      <div className="psk" aria-hidden="true">
        <div className="psk-crumbs">
          <Bar w={220} h={13} />
          <Bar w={72} h={35} round />
        </div>
        <div className="psk-title">
          <Bar w={300} h={28} />
        </div>
      </div>
      <LessonWorkSkeleton />
    </>
  )
}
