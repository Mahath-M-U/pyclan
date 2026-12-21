import { clone, currentBranch, headCommit, isAncestor, isClean, makeCommit, mergePR, newRepo, openPR, prBlocker, prFor, remoteCommit, run } from './model'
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
  skills: string[]
}

const README = `# Shop
A small online shop API.
Run it with: python app.py`

const APP = `from prices import total

def checkout(cart):
    return total(cart)

print("Welcome to the shop")`

const PRICES = `def total(cart):
    return sum(item["price"] for item in cart)

TAX_RATE = 0.18`

function base(change: Files = {}): Repo {
  return newRepo({}, [
    { message: 'Initial commit', change: { 'README.md': README }, author: 'Priya' },
    { message: 'Add price totals', change: { 'prices.py': PRICES }, author: 'Priya' },
    { message: 'Add checkout', change: { 'app.py': APP, ...change }, author: 'Dev' },
  ])
}

// ---------------------------------------------------------------- predicates

const ran = (r: Repo, re: RegExp) => r.history.some((h) => re.test(h))

/** The branch the learner is working on: the current one if it is new, else the newest new one. */
function mine(r: Repo, preset: string[]): string | null {
  const fresh = Object.keys(r.branches).filter((b) => b !== 'main' && !preset.includes(b))
  const cur = currentBranch(r)
  if (cur && fresh.includes(cur)) return cur
  if (fresh.length) return fresh.sort((a, b) => r.commits[r.branches[b]].seq - r.commits[r.branches[a]].seq)[0]
  const pr = r.prs.find((p) => !preset.includes(p.branch))
  return pr?.branch ?? null
}

const onNewBranch = (preset: string[]) => (r: Repo) => {
  const b = currentBranch(r)
  return !!b && b !== 'main' && !preset.includes(b)
}

const committedFile = (preset: string[], file: string, has: string) => (r: Repo) => {
  const b = mine(r, preset)
  if (!b) return false
  const tip = r.branches[b]
  return tip !== r.remote.main && (r.commits[tip].tree[file] ?? '').includes(has) && !isAncestor(r, tip, r.remote.main)
}

const pushedWithUpstream = (preset: string[]) => (r: Repo) => {
  const b = mine(r, preset)
  return !!b && r.remote[b] === r.branches[b] && !!r.upstream[b]
}

const prOpen = (preset: string[]) => (r: Repo) => {
  const b = mine(r, preset)
  return !!b && !!prFor(r, b)
}

const prMerged = (r: Repo) => r.prs.some((p) => p.state === 'merged')

const mainUpdated = (r: Repo) => currentBranch(r) === 'main' && r.branches.main === r.remote.main && prMerged(r)

const branchCleaned = (preset: string[]) => (r: Repo) => {
  const merged = r.prs.find((p) => p.state === 'merged' && !preset.includes(p.branch))
  return !!merged && !(merged.branch in r.branches)
}

function edit(file: string, from: string, to: string) {
  return (r: Repo): Repo => {
    const out = clone(r)
    out.work[file] = (out.work[file] ?? '').replace(from, to)
    return out
  }
}

function approve(r: Repo): Repo {
  const out = clone(r)
  out.prs = out.prs.map((p) => (p.state === 'open' ? { ...p, approved: true, changesRequested: false } : p))
  return out
}

function prAction(preset: string[], title: string): StoryAction {
  return {
    label: 'Open a pull request on GitHub',
    blocked: (r) => {
      const b = mine(r, preset)
      return b && r.remote[b] ? null : 'Push your branch first: GitHub can only open a pull request for a branch it has.'
    },
    apply: (r) => openPR(r, mine(r, preset)!, title),
  }
}

