import { useEffect, useMemo, useRef, useState } from 'react'
import { Cloud, FileText, GitBranch, Layers } from 'lucide-react'
import type { ReactNode } from 'react'
import { Editor, GitGraph, Terminal } from '../../git/GitLab'
import { SIMPLIFICATIONS, ancestors, currentBranch, headCommit, treeOf } from '../../git/model'
import type { Repo } from '../../git/model'
import { FILE_LABEL, fileStates, fresh, moveOn, only, typed } from '../../git/state'
import type { StoryState } from '../../git/state'
import { STORIES } from '../../git/stories'
import type { Story } from '../../git/stories'
import type { BenchProps } from '../guide/Lesson'
import { useCue, useGuide, useReplay } from '../guide/guide'
import type { Cue } from '../guide/guide'
import { inspectGit } from '../inspect/git'
import { Inspector } from '../inspect/Inspector'
import type { Task } from '../tasks/types'
import { actionLabel, prepare, tryLine } from './gitSandbox'

type Work = Extract<Task, { kind: 'git' | 'gittry' }>
const isWork = (t: Task): t is Work => t.kind === 'git' || t.kind === 'gittry'

interface PlaceProps {
  name: string
  what: string
  icon: typeof FileText
  children: ReactNode
  guide?: string
}

const PlaceBox = ({ name, what, icon: Icon, children, guide }: PlaceProps) => (
  <li className="gb-place" data-guide={guide}>
    <h3>
      <Icon size={15} aria-hidden="true" />
      {name}
    </h3>
    <p>{what}</p>
    {children}
  </li>
)

/** Where every change is: in the files, staged, in a commit, or on GitHub. */
function Places({ repo, action }: { repo: Repo; action?: ReactNode }) {
  const files = fileStates(repo)
  const branch = currentBranch(repo)
  const head = headCommit(repo)
  const tree = treeOf(repo, head)
  const changed = files.filter((f) => f.state !== 'clean' && f.state !== 'staged' && f.state !== 'new')
  const staged = files.filter((f) => f.state === 'staged' || f.state === 'new' || f.state === 'both' || (f.state === 'deleted' && !(f.file in repo.index) && f.file in tree))
  const known = Object.values(repo.tracking).reduce((all, id) => ancestors(repo, id).forEach((c) => all.add(c)) ?? all, new Set<string>())
  const mine = head ? [...ancestors(repo, head)].filter((c) => !known.has(c)).map((c) => repo.commits[c]).sort((a, b) => b.seq - a.seq) : []
  const up = branch ? repo.tracking[repo.upstream[branch]] : undefined
  const behind = branch && up ? only(repo, up, repo.branches[branch]) : 0
  const none = (text: string) => <p className="gb-none">{text}</p>
  return (
    <ol className="gb-places" data-guide="places" data-guide-clear="">
      <PlaceBox name="Your files" what="What you edit" icon={FileText} guide="files">
        {changed.length ? (
          <ul>
            {changed.map((f) => (
              <li key={f.file + f.state} className={`gb-item mo-enter is-${f.state}`}>
                <code>{f.file}</code>
                <span>{FILE_LABEL[f.state]}</span>
              </li>
            ))}
          </ul>
        ) : (
          none('No unsaved changes')
        )}
      </PlaceBox>
      <PlaceBox name="Staging area" what="What the next commit takes" icon={Layers} guide="staging">
        {staged.length ? (
          <ul>
            {staged.map((f) => (
              <li key={f.file + repo.index[f.file]} className="gb-item mo-enter is-staged">
                <code>{f.file}</code>
                <span>{f.state === 'new' ? 'New file' : f.state === 'deleted' ? 'Will be removed' : 'Ready to commit'}</span>
              </li>
            ))}
          </ul>
        ) : (
          none('Empty')
        )}
      </PlaceBox>
      <PlaceBox name={branch ?? 'No branch'} what={branch ? 'Your branch, on your computer' : 'HEAD is on a commit, not on a branch'} icon={GitBranch} guide="branch">
        {mine.length ? (
          <ul>
            {mine.slice(0, 4).map((c) => (
              <li key={c.id} className="gb-item mo-enter is-commit">
                <code>{c.id}</code>
                <span>{c.message}</span>
              </li>
            ))}
          </ul>
        ) : (
          none('Nothing that GitHub does not have')
        )}
        {behind > 0 && <p className="gb-note">{behind === 1 ? '1 commit' : `${behind} commits`} behind GitHub</p>}
      </PlaceBox>
      <PlaceBox name="GitHub" what="What the team sees" icon={Cloud} guide="github">
        <ul>
          {Object.entries(repo.remote).map(([name, id]) => (
            <li key={name + id} className="gb-item mo-enter is-remote">
              <code>{name}</code>
              <span>{repo.commits[id].message}</span>
            </li>
          ))}
          {repo.prs.map((p) => (
            <li key={`${p.number}${p.state}${p.approved}${p.changesRequested}`} className={`gb-item mo-enter is-pr${p.state === 'merged' ? ' is-merged' : ''}`}>
              <code>Pull request #{p.number}</code>
              <span>{p.state === 'merged' ? 'Merged' : p.approved ? 'Approved' : p.changesRequested ? 'Changes requested' : 'Waiting for review'}</span>
            </li>
          ))}
        </ul>
        {action}
      </PlaceBox>
    </ol>
  )
}

