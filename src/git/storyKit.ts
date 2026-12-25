import { clone, currentBranch, isAncestor, mergePR, newRepo, openPR, prBlocker, prFor } from './model'
import type { Files, Repo } from './model'

/**
 * Practice stories. Each is one whole piece of work, from picking up a
 * ticket to cleaning up after the merge, done with real Git commands.
 * A step is done when the repository reaches the state it describes, so
 * any correct command works, not only the one in the hint.
 */

export interface StoryAction {
  label: string
  /** Changes made outside the terminal: editing code, or acting on GitHub. */
  apply: (r: Repo) => Repo
  /** Shown instead of applying when the action cannot run yet. */
  blocked?: (r: Repo) => string | null
}

export interface StoryStep {
  title: string
  detail: string
  /** A command that completes the step. */
  hint: string
  done: (r: Repo) => boolean
  action?: StoryAction
  /** Lets the learner edit this file in place, for code and conflicts. */
  edit?: string
  /** Something that happens once the step is done, such as a review. */
  after?: { note: string; apply: (r: Repo) => Repo }
}

export interface Story {
  id: string
  title: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  ticket: { key: string; title: string; body: string }
  /** Branches that exist before the story starts. */
  preset: string[]
  setup: () => Repo
  steps: StoryStep[]
  /** The Git commands its steps need, without the word "git". The build checks them against the steps (src/entry-prerender.tsx). */
  commands: string[]
  /** What happens on GitHub or another service. The simulator does it with a button: it is not a Git command. */
  hosting?: string[]
  /** Other things it practises that are not commands. */
  ideas?: string[]
  /** Where the story sits in the story list. */
  topic?: StoryTopic
  /** The lesson in the learning path that this story practises, when it has one of its own. */
  lesson?: { label: string; href: string }
}

export type StoryTopic = 'Everyday flow' | 'Undo and fix' | 'Work with a team' | 'History and releases'
export const TOPIC_ORDER: StoryTopic[] = ['Everyday flow', 'Undo and fix', 'Work with a team', 'History and releases']

export const README = `# Shop
A small online shop API.
Run it with: python app.py`

export const APP = `from prices import total

def checkout(cart):
    return total(cart)

print("Welcome to the shop")`

export const PRICES = `def total(cart):
    return sum(item["price"] for item in cart)

TAX_RATE = 0.18`

export function base(change: Files = {}): Repo {
  return newRepo({}, [
    { message: 'Initial commit', change: { 'README.md': README }, author: 'Priya' },
    { message: 'Add price totals', change: { 'prices.py': PRICES }, author: 'Priya' },
    { message: 'Add checkout', change: { 'app.py': APP, ...change }, author: 'Dev' },
  ])
}

// ---------------------------------------------------------------- predicates

export const ran = (r: Repo, re: RegExp) => r.history.some((h) => re.test(h))

/** The branch the learner is working on: the current one if it is new, else the newest new one. */
export function mine(r: Repo, preset: string[]): string | null {
  const fresh = Object.keys(r.branches).filter((b) => b !== 'main' && !preset.includes(b))
  const cur = currentBranch(r)
  if (cur && fresh.includes(cur)) return cur
  if (fresh.length) return fresh.sort((a, b) => r.commits[r.branches[b]].seq - r.commits[r.branches[a]].seq)[0]
  const pr = r.prs.find((p) => !preset.includes(p.branch))
  return pr?.branch ?? null
}

export const onNewBranch = (preset: string[]) => (r: Repo) => {
  const b = currentBranch(r)
  return !!b && b !== 'main' && !preset.includes(b)
}

export const committedFile = (preset: string[], file: string, has: string) => (r: Repo) => {
  const b = mine(r, preset)
  if (!b) return false
  const tip = r.branches[b]
  return tip !== r.remote.main && (r.commits[tip].tree[file] ?? '').includes(has) && !isAncestor(r, tip, r.remote.main)
}

export const pushedWithUpstream = (preset: string[]) => (r: Repo) => {
  const b = mine(r, preset)
  return !!b && r.remote[b] === r.branches[b] && !!r.upstream[b]
}

export const prOpen = (preset: string[]) => (r: Repo) => {
  const b = mine(r, preset)
  return !!b && !!prFor(r, b)
}

export const prMerged = (r: Repo) => r.prs.some((p) => p.state === 'merged')

const mainUpdated = (r: Repo) => currentBranch(r) === 'main' && r.branches.main === r.remote.main && prMerged(r)

const branchCleaned = (preset: string[]) => (r: Repo) => {
  const merged = r.prs.find((p) => p.state === 'merged' && !preset.includes(p.branch))
  return !!merged && !(merged.branch in r.branches)
}

export function edit(file: string, from: string, to: string) {
  return (r: Repo): Repo => {
    const out = clone(r)
    out.work[file] = (out.work[file] ?? '').replace(from, to)
    return out
  }
}

export function approve(r: Repo): Repo {
  const out = clone(r)
  out.prs = out.prs.map((p) => (p.state === 'open' ? { ...p, approved: true, changesRequested: false } : p))
  return out
}

export function prAction(preset: string[], title: string): StoryAction {
  return {
    label: 'Open a pull request on GitHub',
    blocked: (r) => {
      const b = mine(r, preset)
      return b && r.remote[b] ? null : 'Push your branch first: GitHub can only open a pull request for a branch it has.'
    },
    apply: (r) => openPR(r, mine(r, preset)!, title),
  }
}

export function mergeAction(preset: string[], upToDate = false): StoryAction {
  return {
    label: 'Merge the pull request on GitHub',
    blocked: (r) => {
      const pr = prFor(r, mine(r, preset) ?? '')
      if (!pr) return 'There is no pull request yet.'
      return prBlocker(r, pr, upToDate)
    },
    apply: (r) => mergePR(r, prFor(r, mine(r, preset)!)!),
  }
}

export function finishSteps(preset: string[]): StoryStep[] {
  return [
    {
      title: 'Update your local main',
      detail: 'The merge happened on GitHub, so your main is behind. Switch to it and bring it up to date.',
      hint: 'git switch main && git pull',
      done: mainUpdated,
    },
    {
      title: 'Delete the finished branch',
      detail: 'The work is merged, so the local branch is no longer needed. Git refuses -d if the branch has unmerged work, which makes it a safe habit.',
      hint: 'git branch -d <your-branch>',
      done: branchCleaned(preset),
    },
  ]
}

