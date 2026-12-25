import { MAIN_FOLDER, SAVE_TODO, ancestors, currentBranch, headCommit, hunkQuestion, isIgnored, treeOf } from './model'
import type { Repo } from './model'
import { advance, runLine } from './stories'
import type { Story } from './stories'

/** What a story looks like at one moment, and how it moves on. The Git page and the learning path both work with it. */

export interface Line {
  kind: 'in' | 'out' | 'note' | 'done'
  text: string
}

/** The most lines the terminal keeps, so a long session can't slow the page. */
const MAX_LINES = 500

/** The shell prompt for the clone, as a terminal would show it. */
export function promptFor(repo: Repo): string {
  const question = hunkQuestion(repo)
  if (question) return question
  return `${repo.folder ?? MAIN_FOLDER} (${currentBranch(repo) ?? `(${headCommit(repo)})`}) $`
}

/** Count of commits reachable from a but not from b. */
export function only(r: Repo, a: string | null, b: string | null): number {
  if (!a) return 0
  const bb = ancestors(r, b)
  return [...ancestors(r, a)].filter((c) => !bb.has(c)).length
}

export type FileState = 'clean' | 'modified' | 'staged' | 'both' | 'new' | 'untracked' | 'deleted' | 'conflict' | 'ignored'

export const FILE_LABEL: Record<FileState, string> = {
  clean: 'Committed, no changes',
  modified: 'Changed, not staged',
  staged: 'Staged for the next commit',
  both: 'Staged, then changed again',
  new: 'New file, staged',
  untracked: 'New file, not tracked yet',
  deleted: 'Deleted',
  conflict: 'Conflict: fix, then git add',
  ignored: 'Left out by .gitignore',
}

export function fileStates(repo: Repo): { file: string; state: FileState }[] {
  const head = treeOf(repo, headCommit(repo))
  const files = [...new Set([...Object.keys(head), ...Object.keys(repo.index), ...Object.keys(repo.work)])].sort()
  return files.map((f) => {
    if (repo.merging?.conflicts.includes(f)) return { file: f, state: 'conflict' as const }
    const inHead = f in head
    const inIndex = f in repo.index
    const inWork = f in repo.work
    if (!inIndex && inWork && !inHead) return { file: f, state: isIgnored(repo, f) ? ('ignored' as const) : ('untracked' as const) }
    if (!inWork || (!inIndex && inHead)) return { file: f, state: 'deleted' as const }
    const staged = head[f] !== repo.index[f]
    const changed = repo.index[f] !== repo.work[f]
    if (staged && changed) return { file: f, state: 'both' as const }
    if (staged) return { file: f, state: inHead ? ('staged' as const) : ('new' as const) }
    if (changed) return { file: f, state: 'modified' as const }
    return { file: f, state: 'clean' as const }
  })
}

export interface StoryState {
  repo: Repo
  index: number
  lines: Line[]
  notes: string[]
}

export function fresh(story: Story): StoryState {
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

/** The story after the repository changed: steps that are done now are passed, and the terminal gets its lines. */
export function moveOn(story: Story, state: StoryState, repo: Repo, extra: Line[]): StoryState {
  const adv = advance(story, repo, state.index)
  const passed: Line[] = story.steps.slice(state.index, adv.index).map((s, i) => ({ kind: 'done', text: `✓ Step ${state.index + i + 1} done: ${s.title}` }))
  return {
    repo: adv.repo,
    index: adv.index,
    notes: [...state.notes, ...adv.notes],
    // Keep the terminal to its last lines, as a real one scrolls them away.
    lines: [...state.lines, ...extra, ...passed, ...adv.notes.map((n) => ({ kind: 'note' as const, text: `GitHub: ${n}` }))].slice(-MAX_LINES),
  }
}

/** The story after one line typed in the terminal. */
export function typed(story: Story, state: StoryState, cmd: string): StoryState {
  const res = runLine(state.repo, cmd)
  return moveOn(story, state, res.repo, [cmd.startsWith(SAVE_TODO) ? { kind: 'note', text: '(saved the list in the editor)' } : { kind: 'in', text: `${promptFor(state.repo)} ${cmd}` }, ...res.output.map((text) => ({ kind: 'out' as const, text }))])
}
