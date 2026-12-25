/**
 * Small runs in a copy of the repository, where nothing can go wrong for good.
 * The guide says what to type, and the note says what it did. A line that
 * starts with ! is not a command: something happens outside the terminal (see
 * bench/gitSandbox.ts for what it can be).
 */
export interface GitTry {
  /** A story whose repository it starts from. Without one it is a plain clone of the shop. */
  from?: string
  /** Done before the reader starts. */
  quiet?: string[]
  /**
   * What to type, and what to say about it. For commands the simulated Git does
   * not have, `said` is what real Git prints, with {HEAD~1} for the id of a
   * commit, and `then` is what it does, in lines like those of `quiet`.
   */
  lines: [line: string, note: string, said?: string[], then?: string[]][]
}

export const TRIES: Record<string, GitTry & { ask: string }> = {
  'readme-typo': {
    ask: 'Forget to stage, and see what Git says',
    quiet: ['git switch -c try-it', '!edit README.md Open every day.'],
    lines: [
      ['git commit -m "Add opening days"', 'Nothing was committed. The change is in your files, but not in the staging area.'],
      ['git add README.md', 'Now it is staged: it moved one place to the right.'],
      ['git commit -m "Add opening days"', 'The same command works now, because there is something staged to save.'],
    ],
  },
  'explore-history': {
    ask: 'Compare commits that are further apart',
    lines: [
      ['git show HEAD~1', 'HEAD~1 is the commit before the last one. git show gives its message and what it changed.'],
      ['git diff HEAD~2 HEAD', 'A diff between any two commits adds up everything that happened between them.'],
    ],
  },
  'rename-files': {
    ask: 'Rename a file without telling Git',
    quiet: ['git switch -c try-it', '!mv prices.py pricing.py'],
    lines: [
      ['git status', 'Git sees one file gone and one it does not know. It was not told about a rename.'],
      ['git add -A', 'Stage both sides, the missing file and the new one.'],
      ['git commit -m "Rename prices to pricing"', 'One commit holds both, so the history can follow the file.'],
    ],
  },
  'stash-named': {
    ask: 'Stash with a brand-new file in the folder',
    quiet: ['git switch -c try-it', '!edit app.py print("search")', '!new notes.txt ideas'],
    lines: [
      ['git stash', 'app.py is put away, but notes.txt is still in the folder. Git does not track it yet.'],
      ['git stash pop', 'Your change is back.'],
      ['git stash -u', 'With -u, new files go into the stash as well. The folder is clean now.'],
    ],
  },
  hotfix: {
    ask: 'Start a hotfix from the wrong place',
    from: 'hotfix',
    lines: [
      ['git switch -c hotfix/try', 'The new branch starts here, on your feature. Nothing warned you.'],
      ['git status', 'Your half-finished work came along. It would end up in the hotfix.'],
      ['git switch feat/search', 'Back again. A hotfix starts from an up-to-date main, with your own work stashed.'],
    ],
  },
  'discard-edit': {
    ask: 'Look for an edit you threw away',
    from: 'discard-edit',
    lines: [
      ['git restore app.py', 'The edit is gone from the file.'],
      ['git stash list', 'It is not in the stash: nobody put it there.'],
      ['git reflog', 'It is not here either. The reflog knows commits, and this was never one.'],
    ],
  },
  unstage: {
    ask: 'Leave out --staged and see what happens to an edit',
    quiet: ['git switch -c try-it', '!edit app.py print("cart")', 'git add app.py'],
    lines: [
      ['git restore --staged app.py', 'The edit left the staging area and is still in your file.'],
      ['git restore app.py', 'Without --staged it is the file that goes back. The edit is gone.'],
    ],
  },
  'amend-message': {
    ask: 'Amend a commit you already pushed',
    from: 'amend-message',
    quiet: ['git push -u origin feat/empty-cart'],
    lines: [
      ['git commit --amend -m "Reject empty carts"', 'Look at the graph: a new commit, and origin still has the old one.'],
      ['git push', 'Rejected. GitHub has a commit that is not in your history any more.'],
      ['git push --force-with-lease', 'This replaces it, and only if nobody else pushed in between. On a shared branch, do not amend at all.'],
    ],
  },
  'amend-file': {
    ask: 'Watch the ID of a commit when you amend it',
    from: 'amend-file',
    lines: [
      ['git log --oneline -1', 'Remember the ID at the start of the line.'],
      ['git commit --amend -m "Add discount tests"', 'It looks like the same commit.'],
      ['git log --oneline -1', 'The ID is different. A commit is never changed, only replaced.'],
    ],
  },
  'wrong-branch': {
    ask: 'Move main back, with a name on the commit first',
    from: 'wrong-branch',
    lines: [
      ['git branch keep-this', 'A branch is only a name. Two names point at the commit now.'],
      ['git reset --hard origin/main', 'main moved back. The commit is still in the graph, because keep-this holds it.'],
      ['git switch keep-this', 'And there is your work.'],
    ],
  },
  'squash-local': {
    ask: 'Squash commits that are already on GitHub',
    from: 'squash-local',
    quiet: ['git push -u origin feat/receipt'],
    lines: [
      ['git reset --soft HEAD~3', 'Three commits back, and every change is still staged.'],
      ['git commit -m "Add printable receipt"', 'One commit with all of it. GitHub still has the three old ones.'],
      ['git push', 'Rejected: the two histories went different ways. That is why you squash before you push.'],
    ],
  },
  'merge-abort': {
    ask: 'Try to commit in the middle of a conflict',
    from: 'merge-abort',
    lines: [
      ['git merge origin/main', 'The merge stopped half way, with both versions in the file.'],
      ['git commit -m "Merge main"', 'Git refuses while a file still has a conflict.'],
      ['git merge --abort', 'Everything is as it was before the merge. You can try again any time.'],
    ],
  },
  'reflog-recover': {
    ask: 'Lose a commit on purpose and get it back',
    quiet: ['git switch -c try-it', '!edit app.py print("report")', 'git commit -am "Add report"'],
    lines: [
      ['git reset --hard HEAD~1', 'The commit is off the branch. It looks lost.'],
      ['git reflog', 'HEAD@{1} is where you were one move ago.'],
      ['git reset --hard HEAD@{1}', 'And it is back. Git keeps such commits for weeks.'],
    ],
  },
  'review-feedback': {
    ask: 'Push to a branch with an open pull request',
    quiet: ['git switch -c feat/hours', '!edit README.md Open every day.', 'git commit -am "Add opening days"', 'git push -u origin feat/hours', '!pr Add opening days', '!edit README.md Closed on Sundays.'],
    lines: [
      ['git commit -am "Add Sundays"', 'A second commit on the same branch.'],
      ['git push', 'The pull request follows its branch, so the reviewer sees the new commit there. No second pull request.'],
    ],
  },
  'main-moved': {
    ask: 'Push after a rebase',
    quiet: ['git switch -c feat/hours', '!edit README.md Open every day.', 'git commit -am "Add opening days"', 'git push -u origin feat/hours', '!team app.py # reviewed', 'git fetch'],
    lines: [
      ['git rebase origin/main', 'Your commit was made again on top of the new main. It has a new ID.'],
      ['git push', 'Rejected: GitHub still has the old commit.'],
      ['git push --force-with-lease', 'Your branch is replaced. Had someone pushed to it meanwhile, Git would have stopped you.'],
    ],
  },
  conflict: {
    ask: 'Stage a file with the markers still in it',
    quiet: ['git switch -c feat/welcome', '!edit README.md Welcome to the shop!', 'git commit -am "Add welcome"', '!team README.md Welcome, dear customer!', 'git fetch'],
    lines: [
      ['git merge origin/main', 'Both branches added something at the same place.'],
      ['git add README.md', 'Git takes it, although nobody looked at the file. Staging only says: this is settled.'],
      ['cat README.md', 'The markers would go into the commit. Always read the file before you add it.'],
      ['git merge --abort', 'Out again, with nothing lost.'],
    ],
  },
  'shared-branch': {
    ask: 'See what a forced push does to a teammate',
    from: 'shared-branch',
    lines: [
      ['git push', 'Rejected. Dev pushed first, and your copy does not have that commit.'],
      ['git push --force', 'It went through, and Dev’s commit is no longer on the branch. This is a copy, so no harm is done.'],
      ['git log --oneline origin/feat/search', 'Only yours is there. Pull first, and both commits stay.'],
    ],
  },
  'review-locally': {
    ask: 'Fetch, and see that your files stay as they are',
    from: 'review-locally',
    lines: [
      ['git fetch', 'New commits arrived under origin/.'],
      ['git status', 'You are still on main, and nothing in your files changed.'],
      ['git switch feat/coupons', 'Only now do your files change.'],
      ['cat coupons.py', 'The teammate’s file is on your disk, ready to run.'],
    ],
  },
  'stale-branches': {
    ask: 'Delete a branch whose work was never merged',
    from: 'stale-branches',
    lines: [
      ['git branch -d feat/experiment', 'Git refuses, because the commits are nowhere else. That is what makes -d safe.'],
      ['git branch -D feat/experiment', 'A capital D means: I know, delete it anyway.'],
    ],
  },
  'release-tag': {
    ask: 'Push without naming the tag',
    lines: [
      ['git tag -a v0.9.0 -m "Preview"', 'The tag is on your commit, in your clone.'],
      ['git push', '“Everything up-to-date”, and not a word about the tag.'],
      ['git push origin v0.9.0', 'Now GitHub has it, and so can everybody else.'],
    ],
  },
  revert: {
    ask: 'Try to undo with a reset instead',
    from: 'revert',
    lines: [
      ['git reset --hard HEAD~1', 'Your main went back by one commit. GitHub’s did not.'],
      ['git status', 'You are behind origin/main now. The bad commit is only gone from your copy.'],
      ['git pull', 'And the next pull brings it straight back. On a shared branch, revert.'],
    ],
  },
  'cherry-pick-release': {
    ask: 'Compare the copy with the original',
    quiet: ['git branch release/try HEAD~1', 'git switch release/try'],
    lines: [
      ['git cherry-pick main', 'The change of the last commit on main is applied here too.'],
      ['git log --oneline --all', 'The same message twice, with two IDs. They are two commits.'],
    ],
  },
  'detached-head': {
    ask: 'Commit without a branch, and rescue it',
    quiet: ['git switch --detach HEAD~1', '!edit README.md An old idea.'],
    lines: [
      ['git commit -am "Try an old idea"', 'It is saved, but look at the graph: no branch name on it.'],
      ['git switch main', 'You left. Nothing points at the commit any more.'],
      ['git branch old-idea HEAD@{1}', 'The reflog still knew where you were, and now the commit has a name.'],
    ],
  },
  'release-flow': {
    ask: 'See a tag stay while the branch moves on',
    quiet: ['git switch -c try-it'],
    lines: [
      ['git tag -a v0.9.0 -m "Preview"', 'The tag and the branch are on the same commit.'],
      ['!edit README.md More to come.', 'You go on working.'],
      ['git commit -am "Prepare the next version"', 'The branch moved to the new commit. The tag did not, so v0.9.0 is always what you shipped.'],
    ],
  },
}

