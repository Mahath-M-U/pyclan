import { CaseView } from '../../auth/AuthPage'
import { AUTH_CHALLENGES } from '../../auth/challenges'
import type { TaskProps } from './TaskProps'

/** A sign-in that leaks, with settings to put it right. */
export function AuthTask({ task, onSolved }: TaskProps<'auth'>) {
  const ch = AUTH_CHALLENGES.find((c) => c.id === task.challenge)
  return ch?.kind === 'case' ? (
    <div className="lp-lab">
      <CaseView ch={ch} onSolved={onSolved} />
    </div>
  ) : null
}
