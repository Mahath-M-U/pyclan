import { clone, currentBranch, isAncestor, isClean, makeCommit } from './model'
import type { Files, Repo } from './model'
import { APP, PRICES, README, approve, base, committedFile, edit, finishSteps, mergeAction, mine, prAction, prMerged, prOpen, pushedWithUpstream, ran } from './storyKit'
import type { Story } from './storyKit'

/**
 * Stories for the days when the everyday commands are not enough. Each
 * practises a lesson of the learning path, so it links there and gets no
 * second lesson made from it.
 */

const P: string[] = []

/** The next commit on a branch you are on, made earlier by somebody. */
function commitOn(r: Repo, branch: string, message: string, change: Files, author = 'you'): Repo {
  const out = clone(r)
  const id = makeCommit(out, [out.branches[branch]], message, { ...out.commits[out.branches[branch]].tree, ...change }, author)
  out.branches[branch] = id
  out.head = { branch }
  out.work = { ...out.commits[id].tree }
  out.index = { ...out.commits[id].tree }
  return out
}

/** A new branch from main, and you on it. */
function onBranch(r: Repo, branch: string): Repo {
  const out = clone(r)
  out.branches[branch] = out.branches.main
  out.head = { branch }
  return out
}

/** The branch as GitHub has it too. */
function published(r: Repo, branch: string): Repo {
  const out = clone(r)
  out.remote[branch] = out.branches[branch]
  out.tracking[branch] = out.branches[branch]
  out.upstream[branch] = branch
  return out
}

/** The commits of a branch that main does not have, oldest first. */
function commitsOf(r: Repo, branch: string) {
  const out = []
  for (let id: string | undefined = r.branches[branch]; id && !isAncestor(r, id, r.branches.main); id = r.commits[id].parents[0]) out.unshift(r.commits[id])
  return out
}

const treeOfBranch = (r: Repo, b: string): Files => (r.branches[b] ? r.commits[r.branches[b]].tree : {})

// ---------------------------------------------------------------- one file, two commits

const SHIPPING = `from prices import total

FREE_FROM = 50

def shipping(cart):
    if total(cart) > FREE_FROM:
        return 0
    return 5

def label(order):
    lines = [order["name"], order["street"]]
    lines.append(order["city"])
    return "\\n".join(lines)`

const LIMIT_FIXED = SHIPPING.replace('total(cart) > FREE_FROM', 'total(cart) >= FREE_FROM')
const BOTH_CHANGES = LIMIT_FIXED.replace('    return "\\n".join(lines)', '    lines.append(order["country"])\n    return "\\n".join(lines)')

// ---------------------------------------------------------------- the search

const HISTORY: [string, Files, string][] = [
  ['Add coupons', { 'coupons.py': 'COUPONS = {"WELCOME": 5}' }, 'Priya'],
  ['Explain the setup', { 'README.md': `${README}\n\nNeeds Python 3.` }, 'Dev'],
  ['Greet in capitals', { 'app.py': APP.replace('Welcome to the shop', 'WELCOME TO THE SHOP') }, 'Dev'],
  ['Tidy up prices', { 'prices.py': PRICES.replace('0.18', '0.28') }, 'Dev'],
  ['Add a wishlist', { 'wishlist.py': 'WISHLIST = []' }, 'Priya'],
  ['Add a second coupon', { 'coupons.py': 'COUPONS = {"WELCOME": 5, "SUMMER": 10}' }, 'Priya'],
  ['Add opening hours', { 'README.md': `${README}\n\nNeeds Python 3. Open every day.` }, 'Dev'],
]

const guilty = (r: Repo) => Object.values(r.commits).find((c) => c.message === 'Tidy up prices')?.id

// ---------------------------------------------------------------- the key

/** Not shaped like the key of any real service, so that no scanner takes it for one. */
const ENV = 'PAYMENT_KEY=example-not-a-real-key'
const REVOKED = 'The old payment key is revoked'