/** The first lesson of each Git module: one short piece of work, from start to finish. */
export const GIT_PROJECTS: Record<string, { title: string; summary: string; observe: GitTry & { ask: string }; build: GitTry & { ask: string }; experiment: GitTry & { ask: string } }> = {
  'git-first-commit': {
    title: 'Save your first change',
    summary: 'Take one edit from your files into the history of the shop, and see each place it passes.',
    observe: { ask: 'Look around before you touch anything', lines: [['git status', 'You are on main, and nothing is changed.'], ['git log --oneline', 'Three commits, the newest on top. The graph shows the same three.']] },
    build: {
      ask: 'Save one change',
      quiet: ['git switch -c my-first'],
      lines: [
        ['!edit README.md Open every day.', 'The file changed on your disk. Git has noticed, but nothing is saved in the history yet.'],
        ['git diff', 'The line with + is what you added.'],
        ['git add README.md', 'You chose what goes into the next commit.'],
        ['git commit -m "Add opening days"', 'Saved. A new dot in the graph, with your message on it.'],
      ],
    },
    experiment: {
      ask: 'Change two files and save only one',
      quiet: ['git switch -c my-first', '!edit README.md Open every day.', '!edit app.py print("debug")'],
      lines: [
        ['git add README.md', 'Only README.md moved to the staging area.'],
        ['git commit -m "Add opening days"', 'The commit has one file.'],
        ['git status', 'app.py is still there with its change, for a commit of its own or none at all.'],
      ],
    },
  },
  'git-branches-prs': {
    title: 'Take a change through a pull request',
    summary: 'Branch, commit, push and merge once, and watch the change reach everybody.',
    observe: { ask: 'See that a branch is only a name', lines: [['git branch feat/hours', 'A second name on the same commit. No file was copied.'], ['git switch feat/hours', 'HEAD is on it now, so your next commit moves this branch and leaves main alone.']] },
    build: {
      ask: 'Get a change into main',
      quiet: ['git switch -c feat/hours', '!edit README.md Open every day.'],
      lines: [
        ['git commit -am "Add opening days"', 'Your branch is one commit ahead of main.'],
        ['git push -u origin feat/hours', 'GitHub has the branch now. -u remembers where it goes.'],
        ['!pr Add opening days', 'The change is up for review. main has not moved.'],
        ['!merge', 'Approved and merged. main on GitHub has your commit, and yours is behind.'],
        ['git switch main && git pull', 'Now your main has it too.'],
      ],
    },
    experiment: {
      ask: 'Try to push straight to main',
      quiet: ['!edit README.md Open every day.', 'git commit -am "Add opening days"'],
      lines: [
        ['git push', 'Rejected. main is protected, so everything goes through a review.'],
        ['git switch -c feat/hours', 'The commit comes along to a new branch.'],
        ['git push -u origin feat/hours', 'That works, and a pull request can follow.'],
      ],
    },
  },
  'git-main-moved': {
    title: 'Catch up with your team',
    summary: 'A teammate merged while you worked. Bring their commit into your branch in two ways and compare.',
    observe: {
      ask: 'See main move without you',
      quiet: ['git switch -c feat/hours', '!edit README.md Open every day.', 'git commit -am "Add opening days"', '!team app.py # reviewed'],
      lines: [['git fetch', 'origin/main moved: a teammate’s commit is there. Your branch and your files are as before.']],
    },
    build: {
      ask: 'Join the two lines with a merge',
      quiet: ['git switch -c feat/hours', '!edit README.md Open every day.', 'git commit -am "Add opening days"', '!team app.py # reviewed', 'git fetch'],
      lines: [
        ['git merge origin/main', 'A commit with two parents. The history shows what really happened.'],
        ['git push -u origin feat/hours', 'A normal push is enough: a merge only adds.'],
      ],
    },
    experiment: {
      ask: 'Do the same with a rebase',
      quiet: ['git switch -c feat/hours', '!edit README.md Open every day.', 'git commit -am "Add opening days"', '!team app.py # reviewed', 'git fetch'],
      lines: [
        ['git log --oneline -1', 'Remember the ID of your commit.'],
        ['git rebase origin/main', 'One straight line, as if you had started today.'],
        ['git log --oneline -1', 'Your commit has a new ID. That is why you only rebase what is yours alone.'],
      ],
    },
  },
  'git-conflicts': {
    title: 'Settle your first conflict',
    summary: 'Two people change the same line. Read the markers, decide, and finish the merge.',
    observe: {
      ask: 'Run into a conflict',
      quiet: ['git switch -c feat/price', '!swap prices.py 0.18 0.20', 'git commit -am "Raise the tax rate"', '!teamswap prices.py 0.18 0.12', 'git fetch'],
      lines: [
        ['git merge origin/main', 'Git stopped. Both branches changed the same line, and it will not guess.'],
        ['git status', 'It names the file that needs you.'],
        ['cat prices.py', 'Your line stands above =======, the other one below.'],
      ],
    },
    build: {
      ask: 'Decide, and finish the merge',
      quiet: ['git switch -c feat/price', '!swap prices.py 0.18 0.20', 'git commit -am "Raise the tax rate"', '!teamswap prices.py 0.18 0.12', 'git fetch', 'git merge origin/main'],
      lines: [
        ['!settle prices.py TAX_RATE = 0.12', 'The markers are gone and one line is left. You decided, not Git.'],
        ['git add prices.py', 'This tells Git the file is settled.'],
        ['git commit -m "Merge main, keep the new rate"', 'The two lines of history are joined.'],
      ],
    },
    experiment: {
      ask: 'Change your mind in the middle',
      quiet: ['git switch -c feat/price', '!swap prices.py 0.18 0.20', 'git commit -am "Raise the tax rate"', '!teamswap prices.py 0.18 0.12', 'git fetch', 'git merge origin/main'],
      lines: [
        ['git merge --abort', 'Nothing happened. Your branch is as it was.'],
        ['git status', 'Clean. An aborted merge leaves no trace, so there is no reason to fear one.'],
      ],
    },
  },
  'git-undo': {
    title: 'Undo without breaking anything',
    summary: 'Three undos for three places: your files, your own branch, and a branch that everybody uses.',
    observe: {
      ask: 'Undo in your files and in the staging area',
      quiet: ['git switch -c try-it', '!edit app.py print("oops")', 'git add app.py'],
      lines: [['git restore --staged app.py', 'Out of the staging area. The edit is still in the file.'], ['git restore app.py', 'And out of the file. This one cannot be brought back.']],
    },
    build: {
      ask: 'Undo a commit that everybody has',
      from: 'revert',
      quiet: ['git switch -c revert/tax-rate'],
      lines: [
        ['git log --oneline -2', 'The top one raised the tax rate by mistake, and it is already on GitHub.'],
        ['git revert HEAD', 'A new commit does the opposite. Nobody’s history breaks.'],
        ['git push -u origin revert/tax-rate', 'It goes out like any other change.'],
      ],
    },
    experiment: {
      ask: 'Undo a commit only you have',
      quiet: ['git switch -c try-it', '!edit app.py print("oops")', 'git commit -am "Oops"'],
      lines: [
        ['git reset --soft HEAD~1', 'The commit is gone and its change is staged again.'],
        ['git commit -m "Say it properly"', 'Saved once more, with a better message.'],
        ['git reflog', 'Even the first version is still known here.'],
      ],
    },
  },
}
