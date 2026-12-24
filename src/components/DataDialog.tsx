import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Trash2, X } from 'lucide-react'
import { FEATURES } from '../config/features'
import { clearDrafts, draftStats } from '../lib/storage/drafts'
import { clearSession, sessionStats } from '../lib/storage/session'
import { byId, trackOf } from '../path/course'
import { TRACKS, moduleById } from '../path/modules'
import type { TrackId } from '../path/modules'
import { forgetLessons, forgetPath, forgetPlan, useProgress } from '../path/progress'
import './DataDialog.css'

interface DataDialogProps {
  open: boolean
  onClose: () => void
  onResetTheme: () => void
  savedCount: number
  onClearSaved: () => void
}

interface Item {
  id: string
  name: string
  what: string
  where: string
  /** How much there is. Empty when nothing is stored. */
  amount: string
  /** A part of the item above it. */
  part?: boolean
}

const many = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`
const size = (bytes: number) => (bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`)
const trackId = (id: TrackId) => `progress:${id}`
const trackOfLesson = (lesson: string) => {
  const module = moduleById(byId.get(lesson)?.module ?? '')
  return module && trackOf(module).id
}

/** The text stored under a key, or null. Also null when the browser blocks storage. */
function stored(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function blocked() {
  try {
    window.localStorage.getItem('pyclan:theme')
    return false
  } catch {
    return true
  }
}

/** Everything left under the site's name, such as a key an earlier version wrote. */
function removeAll() {
  try {
    Object.keys(window.localStorage)
      .filter((k) => k.startsWith('pyclan:'))
      .forEach((k) => window.localStorage.removeItem(k))
  } catch {
    // Storage is blocked, so there is nothing to remove.
  }
}

/** "Your data": what PyClan keeps in this browser, and a way to delete any of it. */
export function DataDialog({ open, onClose, onResetTheme, savedCount, onClearSaved }: DataDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const keep = useRef<HTMLButtonElement>(null)
  const id = useId()
  const progress = useProgress()
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set())
  /** What waits for the reader to confirm it. */
  const [asking, setAsking] = useState<'picked' | 'all'>()
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState('')
  const [drafts, setDrafts] = useState<Awaited<ReturnType<typeof draftStats>>>()
  /** Goes up after a deletion, so the amounts are read again. */
  const [round, setRound] = useState(0)

  // Each opening starts with nothing ticked and no question waiting.
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setPicked(new Set())
      setAsking(undefined)
      setResult('')
    }
  }

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      d.showModal()
      // The title first, not the close button.
      title.current?.focus()
    }
    if (!open && d.open) d.close()
  }, [open])

  useEffect(() => {
    if (!open) return
    let gone = false
    void draftStats().then((stats) => !gone && setDrafts(stats))
    return () => {
      gone = true
    }
  }, [open, round])

  // The safe answer has the focus, so Enter does not delete by accident.
  useEffect(() => {
    if (asking) keep.current?.focus()
  }, [asking])

  const tracks = TRACKS.map((t) => {
    const lessons = Object.keys(progress.solved).filter((l) => trackOfLesson(l) === t.id)
    const steps = lessons.reduce((sum, l) => sum + progress.solved[l].length, 0)
    const opened = !!progress.last && trackOfLesson(progress.last) === t.id
    return { track: t, lessons, opened, steps }
  }).filter((t) => t.steps || t.opened)
  const steps = tracks.reduce((sum, t) => sum + t.steps, 0)
  const session = open ? sessionStats() : { count: 0, bytes: 0 }
  const theme = open ? stored('pyclan:theme') : null

  const items: Item[] = [
    {
      id: 'progress',
      name: 'Learning progress',
      what: 'Steps you have done and the lesson you opened last.',
      where: 'Local storage',
      amount: tracks.length ? many(steps, 'step') : '',
    },
    ...tracks.map((t) => ({
      id: trackId(t.track.id),
      name: t.track.label,
      what: '',
      where: '',
      amount: t.steps ? `${many(t.steps, 'step')} in ${many(t.lessons.length, 'lesson')}` : 'Last opened lesson',
      part: true,
    })),
    {
      id: 'plan',
      name: 'Learning plan',
      what: 'The topics you chose. Without it, the path shows everything.',
      where: 'Local storage',
      amount: progress.plan ? many(progress.plan.length, 'topic') : '',
    },
    {
      id: 'drafts',
      name: 'Your code and typed text',
      what: 'What you typed in practice editors.',
      where: drafts && !drafts.onDevice ? 'This page only' : 'IndexedDB, database “pyclan”',
      amount: drafts?.count ? `${many(drafts.count, 'draft')}, ${size(drafts.bytes)}` : '',
    },
    {
      id: 'view',
      name: 'Open views',
      what: 'Which step or tab you had open.',
      where: 'Session storage, this tab',
      amount: session.count ? `${many(session.count, 'item')}, ${size(session.bytes)}` : '',
    },
    {
      id: 'theme',
      name: 'Theme',
      what: 'Your light or dark choice. Without it, PyClan follows your device.',
      where: 'Local storage',
      amount: theme === 'light' || theme === 'dark' ? (theme === 'light' ? 'Light' : 'Dark') : '',
    },
    ...(FEATURES.savedCourses ? [{ id: 'saved', name: 'Saved courses', what: 'Courses you bookmarked.', where: 'Local storage', amount: savedCount ? many(savedCount, 'course') : '' }] : []),
  ]

  const wholeProgress = tracks.length > 0 && tracks.every((t) => picked.has(trackId(t.track.id)))
  const isOn = (item: Item) => (item.id === 'progress' ? wholeProgress : picked.has(item.id))
  /** What is ticked and still has something stored. */
  const chosen = items.filter((i) => i.amount && isOn(i) && !(i.part && wholeProgress))

  const toggle = (item: Item) => {
    const next = new Set(picked)
    const ids = item.id === 'progress' ? tracks.map((t) => trackId(t.track.id)) : [item.id]
    const on = !isOn(item)
    ids.forEach((i) => (on ? next.add(i) : next.delete(i)))
    setPicked(next)
    setAsking(undefined)
    setResult('')
  }

  const remove = async () => {
    const all = asking === 'all'
    const has = (key: string) => all || picked.has(key)
    const names = all ? 'everything' : chosen.map((i) => (i.part ? `${i.name} progress` : i.name.toLowerCase())).join(', ')
    setBusy(true)
    const lessons = tracks.filter((t) => has(trackId(t.track.id))).flatMap((t) => [...t.lessons, ...(t.opened ? [progress.last!] : [])])
    if (all || (wholeProgress && picked.has('plan'))) forgetPath()
    else {
      if (lessons.length) forgetLessons(lessons)
      if (picked.has('plan')) forgetPlan()
    }
    if (has('view')) clearSession()
    if (has('theme')) onResetTheme()
    if (has('saved') && FEATURES.savedCourses) onClearSaved()
    if (all) removeAll()
    const ok = has('drafts') ? await clearDrafts() : true
    setBusy(false)
    setAsking(undefined)
    setPicked(new Set())
    setRound((n) => n + 1)
    setResult(ok ? `Deleted ${names}.` : 'Your browser would not delete the drafts. Clear this site’s data in its settings.')
    title.current?.focus()
  }

  const row = (item: Item): ReactNode => (
    <label key={item.id} className={`data-item${item.part ? ' is-part' : ''}${item.amount ? '' : ' is-empty'}`}>
      <input
        type="checkbox"
        checked={!!item.amount && isOn(item)}
        disabled={!item.amount || busy}
        onChange={() => toggle(item)}
        aria-labelledby={`${id}-${item.id}`}
        aria-describedby={`${id}-${item.id}-about`}
      />
      <span className="data-what">
        <span className="data-name" id={`${id}-${item.id}`}>
          {item.part && <span className="visually-hidden">Progress in </span>}
          {item.name}
        </span>
        <span className="data-about" id={`${id}-${item.id}-about`}>
          {item.what && <span>{item.what} </span>}
          <span className="data-meta">
            <span className="data-amount">{item.amount || 'Nothing stored'}</span>
            {item.where && <span className="data-where">{item.where}</span>}
          </span>
        </span>
      </span>
    </label>
  )

  return (
    <dialog
      ref={ref}
      className="data-dialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-note`}
      // Smooth scrolling is for the page. In here the wheel scrolls the list.
      data-lenis-prevent
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="data-in">
        <header className="data-head">
          <div>
            <h2 id={`${id}-title`} ref={title} tabIndex={-1}>
              Your data
            </h2>
            <p id={`${id}-note`}>
              Kept only in this browser. Nothing is sent anywhere. <a href="/cookies" onClick={onClose}>Cookies and storage</a>
            </p>
          </div>
          <button type="button" className="side-panel-close" onClick={onClose} aria-label="Close your data">
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="data-body">
          {open && blocked() && <p className="data-warn">Your browser blocks storage for this site. What you do is kept only until you leave.</p>}
          <fieldset className="data-list">
            <legend className="visually-hidden">Choose what to delete</legend>
            {items.map(row)}
          </fieldset>
        </div>

        <footer className="data-foot">
          {asking ? (
            <div key="ask" className="data-ask mo-swap">
              <p id={`${id}-ask`}>
                <strong>{asking === 'all' ? 'Delete everything PyClan keeps here?' : `Delete ${many(chosen.length, 'item')}?`}</strong> This cannot be undone.
              </p>
              <button type="button" ref={keep} className="button button-outline" aria-describedby={`${id}-ask`} disabled={busy} onClick={() => setAsking(undefined)}>
                Keep it
              </button>
              <button type="button" className="button button-accent" aria-describedby={`${id}-ask`} disabled={busy} onClick={() => void remove()}>
                Delete
              </button>
            </div>
          ) : (
            <div key="pick" className="data-actions mo-swap">
              <button type="button" className="button button-outline" onClick={() => { setResult(''); setAsking('all') }}>
                Clear everything
              </button>
              <button type="button" className="button button-accent" disabled={!chosen.length} onClick={() => { setResult(''); setAsking('picked') }}>
                <Trash2 aria-hidden="true" />
                Clear selected
              </button>
            </div>
          )}
          <p className="data-result" role="status">
            {result}
          </p>
        </footer>
      </div>
    </dialog>
  )
}
