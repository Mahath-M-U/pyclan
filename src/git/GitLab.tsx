import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Lightbulb, RotateCcw, SquareTerminal } from 'lucide-react'
import { LessonLink } from '../components/LessonLink'
import { LIMITS, cleanText } from '../lib/input'
import { DROP_TODO, MAIN_FOLDER, SAVE_TODO, ancestors, currentBranch, headCommit } from './model'
import type { Repo } from './model'
import { FILE_LABEL, fileStates, fresh, moveOn, only, promptFor, typed } from './state'
import type { Line, StoryState } from './state'
import type { Story } from './stories'

export type { StoryState } from './state'

// ---------------------------------------------------------------- graph

/** Room between two commits: at least the first, and up to the second when the card is wider. */
const GAP = 72
const MAX_GAP = 168
/** Between two names on one commit, so they read as two. */
const REF_LINE = 23
/** The width of one character of a name, in the 12px mono of the graph. */
const CHAR = 7.2

interface Ref {
  name: string
  kind: 'head' | 'local' | 'remote'
}

const refWidth = (ref: Ref) => ref.name.length * CHAR + 16

export function GitGraph({ repo }: { repo: Repo }) {
  const layout = useMemo(() => {
    const refs: { name: string; id: string; remote: boolean }[] = [
      ...Object.entries(repo.branches).map(([name, id]) => ({ name, id, remote: false })),
      ...Object.entries(repo.tracking).map(([name, id]) => ({ name: `origin/${name}`, id, remote: true })),
    ]
    const laneKeys: string[] = ['main']
    const laneOf = new Map<string, number>()
    const ordered = [...refs].sort((a, b) => {
      const ka = a.name.replace(/^origin\//, '')
      const kb = b.name.replace(/^origin\//, '')
      if (ka === 'main' && kb !== 'main') return -1
      if (kb === 'main' && ka !== 'main') return 1
      return repo.commits[a.id].seq - repo.commits[b.id].seq
    })
    for (const ref of ordered) {
      const key = ref.name.replace(/^origin\//, '')
      if (!laneKeys.includes(key)) laneKeys.push(key)
      const lane = laneKeys.indexOf(key)
      let c: string | undefined = ref.id
      while (c && !laneOf.has(c)) {
        laneOf.set(c, lane)
        c = repo.commits[c].parents[0]
      }
    }
    const head = headCommit(repo)
    const visible = new Set<string>()
    const stack = [...refs.map((r) => r.id), ...Object.values(repo.tags ?? {}).map((t) => t.id), ...(head ? [head] : [])]
    while (stack.length) {
      const c = stack.pop()!
      if (visible.has(c)) continue
      visible.add(c)
      stack.push(...repo.commits[c].parents)
    }
    const commits = [...visible].map((id) => repo.commits[id]).sort((a, b) => a.seq - b.seq)
    const pushed = new Set(Object.values(repo.tracking).flatMap((id) => [...ancestors(repo, id)]))
    const lanes = Math.max(1, ...commits.map((c) => (laneOf.get(c.id) ?? 0) + 1))
    const labels = new Map<string, Ref[]>()
    const add = (id: string, ref: Ref) => labels.set(id, [...(labels.get(id) ?? []), ref])
    const cur = currentBranch(repo)
    for (const ref of refs) add(ref.id, ref.name === cur ? { name: `HEAD → ${ref.name}`, kind: 'head' } : { name: ref.name, kind: ref.remote ? 'remote' : 'local' })
    for (const [t, tag] of Object.entries(repo.tags ?? {})) if (repo.commits[tag.id]) add(tag.id, { name: `tag: ${t}`, kind: 'remote' })
    if (!cur && head) add(head, { name: 'HEAD', kind: 'head' })
    // HEAD sits nearest its dot, where the eye looks first.
    for (const list of labels.values()) list.sort((a, b) => Number(b.kind === 'head') - Number(a.kind === 'head'))
    return { commits, laneOf, lanes, labels, pushed, head }
  }, [repo])

  // The width of the card, so the commits can spread across it.
  const scrollRef = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState(0)
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const watch = new ResizeObserver(() => {
      // The learning path zooms the drawing, which leaves it less room.
      const svg = el.querySelector('svg')
      setRoom(el.clientWidth / (Number(svg && getComputedStyle(svg).zoom) || 1))
    })
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  const { commits, laneOf, labels, pushed, head } = layout
  // The names are centred on their dot, so the ends of the graph need room for half of the widest.
  const reach = commits.map((c) => Math.max(36, ...(labels.get(c.id) ?? []).map((r) => refWidth(r) / 2 + 4)))
  const ends = reach[0] + reach[reach.length - 1]
  // Names on neighbouring commits of one lane stand side by side, so they set the least room.
  const least = Math.max(
    GAP,
    ...commits.slice(1).flatMap((c, i) => {
      const before = commits[i]
      if (laneOf.get(before.id) !== laneOf.get(c.id)) return []
      const names = labels.get(before.id) ?? []
      return (labels.get(c.id) ?? []).map((r, n) => (names[n] ? (refWidth(r) + refWidth(names[n])) / 2 + 6 : 0))
    }),
  )
  const gap = Math.max(least, Math.min(MAX_GAP, Math.floor((room - ends) / Math.max(1, commits.length - 1))))
  const left = Math.max(...reach.map((r, i) => r - i * gap))
  const x = new Map(commits.map((c, i) => [c.id, left + i * gap]))
  const width = Math.max(...reach.map((r, i) => left + i * gap + r))
  // Each lane gets room above it for the names stacked on its commits.
  const laneY: number[] = []
  for (let lane = 0; lane < layout.lanes; lane++) {
    const stacked = Math.max(1, ...commits.filter((c) => laneOf.get(c.id) === lane).map((c) => labels.get(c.id)?.length ?? 0))
    laneY.push((lane ? laneY[lane - 1] + 46 : 20) + stacked * REF_LINE)
  }
  const laneNo = (id: string) => (laneOf.get(id) ?? 0) % 5
  const y = (id: string) => laneY[laneOf.get(id) ?? 0]
  const height = laneY[laneY.length - 1] + 34

  // A graph wider than its card scrolls to where HEAD is.
  const headX = head ? x.get(head) : undefined
  useEffect(() => {
    const el = scrollRef.current
    if (el && headX) el.scrollLeft = headX - el.clientWidth / 2
  }, [headX, repo])

  // The commit whose message is shown: the one picked, until HEAD moves.
  const [picked, setPicked] = useState<{ head: string | null; id: string }>()
  const shown = repo.commits[picked && picked.head === head && x.has(picked.id) ? picked.id : (head ?? '')]
  const unpushed = commits.some((c) => !pushed.has(c.id))

  return (
    <figure className="git-graph" aria-label="Commit graph">
      <div className="git-graph-scroll" ref={scrollRef}>
        <svg width={width} height={height} role="group" aria-label={`${commits.length} commits, oldest first`}>
          {commits.flatMap((c) =>
            c.parents
              .filter((p) => x.has(p))
              .map((p, n) => {
                const x1 = x.get(p)!
                const y1 = y(p)
                const x2 = x.get(c.id)!
                const y2 = y(c.id)
                const d = y1 === y2 ? `M${x1},${y1} L${x2},${y2}` : `M${x1},${y1} C${x1 + gap / 2},${y1} ${x2 - gap / 2},${y2} ${x2},${y2}`
                // A merged branch keeps its own colour into the merge.
                return <path key={`${p}-${c.id}`} d={d} className={`git-edge lane-${laneNo(n ? p : c.id)}`} />
              }),
          )}
          {commits.map((c) => {
            const cx = x.get(c.id)!
            const cy = y(c.id)
            const pick = () => setPicked({ head, id: c.id })
            return (
              <g
                key={c.id}
                className={`git-commit${c.id === shown?.id ? ' is-picked' : ''}`}
                role="button"
                tabIndex={0}
                aria-pressed={c.id === shown?.id}
                aria-label={`Commit ${c.id}: ${c.message}`}
                onClick={pick}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' && e.key !== ' ') return
                  e.preventDefault()
                  pick()
                }}
              >
                <title>{`${c.id} ${c.message} (${c.author})`}</title>
                {/* A larger place to click than the dot itself. */}
                <circle cx={cx} cy={cy} r={20} className="git-hit" />
                <circle cx={cx} cy={cy} r={c.id === head ? 10 : 8} className={`git-dot lane-${laneNo(c.id)}${c.id === head ? ' is-head' : ''}${pushed.has(c.id) ? '' : ' is-local'}`} />
                <text x={cx} y={cy + 27} className="git-id" textAnchor="middle">
                  {c.id}
                </text>
                {(labels.get(c.id) ?? []).map((ref, i) => (
                  <g key={ref.name} className={`git-ref is-${ref.kind}`}>
                    <rect x={cx - refWidth(ref) / 2} y={cy - 36 - i * REF_LINE} width={refWidth(ref)} height={19} rx={6} />
                    <text x={cx} y={cy - 22.5 - i * REF_LINE} textAnchor="middle">
                      {ref.name}
                    </text>
                  </g>
                ))}
              </g>
            )
          })}
        </svg>
      </div>
      <figcaption className="git-graph-note">
        {shown && (
          <p aria-live="polite">
            <code>{shown.id}</code> {shown.message} <span>· {shown.author}</span>
          </p>
        )}
        <p className="sim-note">Your clone, oldest commit first. Select a dot for its message.{unpushed && ' Hollow dots are not on GitHub yet.'}</p>
      </figcaption>
    </figure>
  )
}

export function GitHubPanel({ repo }: { repo: Repo }) {
  return (
    <div className="git-remote">
      <p className="sim-inspect-cat">On GitHub</p>
      <ul>
        {Object.entries(repo.remote).map(([b, id]) => (
          <li key={b}>
            <code>{b}</code> at <code>{id}</code>
            {b === 'main' && repo.protectMain && <span className="sap-note">protected: changes only through pull requests</span>}
          </li>
        ))}
        {repo.prs.map((p) => (
          <li key={p.number}>
            Pull request #{p.number}: {p.title} ·{' '}
            {p.state === 'merged' ? 'merged' : p.approved ? 'approved' : p.changesRequested ? 'changes requested' : 'waiting for review'}
          </li>
        ))}
      </ul>
    </div>
  )
}

// ---------------------------------------------------------------- repository state

/** Where you are, at a glance: branch, sync with GitHub, the three file areas, stash and tags. */
function RepoState({ repo }: { repo: Repo }) {
  const branch = currentBranch(repo)
  const head = headCommit(repo)
  const up = branch ? repo.upstream[branch] : undefined
  const upTip = up ? repo.tracking[up] : undefined
  const ahead = branch && upTip ? only(repo, repo.branches[branch], upTip) : 0
  const behind = branch && upTip ? only(repo, upTip, repo.branches[branch]) : 0
  const files = fileStates(repo)
  const tags = Object.keys(repo.tags ?? {})
  const folders = Object.keys(repo.folders ?? {})
  return (
    <section className="git-state" aria-label="Repository state">
      <dl className="git-state-facts">
        <div>
          <dt>HEAD</dt>
          <dd>{branch ? <code>{branch}</code> : <>detached at <code>{head}</code></>}</dd>
        </div>
        <div>
          <dt>Compared with GitHub</dt>
          <dd>
            {!branch ? '–' : !up ? 'No upstream yet' : !upTip ? 'Upstream deleted' : ahead || behind ? `${ahead} ahead, ${behind} behind origin/${up}` : `In step with origin/${up}`}
          </dd>
        </div>
        <div>
          <dt>Stash</dt>
          <dd>{repo.stash.length ? `${repo.stash.length} saved` : 'Empty'}</dd>
        </div>
        <div>
          <dt>Tags</dt>
          <dd>{tags.length ? tags.join(', ') : 'None'}</dd>
        </div>
        {folders.length > 0 && (
          <div>
            <dt>Folders</dt>
            <dd>
              {repo.folder ?? MAIN_FOLDER} (you are here), {folders.join(', ')}
            </dd>
          </div>
        )}
      </dl>
      {repo.merging && <p className="gcp-ch-hint">Merge in progress{repo.merging.conflicts.length ? `: conflicts in ${repo.merging.conflicts.join(', ')}` : ': conflicts fixed, commit to finish'}.</p>}
      {repo.bisect && <p className="gcp-ch-hint">{repo.bisect.found ? `Found: ${repo.bisect.found} is the first bad commit.` : 'A search with git bisect is running.'}</p>}
      {repo.facts?.map((f) => (
        <p key={f} className="gcp-ch-hint">
          {f}.
        </p>
      ))}
      <table className="git-files">
        <caption className="visually-hidden">Files and where their changes are</caption>
        <thead>
          <tr>
            <th scope="col">File</th>
            <th scope="col">State</th>
          </tr>
        </thead>
        <tbody>
          {files.map((f) => (
            <tr key={f.file} className={`is-${f.state}`}>
              <th scope="row">
                <code>{f.file}</code>
              </th>
              <td>
                <span className="git-file-dot" aria-hidden="true" />
                {FILE_LABEL[f.state]}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

// ---------------------------------------------------------------- terminal

/** One output line, coloured the way a terminal would: the prompt, errors and hints. */
function TermLine({ line }: { line: Line }) {
  if (line.kind === 'in') {
    const at = line.text.indexOf(' $ ')
    if (at >= 0) {
      return (
        <pre className="git-line is-in">
          <span className="git-prompt">{line.text.slice(0, at + 2)}</span>
          {line.text.slice(at + 2)}
        </pre>
      )
    }
  }
  const err = line.kind === 'out' && /^(fatal|error|warning):/i.test(line.text)
  return <pre className={`git-line is-${line.kind}${err ? ' is-err' : ''}`}>{line.text || ' '}</pre>
}

/** The editor that git rebase -i opens, in the place of the prompt. */
function TodoEditor({ text: start, onRun }: { text: string; onRun: (cmd: string) => void }) {
  const [text, setText] = useState(start)
  return (
    <form
      className="git-todo"
      onSubmit={(e) => {
        e.preventDefault()
        onRun(SAVE_TODO + text)
      }}
    >
      <label htmlFor="git-todo">git-rebase-todo</label>
      <textarea id="git-todo" value={text} autoFocus spellCheck={false} autoCapitalize="off" maxLength={LIMITS.code} rows={text.split('\n').length} onChange={(e) => setText(cleanText(e.target.value, LIMITS.code))} />
      <div className="git-todo-actions">
        <button type="submit" className="button button-accent">
          Save and run
        </button>
        <button type="button" className="text-button" onClick={() => onRun(DROP_TODO)}>
          Close without saving
        </button>
      </div>
    </form>
  )
}

/** A new object each time the steps send the reader to the prompt, with or without a command. */
type Fill = { text?: string }

export function Terminal({ repo, lines, onRun, onClear, fill }: { repo: Repo; lines: Line[]; onRun: (cmd: string) => void; onClear: () => void; fill?: Fill }) {
  const [value, setValue] = useState('')
  const [seen, setSeen] = useState(fill)
  if (seen !== fill) {
    setSeen(fill)
    if (fill?.text) setValue(fill.text)
  }
  const [pos, setPos] = useState<number | null>(null)
  const screenRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const history = repo.history
  useEffect(() => {
    const el = screenRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [lines])
  useEffect(() => {
    if (!fill) return
    inputRef.current?.focus({ preventScroll: true })
    inputRef.current?.scrollIntoView({ block: 'center' })
  }, [fill])
  return (
    <div className="git-term">
      <div className="git-term-bar" aria-hidden="true">
        <span className="git-term-dots">
          <i />
          <i />
          <i />
        </span>
        <span className="git-term-title">shop — bash</span>
      </div>
      {/* A click anywhere on the screen puts the cursor on the prompt, as in a real terminal. */}
      <div className="git-term-screen" ref={screenRef} onClick={() => inputRef.current?.focus()}>
        <div role="log" aria-live="polite" aria-label="Terminal output">
          {lines.map((l, i) => (
            <TermLine key={i} line={l} />
          ))}
        </div>
        {repo.todo ? (
          <TodoEditor key={repo.todo.text} text={repo.todo.text} onRun={onRun} />
        ) : (
        <form
          className="git-term-in"
          data-guide="terminal"
          onSubmit={(e) => {
            e.preventDefault()
            const cmd = value.trim()
            if (!cmd) return
            if (cmd === 'clear') onClear()
            else onRun(cmd)
            setValue('')
            setPos(null)
          }}
        >
          <label htmlFor="git-input" className="git-prompt">
            {promptFor(repo)}
          </label>
          <input
            id="git-input"
            ref={inputRef}
            className="git-term-input"
            placeholder="Type a command"
            value={value}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            maxLength={LIMITS.command}
            onChange={(e) => setValue(cleanText(e.target.value, LIMITS.command, { singleLine: true }))}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp' && history.length) {
                e.preventDefault()
                const p = pos === null ? history.length - 1 : Math.max(0, pos - 1)
                setPos(p)
                setValue(history[p])
              } else if (e.key === 'ArrowDown' && pos !== null) {
                e.preventDefault()
                const p = pos + 1
                if (p >= history.length) {
                  setPos(null)
                  setValue('')
                } else {
                  setPos(p)
                  setValue(history[p])
                }
              }
            }}
          />
        </form>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- story

export function Editor({ repo, file, onSave }: { repo: Repo; file: string; onSave: (text: string) => void }) {
  const [text, setText] = useState(repo.work[file] ?? '')
  const current = repo.work[file] ?? ''
  const [seen, setSeen] = useState(current)
  if (seen !== current) {
    setSeen(current)
    setText(current)
  }
  return (
    <div className="git-editor">
      <label htmlFor={`edit-${file}`} className="sim-inspect-cat">
        {file}
      </label>
      <textarea id={`edit-${file}`} value={text} spellCheck={false} maxLength={LIMITS.code} rows={Math.min(14, text.split('\n').length + 1)} onChange={(e) => setText(cleanText(e.target.value, LIMITS.code))} />
      <button type="button" className="button button-outline" disabled={text === current} onClick={() => onSave(text)}>
        Save {file}
      </button>
    </div>
  )
}

/** A hint that can go to the prompt as it is: no placeholder to fill in, no further instruction. */
const runnable = (hint: string) => /^(git|cd) /.test(hint) && !/<|, then/.test(hint)

function StoryPanel({ story, repo, index, notes, lesson, onAction, onSave, onRestart, onTerminal }: { story: Story; repo: Repo; index: number; notes: string[]; lesson: boolean; onAction: (i: number) => void; onSave: (file: string, text: string) => void; onRestart: () => void; onTerminal: (text?: string) => void }) {
  const [shown, setShown] = useState<Set<number>>(new Set())
  const [all, setAll] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const panelRef = useRef<HTMLElement>(null)
  const done = index >= story.steps.length
  const started = index > 0 || repo.history.length > 0

  // In the panel that scrolls on its own, a new step comes into view. The page itself stays put.
  useEffect(() => {
    const panel = panelRef.current
    const now = panel?.querySelector('.git-step.is-now')
    if (!panel || !now || panel.scrollHeight <= panel.clientHeight) return
    const p = panel.getBoundingClientRect()
    const n = now.getBoundingClientRect()
    if (n.top < p.top || n.bottom > p.bottom) panel.scrollTop += n.top - p.top - 16
  }, [index])

  return (
    <section className="git-story" aria-labelledby="git-story-title" ref={panelRef}>
      <div className="git-ticket">
        <p className="git-ticket-meta">
          <span>{story.ticket.key}</span>
          <span className="git-level">{story.level}</span>
        </p>
        <h2 id="git-story-title">{story.ticket.title}</h2>
        <p>{story.ticket.body}</p>
        {lesson && <LessonLink href={story.lesson?.href ?? `/learn/git/${story.id}`} />}
      </div>
      <div className="git-progress">
        <span>{done ? `All ${story.steps.length} steps done` : `Step ${index + 1} of ${story.steps.length}`}</span>
        <span className="git-progress-bar" aria-hidden="true">
          {story.steps.map((s, i) => (
            <i key={s.title} className={i < index ? 'is-done' : i === index ? 'is-now' : undefined} />
          ))}
        </span>
      </div>
      {notes.length > 0 && (
        <ul className="git-notes" aria-live="polite">
          {notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}
      <ol className={`git-steps${all || done ? ' is-all' : ''}`}>
        {story.steps.map((s, i) => {
          const state = i < index ? 'done' : i === index ? 'now' : 'later'
          const blocked = state === 'now' && s.action?.blocked?.(repo)
          return (
            <li key={s.title} className={`git-step is-${state}`} aria-current={state === 'now' ? 'step' : undefined}>
              <span className="git-step-mark" aria-hidden="true">
                {state === 'done' ? <Check size={14} strokeWidth={3} /> : i + 1}
              </span>
              <div>
                <p className="git-step-title">
                  {state === 'done' && <span className="visually-hidden">Done: </span>}
                  {s.title}
                </p>
                {state === 'now' && (
                  <>
                    <p className="git-step-detail">{s.detail}</p>
                    {s.edit && <Editor repo={repo} file={s.edit} onSave={(t) => onSave(s.edit!, t)} />}
                    <div className="git-step-actions">
                      {s.action ? (
                        <button type="button" className="button button-accent" disabled={!!blocked} onClick={() => onAction(i)}>
                          {s.action.label}
                        </button>
                      ) : (
                        <button type="button" className="git-textbtn" onClick={() => onTerminal()}>
                          <SquareTerminal size={16} aria-hidden="true" /> Type command
                        </button>
                      )}
                      <button
                        type="button"
                        className="git-textbtn"
                        aria-expanded={shown.has(i)}
                        onClick={() =>
                          setShown((x) => {
                            const next = new Set(x)
                            if (!next.delete(i)) next.add(i)
                            return next
                          })
                        }
                      >
                        <Lightbulb size={16} aria-hidden="true" /> {shown.has(i) ? 'Hide hint' : 'Need a hint?'}
                      </button>
                    </div>
                    {blocked && <p className="gcp-ch-hint">{blocked}</p>}
                    {shown.has(i) && (
                      <div className="git-hint">
                        <code>{s.hint}</code>
                        {runnable(s.hint) && (
                          <button type="button" className="text-button" onClick={() => onTerminal(s.hint)}>
                            Put it in the terminal
                          </button>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </li>
          )
        })}
      </ol>
      {!done && (
        <button type="button" className="text-button git-all" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? 'Show only this step' : `Show all ${story.steps.length} steps`}
        </button>
      )}
      {done && <p className="gcp-ch-result is-pass">Ticket done. Every step is complete.</p>}
      <p className="sim-note">
        Git commands in this story: {story.commands.map((c) => `git ${c}`).join(', ')}.
        {story.hosting && ` Done with a button, not with Git (simulated): ${story.hosting.join(', ')}.`}
        {story.ideas && ` Also practises: ${story.ideas.join(', ')}.`}
      </p>
      {started &&
        (confirming ? (
          <div className="git-confirm" role="group" aria-label="Start the story over">
            <p>Start over? Your progress in this story will be lost.</p>
            <button
              type="button"
              className="button button-outline"
              onClick={() => {
                setConfirming(false)
                setShown(new Set())
                onRestart()
              }}
            >
              Start over
            </button>
            <button type="button" className="text-button" autoFocus onClick={() => setConfirming(false)}>
              Keep going
            </button>
          </div>
        ) : (
          <button type="button" className="text-button git-restart" onClick={() => setConfirming(true)}>
            <RotateCcw size={14} aria-hidden="true" /> Start the story over
          </button>
        ))}
    </section>
  )
}

interface GitLabProps {
  story: Story
  /** Nothing yet for a story that was not started. */
  state?: StoryState
  /** Gets nothing when the story starts over. */
  onState: (state: StoryState | undefined) => void
  /** Links to the lesson of the story. */
  lesson?: boolean
}

/** One story: the ticket and its steps beside a clone with a terminal. */
export function GitLab({ story, state: saved, onState, lesson = true }: GitLabProps) {
  const state = saved ?? fresh(story)
  const [fill, setFill] = useState<Fill>()
  const update = (repo: Repo, extra: Line[]) => onState(moveOn(story, state, repo, extra))
  return (
    <div className="gitp-layout">
      <div className="gitp-left">
        <StoryPanel
          key={story.id}
          story={story}
          repo={state.repo}
          index={state.index}
          notes={state.notes}
          lesson={lesson}
          onAction={(i) => {
            const a = story.steps[i].action!
            update(a.apply(state.repo), [{ kind: 'note', text: `(${a.label})` }])
          }}
          onSave={(file, text) => update({ ...state.repo, work: { ...state.repo.work, [file]: text } }, [{ kind: 'note', text: `(saved ${file} in the editor)` }])}
          onRestart={() => onState(undefined)}
          onTerminal={(text) => setFill({ text })}
        />
      </div>
      <div className="gitp-right">
        <GitGraph repo={state.repo} />
        <RepoState repo={state.repo} />
        <Terminal
          repo={state.repo}
          lines={state.lines}
          fill={fill}
          onClear={() => onState({ ...state, lines: [] })}
          onRun={(cmd) => {
            onState(typed(story, state, cmd))
          }}
        />
        <GitHubPanel repo={state.repo} />
      </div>
    </div>
  )
}