/** Where the model on this page is simpler than Git, with the place in the documentation that says how Git does it. */
const SIMPLER: { text: string; url?: string; label?: string }[] = [
  { text: 'A blob id here is made up from the text of the file. It only shows when two versions are the same.' },
  { text: 'The index lists each file with its text. In a real conflict it holds three versions of the file: base, yours and theirs.', url: 'https://git-scm.com/docs/git-merge#_true_merge', label: 'git merge' },
  { text: 'A commit here holds its files directly. A real commit points to a tree, which points to blobs, and records an author, a committer and times.', url: 'https://git-scm.com/book/en/v2/Git-Internals-Git-Objects', label: 'Git objects' },
  { text: 'Only the reflog of HEAD is kept, in shorter words. Git also keeps one for each branch, and expires old entries (90 days by default).', url: 'https://git-scm.com/docs/git-gc#Documentation/git-gc.txt-gcreflogExpire', label: 'git gc' },
  { text: 'The stash is a list here. In Git, refs/stash points to the newest stash commit.', url: 'https://git-scm.com/docs/git-stash', label: 'git stash' },
]

/** The repository from the inside, beside the terminal and the graph. It marks what the last step changed. */
function Inside({ repo }: { repo: Repo }) {
  // The repository before the last step, to compare with. A step that only reads changes nothing, and says so.
  const [seen, setSeen] = useState<{ repo: Repo; was?: Repo }>({ repo })
  if (seen.repo !== repo) setSeen({ repo, was: seen.repo })
  const groups = useMemo(() => inspectGit(seen.was, seen.repo), [seen])
  const moved = groups.filter((g) => g.rows.some((r) => r.change)).map((g) => g.title)
  return (
    <div className="gb-state" data-guide="state" data-guide-clear>
      <p className="gb-said" aria-live="polite">
        {!seen.was ? 'Run a command. What it changes is marked below.' : moved.length ? `The last step changed: ${moved.join(', ')}.` : 'The last step changed none of this. It only looked, or Git said no.'}
      </p>
      <Inspector title="Inside the repository" groups={groups} />
      <details className="gb-model">
        <summary>Where this model is simpler than Git</summary>
        <ul>
          {SIMPLER.map((s) => (
            <li key={s.text}>
              {s.text}
              {s.url && (
                <>
                  {' '}
                  <a href={s.url} target="_blank" rel="noreferrer">
                    {s.label}
                  </a>
                </>
              )}
            </li>
          ))}
          {SIMPLIFICATIONS.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </details>
    </div>
  )
}

interface ViewProps {
  state: StoryState
  onLine: (line: string) => void
  onClear: () => void
  /** What happens on GitHub now, as a button. */
  action?: ReactNode
  /** What happens in the files now. */
  editor?: ReactNode
}

function View({ state, onLine, onClear, action, editor }: ViewProps) {
  const { repo } = state
  const [again, setAgain] = useState(0)
  useReplay(() => setAgain((n) => n + 1))
  const tags = Object.keys(repo.tags)
  const graph = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const pane = graph.current?.querySelector('.git-graph-scroll')
    const head = pane?.querySelector('.git-dot.is-head')
    if (!pane || !head) return
    const [p, h] = [pane.getBoundingClientRect(), head.getBoundingClientRect()]
    if (h.left < p.left || h.right > p.right) pane.scrollLeft += h.left - p.left - p.width / 2
  }, [repo])
  return (
    <div className="gb">
      <Places key={again} repo={repo} action={action} />
      {(repo.stash.length > 0 || tags.length > 0 || repo.merging) && (
        <p className="gb-facts">
          {repo.merging && <span>{repo.merging.conflicts.length ? `Merge in progress: conflict in ${repo.merging.conflicts.join(', ')}` : 'Merge in progress: commit to finish it'}</span>}
          {repo.stash.length > 0 && <span>Stash: {repo.stash.map((s) => s.message).join(', ')}</span>}
          {tags.length > 0 && <span>Tags: {tags.join(', ')}</span>}
        </p>
      )}
      <div className="gb-work">
        {/* While only the welcome is in it, the guide may stand in the empty screen. */}
        <div className="gb-shell">
          <div className="gb-screen" data-guide-clear={state.lines.length > 4 ? true : undefined}>
            <Terminal repo={repo} lines={state.lines} onClear={onClear} onRun={onLine} />
          </div>
          <div ref={graph} className="gb-graph" data-guide="graph" data-guide-clear>
            <GitGraph repo={repo} />
          </div>
        </div>
        <div className="gb-side">
          {editor}
          <Inside repo={repo} />
        </div>
      </div>
    </div>
  )
}

