import { useEffect, useMemo, useRef, useState } from 'react'
import { LessonLink } from '../components/LessonLink'
import { PageMeta } from '../components/PageMeta'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import { useSubRoute } from '../lib/useSubRoute'
import { storySeo } from '../seo/itemSeo'
import { useItemSeo } from '../seo/useItemSeo'
import { ancestors, currentBranch, headCommit, SIMPLIFICATIONS, treeOf } from './model'
import type { Repo } from './model'
import { advance, runLine, STORIES, TOPIC_ORDER } from './stories'
import type { Story } from './stories'
import { LIMITS, cleanText } from '../lib/input'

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
    const stack = [...refs.map((r) => r.id), ...Object.values(repo.tags ?? {}).map((t) => t.id), ...(head ? [head] : [])]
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
    for (const [t, tag] of Object.entries(repo.tags ?? {})) if (repo.commits[tag.id]) labels.set(tag.id, [...(labels.get(tag.id) ?? []), `tag: ${t}`])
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

// ---------------------------------------------------------------- repository state

/** Count of commits reachable from a but not from b. */
function only(r: Repo, a: string | null, b: string | null): number {
  if (!a) return 0
  const bb = ancestors(r, b)
  return [...ancestors(r, a)].filter((c) => !bb.has(c)).length
}

type FileState = 'clean' | 'modified' | 'staged' | 'both' | 'new' | 'untracked' | 'deleted' | 'conflict'

const FILE_LABEL: Record<FileState, string> = {
  clean: 'Committed, no changes',
  modified: 'Changed, not staged',
  staged: 'Staged for the next commit',
  both: 'Staged, then changed again',
  new: 'New file, staged',
  untracked: 'New file, not tracked yet',
  deleted: 'Deleted',
  conflict: 'Conflict: fix, then git add',
}

function fileStates(repo: Repo): { file: string; state: FileState }[] {
  const head = treeOf(repo, headCommit(repo))
  const files = [...new Set([...Object.keys(head), ...Object.keys(repo.index), ...Object.keys(repo.work)])].sort()
  return files.map((f) => {
    if (repo.merging?.conflicts.includes(f)) return { file: f, state: 'conflict' as const }
    const inHead = f in head
    const inIndex = f in repo.index
    const inWork = f in repo.work
    if (!inIndex && inWork && !inHead) return { file: f, state: 'untracked' as const }
    if (!inWork || (!inIndex && inHead)) return { file: f, state: 'deleted' as const }
    const staged = head[f] !== repo.index[f]
    const changed = repo.index[f] !== repo.work[f]
    if (staged && changed) return { file: f, state: 'both' as const }
    if (staged) return { file: f, state: inHead ? ('staged' as const) : ('new' as const) }
    if (changed) return { file: f, state: 'modified' as const }
    return { file: f, state: 'clean' as const }
  })
}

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
      </dl>
      {repo.merging && <p className="gcp-ch-hint">Merge in progress{repo.merging.conflicts.length ? `: conflicts in ${repo.merging.conflicts.join(', ')}` : ': conflicts fixed, commit to finish'}.</p>}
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

/** The shell prompt for the clone, as a terminal would show it. */
function promptFor(repo: Repo): string {
  return `shop (${currentBranch(repo) ?? `(${headCommit(repo)})`}) $`
}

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

/** The most lines the terminal keeps, so a long session can't slow the page. */
const MAX_LINES = 500

function Terminal({ repo, lines, onRun, onClear }: { repo: Repo; lines: Line[]; onRun: (cmd: string) => void; onClear: () => void }) {
  const [value, setValue] = useState('')
  const [pos, setPos] = useState<number | null>(null)
  const screenRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const history = repo.history
  useEffect(() => {
    const el = screenRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [lines])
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
            {promptFor(repo)}
          </label>
          <input
            id="git-input"
            ref={inputRef}
            className="git-term-input"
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
      </div>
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
      <textarea id={`edit-${file}`} value={text} spellCheck={false} maxLength={LIMITS.code} rows={Math.min(14, text.split('\n').length + 1)} onChange={(e) => setText(cleanText(e.target.value, LIMITS.code))} />
      <button type="button" className="button button-outline" disabled={text === current} onClick={() => onSave(text)}>
        Save {file}
      </button>
    </div>
  )
}

function StoryPanel({ story, repo, index, notes, onAction, onSave, onRestart }: { story: Story; repo: Repo; index: number; notes: string[]; onAction: (i: number) => void; onSave: (file: string, text: string) => void; onRestart: () => void }) {
  const [shown, setShown] = useState<Set<number>>(new Set())
  const done = index >= story.steps.length
  return (
    <section className="git-story" aria-labelledby="git-story-title">
      <div className="git-ticket">
        <p className="sim-inspect-cat">
          {story.ticket.key} · {story.level} · step {Math.min(index + 1, story.steps.length)} of {story.steps.length}
        </p>
        <h2 id="git-story-title">{story.ticket.title}</h2>
        <p>{story.ticket.body}</p>
        <LessonLink href={`/learn/git/${story.id}`} />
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
      <button type="button" className="text-button" onClick={onRestart}>
        Start the story over
      </button>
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
  const [wanted, select] = useSubRoute('git')
  const story = STORIES.find((s) => s.id === wanted) ?? STORIES[0]
  useItemSeo(story.id === wanted ? storySeo(story) : undefined)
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
        // Keep the terminal to its last lines, as a real one scrolls them away.
        lines: [...state.lines, ...extra, ...adv.notes.map((n) => ({ kind: 'note' as const, text: `GitHub: ${n}` }))].slice(-MAX_LINES),
      },
    }))
  }

  const groups = TOPIC_ORDER.map((t) => ({
    id: t,
    label: t,
    items: STORIES.filter((s) => s.topic === t).map((s) => {
      const st = states[s.id]
      const finished = st && st.index >= s.steps.length
      return { id: s.id, label: s.title, meta: `${s.level}${finished ? ' · done' : ''}` }
    }),
  }))

  return (
    <article className="gitp" aria-labelledby="gitp-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Git practice</p>
          <h1 id="gitp-title">
            Ship real work with Git <CountChip count={STORIES.length} noun="stories" />
          </h1>
        </div>
        <PageMeta topic="This practice area">
          <ul>
          {SIMPLIFICATIONS.map((s) => (
            <li key={s}>{s}</li>
          ))}
          <li>GitHub is simulated: reviews and teammates’ changes happen when the story reaches them.</li>
        </ul>
        </PageMeta>
      </header>


      <ItemLayout listLabel="Stories" groups={groups} selected={story.id} onSelect={select} hrefFor={(id) => `/git/${id}`}>
        <div className="gitp-layout">
          <div className="gitp-left">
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
              onRestart={() =>
                setStates((all) => {
                  const next = { ...all }
                  delete next[story.id]
                  return next
                })
              }
            />
          </div>
          <div className="gitp-right">
            <GitGraph repo={state.repo} />
            <RepoState repo={state.repo} />
            <Terminal
              repo={state.repo}
              lines={state.lines}
              onClear={() => setStates((all) => ({ ...all, [story.id]: { ...state, lines: [] } }))}
              onRun={(cmd) => {
                const res = runLine(state.repo, cmd)
                update(res.repo, [{ kind: 'in', text: `${promptFor(state.repo)} ${cmd}` }, ...res.output.map((t) => ({ kind: 'out' as const, text: t }))])
              }}
            />
            <GitHubPanel repo={state.repo} />
          </div>
        </div>
      </ItemLayout>
    </article>
  )
}
