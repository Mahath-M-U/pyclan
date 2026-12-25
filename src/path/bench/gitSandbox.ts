import { currentBranch, makeCommit, mergePR, openPR, prFor, resolveRef } from '../../git/model'
import type { Repo } from '../../git/model'
import { clone } from '../../git/model'
import { promptFor } from '../../git/state'
import type { StoryState } from '../../git/state'
import { STORIES, runLine } from '../../git/stories'
import { approve, base } from '../../git/storyKit'
import type { GitTry } from '../tasks/gitTries'

/** What the button says for a line that is not a command. */
export function actionLabel(line: string): string {
  const [what, file] = line.split(' ')
  if (what === '!do') return line.slice(4)
  return what === '!edit' ? `Save a change in ${file}` : what === '!settle' ? 'Keep the rate from main' : what === '!pr' ? 'Open a pull request' : 'Approve and merge it'
}

/** Something that happens outside the terminal: an edit, a teammate, GitHub. */
export function act(r: Repo, line: string): Repo {
  const [what, file, ...words] = line.split(' ')
  const text = words.join(' ')
  const out = clone(r)
  const add = (now: string | undefined, more: string) => (now ? `${now}\n${more}` : more)
  const team = (tree: Record<string, string>, message: string) => {
    const id = makeCommit(out, [out.remote.main], message, tree, 'Dev')
    out.remote.main = id
    return out
  }
  switch (what) {
    // Something on another screen, such as a setting on GitHub. The repository stays as it is.
    case '!do':
      return out
    case '!edit':
      out.work[file] = add(out.work[file], text)
      return out
    case '!new':
      out.work[file] = text
      return out
    case '!mv':
      out.work[words[0]] = out.work[file]
      delete out.work[file]
      return out
    case '!swap':
      out.work[file] = out.work[file].replace(words[0], words[1])
      return out
    case '!settle':
      out.work[file] = out.work[file].replace(/<{7}[\s\S]*>{7}.*$/m, text)
      return out
    case '!team': {
      const tree = out.commits[out.remote.main].tree
      return team({ ...tree, [file]: add(tree[file], text) }, `Update ${file}`)
    }
    case '!teamswap': {
      const tree = out.commits[out.remote.main].tree
      return team({ ...tree, [file]: tree[file].replace(words[0], words[1]) }, `Change ${file}`)
    }
    case '!pr':
      return openPR(out, currentBranch(out)!, line.slice(4))
    case '!merge': {
      const ok = approve(out)
      return mergePR(ok, prFor(ok, currentBranch(ok)!)!)
    }
  }
  throw new Error(`Unknown line: ${line}`)
}

const quietly = (from: Repo, lines: string[]) => lines.reduce((repo, line) => (line.startsWith('!') ? act(repo, line) : runLine(repo, line).repo), from)

export function prepare(t: GitTry): StoryState {
  let repo = quietly(t.from ? STORIES.find((s) => s.id === t.from)!.setup() : base(), t.quiet ?? [])
  repo = { ...repo, history: [] }
  return { repo, index: 0, notes: [], lines: [{ kind: 'note', text: 'This is a copy to try things in. Nothing here can break your ticket.' }] }
}

/** Two commands are the same when only their message or their spaces differ. */
const plain = (line: string) => line.replace(/"[^"]*"|'[^']*'/g, '""').replace(/\s+/g, ' ').trim()

/** One step of a try: runs the line, and says whether it was the one that was asked for. */
export function tryLine(t: GitTry, state: StoryState, line: string): { state: StoryState; hit: boolean } {
  const [want, note, real, then = []] = t.lines[state.index] ?? []
  const hit = want !== undefined && plain(line) === plain(want)
  let repo = state.repo
  const said: StoryState['lines'] = []
  if (hit && real) {
    if (line.startsWith('!')) said.push({ kind: 'note', text: `(${actionLabel(line)})` })
    else said.push({ kind: 'in', text: `${promptFor(repo)} ${line}` })
    const now = repo
    said.push(...real.map((text) => ({ kind: 'out' as const, text: text.replace(/\{([\w/-]+[~^\d]*)\}/g, (all, ref: string) => resolveRef(now, ref) ?? all) })))
    repo = quietly(repo, then)
  } else if (line.startsWith('!')) {
    repo = act(repo, line)
    said.push({ kind: 'note', text: `(${actionLabel(line)})` })
  } else {
    const res = runLine(repo, line)
    said.push({ kind: 'in', text: `${promptFor(repo)} ${line}` }, ...res.output.map((text) => ({ kind: 'out' as const, text })))
    repo = res.repo
  }
  if (hit) said.push({ kind: 'note', text: note })
  return { hit, state: { ...state, repo, index: state.index + (hit ? 1 : 0), lines: [...state.lines, ...said] } }
}