function mergeAction(preset: string[], upToDate = false): StoryAction {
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

function finishSteps(preset: string[]): StoryStep[] {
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

// ---------------------------------------------------------------- stories

const P: string[] = []

export const STORIES: Story[] = [
  {
    id: 'readme-typo',
    title: 'Your first fix, start to finish',
    level: 'Beginner',
    ticket: { key: 'SHOP-101', title: 'Typo in the README', body: 'The README tells people to run "pyhton app.py". It should say "python app.py".' },
    preset: P,
    skills: ['switch -c', 'add', 'commit', 'push -u', 'pull request', 'pull', 'branch -d'],
    setup: () => {
      const r = base()
      const id = makeCommit(r, [r.branches.main], 'Update README', { ...r.commits[r.branches.main].tree, 'README.md': README.replace('python', 'pyhton') }, 'Dev')
      r.branches.main = id
      r.remote.main = id
      r.tracking.main = id
      r.work = { ...r.commits[id].tree }
      r.index = { ...r.commits[id].tree }
      return r
    },
    steps: [
      { title: 'See where you are', detail: 'Before changing anything, check which branch you are on and whether anything is uncommitted.', hint: 'git status', done: (r) => ran(r, /^git status/) },
      { title: 'Create a branch for the ticket', detail: 'Never work directly on main. Name the branch after the work, such as fix/readme-typo.', hint: 'git switch -c fix/readme-typo', done: onNewBranch(P) },
      { title: 'Fix the typo', detail: 'Edit README.md so the command reads python app.py. Edit the file below, or apply the change.', hint: 'Edit the file, then check it with: git diff', edit: 'README.md', action: { label: 'Apply the fix', apply: edit('README.md', 'pyhton', 'python') }, done: (r) => !!r.work['README.md']?.includes('python app.py') && !r.work['README.md'].includes('pyhton') },
      { title: 'Stage the change', detail: 'Staging chooses what goes into the next commit.', hint: 'git add README.md', done: (r) => !!r.index['README.md']?.includes('python app.py') },
      { title: 'Commit it with a clear message', detail: 'Say what the commit does, in the imperative: “Fix run command in README”.', hint: 'git commit -m "Fix run command in README"', done: committedFile(P, 'README.md', 'python app.py') },
      { title: 'Push the branch and set its upstream', detail: 'The first push of a branch needs -u, so later git push and git pull know where to go.', hint: 'git push -u origin fix/readme-typo', done: pushedWithUpstream(P) },
      { title: 'Open a pull request', detail: 'main is protected: changes reach it only through a reviewed pull request.', hint: 'Use the button: this happens on GitHub.', action: prAction(P, 'Fix run command in README'), done: prOpen(P), after: { note: 'Priya reviewed your pull request and approved it.', apply: approve } },
      { title: 'Merge it', detail: 'With an approval, the pull request can be merged into main.', hint: 'Use the button: this happens on GitHub.', action: mergeAction(P), done: prMerged },
      ...finishSteps(P),
    ],
  },
  {
    id: 'review-feedback',
    title: 'Answer review feedback',
    level: 'Beginner',
    ticket: { key: 'SHOP-102', title: 'Show tax at checkout', body: 'checkout() should return the total including tax, using TAX_RATE from prices.py.' },
    preset: P,
    skills: ['commit', 'push', 'git log --oneline', 'follow-up commits'],
    setup: () => base(),
    steps: [
      { title: 'Create a branch for the ticket', detail: 'Start from an up-to-date main.', hint: 'git switch -c feat/checkout-tax', done: onNewBranch(P) },
      {
        title: 'Add tax to checkout',
        detail: 'Change checkout() in app.py to include tax.',
        hint: 'Edit app.py, then: git diff',
        edit: 'app.py',
        action: { label: 'Apply the change', apply: (r) => edit('app.py', 'from prices import total', 'from prices import total, TAX_RATE')(edit('app.py', 'return total(cart)', 'return total(cart) * (1 + TAX_RATE)')(r)) },
        done: (r) => !!r.work['app.py']?.includes('TAX_RATE'),
      },
      { title: 'Commit the change', detail: 'Stage and commit in one go with -a for files Git already tracks, or add then commit.', hint: 'git commit -am "Include tax in checkout total"', done: committedFile(P, 'app.py', 'TAX_RATE') },
      { title: 'Push and set the upstream', detail: 'Publish the branch.', hint: 'git push -u origin feat/checkout-tax', done: pushedWithUpstream(P) },
      {
        title: 'Open a pull request',
        detail: 'Ask for a review.',
        hint: 'Use the button.',
        action: prAction(P, 'Include tax in checkout total'),
        done: prOpen(P),
        after: {
          note: 'Priya requested changes: “Round the total to 2 decimal places, or customers will see 117.99999.”',
          apply: (r) => {
            const out = clone(r)
            out.prs = out.prs.map((p) => ({ ...p, changesRequested: true }))
            return out
          },
        },
      },
      { title: 'Make the requested change', detail: 'Wrap the total in round(…, 2) in app.py.', hint: 'Edit app.py', edit: 'app.py', action: { label: 'Apply the change', apply: edit('app.py', 'return total(cart) * (1 + TAX_RATE)', 'return round(total(cart) * (1 + TAX_RATE), 2)') }, done: (r) => !!r.work['app.py']?.includes('round(') },
      { title: 'Commit the fix on the same branch', detail: 'A new commit on the same branch updates the pull request. No new pull request is needed.', hint: 'git commit -am "Round checkout total to 2 decimals"', done: committedFile(P, 'app.py', 'round(') },
      {
        title: 'Push the update',
        detail: 'The upstream is set, so a plain push is enough.',
        hint: 'git push',
        done: (r) => {
          const b = mine(r, P)
          return !!b && !!r.remote[b]?.length && (r.commits[r.remote[b]].tree['app.py'] ?? '').includes('round(')
        },
        after: { note: 'Priya checked the new commit and approved.', apply: approve },
      },
      { title: 'Merge it', detail: 'Approved: merge the pull request.', hint: 'Use the button.', action: mergeAction(P), done: prMerged },
      ...finishSteps(P),
    ],
  },
  {
    id: 'main-moved',
    title: 'Main moved while you worked',
    level: 'Intermediate',
    ticket: { key: 'SHOP-103', title: 'Add a discount helper', body: 'Add discount(total, percent) to prices.py. The repository requires branches to be up to date with main before merging.' },
    preset: P,
    skills: ['fetch', 'rebase', 'push --force-with-lease'],
    setup: () => base(),
    steps: [
      { title: 'Create a branch', detail: 'Start the work on its own branch.', hint: 'git switch -c feat/discount', done: onNewBranch(P) },
      {
        title: 'Add the helper',
        detail: 'Add a discount function to prices.py.',
        hint: 'Edit prices.py',
        edit: 'prices.py',
        action: { label: 'Apply the change', apply: (r) => ({ ...clone(r), work: { ...r.work, 'prices.py': `${r.work['prices.py']}\n\ndef discount(total, percent):\n    return total * (1 - percent / 100)` } }) },
        done: (r) => !!r.work['prices.py']?.includes('def discount'),
      },
      { title: 'Commit and push', detail: 'Commit, then push with an upstream.', hint: 'git commit -am "Add discount helper" && git push -u origin feat/discount', done: pushedWithUpstream(P) },
      {
        title: 'Open a pull request',
        detail: 'Ask for a review.',
        hint: 'Use the button.',
        action: prAction(P, 'Add discount helper'),
        done: prOpen(P),
        after: {
          note: 'Priya approved. Meanwhile Dev merged a README change into main, so your branch is now out of date and GitHub will not merge it.',
          apply: (r) => approve(remoteCommit(r, 'main', 'Document the discount rules', { 'README.md': `${README}\n\nDiscounts are given in percent.` }, 'Dev')),
        },
      },
      { title: 'Fetch what changed', detail: 'git fetch updates origin/main without touching your branches. Look at the graph afterwards: main has moved ahead.', hint: 'git fetch', done: (r) => r.tracking.main === r.remote.main },
      {
        title: 'Replay your commit on top of the new main',
        detail: 'Rebasing gives your branch a straight history on top of origin/main. It rewrites your branch’s commits, so only do it on a branch that is yours alone.',
        hint: 'git rebase origin/main',
        done: (r) => {
          const b = mine(r, P)
          return !!b && isAncestor(r, r.remote.main, r.branches[b])
        },
      },
      {
        title: 'Push the rewritten branch safely',
        detail: 'A plain push is rejected because history changed. --force-with-lease overwrites the remote branch only if nobody else pushed to it since your last fetch.',
        hint: 'git push --force-with-lease',
        done: (r) => {
          const b = mine(r, P)
          return !!b && r.remote[b] === r.branches[b] && isAncestor(r, r.remote.main, r.remote[b]) && ran(r, /--force-with-lease/)
        },
      },
      { title: 'Merge it', detail: 'The branch is up to date and approved.', hint: 'Use the button.', action: mergeAction(P, true), done: prMerged },
      ...finishSteps(P),
    ],
  },
  {
    id: 'conflict',
    title: 'Resolve a merge conflict',
    level: 'Intermediate',
    ticket: { key: 'SHOP-104', title: 'New welcome message', body: 'Marketing wants the welcome line to read "Welcome to Shop, prices include tax".' },
    preset: P,
    skills: ['merge origin/main', 'conflict markers', 'add to mark resolved', 'commit the merge'],
    setup: () => base(),
    steps: [
      { title: 'Create a branch', detail: 'One branch per ticket.', hint: 'git switch -c feat/welcome', done: onNewBranch(P) },
      { title: 'Change the welcome line', detail: 'Edit the print line in app.py.', hint: 'Edit app.py', edit: 'app.py', action: { label: 'Apply the change', apply: edit('app.py', 'Welcome to the shop', 'Welcome to Shop, prices include tax') }, done: (r) => !!r.work['app.py']?.includes('prices include tax') },
      { title: 'Commit and push', detail: 'Commit, then push with an upstream.', hint: 'git commit -am "Update welcome message" && git push -u origin feat/welcome', done: pushedWithUpstream(P) },
      {
        title: 'Open a pull request',
        detail: 'Ask for a review.',
        hint: 'Use the button.',
        action: prAction(P, 'Update welcome message'),
        done: prOpen(P),
        after: {
          note: 'Priya approved, but Dev merged a change to the same welcome line into main first. GitHub now reports a conflict.',
          apply: (r) => approve(remoteCommit(r, 'main', 'Greet returning customers', { 'app.py': APP.replace('Welcome to the shop', 'Welcome back to the shop') }, 'Dev')),
        },
      },
      { title: 'Bring main into your branch', detail: 'Fetch, then merge origin/main into your branch. Git stops at the conflict and marks it in app.py.', hint: 'git fetch && git merge origin/main', done: (r) => !!r.merging || (isAncestor(r, r.remote.main, r.branches[mine(r, P) ?? ''] ?? null) && ran(r, /merge|pull/)) },
      {
        title: 'Resolve the conflict',
        detail: 'Open app.py. Between <<<<<<< and ======= is your line; between ======= and >>>>>>> is main’s. Keep the line the ticket asks for and delete all three marker lines.',
        hint: 'Edit app.py, then: git add app.py',
        edit: 'app.py',
        action: { label: 'Keep my line', apply: (r) => ({ ...clone(r), work: { ...r.work, 'app.py': APP.replace('Welcome to the shop', 'Welcome to Shop, prices include tax') } }) },
        done: (r) => !r.work['app.py']?.includes('<<<<<<<') && !r.work['app.py']?.includes('>>>>>>>') && !r.merging?.conflicts.length && (r.merging !== null || ran(r, /^git add/)),
      },
      { title: 'Finish the merge', detail: 'Committing records a merge commit with two parents.', hint: 'git commit -m "Merge origin/main into feat/welcome"', done: (r) => !r.merging && r.commits[headCommit(r)!].parents.length === 2 },
      {
        title: 'Push the resolved branch',
        detail: 'A merge adds commits on top, so a plain push works; no force needed.',
        hint: 'git push',
        done: (r) => {
          const b = mine(r, P)
          return !!b && r.remote[b] === r.branches[b] && isAncestor(r, r.remote.main, r.remote[b])
        },
      },
      { title: 'Merge it', detail: 'No conflicts left.', hint: 'Use the button.', action: mergeAction(P), done: prMerged },
      ...finishSteps(P),
    ],
  },
  {
    id: 'wrong-branch',
    title: 'Committed to main by mistake',
    level: 'Intermediate',
    ticket: { key: 'SHOP-105', title: 'Free shipping over 999', body: 'You already wrote and committed this, but on your local main instead of a branch. main is protected, so it cannot be pushed. Move the commit to a branch.' },
    preset: P,
    skills: ['branch at HEAD', 'reset --hard origin/main', 'switch'],
    setup: () => {
      const r = base()
      const id = makeCommit(r, [r.branches.main], 'Add free shipping over 999', { ...r.commits[r.branches.main].tree, 'prices.py': `${PRICES}\nFREE_SHIPPING_OVER = 999` }, 'you')
      r.branches.main = id
      r.work = { ...r.commits[id].tree }
      r.index = { ...r.commits[id].tree }
      return r
    },
    steps: [
      { title: 'See the problem', detail: 'git status shows main is ahead of origin/main by one commit.', hint: 'git status', done: (r) => ran(r, /^git (status|log)/) },
      {
        title: 'Keep the commit on a new branch',
        detail: 'Create a branch where you are now, without switching. It points at your commit, so nothing is lost.',
        hint: 'git branch feat/free-shipping',
        done: (r) => Object.entries(r.branches).some(([b, id]) => b !== 'main' && (r.commits[id].tree['prices.py'] ?? '').includes('FREE_SHIPPING')),
      },
      {
        title: 'Put main back where origin/main is',
        detail: 'Move your main back to match GitHub. --hard also resets the files, which is safe here because the commit is kept on the new branch.',
        hint: 'git reset --hard origin/main',
        done: (r) => r.branches.main === r.remote.main,
      },
      { title: 'Switch to the new branch', detail: 'Carry on there.', hint: 'git switch feat/free-shipping', done: (r) => onNewBranch(P)(r) && (r.work['prices.py'] ?? '').includes('FREE_SHIPPING') },
      { title: 'Push it and open a pull request', detail: 'Now it goes through review like any other change.', hint: 'git push -u origin feat/free-shipping, then the button', action: prAction(P, 'Add free shipping over 999'), done: (r) => pushedWithUpstream(P)(r) && prOpen(P)(r) },
    ],
  },
  {
    id: 'hotfix',
    title: 'Urgent fix in the middle of a feature',
    level: 'Advanced',
    ticket: { key: 'SHOP-106', title: 'URGENT: tax is charged at 180%', body: 'TAX_RATE in prices.py is 1.8 instead of 0.18. You are halfway through feat/search with uncommitted changes; do not commit them yet.' },
    preset: ['feat/search'],
    skills: ['stash', 'hotfix branch', 'stash pop'],
    setup: () => {
      const r = base({ 'prices.py': PRICES.replace('0.18', '1.8') })
      r.branches['feat/search'] = r.branches.main
      r.head = { branch: 'feat/search' }
      r.work['app.py'] = `${APP}\n\ndef search(query):\n    pass  # TODO`
      return r
    },
    steps: [
      { title: 'Save your unfinished work', detail: 'Stash puts uncommitted changes aside and leaves a clean working tree.', hint: 'git stash', done: (r) => r.stash.length > 0 && isClean(r) },
      {
        title: 'Start the hotfix from main',
        detail: 'Switch to main, make sure it is current, and branch from it.',
        hint: 'git switch main && git pull && git switch -c hotfix/tax-rate',
        done: (r) => onNewBranch(['feat/search'])(r) && isAncestor(r, r.remote.main, headCommit(r)),
      },
      { title: 'Fix the rate', detail: 'TAX_RATE should be 0.18.', hint: 'Edit prices.py', edit: 'prices.py', action: { label: 'Apply the fix', apply: edit('prices.py', 'TAX_RATE = 1.8', 'TAX_RATE = 0.18') }, done: (r) => !!r.work['prices.py']?.includes('TAX_RATE = 0.18') },
      {
        title: 'Commit, push and open a pull request',
        detail: 'Same flow as any change, just faster.',
        hint: 'git commit -am "Fix tax rate" && git push -u origin hotfix/tax-rate, then the button',
        action: prAction(['feat/search'], 'Fix tax rate'),
        done: (r) => pushedWithUpstream(['feat/search'])(r) && prOpen(['feat/search'])(r),
        after: { note: 'Priya approved the hotfix straight away.', apply: approve },
      },
      { title: 'Merge the hotfix', detail: 'Ship it.', hint: 'Use the button.', action: mergeAction(['feat/search']), done: prMerged },
      { title: 'Go back to your feature', detail: 'Return to the branch you were on.', hint: 'git switch feat/search', done: (r) => currentBranch(r) === 'feat/search' && prMerged(r) },
      { title: 'Bring back your unfinished work', detail: 'Apply the stash and drop it from the list.', hint: 'git stash pop', done: (r) => !r.stash.length && !!r.work['app.py']?.includes('def search') },
    ],
  },
  {
    id: 'revert',
    title: 'Undo a bad release safely',
    level: 'Advanced',
    ticket: { key: 'SHOP-107', title: 'Prices are 10% too high in production', body: 'Commit "Raise tax rate to 28%" was merged to main by mistake. Undo it without rewriting main’s history: other people have already pulled it.' },
    preset: P,
    skills: ['log --oneline', 'revert', 'never rewrite shared history'],
    setup: () => {
      const r = base()
      const id = makeCommit(r, [r.branches.main], 'Raise tax rate to 28%', { ...r.commits[r.branches.main].tree, 'prices.py': PRICES.replace('0.18', '0.28') }, 'Dev')
      r.branches.main = id
      r.remote.main = id
      r.tracking.main = id
      r.work = { ...r.commits[id].tree }
      r.index = { ...r.commits[id].tree }
      return r
    },
    steps: [
      { title: 'Find the bad commit', detail: 'List recent commits and note the ID of “Raise tax rate to 28%”.', hint: 'git log --oneline', done: (r) => ran(r, /^git log/) },
      { title: 'Create a branch for the fix', detail: 'Even an undo goes through review.', hint: 'git switch -c revert/tax-rate', done: onNewBranch(P) },
      {
        title: 'Revert the commit',
        detail: 'git revert adds a new commit that does the opposite. History stays intact, so nobody who pulled main has to repair theirs.',
        hint: 'git revert <id-of-the-bad-commit>',
        done: (r) => {
          const h = headCommit(r)
          return !!h && r.commits[h].message.startsWith('Revert') && (r.commits[h].tree['prices.py'] ?? '').includes('0.18')
        },
      },
      { title: 'Push and open a pull request', detail: 'Publish the revert.', hint: 'git push -u origin revert/tax-rate, then the button', action: prAction(P, 'Revert "Raise tax rate to 28%"'), done: (r) => pushedWithUpstream(P)(r) && prOpen(P)(r), after: { note: 'Dev approved the revert.', apply: approve } },
      { title: 'Merge it', detail: 'The bad commit stays in history, and its effect is undone.', hint: 'Use the button.', action: mergeAction(P), done: prMerged },
      ...finishSteps(P),
    ],
  },
]

/** Runs a line of input, which may chain commands with &&. */
export function runLine(r: Repo, line: string): { repo: Repo; output: string[] } {
  let repo = r
  const output: string[] = []
  for (const part of line.split('&&')) {
    const res = run(repo, part)
    output.push(...res.output)
    repo = res.repo
    if (!res.ok) break
  }
  return { repo, output }
}

/** Moves past every step that is now done, running what happens after each. */
export function advance(story: Story, repo: Repo, index: number): { repo: Repo; index: number; notes: string[] } {
  const notes: string[] = []
  let i = index
  let r = repo
  while (i < story.steps.length && story.steps[i].done(r)) {
    const after = story.steps[i].after
    if (after) {
      r = after.apply(r)
      notes.push(after.note)
    }
    i++
  }
  return { repo: r, index: i, notes }
}
