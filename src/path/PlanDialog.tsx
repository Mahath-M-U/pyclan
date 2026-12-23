import { useEffect, useId, useRef, useState } from 'react'
import { ArrowRight, X } from 'lucide-react'
import { TOPICS } from './modules'
import type { Topic } from './modules'
import { lessonsFor, modulesFor } from './course'
import { ALL_TOPICS } from './progress'
import { TopicIcon } from './TopicIcon'

const GROUPS = [...new Set(TOPICS.map((t) => t.group))]
/** Every other track uses Python, so a first plan starts with it. */
const FIRST_PLAN: Topic[] = ['python']

interface PlanDialogProps {
  open: boolean
  plan: Topic[] | null
  onClose: () => void
  onSave: (plan: Topic[]) => void
}

/** Asks what the reader wants to learn. Only that is shown on the path and counted in the score. */
export function PlanDialog({ open, plan, onClose, onSave }: PlanDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const id = useId()
  const [picked, setPicked] = useState<Topic[]>(plan ?? FIRST_PLAN)

  // Each opening starts from the saved plan, not from choices that were closed without saving.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setPicked(plan ?? FIRST_PLAN)
  }

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      d.showModal()
      // The question first, not the close button.
      title.current?.focus()
    }
    if (!open && d.open) d.close()
  }, [open])

  const toggle = (t: Topic) => setPicked((was) => (was.includes(t) ? was.filter((x) => x !== t) : [...was, t]))
  const lessons = modulesFor(picked).flatMap((m) => lessonsFor(m.id, picked))
  const all = picked.length === ALL_TOPICS.length

  return (
    <dialog ref={ref} className="plan-dialog" aria-labelledby={id} aria-describedby={`${id}-why`} onClose={onClose} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form
        className="plan-dialog-in"
        onSubmit={(e) => {
          e.preventDefault()
          if (picked.length) onSave(picked)
        }}
      >
        <header className="plan-dialog-head">
          <div>
            <h2 id={id} ref={title} tabIndex={-1}>What do you plan to learn?</h2>
            <p id={`${id}-why`}>Your path shows only what you pick, and your PyXP score counts only that. You can change it at any time.</p>
          </div>
          <button type="button" className="side-panel-close" onClick={onClose} aria-label="Close without changing the plan">
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="plan-dialog-body">
          {GROUPS.map((g) => (
            <fieldset key={g} className="plan-group">
              <legend>{g}</legend>
              <div className="plan-options">
                {TOPICS.filter((t) => t.group === g).map((t) => {
                  const on = picked.includes(t.id)
                  return (
                    <label key={t.id} className={on ? 'plan-option is-on' : 'plan-option'}>
                      {/* Hidden from sight only: keyboards and screen readers still use it. */}
                      <input type="checkbox" className="visually-hidden" checked={on} onChange={() => toggle(t.id)} />
                      <TopicIcon id={t.id} size={18} />
                      <span className="plan-option-text">
                        {t.label}
                        <small>{t.what}</small>
                      </span>
                    </label>
                  )
                })}
              </div>
            </fieldset>
          ))}
        </div>

        <footer className="plan-dialog-foot">
          <p role="status">{picked.length ? `${lessons.length} ${lessons.length === 1 ? 'lesson' : 'lessons'}` : 'Pick at least one topic'}</p>
          <button type="button" className="button button-outline" onClick={() => setPicked(all ? [] : ALL_TOPICS)}>
            {all ? 'Clear all' : 'Pick all'}
          </button>
          <button type="submit" className="button button-accent" disabled={!picked.length}>
            {plan ? 'Save plan' : 'Start my path'}
            <ArrowRight aria-hidden="true" />
          </button>
        </footer>
      </form>
    </dialog>
  )
}
