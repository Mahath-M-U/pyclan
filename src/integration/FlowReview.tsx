import { Wrench } from 'lucide-react'
import { StaggerItem } from '../motion/Motion'
import type { Change } from './change'
import type { Finding, FlowResult, FlowSettings } from './engine'

const ICON = { good: '✓', warn: '!', bad: '✕' }
const CLASS = { good: 'ok', warn: 'warning', bad: 'failed' }
const RANK = { bad: 0, warn: 1, good: 2 }
const n = (x: number) => x.toLocaleString('en-US')

function Fact({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'bad' | 'warn' }) {
  return (
    <div className={tone ? `is-${tone}` : undefined}>
      <dt>{label}</dt>
      {/* The key restarts a short highlight whenever the value changes. */}
      <dd key={value}>{value}</dd>
    </div>
  )
}

export function FlowFacts({ s, r }: { s: FlowSettings; r: FlowResult }) {
  return (
    <dl className="flow-facts">
      <Fact label="Freshness" value={r.freshness} />
      <Fact label="Lost in the outage" value={s.outage ? `${n(r.lost)} records` : 'No outage tested'} tone={s.outage ? (r.lost ? 'bad' : 'good') : undefined} />
      <Fact label="Could arrive twice" value={s.outage ? `${n(r.duplicates)} records` : 'No outage tested'} tone={s.outage ? (r.duplicates ? 'warn' : 'good') : undefined} />
      <Fact label="Data moved a month" value={`${r.monthlyGiB < 1 ? '< 1' : n(Math.round(r.monthlyGiB))} GiB, at 2 KB a record`} />
    </dl>
  )
}

interface FlowReviewProps {
  r: FlowResult
  change?: Change
  /** Offers each finding's fix as a button. Left out in cases, where finding the fix is the exercise. */
  onFix?: (fix: NonNullable<Finding['fix']>) => void
}

export function FlowReview({ r, change, onFix }: FlowReviewProps) {
  const open = r.findings.filter((f) => f.level !== 'good').length
  const list = [...r.findings].sort((a, b) => RANK[a.level] - RANK[b.level])
  return (
    <section className="sim-results flow-review" aria-label="Review">
      <div className="flow-review-head">
        <h4>Review</h4>
        <span className={`flow-score${open ? '' : ' is-clear'}`} key={open}>
          {open ? `${open} to fix` : 'Nothing to fix'}
        </span>
      </div>
      <p className="flow-change" aria-live="polite">
        {change && (change.fixed.length > 0 || change.added.length > 0) && (
          <span key={[...change.fixed, '|', ...change.added].join()} className="flow-change-text">
            {change.fixed.length > 0 && (
              <>
                <strong className="is-good">Fixed by your last change:</strong> {change.fixed.join(', ').toLowerCase()}.{' '}
              </>
            )}
            {change.added.length > 0 && (
              <>
                <strong className="is-bad">New since your last change:</strong> {change.added.join(', ').toLowerCase()}.
              </>
            )}
          </span>
        )}
      </p>
      <ol className="sim-steps">
        {list.map((f, i) => (
          <StaggerItem key={f.title} index={i} className={`sim-step is-${CLASS[f.level]}`}>
            <span className="sim-step-icon" aria-hidden="true">
              {ICON[f.level]}
            </span>
            <div>
              <p className="sim-step-title">{f.title}</p>
              <p className="sim-step-why">{f.detail}</p>
              {onFix && f.fix && (
                <button type="button" className="flow-fix" onClick={() => onFix(f.fix!)}>
                  <Wrench size={13} aria-hidden="true" />
                  {f.fix.label}
                </button>
              )}
            </div>
          </StaggerItem>
        ))}
      </ol>
      <p className="sim-note">Rules of thumb for teaching, not a vendor’s behaviour. Message volumes feed the cost: for example, Pub/Sub delivery is priced per TiB on Google’s pricing page.</p>
    </section>
  )
}