/** Puts the names of this repository into a command that leaves them open. */
function concrete(hint: string, repo: Repo): string {
  const merged = repo.prs.findLast((p) => p.state === 'merged')?.branch
  return hint.replace('<your-branch>', merged ?? '<your-branch>')
}

/** What the guide says at one step of a ticket. */
function stepCue(story: Story, state: StoryState, upTo: number): Cue | undefined {
  const s = story.steps[state.index]
  if (!s || state.index >= upTo) return
  const blocked = s.action?.blocked?.(state.repo)
  const command = concrete(s.hint, state.repo)
  const typedFirst = /^git /.test(s.hint) || !s.action
  const verbs = [...command.matchAll(/git ([a-z-]+)/g)].map((m) => `git ${m[1]}`)
  const byHand = s.edit && !/^git /.test(s.hint)
  const conflict = s.edit && state.repo.merging
  const target = byHand || conflict ? (state.repo.work[s.edit!] !== undefined && s.edit && state.repo.merging && !state.repo.work[s.edit].includes('<<<<<<<') ? 'terminal' : 'editor') : s.action && !blocked && !(typedFirst && blocked === undefined) ? 'action' : 'terminal'
  return {
    above: true,
    target,
    title: s.title,
    text: `${s.detail}${blocked && s.action ? ` ${blocked}` : ''}`,
    hints: verbs.length ? [`Start with \`${verbs[0]}\`.${verbs.length > 1 ? ` You also need ${verbs.slice(1).map((v) => `\`${v}\``).join(' and ')}.` : ''}`, `Type this: \`${command.replace(/^.*?(?=git )/, '').replace(/, then .*$/, '')}\``] : [command],
  }
}

