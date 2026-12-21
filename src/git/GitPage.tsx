import { useEffect, useMemo, useRef, useState } from 'react'
import { AiNotice } from '../components/AiNotice'
import { currentBranch, headCommit, SIMPLIFICATIONS } from './model'
import type { Repo } from './model'
import { advance, runLine, STORIES } from './stories'
import type { Story } from './stories'

interface Line {
  kind: 'in' | 'out' | 'note'
  text: string
}

// ---------------------------------------------------------------- graph

const GAP = 56
const LANE = 44

function GitGraph({ repo }: { repo: Repo }) {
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
    const stack = [...refs.map((r) => r.id), ...(head ? [head] : [])]
    while (stack.length) {
      const c = stack.pop()!
      if (visible.has(c)) continue
      visible.add(c)
      stack.push(...repo.commits[c].parents)
    }
    const commits = [...visible].map((id) => repo.commits[id]).sort((a, b) => a.seq - b.seq)
    const x = new Map(commits.map((c, i) => [c.id, 28 + i * GAP]))
    const lanes = Math.max(1, ...commits.map((c) => (laneOf.get(c.id) ?? 0) + 1))
    const labels = new Map<string, string[]>()
    const cur = currentBranch(repo)
    for (const ref of refs) labels.set(ref.id, [...(labels.get(ref.id) ?? []), ref.name === cur ? `HEAD → ${ref.name}` : ref.name])
    if (!cur && head) labels.set(head, ['HEAD', ...(labels.get(head) ?? [])])
    return { commits, x, laneOf, lanes, labels, width: 56 + commits.length * GAP, head }
  }, [repo])

  const top = 34
  const y = (id: string) => top + (layout.laneOf.get(id) ?? 0) * LANE
  const height = top + layout.lanes * LANE

  return (
    <figure className="git-graph" aria-label="Commit graph">
      <div className="git-graph-scroll">
        <svg width={layout.width} height={height} role="img" aria-label={`${layout.commits.length} commits`}>
          {layout.commits.flatMap((c) =>
            c.parents
              .filter((p) => layout.x.has(p))
              .map((p) => {
                const x1 = layout.x.get(p)!
                const y1 = y(p)
                const x2 = layout.x.get(c.id)!
                const y2 = y(c.id)
                const d = y1 === y2 ? `M${x1},${y1} L${x2},${y2}` : `M${x1},${y1} C${x1 + GAP / 2},${y1} ${x2 - GAP / 2},${y2} ${x2},${y2}`
                return <path key={`${p}-${c.id}`} d={d} className="git-edge" />
              }),
          )}
          {layout.commits.map((c) => {
            const cx = layout.x.get(c.id)!
            const cy = y(c.id)
            const refs = layout.labels.get(c.id) ?? []
            return (
              <g key={c.id}>
                <title>{`${c.id} ${c.message} (${c.author})`}</title>
                <circle cx={cx} cy={cy} r={c.id === layout.head ? 8 : 6} className={`git-dot lane-${(layout.laneOf.get(c.id) ?? 0) % 5}${c.id === layout.head ? ' is-head' : ''}`} />
                {refs.map((ref, i) => (
                  <text key={ref} x={cx} y={cy - 12 - i * 12} className={`git-ref${ref.startsWith('origin/') ? ' is-remote' : ''}${ref.startsWith('HEAD') ? ' is-head' : ''}`} textAnchor="middle">
                    {ref}
                  </text>
                ))}
              </g>
            )
          })}
        </svg>
      </div>
      <figcaption className="sim-note">
        Your clone: local branches, origin/* as last fetched, and HEAD. Hover a dot for its message.
      </figcaption>
    </figure>
  )
}

function GitHubPanel({ repo }: { repo: Repo }) {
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

// ---------------------------------------------------------------- terminal

function Terminal({ repo, lines, onRun, onClear }: { repo: Repo; lines: Line[]; onRun: (cmd: string) => void; onClear: () => void }) {
  const [value, setValue] = useState('')
  const [pos, setPos] = useState<number | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const history = repo.history
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' })
  }, [lines])
  const branch = currentBranch(repo) ?? `(${headCommit(repo)})`
  return (
    <div className="git-term">
      <div className="git-term-out" role="log" aria-live="polite" aria-label="Terminal output">
        {lines.map((l, i) => (
          <pre key={i} className={`git-line is-${l.kind}`}>
            {l.text || ' '}
          </pre>
        ))}
        <div ref={endRef} />
      </div>
      <form
        className="git-term-in"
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
          shop ({branch}) $
        </label>
        <input
          id="git-input"
          value={value}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          onChange={(e) => setValue(e.target.value)}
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
    </div>
  )
}

// ---------------------------------------------------------------- story

function Editor({ repo, file, onSave }: { repo: Repo; file: string; onSave: (text: string) => void }) {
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
      <textarea id={`edit-${file}`} value={text} spellCheck={false} rows={Math.min(14, text.split('\n').length + 1)} onChange={(e) => setText(e.target.value)} />
      <button type="button" className="button button-outline" disabled={text === current} onClick={() => onSave(text)}>
        Save {file}
      </button>
    </div>
  )
}

function StoryPanel({ story, repo, index, notes, onAction, onSave }: { story: Story; repo: Repo; index: number; notes: string[]; onAction: (i: number) => void; onSave: (file: string, text: string) => void }) {
  const [shown, setShown] = useState<Set<number>>(new Set())
  const done = index >= story.steps.length
  return (
    <section className="git-story" aria-labelledby="git-story-title">
      <div className="git-ticket">
        <p className="sim-inspect-cat">
          {story.ticket.key} · {story.level}
        </p>
        <h2 id="git-story-title">{story.ticket.title}</h2>
        <p>{story.ticket.body}</p>
      </div>
      {notes.length > 0 && (
        <ul className="git-notes" aria-live="polite">
          {notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}
      <ol className="git-steps">
        {story.steps.map((s, i) => {
          const state = i < index ? 'done' : i === index ? 'now' : 'later'
          const blocked = state === 'now' && s.action?.blocked?.(repo)
          return (
            <li key={s.title} className={`git-step is-${state}`} aria-current={state === 'now' ? 'step' : undefined}>
              <span className="gcp-ch-mark" aria-hidden="true">
                {state === 'done' ? '✓' : i + 1}
              </span>
              <div>
                <p className="git-step-title">{s.title}</p>
                {state === 'now' && (
                  <>
                    <p className="git-step-detail">{s.detail}</p>
                    {s.edit && <Editor repo={repo} file={s.edit} onSave={(t) => onSave(s.edit!, t)} />}
                    <div className="git-step-actions">
                      {s.action && (
                        <button type="button" className="button button-accent" disabled={!!blocked} onClick={() => onAction(i)}>
                          {s.action.label}
                        </button>
                      )}
                      <button type="button" className="text-button" onClick={() => setShown((x) => new Set(x).add(i))}>
                        Show a command
                      </button>
                    </div>
                    {blocked && <p className="gcp-ch-hint">{blocked}</p>}
                    {shown.has(i) && (
                      <p className="git-hint">
                        <code>{s.hint}</code>
                      </p>
                    )}
                  </>
                )}
              </div>
            </li>
          )
        })}
      </ol>
      {done && <p className="gcp-ch-result is-pass">Ticket done. Every step is complete.</p>}
      <p className="sim-note">Practised here: {story.skills.join(', ')}.</p>
    </section>
  )
}

// ---------------------------------------------------------------- page

interface StoryState {
  repo: Repo
  index: number
  lines: Line[]
  notes: string[]
}

function fresh(story: Story): StoryState {
  return {
    repo: story.setup(),
    index: 0,
    notes: [],
    lines: [
      { kind: 'note', text: `You have a clone of team/shop. Work through ${story.ticket.key} with real Git commands.` },
      { kind: 'note', text: 'Type help for the commands this terminal knows. Up and down arrows recall earlier commands.' },
    ],
  }
}

export function GitPage() {
  const [storyId, setStoryId] = useState(STORIES[0].id)
  const story = STORIES.find((s) => s.id === storyId) ?? STORIES[0]
  const [states, setStates] = useState<Record<string, StoryState>>({})
  const state = states[story.id] ?? fresh(story)

  const update = (repo: Repo, extra: Line[]) => {
    const adv = advance(story, repo, state.index)
    setStates((all) => ({
      ...all,
      [story.id]: {
        repo: adv.repo,
        index: adv.index,
        notes: [...state.notes, ...adv.notes],
        lines: [...state.lines, ...extra, ...adv.notes.map((n) => ({ kind: 'note' as const, text: `GitHub: ${n}` }))],
      },
    }))
  }

  return (
    <article className="gitp" aria-labelledby="gitp-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Git practice</p>
          <h1 id="gitp-title">Ship real work with Git</h1>
          <p className="page-lede">
            Each story is one ticket from start to finish: branch, change the code, commit, push, get it reviewed, merge and clean up. You type real Git commands, and the graph shows how each one changes history.
          </p>
        </div>
      </header>
      <AiNotice topic="This practice area" />
      <details className="gcp-disclaimer">
        <summary>A practice terminal, not Git itself. What is simplified</summary>
        <ul>
          {SIMPLIFICATIONS.map((s) => (
            <li key={s}>{s}</li>
          ))}
          <li>GitHub is simulated: reviews and teammates’ changes happen when the story reaches them.</li>
        </ul>
      </details>

      <div className="gitp-pick">
        <label className="sim-field">
          <span>Story</span>
          <select value={story.id} onChange={(e) => setStoryId(e.target.value)}>
            {STORIES.map((s, i) => {
              const st = states[s.id]
              const finished = st && st.index >= s.steps.length
              return (
                <option key={s.id} value={s.id}>
                  {i + 1}. {s.title} ({s.level}){finished ? ' · done' : ''}
                </option>
              )
            })}
          </select>
        </label>
        <button
          type="button"
          className="button button-outline"
          onClick={() =>
            setStates((all) => {
              const next = { ...all }
              delete next[story.id]
              return next
            })
          }
        >
          Start the story over
        </button>
      </div>

      <div className="gitp-layout">
        <StoryPanel
          key={story.id}
          story={story}
          repo={state.repo}
          index={state.index}
          notes={state.notes}
          onAction={(i) => {
            const a = story.steps[i].action!
            update(a.apply(state.repo), [{ kind: 'note', text: `(${a.label})` }])
          }}
          onSave={(file, text) => update({ ...state.repo, work: { ...state.repo.work, [file]: text } }, [{ kind: 'note', text: `(saved ${file} in the editor)` }])}
        />
        <div className="gitp-right">
          <GitGraph repo={state.repo} />
          <GitHubPanel repo={state.repo} />
          <Terminal
            repo={state.repo}
            lines={state.lines}
            onClear={() => setStates((all) => ({ ...all, [story.id]: { ...state, lines: [] } }))}
            onRun={(cmd) => {
              const res = runLine(state.repo, cmd)
              update(res.repo, [{ kind: 'in', text: `$ ${cmd}` }, ...res.output.map((t) => ({ kind: 'out' as const, text: t }))])
            }}
          />
        </div>
      </div>
    </article>
  )
}