export const DEEP_STORIES: Story[] = [
  {
    id: 'commit-part',
    topic: 'Everyday flow',
    title: 'Two changes in one file, two commits',
    level: 'Intermediate',
    lesson: { label: 'Commit only a part of a file', href: '/learning-path/git-first-commit/git-add-patch' },
    ticket: { key: 'SHOP-127', title: 'Free shipping from 50, not above it', body: 'You repaired the limit in shipping.py. While you were there, you also added the country to the address label. They are two topics, so they belong in two commits.' },
    preset: P,
    commands: ['diff', 'add -p', 'diff --staged', 'commit', 'add', 'log --oneline'],
    ideas: ['splitting a hunk'],
    setup: () => {
      const r = onBranch(base({ 'shipping.py': SHIPPING }), 'fix/free-shipping')
      r.work['shipping.py'] = BOTH_CHANGES
      return r
    },
    steps: [
      { title: 'See both changes', detail: 'You are on fix/free-shipping, and nothing is staged yet.', hint: 'git diff', done: (r) => ran(r, /^git diff/) },
      {
        title: 'Stage only the limit',
        detail: 'Git shows the changes piece by piece, and each piece is a hunk. These two stand close together, so they come as one: answer s to split it. Then y for the limit and n for the country.',
        hint: 'git add -p, then s, y and n',
        done: (r) => !r.asking && (r.index['shipping.py'] === LIMIT_FIXED || commitsOf(r, 'fix/free-shipping').length > 0),
      },
      { title: 'Check what is staged', detail: 'Compare the staging area with the last commit. Only the limit should be there.', hint: 'git diff --staged', done: (r) => ran(r, /^git diff --(staged|cached)/) },
      { title: 'Commit the fix', detail: 'Without -a: it would take the whole file along.', hint: 'git commit -m "Give free shipping from 50"', done: (r) => commitsOf(r, 'fix/free-shipping')[0]?.tree['shipping.py'] === LIMIT_FIXED },
      { title: 'Commit the rest', detail: 'What is left in the file is the second topic.', hint: 'git add shipping.py && git commit -m "Print the country on the label"', done: (r) => { const c = commitsOf(r, 'fix/free-shipping'); return c.length === 2 && c[1].tree['shipping.py'] === BOTH_CHANGES } },
      { title: 'Read the result', detail: 'Two commits, each about one thing. Either can be undone without the other.', hint: 'git log --oneline', done: (r) => ran(r, /^git log/) },
    ],
  },
  {
    id: 'two-folders',
    topic: 'Everyday flow',
    title: 'An urgent fix without touching your work',
    level: 'Advanced',
    lesson: { label: 'Two branches at the same time', href: '/learning-path/git-team/git-worktrees' },
    ticket: { key: 'SHOP-128', title: 'Tax is wrong, today', body: 'You are in the middle of the search, with files changed and nothing ready to commit. TAX_RATE must go from 0.18 to 0.19 now. Do it in a second folder, and leave your work as it is.' },
    preset: ['feat/search'],
    commands: ['status', 'worktree add', 'commit -a', 'push -u', 'worktree remove', 'branch -d'],
    hosting: ['open a pull request', 'merge the pull request'],
    ideas: ['moving between folders with cd'],
    setup: () => {
      const r = onBranch(base(), 'feat/search')
      r.work['app.py'] = `${APP}\n\ndef search(word):\n    # half finished`
      r.work['search.py'] = 'INDEX = {}'
      return r
    },
    steps: [
      { title: 'See what is lying around', detail: 'One file is changed and one is new. Neither is ready for a commit.', hint: 'git status', done: (r) => ran(r, /^git status/) },
      { title: 'Make a second folder from main', detail: 'A worktree is another folder of the same clone, with its own branch. The commits are shared.', hint: 'git worktree add -b fix/tax-rate ../shop-fix main', done: (r) => Object.values({ ...r.folders, now: r }).some((f) => 'branch' in f.head && f.head.branch !== 'feat/search') },
      { title: 'Go there', detail: 'The files are the ones of main. Your half-finished search is not here.', hint: 'cd ../shop-fix', done: (r) => !!r.folder && r.folder !== 'shop' },
      {
        title: 'Correct the rate',
        detail: 'TAX_RATE in prices.py becomes 0.19.',
        hint: 'Edit prices.py',
        edit: 'prices.py',
        action: { label: 'Apply the fix', blocked: (r) => (r.folder && r.folder !== 'shop' ? null : 'You are in your search folder. Go to the new one first: cd ../shop-fix'), apply: edit('prices.py', '0.18', '0.19') },
        done: (r) => r.folder !== 'shop' && !!r.folder && (r.work['prices.py'] ?? '').includes('0.19'),
      },
      {
        title: 'Commit, push and open a pull request',
        detail: 'It is a normal branch. GitHub does not know that you made it in another folder.',
        hint: 'git commit -am "Raise tax rate to 19%" && git push -u origin fix/tax-rate, then the button',
        action: prAction(['feat/search'], 'Raise tax rate to 19%'),
        done: (r) => committedFile(['feat/search'], 'prices.py', '0.19')(r) && pushedWithUpstream(['feat/search'])(r) && prOpen(['feat/search'])(r),
        after: { note: 'Priya approved the fix.', apply: approve },
      },
      { title: 'Merge it', detail: 'The fix is on its way to the customers.', hint: 'Use the button.', action: mergeAction(['feat/search']), done: prMerged },
      { title: 'Go back to your work', detail: 'Everything is as you left it, half-finished files included.', hint: 'cd ../shop && git status', done: (r) => (r.folder ?? 'shop') === 'shop' && prMerged(r) },
      { title: 'Remove the second folder', detail: 'git worktree remove deletes the folder and refuses when something in it is not committed. The branch stays.', hint: 'git worktree remove ../shop-fix', done: (r) => !Object.keys(r.folders ?? {}).length },
      { title: 'Delete the finished branch', detail: 'No folder uses it any more, so Git lets it go.', hint: 'git branch -d fix/tax-rate', done: (r) => Object.keys(r.branches).every((b) => b === 'main' || b === 'feat/search') && r.work['search.py'] !== undefined },
    ],
  },
  {
    id: 'tidy-commits',
    topic: 'Undo and fix',
    title: 'Tidy up five commits before the review',
    level: 'Advanced',
    lesson: { label: 'Tidy up your commits before review', href: '/learning-path/git-main-moved/git-interactive-rebase' },
    ticket: { key: 'SHOP-129', title: 'Search is ready, its history is not', body: 'feat/search has five commits. Two only repair the first, one is a debug print that must go, and one has a message that says nothing. The reviewer should see two clean commits. You have not pushed yet.' },
    preset: ['feat/search'],
    commands: ['log --oneline', 'rebase -i', 'push -u'],
    hosting: ['open a pull request'],
    ideas: ['the pick, fixup, reword and drop actions of a rebase'],
    setup: () => {
      const search = 'def search(items, word):\n    return [i for i in items if word in i]'
      let r = onBranch(base(), 'feat/search')
      r = commitOn(r, 'feat/search', 'Add search', { 'search.py': search.replace('word in i]', 'wrod in i]') })
      r = commitOn(r, 'feat/search', 'typo', { 'search.py': search })
      r = commitOn(r, 'feat/search', 'debug', { 'debug.py': 'print("why is this empty??")' })
      r = commitOn(r, 'feat/search', 'stuff', { 'README.md': `${README}\n\nSearch with: python search.py` })
      return commitOn(r, 'feat/search', 'fix search again', { 'search.py': search.replace('word in i]', 'word.lower() in i.lower()]') })
    },
    steps: [
      { title: 'Look at the five commits', detail: 'The newest is at the top.', hint: 'git log --oneline', done: (r) => ran(r, /^git log/) },
      { title: 'Open the list', detail: 'git rebase -i opens the commits since main in an editor, with the oldest at the top. Nothing happens before you save.', hint: 'git rebase -i main', done: (r) => !!r.todo || commitsOf(r, 'feat/search').length !== 5 },
      {
        title: 'Say what happens to each',
        detail: 'Move “fix search again” up under “typo” and set both to fixup. Set “debug” to drop. Set “stuff” to reword and write a better message after the #. Then save.',
        hint: 'pick Add search · fixup typo · fixup fix search again · drop debug · reword stuff # Explain the search in the README',
        done: (r) => {
          const c = commitsOf(r, 'feat/search')
          const t = treeOfBranch(r, 'feat/search')
          return !r.todo && c.length === 2 && c[0].message === 'Add search' && c[0].tree['search.py'].includes('word.lower()') && !['stuff', 'debug'].includes(c[1].message) && !('debug.py' in t) && t['README.md'].includes('Search with')
        },
      },
      { title: 'Check the result', detail: 'Two commits with new IDs. If it went wrong, git reflog still knows the old ones.', hint: 'git log --oneline', done: (r) => /^git (log|show|diff)/.test(r.history[r.history.length - 1] ?? '') && commitsOf(r, 'feat/search').length === 2 },
      { title: 'Push and open a pull request', detail: 'Nobody had the old commits, so a normal push is enough.', hint: 'git push -u origin feat/search, then the button', action: { ...prAction(['feat/search'], 'Add search'), blocked: (r) => (r.remote['feat/search'] ? null : 'Push your branch first.'), apply: (r) => { const out = clone(r); if (!out.prs.length) out.prs.push({ number: 41, branch: 'feat/search', title: 'Add search', state: 'open', approved: false, changesRequested: false }); return out } }, done: (r) => r.remote['feat/search'] === r.branches['feat/search'] && r.prs.length > 0 },
    ],
  },
  {
    id: 'leaked-key',
    topic: 'Undo and fix',
    title: 'A payment key is on GitHub',
    level: 'Advanced',
    lesson: { label: 'A password is in the repository', href: '/learning-path/git-undo/git-leaked-secret' },
    ticket: { key: 'SHOP-130', title: 'Secret found in feat/payments', body: 'You pushed .env with the payment key ten minutes ago. Deleting the file is not enough: the old commit still has it. Make the key worthless first, then keep the file out.' },
    preset: ['feat/payments'],
    commands: ['log --oneline', 'rm --cached', 'add', 'commit', 'push', 'show'],
    hosting: ['revoke the key at the payment provider'],
    ideas: ['the .gitignore file'],
    setup: () => {
      let r = onBranch(base(), 'feat/payments')
      r = commitOn(r, 'feat/payments', 'Add payments', { 'payments.py': 'import os\n\nKEY = os.environ["PAYMENT_KEY"]', '.env': ENV })
      r = commitOn(r, 'feat/payments', 'Round amounts', { 'payments.py': 'import os\n\nKEY = os.environ["PAYMENT_KEY"]\n\ndef cents(amount):\n    return round(amount * 100)' })
      return published(r, 'feat/payments')
    },
    steps: [
      {
        title: 'Revoke the key',
        detail: 'This comes before anything in Git. Copies may be anywhere by now, and only the payment provider can make the key worthless. Create a new one, and look in the provider’s log for calls that were not yours.',
        hint: 'Use the button: this happens at the payment provider.',
        action: { label: 'Revoke the key and put a new one in .env', apply: (r) => ({ ...clone(r), facts: [REVOKED], work: { ...r.work, '.env': 'PAYMENT_KEY=example-the-new-one' } }) },
        done: (r) => !!r.facts?.includes(REVOKED),
      },
      { title: 'Find the commit', detail: 'See which commit brought the file in.', hint: 'git log --oneline', done: (r) => ran(r, /^git log/) },
      { title: 'Stop tracking the file', detail: '--cached takes the file out of Git and leaves it in your folder, where the program needs it.', hint: 'git rm --cached .env', done: (r) => !('.env' in r.index) && '.env' in r.work },
      {
        title: 'Keep it out for good',
        detail: 'Without this, the next git add . takes the new key along.',
        hint: 'Edit .gitignore',
        edit: '.gitignore',
        action: { label: 'Write .env into .gitignore', apply: (r) => ({ ...clone(r), work: { ...r.work, '.gitignore': '.env' } }) },
        done: (r) => /^\/?\.env\s*$/m.test(r.work['.gitignore'] ?? ''),
      },
      { title: 'Commit and push', detail: 'git add . is safe now: .env stays out.', hint: 'git add . && git commit -m "Stop tracking .env" && git push', done: (r) => { const t = treeOfBranch(r, 'feat/payments'); return !('.env' in t) && '.gitignore' in t && r.remote['feat/payments'] === r.branches['feat/payments'] } },
      { title: 'See what is still there', detail: 'Show the commit “Add payments”. The old key is still in it, for everyone with a copy. That is why it had to be revoked, and why a dead key in the history is usually left alone.', hint: 'git show HEAD~2', done: (r) => ran(r, /^git show (?!HEAD$)\S/) && !('.env' in treeOfBranch(r, 'feat/payments')) },
    ],
  },
  {
    id: 'find-bad-commit',
    topic: 'History and releases',
    title: 'Find the commit that broke the tax',
    level: 'Advanced',
    lesson: { label: 'Find the commit that broke it', href: '/learning-path/git-undo/git-bisect' },
    ticket: { key: 'SHOP-131', title: 'Tax has been too high since some day last week', body: 'TAX_RATE in prices.py must be 0.18. In v1.0.0 it was right, today it is not, and no commit message mentions it. Find the commit without reading them all, and undo it.' },
    preset: P,
    commands: ['bisect start', 'bisect good', 'bisect bad', 'bisect run', 'bisect reset', 'switch -c', 'revert', 'push -u', 'switch', 'pull', 'branch -d'],
    hosting: ['open a pull request', 'merge the pull request'],
    ideas: ['reading a file with cat'],
    setup: () => {
      let r = base()
      r.tags['v1.0.0'] = { id: r.branches.main, message: 'First release' }
      r.remoteTags['v1.0.0'] = r.branches.main
      for (const [message, change, author] of HISTORY) r = commitOn(r, 'main', message, change, author)
      r.remote.main = r.branches.main
      r.tracking.main = r.branches.main
      return r
    },
    steps: [
      { title: 'See that it is wrong now', detail: 'Look at the last line.', hint: 'cat prices.py', done: (r) => ran(r, /^(cat|grep).*prices\.py/) },
      { title: 'Give Git both ends', detail: 'First the bad commit, then a good one. Git takes you to the middle.', hint: 'git bisect start HEAD v1.0.0', done: (r) => (!!r.bisect?.bad && r.bisect.good.length > 0) || ran(r, /^git bisect reset/) },
      {
        title: 'Answer until one commit is left',
        detail: 'Look at prices.py in each commit Git takes you to, and answer git bisect good or git bisect bad. Seven commits need three answers. Or let a command answer: 0.18 in the file means good.',
        hint: 'git bisect run grep -q "0.18" prices.py',
        done: (r) => !!r.bisect?.found && r.bisect.found === guilty(r),
      },
      { title: 'End the search', detail: 'Copy the ID first. Then go back to main.', hint: 'git bisect reset', done: (r) => !r.bisect && currentBranch(r) === 'main' },
      {
        title: 'Undo that commit on a branch',
        detail: '“Tidy up prices” changed the rate and did not say so. Revert it.',
        hint: 'git switch -c revert/tax-rate && git revert <id>',
        done: (r) => { const b = mine(r, P); return !!b && (treeOfBranch(r, b)['prices.py'] ?? '').includes('0.18') && treeOfBranch(r, b)['wishlist.py'] !== undefined && isClean(r) },
      },
      { title: 'Push and open a pull request', detail: 'Put the ID of the guilty commit into the description, so the next reader does not have to search.', hint: 'git push -u origin revert/tax-rate, then the button', action: prAction(P, 'Revert "Tidy up prices"'), done: (r) => pushedWithUpstream(P)(r) && prOpen(P)(r), after: { note: 'Priya approved the revert.', apply: approve } },
      { title: 'Merge it', detail: 'The other six commits stay as they are.', hint: 'Use the button.', action: mergeAction(P), done: prMerged },
      ...finishSteps(P),
    ],
  },
]