function Ticket({ story, work, state, onState }: { story: Story; work: Extract<Work, { kind: 'git' }>; state: StoryState; onState: (s: StoryState) => void }) {
  const { task, solve, say, before } = useGuide()
  const on = task === work
  const upTo = work.upTo ?? story.steps.length
  const step = story.steps[state.index]
  // Reading the ticket has a cue too, so that the card stands above the places it talks about.
  useCue(on ? stepCue(story, state, upTo) : task.kind === 'look' ? { above: true, target: task.target } : undefined)

  const next = (now: StoryState, failed?: string) => {
    onState(now)
    if (!on) return
    if (now.index >= upTo) solve()
    else say(now.index > state.index ? undefined : failed)
  }
  const blocked = step?.action?.blocked?.(state.repo)
  const act = step?.action && (
    <div className="gb-act">
      <button type="button" className="button button-accent" data-guide="action" disabled={!!blocked} onClick={() => next(moveOn(story, state, step.action!.apply(state.repo), [{ kind: 'note', text: `(${step.action!.label})` }]))}>
        {step.action.label}
      </button>
    </div>
  )
  return (
    <View
      state={state}
      onClear={() => onState({ ...state, lines: [] })}
      onLine={(line) => {
        const now = typed(story, state, line)
        const wrong = now.lines.slice(state.lines.length).find((l) => l.kind === 'out' && /^(fatal|error|.*command not found| ! \[)/.test(l.text))
        next(now, wrong ? 'Git did not take that. Read its last lines: they say what is missing.' : 'That ran, but this step needs something else.')
      }}
      action={!step?.edit && act}
      editor={
        step?.edit && (
          <div className="gb-edit" data-guide="editor">
            <Editor repo={state.repo} file={step.edit} onSave={(text) => next(moveOn(story, state, { ...state.repo, work: { ...state.repo.work, [step.edit!]: text } }, [{ kind: 'note', text: `(saved ${step.edit} in the editor)` }]), before ? undefined : 'Saved, but it is not what the ticket asks for yet.')} />
            {act}
          </div>
        )
      }
    />
  )
}

function Try({ work, state, onState }: { work: Extract<Work, { kind: 'gittry' }>; state: StoryState; onState: (s: StoryState) => void }) {
  const { task, solve, say } = useGuide()
  const on = task === work
  const [line] = work.run.lines[state.index] ?? []
  const last = work.run.lines[state.index - 1]?.[1]
  const button = line?.startsWith('!') ? line : undefined
  const onGitHub = button?.startsWith('!pr') || button?.startsWith('!merge')
  useCue(!on || !line ? undefined : { above: true, target: button ? 'action' : 'terminal', title: state.index ? undefined : task.ask, text: `${last ? `${last} ` : ''}${button ? 'Now use the button.' : `Now type \`${line}\``}`, hints: button ? [] : ['Type it exactly, then press Enter. The words in quotes are up to you.'] })
  const run = (text: string) => {
    const { state: now, hit } = tryLine(work.run, state, text)
    onState(now)
    if (!on || !line) return
    if (now.index >= work.run.lines.length) solve(work.run.lines[now.index - 1][1])
    else say(hit ? undefined : `That ran in the copy as well. To go on, type \`${line}\``)
  }
  const act = button && (
    <div className="gb-act">
      <button type="button" className="button button-accent" data-guide="action" onClick={() => run(button)}>
        {actionLabel(button)}
      </button>
    </div>
  )
  return <View state={state} onClear={() => onState({ ...state, lines: [] })} onLine={run} action={onGitHub && act} editor={!onGitHub && act} />
}

/** The bench of the Git track: a clone with a terminal, and the four places a change passes through. */
export function GitBench({ lesson }: BenchProps) {
  const { task, visit } = useGuide()
  const first = lesson.tasks.find(isWork)!
  const [on, setOn] = useState<{ work: Work; visit: number }>(() => ({ work: isWork(task) ? task : first, visit }))
  const story = STORIES.find((s) => lesson.tasks.some((t) => t.kind === 'git' && t.story === s.id))
  const [ticket, setTicket] = useState(() => story && fresh(story))
  const [copy, setCopy] = useState(() => (on.work.kind === 'gittry' ? prepare(on.work.run) : undefined))
  if (isWork(task) && visit !== on.visit) {
    setOn({ work: task, visit })
    if (task.kind === 'gittry') setCopy(prepare(task.run))
  }
  const { work } = on
  if (work.kind === 'gittry') return copy ? <Try key={on.visit} work={work} state={copy} onState={setCopy} /> : null
  return story && ticket ? <Ticket story={story} work={work} state={ticket} onState={setTicket} /> : null
}
