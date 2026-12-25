import { clone, currentBranch, headCommit, isAncestor, isClean, makeCommit, remoteCommit, run } from './model'
import type { Files, Repo } from './model'
import { APP, PRICES, README, approve, base, committedFile, edit, finishSteps, mine, onNewBranch, prAction, mergeAction, prMerged, prOpen, pushedWithUpstream, ran } from './storyKit'
import type { Story } from './storyKit'

/**
 * More practice stories, covering undoing mistakes, working on shared
 * branches, reviewing, releases and recovery. Same rules as the core
 * stories: a step is done when the repository reaches the state it
 * describes, so any correct command works.
 */

const P: string[] = []

/** Runs commands while setting a story up, so the reflog and history look real. */
function script(r: Repo, lines: string[]): Repo {
  let repo = r
  for (const l of lines) repo = run(repo, l).repo
  repo.history = []
  return repo
}

/** A commit on a local branch only, as if you made it earlier. */
function localCommit(r: Repo, branch: string, message: string, change: Files, author = 'you'): Repo {
  const out = clone(r)
  const parent = out.branches[branch]
  const id = makeCommit(out, [parent], message, { ...out.commits[parent].tree, ...change }, author)
  out.branches[branch] = id
  if (currentBranch(out) === branch) {
    out.work = { ...out.commits[id].tree }
    out.index = { ...out.commits[id].tree }
  }
  return out
}

/** A branch that exists both here and on GitHub, with its upstream set. */
function sharedBranch(r: Repo, name: string, at = r.branches.main): Repo {
  const out = clone(r)
  out.branches[name] = at
  out.remote[name] = at
  out.tracking[name] = at
  out.upstream[name] = name
  return out
}

const tipTree = (r: Repo, b: string) => (r.branches[b] ? r.commits[r.branches[b]].tree : {})
const findCommit = (r: Repo, startsWith: string) => Object.values(r.commits).find((c) => c.message.startsWith(startsWith))?.id ?? ''

const VALIDATE = `from prices import total

def checkout(cart):
    if not cart:
        raise ValueError("cart is empty")
    return total(cart)

print("Welcome to the shop")`

export const MORE_STORIES: Story[] = [
  // ------------------------------------------------------------ Undo and fix
  {
    id: 'discard-edit',
    topic: 'Undo and fix',
    title: 'Throw away a change you do not want',
    level: 'Beginner',
    ticket: { key: 'SHOP-110', title: 'Clean up after debugging', body: 'You added print statements to app.py while debugging. None of them should be kept. Get app.py back to the last commit.' },
    preset: P,
    commands: ['status', 'diff', 'restore'],
    setup: () => {
      const r = base()
      r.work['app.py'] = APP.replace('return total(cart)', 'print("DEBUG cart", cart)\n    return total(cart)')
      return r
    },
    steps: [
      { title: 'See what changed', detail: 'git status lists modified files; git diff shows the exact lines. Lines starting with + were added.', hint: 'git status && git diff', done: (r) => ran(r, /^git diff/) },
      { title: 'Discard the change', detail: 'git restore replaces the file in your working tree with the version in the index (the last staged or committed version). The edit is gone for good, so only do this when you are sure.', hint: 'git restore app.py', done: (r) => r.work['app.py'] === r.index['app.py'] && isClean(r) },
      { title: 'Check you are clean', detail: 'Status should say the working tree is clean.', hint: 'git status', done: (r) => isClean(r) && ran(r, /^git status/) && r.history.filter((h) => /^git status/.test(h)).length >= 2 },
    ],
  },
  {
    id: 'unstage',
    topic: 'Undo and fix',
    title: 'Unstage a file you added by mistake',
    level: 'Beginner',
    ticket: { key: 'SHOP-111', title: 'Validate empty carts', body: 'You staged everything with git add ., including .env, which holds a local API key. Commit the checkout change but never commit .env.' },
    preset: P,
    commands: ['status', 'restore --staged', 'commit', 'push -u'],
    setup: () => {
      let r = base()
      r = script(r, ['git switch -c feat/empty-cart'])
      r.work['app.py'] = VALIDATE
      r.work['.env'] = 'PAYMENT_API_KEY=test-key-not-real'
      r = script(r, ['git add .'])
      return r
    },
    steps: [
      { title: 'Check what is staged', detail: 'Under "Changes to be committed" you will see .env. Staged means it goes into the next commit.', hint: 'git status', done: (r) => ran(r, /^git status/) },
      { title: 'Unstage .env', detail: 'git restore --staged takes the file out of the index but keeps it on disk. In a real project, also list it in .gitignore so it cannot be added again.', hint: 'git restore --staged .env', done: (r) => !('.env' in r.index) && '.env' in r.work },
      { title: 'Commit only the code change', detail: 'Commit what is staged.', hint: 'git commit -m "Reject empty carts at checkout"', done: (r) => { const t = tipTree(r, 'feat/empty-cart'); return (t['app.py'] ?? '').includes('cart is empty') && !('.env' in t) } },
      { title: 'Push the branch', detail: 'Publish it with an upstream.', hint: 'git push -u origin feat/empty-cart', done: pushedWithUpstream(P) },
    ],
  },
  {
    id: 'amend-message',
    topic: 'Undo and fix',
    title: 'Fix your last commit message before pushing',
    level: 'Beginner',
    ticket: { key: 'SHOP-112', title: 'Commit message says "fix stuff"', body: 'Your last commit on feat/empty-cart is called "fix stuff". It has not been pushed, so you can rewrite it. Reviewers need a message that says what changed.' },
    preset: ['feat/empty-cart'],
    commands: ['log --oneline', 'commit --amend', 'push -u'],
    setup: () => {
      let r = script(base(), ['git switch -c feat/empty-cart'])
      r = localCommit(r, 'feat/empty-cart', 'fix stuff', { 'app.py': VALIDATE })
      return r
    },
    steps: [
      { title: 'Look at the last commit', detail: 'Find the commit and its message.', hint: 'git log --oneline -3', done: (r) => ran(r, /^git log/) },
      { title: 'Rewrite the message', detail: '--amend replaces the last commit with a new one. Only amend commits you have not pushed: others may already have the old one.', hint: 'git commit --amend -m "Reject empty carts at checkout"', done: (r) => { const h = headCommit(r); return !!h && r.commits[h].message !== 'fix stuff' && (r.commits[h].tree['app.py'] ?? '').includes('cart is empty') && ran(r, /--amend/) } },
      { title: 'Push the branch', detail: 'The amended commit is the only one on the branch.', hint: 'git push -u origin feat/empty-cart', done: (r) => r.remote['feat/empty-cart'] === r.branches['feat/empty-cart'] && !!r.upstream['feat/empty-cart'] },
    ],
  },
  {
    id: 'amend-file',
    topic: 'Undo and fix',
    title: 'Add a forgotten file to your last commit',
    level: 'Beginner',
    ticket: { key: 'SHOP-113', title: 'Tests for the discount helper', body: 'You committed test_prices.py, but forgot prices.py with the discount function it tests. Add it to the same commit, so the commit works on its own.' },
    preset: ['feat/discount-tests'],
    commands: ['status', 'add', 'commit --amend --no-edit', 'push -u'],
    setup: () => {
      let r = script(base(), ['git switch -c feat/discount-tests'])
      r = localCommit(r, 'feat/discount-tests', 'Add discount helper with tests', { 'test_prices.py': 'from prices import discount\n\ndef test_discount():\n    assert discount(100, 10) == 90' })
      r.work['prices.py'] = `${PRICES}\n\ndef discount(total, percent):\n    return total * (1 - percent / 100)`
      return r
    },
    steps: [
      { title: 'See what is left out', detail: 'prices.py shows as modified but not staged.', hint: 'git status', done: (r) => ran(r, /^git status/) },
      { title: 'Stage the forgotten file', detail: 'Add it to the index.', hint: 'git add prices.py', done: (r) => (r.index['prices.py'] ?? '').includes('def discount') },
      { title: 'Fold it into the last commit', detail: '--no-edit keeps the existing message. The branch still has one commit, now with both files.', hint: 'git commit --amend --no-edit', done: (r) => { const h = headCommit(r); return !!h && r.commits[h].parents[0] === r.branches.main && (r.commits[h].tree['prices.py'] ?? '').includes('def discount') && !!r.commits[h].tree['test_prices.py'] } },
      { title: 'Push the branch', detail: 'Publish it.', hint: 'git push -u origin feat/discount-tests', done: (r) => r.remote['feat/discount-tests'] === r.branches['feat/discount-tests'] },
    ],
  },
  {
    id: 'squash-local',
    topic: 'Undo and fix',
    title: 'Tidy messy commits before you push',
    level: 'Intermediate',
    ticket: { key: 'SHOP-114', title: 'Printable receipt', body: 'Your branch has three local commits: "wip", "wip 2" and "fix typo". None are pushed. Turn them into one clear commit before opening a pull request.' },
    preset: ['feat/receipt'],
    commands: ['log --oneline', 'reset --soft', 'commit', 'push -u'],
    setup: () => {
      let r = script(base(), ['git switch -c feat/receipt'])
      r = localCommit(r, 'feat/receipt', 'wip', { 'receipt.py': 'def receipt(cart):\n    lines = []' })
      r = localCommit(r, 'feat/receipt', 'wip 2', { 'receipt.py': 'def receipt(cart):\n    lines = [f"{i[\'name\']}: {i[\'price\']}" for i in cart]\n    return "\\n".join(lines)' })
      r = localCommit(r, 'feat/receipt', 'fix typo', { 'receipt.py': 'def receipt(cart):\n    lines = [f"{item[\'name\']}: {item[\'price\']}" for item in cart]\n    return "\\n".join(lines)' })
      return r
    },
    steps: [
      { title: 'Count your commits', detail: 'Three commits sit on top of main.', hint: 'git log --oneline -4', done: (r) => ran(r, /^git log/) },
      { title: 'Undo the three commits but keep the changes staged', detail: '--soft moves the branch back three commits (HEAD~3) and leaves all their changes in the index, ready to commit again. Nothing is lost.', hint: 'git reset --soft HEAD~3', done: (r) => r.branches['feat/receipt'] === r.branches.main || ran(r, /reset --soft/) },
      { title: 'Make one good commit', detail: 'One commit with a message that says what it does.', hint: 'git commit -m "Add printable receipt"', done: (r) => { const h = headCommit(r); return !!h && r.commits[h].parents[0] === r.branches.main && !!r.commits[h].tree['receipt.py'] && !r.commits[h].message.startsWith('wip') && !r.commits[h].message.startsWith('fix typo') } },
      { title: 'Push the branch', detail: 'Publish it with an upstream.', hint: 'git push -u origin feat/receipt', done: (r) => r.remote['feat/receipt'] === r.branches['feat/receipt'] },
    ],
  },
  {
    id: 'merge-abort',
    topic: 'Undo and fix',
    title: 'Back out of a merge you are not ready for',
    level: 'Intermediate',
    ticket: { key: 'SHOP-115', title: 'Update the welcome line', body: 'You merged origin/main into your branch and hit a conflict in a file you do not own. Undo the merge and ask the file’s owner before trying again.' },
    preset: ['feat/welcome'],
    commands: ['merge', 'status', 'merge --abort'],
    setup: () => {
      let r = script(base(), ['git switch -c feat/welcome'])
      r = localCommit(r, 'feat/welcome', 'Update welcome message', { 'app.py': APP.replace('Welcome to the shop', 'Welcome to Shop') })
      r = remoteCommit(r, 'main', 'Greet returning customers', { 'app.py': APP.replace('Welcome to the shop', 'Welcome back to the shop') }, 'Dev')
      r = script(r, ['git fetch'])
      return r
    },
    steps: [
      { title: 'Merge main into your branch', detail: 'Git stops with a conflict in app.py.', hint: 'git merge origin/main', done: (r) => !!r.merging },
      { title: 'Look at the state', detail: 'Status lists the file as "both modified". Your branch is mid-merge.', hint: 'git status', done: (r) => !!r.merging && ran(r, /^git status/) },
      { title: 'Abort the merge', detail: 'git merge --abort puts the branch and files back exactly as they were before the merge started.', hint: 'git merge --abort', done: (r) => !r.merging && ran(r, /merge --abort/) && isClean(r) },
    ],
  },
  {
    id: 'reflog-recover',
    topic: 'Undo and fix',
    title: 'Recover commits after reset --hard',
    level: 'Advanced',
    ticket: { key: 'SHOP-116', title: 'Monthly report disappeared', body: 'You ran git reset --hard HEAD~2 on feat/report by mistake. Two commits with the monthly report are no longer on the branch. Git keeps them for a while: get them back.' },
    preset: ['feat/report'],
    commands: ['log --oneline', 'reflog', 'reset --hard'],
    ideas: ['HEAD@{n}, an earlier place of HEAD'],
    setup: () => {
      let r = script(base(), ['git switch -c feat/report'])
      r.work['report.py'] = 'def monthly_report(orders):\n    return len(orders)'
      r = script(r, ['git add report.py', 'git commit -m "Add monthly report"'])
      r.work['report.py'] = 'def monthly_report(orders):\n    return {"count": len(orders), "total": sum(o["total"] for o in orders)}'
      r = script(r, ['git commit -am "Add totals to monthly report"', 'git reset --hard HEAD~2'])
      return r
    },
    steps: [
      { title: 'See that the commits are gone', detail: 'git log no longer shows the two report commits.', hint: 'git log --oneline -3', done: (r) => ran(r, /^git log/) },
      { title: 'Find them in the reflog', detail: 'The reflog records every place HEAD has been, in this repository only. HEAD@{1} is where HEAD was one move ago.', hint: 'git reflog', done: (r) => ran(r, /^git reflog/) },
      { title: 'Move the branch back to them', detail: 'Point feat/report at the commit before the reset. Either reset --hard to it, or create a rescue branch there.', hint: 'git reset --hard HEAD@{1}', done: (r) => Object.values(r.branches).some((id) => (r.commits[id].tree['report.py'] ?? '').includes('"total"')) },
    ],
  },

  // ------------------------------------------------------------ Everyday flow
  {
    id: 'explore-history',
    topic: 'Everyday flow',
    title: 'Read the history before you change anything',
    level: 'Beginner',
    ticket: { key: 'SHOP-117', title: 'Where does the tax rate come from?', body: 'A new teammate asks when TAX_RATE was added and by whom. Find out from the history.' },
    preset: P,
    commands: ['log --oneline', 'show', 'diff'],
    setup: () => base(),
    steps: [
      { title: 'List the commits', detail: 'One line per commit: its ID and message. The newest is at the top.', hint: 'git log --oneline', done: (r) => ran(r, /^git log/) },
      { title: 'Open the commit that added prices.py', detail: 'git show prints a commit’s author, message and the changes it made. Use the ID of “Add price totals”.', hint: 'git show <id>', done: (r) => r.history.some((h) => { const m = /^git show (\S+)/.exec(h); return !!m && m[1] !== 'HEAD' && findCommit(r, 'Add price totals').startsWith(m[1].slice(0, 4)) }) },
      { title: 'Compare two commits', detail: 'git diff A B shows what changed from A to B. HEAD~1 means one commit before HEAD.', hint: 'git diff HEAD~1 HEAD', done: (r) => ran(r, /^git diff \S+/) },
    ],
  },
  {
    id: 'rename-files',
    topic: 'Everyday flow',
    title: 'Rename and remove files with Git',
    level: 'Beginner',
    ticket: { key: 'SHOP-118', title: 'Rename prices.py to pricing.py', body: 'Rename prices.py to pricing.py, update the import in app.py, and delete the old notes.txt that nobody uses.' },
    preset: P,
    commands: ['switch -c', 'mv', 'add', 'rm', 'commit -a', 'push -u'],
    setup: () => base({ 'notes.txt': 'old notes' }),
    steps: [
      { title: 'Create a branch', detail: 'One branch per ticket.', hint: 'git switch -c chore/rename-pricing', done: onNewBranch(P) },
      { title: 'Rename the file', detail: 'git mv renames the file and stages the rename in one step.', hint: 'git mv prices.py pricing.py', done: (r) => 'pricing.py' in r.index && !('prices.py' in r.index) },
      { title: 'Update the import', detail: 'app.py still imports from prices.', hint: 'Edit app.py, then: git add app.py', edit: 'app.py', action: { label: 'Apply the change', apply: edit('app.py', 'from prices import', 'from pricing import') }, done: (r) => (r.work['app.py'] ?? '').includes('from pricing import') },
      { title: 'Remove the unused file', detail: 'git rm deletes the file and stages the deletion.', hint: 'git rm notes.txt', done: (r) => !('notes.txt' in r.index) && !('notes.txt' in r.work) },
      { title: 'Commit and push', detail: 'One commit for the whole change.', hint: 'git commit -am "Rename prices to pricing" && git push -u origin chore/rename-pricing', done: (r) => { const b = mine(r, P); if (!b) return false; const t = r.commits[r.remote[b] ?? r.branches.main].tree; return !!r.remote[b] && 'pricing.py' in t && !('prices.py' in t) && !('notes.txt' in t) && (t['app.py'] ?? '').includes('from pricing') } },
    ],
  },
  {
    id: 'stash-named',
    topic: 'Everyday flow',
    title: 'Switch tasks with work in progress',
    level: 'Intermediate',
    ticket: { key: 'SHOP-119', title: 'Pull the latest main for a demo', body: 'You are halfway through a search feature with uncommitted changes. Your lead wants you to run the latest main for a demo, then go back to your work.' },
    preset: ['feat/search'],
    commands: ['stash push -m', 'switch', 'pull', 'stash list', 'stash pop'],
    setup: () => {
      let r = script(base(), ['git switch -c feat/search'])
      r.work['app.py'] = `${APP}\n\ndef search(query):\n    pass  # TODO`
      r = remoteCommit(r, 'main', 'Add store hours to README', { 'README.md': `${README}\n\nOpen 9 to 5.` }, 'Dev')
      return r
    },
    steps: [
      { title: 'Stash your work with a name', detail: 'A message makes the stash easy to find later.', hint: 'git stash push -m "half-done search"', done: (r) => r.stash.length > 0 && isClean(r) },
      { title: 'Get the latest main', detail: 'Switch and pull.', hint: 'git switch main && git pull', done: (r) => currentBranch(r) === 'main' && r.branches.main === r.remote.main },
      { title: 'Go back to your branch', detail: 'Return to feat/search.', hint: 'git switch feat/search', done: (r) => currentBranch(r) === 'feat/search' && r.branches.main === r.remote.main },
      { title: 'Find and restore your stash', detail: 'List the stashes, then pop the newest one.', hint: 'git stash list && git stash pop', done: (r) => !r.stash.length && (r.work['app.py'] ?? '').includes('def search') && ran(r, /stash list/) },
    ],
  },

  // ------------------------------------------------------------ Work with a team
  {
    id: 'shared-branch',
    topic: 'Work with a team',
    title: 'A teammate pushed to your branch',
    level: 'Intermediate',
    ticket: { key: 'SHOP-120', title: 'Search page (shared branch)', body: 'You and Dev both work on feat/search. Dev pushed a commit while you were working, so your push is rejected. Bring in Dev’s work without a merge commit, then push.' },
    preset: ['feat/search'],
    commands: ['push', 'pull --rebase'],
    ideas: ['a rejected push'],
    setup: () => {
      let r = sharedBranch(base(), 'feat/search')
      r = script(r, ['git switch feat/search'])
      r = localCommit(r, 'feat/search', 'Add search function', { 'app.py': `${APP}\n\ndef search(query):\n    return []` })
      r = remoteCommit(r, 'feat/search', 'Add search tests', { 'test_search.py': 'def test_search():\n    pass' }, 'Dev')
      return r
    },
    steps: [
      { title: 'Try to push', detail: 'GitHub rejects it: the remote branch has a commit you do not have.', hint: 'git push', done: (r) => ran(r, /^git push/) },
      { title: 'Bring in Dev’s commit and replay yours on top', detail: 'pull --rebase fetches, then replays your local commits after Dev’s. History stays a straight line.', hint: 'git pull --rebase', done: (r) => isAncestor(r, r.remote['feat/search'], r.branches['feat/search']) && r.commits[r.branches['feat/search']].parents.length === 1 },
      { title: 'Push again', detail: 'Now your branch is ahead of the remote one, so a plain push works.', hint: 'git push', done: (r) => r.remote['feat/search'] === r.branches['feat/search'] && 'test_search.py' in tipTree(r, 'feat/search') && (tipTree(r, 'feat/search')['app.py'] ?? '').includes('def search') },
    ],
  },
  {
    id: 'review-locally',
    topic: 'Work with a team',
    title: 'Review a teammate’s branch on your machine',
    level: 'Intermediate',
    ticket: { key: 'SHOP-121', title: 'Review pull request #45: coupons', body: 'Dev opened a pull request for feat/coupons. Check it out locally, read the change, then approve it on GitHub.' },
    preset: ['feat/coupons'],
    commands: ['fetch', 'switch', 'diff'],
    hosting: ['approve the pull request'],
    ideas: ['comparing two branches with main..branch'],
    setup: () => {
      let r = clone(base())
      r.remote['feat/coupons'] = r.remote.main
      r = remoteCommit(r, 'feat/coupons', 'Add coupon codes', { 'coupons.py': 'CODES = {"WELCOME10": 10}\n\ndef apply(total, code):\n    return total * (1 - CODES.get(code, 0) / 100)' }, 'Dev')
      r.prs.push({ number: 45, branch: 'feat/coupons', title: 'Add coupon codes', state: 'open', approved: false, changesRequested: false })
      return r
    },
    steps: [
      { title: 'Fetch the branch', detail: 'Your clone does not know about feat/coupons yet. Fetch creates origin/feat/coupons.', hint: 'git fetch', done: (r) => !!r.tracking['feat/coupons'] },
      { title: 'Switch to it', detail: 'Switching to a name that exists only as origin/<name> creates a local branch that tracks it.', hint: 'git switch feat/coupons', done: (r) => currentBranch(r) === 'feat/coupons' },
      { title: 'Read the change', detail: 'Compare main with the branch to see only what the pull request adds.', hint: 'git diff main..feat/coupons', done: (r) => ran(r, /^git (diff|log|show)/) && ran(r, /coupons|HEAD/) },
      {
        title: 'Approve it on GitHub',
        detail: 'Reviews happen on GitHub.',
        hint: 'Use the button.',
        action: { label: 'Approve pull request #45', apply: approve },
        done: (r) => r.prs.some((p) => p.number === 45 && p.approved),
      },
      { title: 'Go back to main', detail: 'Leave the review branch.', hint: 'git switch main', done: (r) => currentBranch(r) === 'main' && r.prs.some((p) => p.number === 45 && p.approved) },
    ],
  },
  {
    id: 'stale-branches',
    topic: 'Work with a team',
    title: 'Clean up old branches',
    level: 'Intermediate',
    ticket: { key: 'SHOP-122', title: 'Too many branches', body: 'feat/banner and feat/footer were merged weeks ago. GitHub already deleted feat/banner after its merge; feat/footer is still on GitHub. Remove both everywhere, and keep feat/experiment, which is not merged.' },
    preset: ['feat/banner', 'feat/footer', 'feat/experiment'],
    commands: ['branch -a', 'fetch --prune', 'branch -d', 'push --delete', 'branch'],
    setup: () => {
      let r = clone(base())
      for (const b of ['feat/banner', 'feat/footer']) r = sharedBranch(r, b)
      r.branches['feat/experiment'] = r.branches.main
      r = localCommit(r, 'feat/experiment', 'Try a dark theme', { 'theme.css': 'body { background: #111 }' })
      delete r.remote['feat/banner']
      return r
    },
    steps: [
      { title: 'List every branch', detail: '-a shows local branches and the remote-tracking ones (remotes/origin/...).', hint: 'git branch -a', done: (r) => ran(r, /^git branch -a/) },
      { title: 'Forget branches GitHub deleted', detail: 'fetch --prune removes origin/feat/banner, because it no longer exists on GitHub.', hint: 'git fetch --prune', done: (r) => !r.tracking['feat/banner'] },
      { title: 'Delete the merged local branches', detail: '-d only deletes a branch whose work is merged, so it cannot lose anything.', hint: 'git branch -d feat/banner && git branch -d feat/footer', done: (r) => !r.branches['feat/banner'] && !r.branches['feat/footer'] },
      { title: 'Delete feat/footer on GitHub', detail: 'Remote branches are deleted with a push.', hint: 'git push origin --delete feat/footer', done: (r) => !r.remote['feat/footer'] },
      { title: 'Keep the unmerged branch', detail: 'Try git branch -d feat/experiment: Git refuses, because the work is not merged. Leave it.', hint: 'git branch', done: (r) => !!r.branches['feat/experiment'] && !r.remote['feat/footer'] && !r.branches['feat/banner'] },
    ],
  },

  // ------------------------------------------------------------ History and releases
  {
    id: 'release-tag',
    topic: 'History and releases',
    title: 'Tag and publish a release',
    level: 'Intermediate',
    ticket: { key: 'SHOP-123', title: 'Release 1.0.0', body: 'main is ready to ship. Mark the current commit as v1.0.0 with an annotated tag and publish the tag, so the release can always be found.' },
    preset: P,
    commands: ['status', 'tag -a', 'show', 'push'],
    ideas: ['pushing one tag'],
    setup: () => base(),
    steps: [
      { title: 'Check you are on an up-to-date main', detail: 'Tag what was reviewed and merged, not a local experiment.', hint: 'git status', done: (r) => ran(r, /^git status/) },
      { title: 'Create an annotated tag', detail: 'An annotated tag (-a) stores a message, the tagger and the date. A lightweight tag is only a name. Version numbers usually follow semantic versioning: major.minor.patch.', hint: 'git tag -a v1.0.0 -m "First release"', done: (r) => !!r.tags['v1.0.0']?.message && r.tags['v1.0.0'].id === r.branches.main },
      { title: 'Look at it', detail: 'git show prints the tag message and the commit it points to.', hint: 'git show v1.0.0', done: (r) => ran(r, /^git show v1\.0\.0/) },
      { title: 'Publish the tag', detail: 'git push does not send tags by default. Push it by name.', hint: 'git push origin v1.0.0', done: (r) => r.remoteTags['v1.0.0'] === r.tags['v1.0.0']?.id },
    ],
  },
  {
    id: 'cherry-pick-release',
    topic: 'History and releases',
    title: 'Bring one fix into a release branch',
    level: 'Advanced',
    ticket: { key: 'SHOP-124', title: 'Rounding fix for release 1.0', body: 'Commit "Round totals to 2 decimals" is on main. Customers on release/1.0 need it too, but not the other new work on main. Copy just that commit.' },
    preset: ['release/1.0'],
    commands: ['log --oneline', 'switch', 'cherry-pick', 'push'],
    ideas: ['release branches'],
    setup: () => {
      let r = sharedBranch(base(), 'release/1.0')
      r = remoteCommit(r, 'main', 'Round totals to 2 decimals', { 'prices.py': PRICES.replace('return sum(item["price"] for item in cart)', 'return round(sum(item["price"] for item in cart), 2)') }, 'Priya')
      r = remoteCommit(r, 'main', 'Add wishlist (not for 1.0)', { 'wishlist.py': 'WISHLIST = []' }, 'Dev')
      r = script(r, ['git pull'])
      return r
    },
    steps: [
      { title: 'Find the fix', detail: 'Note the ID of "Round totals to 2 decimals".', hint: 'git log --oneline', done: (r) => ran(r, /^git log/) },
      { title: 'Switch to the release branch', detail: 'Cherry-pick applies a commit onto the branch you are on.', hint: 'git switch release/1.0', done: (r) => currentBranch(r) === 'release/1.0' },
      { title: 'Copy the commit', detail: 'git cherry-pick makes a new commit with the same change on this branch. The wishlist commit is not included.', hint: 'git cherry-pick <id>', done: (r) => { const t = tipTree(r, 'release/1.0'); return (t['prices.py'] ?? '').includes('round(') && !('wishlist.py' in t) } },
      { title: 'Push the release branch', detail: 'Publish the fix.', hint: 'git push', done: (r) => r.remote['release/1.0'] === r.branches['release/1.0'] && (tipTree(r, 'release/1.0')['prices.py'] ?? '').includes('round(') },
    ],
  },
  {
    id: 'detached-head',
    topic: 'History and releases',
    title: 'Look at an old version safely',
    level: 'Advanced',
    ticket: { key: 'SHOP-125', title: 'Did checkout work before tax?', body: 'Check out the commit "Add price totals" to see the code as it was. Then save a small experiment from there on its own branch.' },
    preset: P,
    commands: ['log --oneline', 'switch --detach', 'switch -c', 'switch'],
    ideas: ['detached HEAD', 'listing files with ls'],
    setup: () => base(),
    steps: [
      { title: 'Find the commit', detail: 'Note the ID of "Add price totals".', hint: 'git log --oneline', done: (r) => ran(r, /^git log/) },
      { title: 'Go to it without a branch', detail: 'HEAD now points straight at a commit: a “detached HEAD”. You can look around; commits made here belong to no branch.', hint: 'git switch --detach <id>', done: (r) => 'detached' in r.head || ran(r, /--detach/) },
      { title: 'Look at the files', detail: 'app.py does not exist yet at this point in history.', hint: 'ls', done: (r) => ran(r, /^(ls|cat|git status)/) && ran(r, /--detach|checkout/) },
      { title: 'Save an experiment on a branch', detail: 'Create a branch here, so anything you commit has a name and is not lost.', hint: 'git switch -c experiment/old-total', done: (r) => onNewBranch(P)(r) && !('app.py' in r.work) },
      { title: 'Go back to main', detail: 'Return to the present.', hint: 'git switch main', done: (r) => currentBranch(r) === 'main' && Object.keys(r.branches).some((b) => b.startsWith('experiment/')) },
    ],
  },
  {
    id: 'release-flow',
    topic: 'History and releases',
    title: 'Ship a fix and tag a patch release',
    level: 'Advanced',
    ticket: { key: 'SHOP-126', title: 'Release 1.0.1', body: 'v1.0.0 is tagged and published. A typo in the welcome message must be fixed through a pull request, then released as v1.0.1.' },
    preset: P,
    commands: ['switch -c', 'commit -a', 'push -u', 'switch', 'pull', 'tag -a', 'push --tags', 'branch -d'],
    hosting: ['open a pull request', 'merge the pull request'],
    setup: () => {
      let r = script(base(), ['git tag -a v1.0.0 -m "First release"', 'git push origin v1.0.0'])
      r = remoteCommit(r, 'main', 'Use new logo', { 'README.md': `${README}\n\nLogo updated.` }, 'Dev')
      r = script(r, ['git pull'])
      const id = makeCommit(r, [r.branches.main], 'Change greeting', { ...r.commits[r.branches.main].tree, 'app.py': APP.replace('Welcome to the shop', 'Welcom to the shop') }, 'Dev')
      r.branches.main = id
      r.remote.main = id
      r.tracking.main = id
      r.work = { ...r.commits[id].tree }
      r.index = { ...r.commits[id].tree }
      return r
    },
    steps: [
      { title: 'Create a fix branch', detail: 'Even a one-letter fix goes through review.', hint: 'git switch -c fix/welcome-typo', done: onNewBranch(P) },
      { title: 'Fix the typo', detail: '“Welcom” should be “Welcome”.', hint: 'Edit app.py', edit: 'app.py', action: { label: 'Apply the fix', apply: edit('app.py', 'Welcom to', 'Welcome to') }, done: (r) => (r.work['app.py'] ?? '').includes('Welcome to the shop') },
      { title: 'Commit, push and open a pull request', detail: 'Same flow as every change.', hint: 'git commit -am "Fix welcome typo" && git push -u origin fix/welcome-typo, then the button', action: prAction(P, 'Fix welcome typo'), done: (r) => committedFile(P, 'app.py', 'Welcome to the shop')(r) && pushedWithUpstream(P)(r) && prOpen(P)(r), after: { note: 'Priya approved the fix.', apply: approve } },
      { title: 'Merge it', detail: 'Approved: merge.', hint: 'Use the button.', action: mergeAction(P), done: prMerged },
      { title: 'Update your main', detail: 'Tag the merged commit, so pull it first.', hint: 'git switch main && git pull', done: (r) => currentBranch(r) === 'main' && r.branches.main === r.remote.main && prMerged(r) },
      { title: 'Tag v1.0.1', detail: 'A patch release: the third number goes up for a fix that changes no behaviour people rely on.', hint: 'git tag -a v1.0.1 -m "Fix welcome typo"', done: (r) => r.tags['v1.0.1']?.id === r.remote.main && !!r.tags['v1.0.1'].message },
      { title: 'Publish the tags', detail: '--tags pushes every local tag GitHub does not have yet.', hint: 'git push --tags', done: (r) => !!r.remoteTags['v1.0.1'] },
      ...finishSteps(P).slice(1),
    ],
  },
]
