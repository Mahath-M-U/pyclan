import type { Beat, Depth, ExampleStep, Link } from '../types'

/**
 * What Understand says about each Git lesson, by its id. The worked examples are
 * the story's own shop repository: c1 adds the README, c2 adds prices.py and c3
 * adds app.py. Each was replayed with Git 2.54 to check what every command does.
 * Documented behaviour was read on the linked pages in December 2026.
 */

const b = (title: string, text: string, ...shows: [string, string][]): Beat => ({ title, text, ...(shows.length && { shows }) })
const s = (title: string, text: string, ...shows: [string, string][]): ExampleStep => ({ title, text, ...(shows.length && { shows }) })
const like = (picture: string, stops: string, ...maps: [string, string][]) => ({ picture, maps, stops })
const m = (myth: string, truth: string) => ({ myth, truth })
const f = (sign: string, cause: string, fix: string) => ({ sign, cause, fix })
const c = (choice: string, gain: string, cost: string) => ({ choice, gain, cost })
const t = (trap: string, truth: string) => ({ trap, truth })
const q = (ask: string, answer: string) => ({ ask, answer })
const l = (label: string, url: string): Link => ({ label, url })
const d = (label: string, value: string, link: Link, note?: string): Depth['numbers'][number] => ({ label, value, ...(note && { note }), basis: 'documented', link })

const DOC = 'https://git-scm.com/docs'
const BOOK = 'https://git-scm.com/book/en/v2'
const HUB = 'https://docs.github.com/en'
const REFLOG_KEEP = d('How long reflog entries are kept', '90 days, or 30 for commits no longer on the branch', l('git gc: reflog expiry settings', `${DOC}/git-gc`), 'The defaults of gc.reflogExpire and gc.reflogExpireUnreachable.')

export const DEPTH: Record<string, Partial<Depth>> = {

  'git/readme-typo': {
    basics: {
      plain: 'Git records the history of a project as a chain of saved snapshots called commits. A change does not go straight from your files into that history. You first pick it into the staging area (also called the index), then commit it, and only a push sends it to the shared copy.',
      like: like(
        'Sending a parcel: things lie on your desk, you put the ones to send in a box, seal it with a label, and post it.',
        'A posted parcel is gone from you. A pushed commit stays in your copy too, and Git keeps every earlier version.',
        ['the desk', 'your files, the working tree'],
        ['the open box', 'the staging area'],
        ['the sealed, labelled box', 'a commit and its message'],
        ['the post office', 'push to the shared repository'],
      ),
      example: {
        title: 'Fixing "pyhton" in the README',
        steps: [
          s('Start: all three places agree', '`git switch -c fix/readme-typo` makes a branch on the latest commit and moves you onto it. Nothing else changes.', ['files', 'same as c3'], ['index', 'same as c3'], ['fix/readme-typo', 'c3']),
          s('Edit the file', 'You change one word. Only the file on disk is different, and `git status` calls it "not staged".', ['files', 'README fixed'], ['index', 'old README'], ['newest commit', 'c3']),
          s('git add README.md', 'The fixed content is stored in the repository and the index points to it. This is the snapshot you are preparing.', ['files', 'README fixed'], ['index', 'README fixed'], ['newest commit', 'c3']),
          s('git commit', 'Git writes a commit from the index, with your message and c3 as its parent, and moves your branch to it. `main` stays behind.', ['fix/readme-typo', 'c4'], ['main', 'c3'], ['GitHub', 'has not seen c4']),
          s('git push -u origin fix/readme-typo', 'The commit is copied to GitHub and the branch remembers where it goes. A pull request can now ask for it to join main.', ['origin/fix/readme-typo', 'c4']),
        ],
      },
      myths: [
        m('Saving a file in the editor puts it into Git.', 'Git only takes what you add and commit. Until then the change exists only on your disk.'),
        m('git commit uploads my work.', 'It records it on your computer. git push sends it elsewhere.'),
      ],
      remember: 'Files, then index, then commit, then push: a change moves one place per command.',
    },
    inside: [
      b('add stores the content', '`git add` compresses the file into an object named by a hash of its content, and writes that hash into `.git/index`. Editing the file again does not change what was added.', ['.git/objects', 'one new blob']),
      b('commit builds the snapshot', 'Git writes a tree object that lists the names and hashes in the index, then a commit object with that tree, the parent, author, date and message.', ['HEAD^{tree}', 'README.md, app.py, prices.py']),
      b('Only the branch moves', 'HEAD is a small file that names your branch. The commit changes the branch file to the new hash, so HEAD follows without being edited.', ['.git/HEAD', 'ref: refs/heads/fix/readme-typo']),
      b('The move is written down', 'The reflog records that HEAD went from c3 to c4 and why. It is your local undo history.', ['HEAD@{0}', 'commit: Fix run command in README']),
      b('push sends what is missing', 'Your Git and the server compare refs, then only the objects the server lacks are sent. The server moves its branch if that is allowed, and your `origin/...` name is updated.'),
    ],
    failures: [
      f('"no changes added to commit" right after editing.', 'The change was never staged.', 'Run `git add` on the file, check with `git diff --cached`, then commit.'),
      f('The push is rejected on main.', 'main is protected: it only accepts changes through a reviewed pull request.', 'Move the work to a branch, push that and open a pull request.'),
      f('`git branch -d` says the branch is not fully merged after the pull request was merged.', 'The pull request was squash merged, so main has a new commit and not yours.', 'Check that main holds the change, then delete with `-D`.'),
    ],
    tradeoffs: [
      c('A separate staging step', 'You choose exactly what belongs in each commit, even part of a file with `git add -p`.', 'One more command, and staged and unstaged versions of a file can differ.'),
      c('A branch for every small fix', 'Review, checks and an easy way back.', 'Overhead for a one word change, which teams accept to protect main.'),
    ],
    notFor: ['Git is not a backup of your working folder. Uncommitted and ignored files are not in any commit.'],
    security: ['A commit records the name and email from your settings. Anyone can type any name there, so where it matters teams require signed commits.'],
    cost: ['Every version of every file stays in the repository. Large binary files make each clone slow, so keep them out or use Git LFS.'],
    traps: [
      t('`git commit` takes the files as they are now.', 'It takes the index. Changes made after `git add` are left out unless you add again.'),
      t('`git commit -a` includes new files.', 'It stages changes and deletions of tracked files only. New files still need `git add`.'),
      t('`git branch -d` works after any merged pull request.', 'It checks that your commits are reachable. After a squash or rebase merge they are not.'),
    ],
    senior: [
      q('What makes a commit easy to live with later?', 'One logical change that builds and passes tests on its own, with a message that says why. It can then be reviewed, reverted or cherry-picked alone.'),
      q('Which objects does one commit that edits one file create?', 'A blob with the new content, a tree for each folder on the path to it, and the commit. Everything unchanged is reused by its hash.'),
      q('What does `-u` change on the first push?', 'It records the upstream in the branch settings. Plain `git pull` and `git push` then know the other side, and `git status` can say how far ahead or behind you are.'),
    ],
    links: [l('Pro Git: Git objects', `${BOOK}/Git-Internals-Git-Objects`), l('GitHub: about pull requests', `${HUB}/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests`)],
  },

  'git/explore-history': {
    basics: {
      plain: 'Every commit remembers its author, date, message and the commit before it. So a repository can answer questions: what changed, who changed it, when, and why. You only read; none of these commands alters anything.',
      like: like(
        'A shared notebook where each page is dated, signed and notes which page it follows.',
        'A page shows what was written on it. Git stores whole snapshots and works out the difference when you ask.',
        ['a page', 'a commit'],
        ['the signature and date', 'author and time'],
        ['"continued from page 2"', 'the parent commit'],
      ),
      example: {
        title: 'When did TAX_RATE appear?',
        steps: [
          s('git log --oneline', 'The commits, newest first, each with a short ID and its message.', ['c3', 'Add checkout'], ['c2', 'Add price totals'], ['c1', 'Initial commit']),
          s('git show c2', 'One commit: who made it, when, its message and the lines it added. prices.py appears here with TAX_RATE in it.', ['prices.py', '4 lines added'], ['one of them', 'TAX_RATE = 0.18']),
          s('git diff HEAD~1 HEAD', '`HEAD~1` is the commit before the current one. The diff between the two shows only what the last commit did.', ['HEAD', 'c3'], ['HEAD~1', 'c2'], ['changed', 'app.py, 6 lines added']),
          s('git blame prices.py', 'Every line of the file, each marked with the commit that last changed it. The TAX_RATE line points to c2.', ['line 4', 'c2, Priya, TAX_RATE = 0.18']),
        ],
      },
      myths: [
        m('git blame shows who wrote a line.', 'It shows who changed it last. A rename of a variable or a reformat also counts.'),
        m('The history is a list of the changes to each file.', 'It is a chain of snapshots of the whole project. Differences are computed from them.'),
      ],
      remember: 'log lists, show opens one commit, diff compares two, and blame goes line by line.',
      first: ['git/readme-typo'],
    },
    inside: [
      b('log walks parent links', 'Starting at HEAD, Git follows each commit to its parent, or parents after a merge. It shows what is reachable, which is why a commit on another branch is missing from a plain `git log`.', ['See everything', 'git log --all --graph']),
      b('Names point at commits', '`HEAD~1` means one step back along the first parent. `HEAD^2` means the second parent of a merge. A branch name or a tag works in the same places.', ['HEAD~2', 'the commit two steps back']),
      b('diff compares two trees', 'Git reads both snapshots and compares files with different hashes. Unchanged files are skipped without being opened.'),
      b('Path questions filter the walk', '`git log -- prices.py` keeps the commits that changed that file. `git log -S TAX_RATE` keeps those that changed how often the text occurs.', ['-S', 'added or removed'], ['-G', 'any changed line that matches']),
      b('blame traces each line back', 'Git walks history and hands each line to the newest commit that touched it. `-w` ignores whitespace changes.'),
    ],
    failures: [
      f('A file history stops at the day it was renamed.', '`git log` on a path does not follow renames by itself.', 'Use `git log --follow` for one file.'),
      f('blame shows one formatting commit on every line.', 'A tool rewrote the whole file at once.', 'List such commits in a file and pass it with `--ignore-revs-file`, or set `blame.ignoreRevsFile`.'),
      f('Nobody can say why a line exists.', 'Commit messages such as "fix" or "wip" kept only the what.', 'Write the reason and the ticket number. Review the message together with the code.'),
    ],
    tradeoffs: [
      c('A linear history', 'Easy to read and to search for the commit that broke something.', 'Hides which commits were developed together unless you keep merge commits.'),
      c('Keeping merge commits', '`git log --first-parent` then reads as a list of merged pieces of work.', 'The full graph is busy.'),
    ],
    notFor: ['History is not a place to measure people. A blame line names the last editor, not the one responsible for a design.'],
    security: ['A secret that was ever committed can be read with `git log -p` by anyone who has a clone, even if a later commit removed it. Rotate it.'],
    cost: ['History commands run on your own copy and are fast. A shallow clone, common in build servers, has no old commits, so blame and log give short answers there.'],
    traps: [
      t('`git log` shows all commits in the repository.', 'Only those reachable from where you are. Add `--all` to include other branches and tags.'),
      t('`git diff A..B` and `git diff A...B` are the same.', 'Two dots compare the two ends. Three dots compare B with the point where the two lines split.'),
      t('`HEAD^2` means two commits back.', 'It means the second parent. Two commits back is `HEAD~2`.'),
    ],
    senior: [
      q('A bug appeared somewhere in the last 200 commits. How do you find the commit?', '`git bisect`: mark one good and one bad commit and test the middle each time, about eight tests. With a script, `git bisect run` does it alone.'),
      q('How do you find where a line of code that no longer exists was removed?', '`git log -S "the text" -- path` lists the commits that added or removed it, and `-p` shows the change around it.'),
      q('Why does your build server report the wrong version from `git describe`?', 'It cloned with limited depth or without tags, so the tag is not in its history. Fetch the tags and enough history.'),
    ],
    links: [l('git log: the manual', `${DOC}/git-log`), l('git blame: the manual', `${DOC}/git-blame`), l('git bisect: the manual', `${DOC}/git-bisect`)],
  },

  'git/rename-files': {
    basics: {
      plain: 'Git does not record that a file was renamed. It records snapshots, and afterwards it notices that a file gone from one name and a file new under another have the same content. That is why renames mostly just work, and sometimes look like a deletion plus a new file.',
      like: like(
        'Comparing two photos of a shelf: a book missing on the left and the same book on the right was moved.',
        'If you also tear out half the pages, you may no longer call it the same book. Git has a threshold for that too.',
        ['the two photos', 'two commits'],
        ['the moved book', 'a detected rename'],
        ['the judgement "same book"', 'how similar the content is'],
      ),
      example: {
        title: 'prices.py becomes pricing.py',
        steps: [
          s('git mv prices.py pricing.py', 'The file is renamed on disk, and the index drops the old name and gets the new one. Nothing is committed.', ['files', 'pricing.py'], ['status', 'renamed: prices.py -> pricing.py']),
          s('Fix the import', 'app.py still says `from prices`. Change it and `git add app.py`, so that both changes travel together.', ['index', 'pricing.py, new app.py']),
          s('git rm notes.txt', 'The unused file is deleted from disk and from the index in one command.', ['status', 'deleted: notes.txt']),
          s('git commit', 'One commit holds the new name, the edited import and the deletion.', ['prices.py => pricing.py', '0 lines changed'], ['app.py', '1 line changed']),
        ],
      },
      myths: [
        m('git mv stores a rename in the repository.', 'It is a shortcut for moving the file and staging both names. The commit holds only the new snapshot.'),
        m('Renaming in the file manager loses the history.', 'Stage the removal and the new file together and Git detects the rename the same way.'),
      ],
      remember: 'Git finds renames by comparing content, so rename first and rewrite later.',
      first: ['git/readme-typo'],
    },
    inside: [
      b('The content keeps its hash', 'An unchanged file has the same blob under its new name. Only the tree that lists the names is new.', ['pricing.py', 'same blob as prices.py before']),
      b('Detection happens when you look', '`status`, `diff`, `show` and `merge` pair removed and added files by how much content they share, with half as the default limit.', ['With --no-renames', 'one file deleted, one added']),
      b('git rm stages a deletion', 'It removes the file and its index entry. `git rm --cached` removes only the entry and leaves your file, now untracked.'),
      b('Merges use the same detection', 'If one branch renamed a file and another edited it, Git applies the edit to the new name, as long as it can still pair the two.'),
    ],
    failures: [
      f('The new name shows as untracked and the old one as deleted.', 'Only one half was staged, or the file was moved outside Git.', 'Run `git add -A` for both paths, then check `git status` for "renamed".'),
      f('A change of letter case, `Prices.py`, is not seen on a Mac or Windows.', 'The file system ignores case, so Git does not notice a plain rename.', 'Use `git mv -f prices.py Prices.py`.'),
      f('A review shows 500 lines deleted and 500 added.', 'The file was renamed and heavily rewritten in one commit.', 'Commit the pure rename first, and the edits after it.'),
    ],
    tradeoffs: [
      c('Rename in a commit of its own', 'Reviewers see a clean rename and history stays followable.', 'The first commit may not run until imports are fixed, so fix only those in it.'),
      c('A big reorganisation at once', 'One disruption instead of many.', 'Every open branch gets conflicts, so agree on the moment with the team.'),
    ],
    notFor: ['Git does not track empty folders. A folder you want to keep needs a file in it.'],
    security: ['Deleting a file leaves every old version in history. Removing a file that held a password does not remove the password.'],
    cost: ['Renaming costs almost no space, because the content is stored once. Detection across thousands of moved files takes time and Git may give up above its rename limit.'],
    traps: [
      t('`git log new-name` shows the whole history of the file.', 'It stops at the rename. `--follow` goes on to the old name.'),
      t('`git rm --cached` deletes the file from disk.', 'It only stops tracking it. The file stays in your folder.'),
      t('Git stores the difference between the old and new name.', 'It stores full snapshots. The "rename" is computed each time it is shown.'),
    ],
    senior: [
      q('How do you move many files into a new layout without losing blame?', 'One commit with pure moves, then the content changes. Tell the team to merge or rebase open work right after, and add formatting only commits to the blame ignore list.'),
      q('Why might a merge after a refactor produce a "modify/delete" conflict?', 'One side edited a file that the other side removed, or moved and changed so much that Git could not pair them. You carry the edit over by hand.'),
      q('What is the risk of files that differ only in case?', 'Linux keeps both, while macOS and Windows see one. Clones there show permanent changes. Check for it in CI and rename with `git mv`.'),
    ],
    links: [l('git mv: the manual', `${DOC}/git-mv`), l('git diff: the manual', `${DOC}/git-diff`)],
  },

  'git/stash-named': {
    basics: {
      plain: 'Sometimes you have half finished changes and need a clean folder for a moment. `git stash` puts those changes aside and returns your files to the last commit. Later `git stash pop` brings them back. A message on the stash says what is inside.',
      like: like(
        'Sweeping the papers on your desk into a labelled folder, using the desk, then laying them out again.',
        'A folder stays on your desk however long. A stash is easy to forget, and it exists only in your own copy.',
        ['the papers', 'uncommitted changes'],
        ['the labelled folder', 'a stash entry with a message'],
        ['laying them out again', 'git stash pop'],
      ),
      example: {
        title: 'A demo in the middle of the search feature',
        steps: [
          s('Unfinished work', 'You are on feat/search and app.py has a new, incomplete function.', ['files', 'app.py changed'], ['stash', 'empty']),
          s('git stash push -m "half-done search"', 'Git saves the change and resets app.py to the last commit. The folder is clean.', ['files', 'same as c3'], ['stash@{0}', 'half-done search']),
          s('git switch main && git pull', 'Nothing is in the way, so you can switch, update and run the demo.', ['branch', 'main'], ['files', 'latest main']),
          s('git switch feat/search && git stash pop', 'The saved change is applied to your files again, and the entry is removed from the list.', ['files', 'app.py changed'], ['stash', 'empty']),
        ],
      },
      myths: [
        m('A stash belongs to the branch you made it on.', 'There is one list for the repository. You can pop it on any branch, also the wrong one.'),
        m('git stash puts everything aside.', 'New files that Git does not track stay where they are unless you add `-u`.'),
      ],
      remember: 'Stash is a short parking space: name it, and take it out again soon.',
      first: ['git/readme-typo'],
    },
    inside: [
      b('A stash is made of commits', 'Git writes one commit for the index and one for the working files, joined to the commit you were on. No branch holds them.', ['stash@{0}', 'a merge like commit']),
      b('-u adds a third parent', 'With `--include-untracked`, the new files are saved in an extra commit and removed from the folder.', ['Parents with -u', 'HEAD, index, untracked']),
      b('refs/stash is a stack', 'The newest entry is `refs/stash`. Older ones are kept in its reflog, as `stash@{1}` and so on.'),
      b('pop is a merge', 'Applying a stash merges its changes into what you have now. On a conflict the markers appear in the file and the entry is kept.', ['After a conflict', 'The stash entry is kept']),
      b('The index comes back on request', '`pop` restores your changes, and `--index` also restores which of them were staged.'),
    ],
    failures: [
      f('The new file is still there after stashing, and travels to the next branch.', 'It was untracked, and a plain stash leaves it.', 'Use `git stash -u`.'),
      f('`stash pop` ends in a conflict.', 'The same lines changed since you stashed.', 'Fix the file and `git add` it. Then `git stash drop`, because the entry was kept.'),
      f('A list of ten stashes and nobody knows what they hold.', 'They were made without messages and never popped.', 'Read one with `git stash show -p stash@{3}`, and prefer a branch for work that will wait.'),
    ],
    tradeoffs: [
      c('Stash', 'Two commands, no commit on your branch.', 'Local only, easy to forget, and not shown by `git log`.'),
      c('A work in progress commit on your branch', 'Visible, pushable and hard to lose.', 'You have to tidy it before review.'),
      c('A second working folder with `git worktree add`', 'Both tasks stay open with their own files.', 'Another folder that needs its own setup.'),
    ],
    notFor: ['Do not use a stash to keep work for days or to hand it to a colleague. Push a branch.'],
    security: ['Stashed content lives in your local object store. A secret you stashed to "get it out of the way" is still in `.git` after you drop it, until Git cleans up.'],
    cost: ['Stashing is cheap. The cost is human: every forgotten entry is work that may be done twice.'],
    traps: [
      t('`git stash apply` and `git stash pop` are the same.', '`apply` keeps the entry in the list, `pop` removes it after a clean apply.'),
      t('A dropped stash is gone at once.', 'The commits remain unreachable for a while. `git fsck --unreachable` can find them, but do not count on it.'),
      t('`git stash` saves ignored files too.', 'Ignored files are left alone unless you pass `-a`.'),
    ],
    senior: [
      q('How do you turn a stash that no longer applies cleanly into normal work?', '`git stash branch name stash@{0}` creates a branch at the commit where the stash was made and applies it there, so there is no conflict. Then merge or rebase as usual.'),
      q('When do you use a worktree instead of a stash?', 'When the other task takes more than minutes, needs a build of its own or you switch back and forth. Each worktree has its own branch and files and shares the objects.'),
      q('Does a stash reach your teammates on push?', 'No. `refs/stash` is not pushed. Anything others need must be a commit on a branch.'),
    ],
    links: [l('git stash: the manual', `${DOC}/git-stash`), l('git worktree: the manual', `${DOC}/git-worktree`)],
  },

  'git/hotfix': {
    basics: {
      plain: 'A hotfix is an urgent repair to what is running in production. It has to start from the released code, not from your half finished feature, so that only the fix ships. You park your work, branch from main, fix, merge, and return.',
      like: like(
        'A pipe bursts while you are painting a room: you cover the paint, fix the pipe, then go back to the brush.',
        'The painted room does not change when the pipe is fixed. Your feature branch does not get the fix either until you bring it in.',
        ['covering the paint', 'git stash'],
        ['the burst pipe', 'the bug in production'],
        ['going back to the brush', 'git switch back and stash pop'],
      ),
      example: {
        title: 'The tax rate is 1.8 instead of 0.18',
        steps: [
          s('Two lines of work', 'You are on feat/search with an unfinished function. main has the wrong rate, and customers pay it.', ['feat/search', 'app.py changed'], ['main TAX_RATE', '1.8']),
          s('git stash', 'The unfinished function is put aside, so that it cannot slip into the fix.', ['files', 'clean'], ['stash@{0}', 'search work']),
          s('git switch main && git pull && git switch -c hotfix/tax-rate', 'The new branch starts at what is released right now.', ['hotfix/tax-rate', 'same commit as main']),
          s('Fix, commit, push, merge', 'One line changes. After review it is merged into main on GitHub.', ['main TAX_RATE', '0.18'], ['commit', 'Fix tax rate']),
          s('git switch feat/search && git stash pop', 'Your work is back. This branch was made before the fix, so its copy of prices.py still says 1.8.', ['feat/search TAX_RATE', '1.8'], ['app.py', 'your function is back']),
        ],
      },
      myths: [
        m('A new branch starts clean.', 'It starts at your current commit, and uncommitted changes come along.'),
        m('After merging the hotfix, all my branches have it.', 'Only branches that merge or rebase onto the new main get it.'),
      ],
      remember: 'Start a hotfix from the released commit, change only what is broken, and bring it back into your own branch.',
      first: ['git/stash-named', 'git/readme-typo'],
    },
    inside: [
      b('switch keeps local changes', 'Uncommitted edits are not part of any branch. `git switch -c` leaves them in the folder, and refuses only when switching would overwrite them.', ['Refusal', 'local changes would be overwritten']),
      b('A branch starts where you say', '`git switch -c hotfix/tax-rate main` names the start point, so it does not matter where you stand.'),
      b('pull brings main up to date', 'It fetches and then moves your main to the server commit. Without it the fix would be built on old code.'),
      b('The fix merges like any change', 'The pull request is small, so review is quick. The merge commit on main is what gets deployed.'),
      b('The feature catches up later', '`git merge main` or `git rebase main` on your branch brings the fix in, before your own pull request.'),
    ],
    failures: [
      f('The hotfix deployment also shipped half a feature.', 'The branch was created from the feature branch.', 'Always name `main`, or the release tag, as the start point, and read the diff of the pull request.'),
      f('The same bug returns with the next release.', 'The fix was applied to a release branch and never to main.', 'Fix on main first where you can, or merge the hotfix back the same day.'),
      f('`git switch` refuses to leave the feature branch.', 'A changed file differs on the other branch and would be overwritten.', 'Stash or commit first, or use a second worktree.'),
    ],
    tradeoffs: [
      c('Stash and switch', 'Fast and uses the folder you have.', 'Your feature state is set aside and has to be restored.'),
      c('`git worktree add ../hotfix main`', 'The feature folder stays exactly as it is.', 'You may need to install dependencies in the new folder.'),
      c('Roll back instead of fixing forward', 'Restores a known good state in minutes.', 'Also removes the other changes in that release.'),
    ],
    notFor: ['Urgency is not a reason to push straight to main. A one line fix can still be wrong.'],
    security: ['Keep branch protection on during incidents. If an emergency bypass exists, it should be logged and reviewed afterwards.'],
    cost: ['Each hour of a wrong price costs money, so prepare the path in advance: a fast check pipeline and a named reviewer on call.'],
    traps: [
      t('`git stash` includes a new file you just created.', 'It does not without `-u`, so the file comes along to the hotfix branch.'),
      t('Merging the hotfix updates your feature branch.', 'Branches are independent. It gets the fix only when you merge or rebase.'),
      t('A hotfix must branch from main.', 'It must branch from what is deployed. If production runs an older tag, start there and then carry the fix to main.'),
    ],
    senior: [
      q('Production runs v1.4.0 and main is far ahead. How do you ship a fix?', 'Create a branch from the tag, fix, tag v1.4.1 and deploy that. Then cherry-pick the fix onto main so the next release has it, and record both commits in the ticket.'),
      q('Do you revert or fix forward during an incident?', 'Revert or redeploy the last good version when the cause is unclear or the fix is not trivial. Fix forward when it is small, understood and can be tested.'),
      q('What do you change afterwards so it does not happen again?', 'Add a test that fails on the wrong value, keep the rate in one checked place and review how the change got through. The goal is a safer process, not a culprit.'),
    ],
    links: [l('git switch: the manual', `${DOC}/git-switch`), l('git worktree: more than one folder', `${DOC}/git-worktree`)],
  },

  'git/discard-edit': {
    basics: {
      plain: 'You changed a file and do not want the change. `git restore` puts the file back to the version Git has. This is one of the few Git commands that destroys work for good, because an edit that was never added or committed is stored nowhere.',
      like: like(
        'Rubbing out pencil notes on a printed page to get the print back.',
        'You can sometimes read a rubbed out note. Git cannot bring back an edit it never saved.',
        ['the printed page', 'the last saved version'],
        ['your pencil notes', 'uncommitted edits'],
        ['the rubber', 'git restore'],
      ),
      example: {
        title: 'Debug prints in app.py',
        steps: [
          s('See what would be lost', '`git status` names app.py and `git diff` shows the added lines. Read them before you throw them away.', ['status', 'modified: app.py'], ['diff', '+print("debug")']),
          s('git restore app.py', 'Git writes the version from the index over your file. The index still equals the last commit here.', ['files', 'app.py as in c3']),
          s('git status', 'Nothing to commit, the folder is clean. There is no new commit, no stash and no reflog entry for what you removed.', ['working tree', 'clean'], ['commits', 'unchanged']),
        ],
      },
      myths: [
        m('git restore brings back the last commit.', 'It copies from the index. If you staged a version, you get that one.'),
        m('Anything thrown away can be found in the reflog.', 'The reflog lists commits your branch has been on. Plain edits were never commits.'),
      ],
      remember: 'Read the diff first: restore of an unsaved edit cannot be undone.',
      first: ['git/readme-typo'],
    },
    inside: [
      b('Three copies of a file', 'Git can hold one version in the last commit and one in the index. The third is the file on disk, which Git does not keep.'),
      b('restore copies one over another', 'By default the source is the index and the target is the file. With `--staged` the source is HEAD and the target is the index.', ['git restore app.py', 'index to file'], ['--staged', 'HEAD to index']),
      b('--source picks a commit', '`git restore --source=HEAD~1 app.py` takes the file from that commit without moving any branch.'),
      b('Added content survives a while', 'Anything that was `git add`ed became an object. `git fsck --lost-found` can recover such a blob, without its file name.', ['After add, then discard', 'dangling blob']),
      b('Untracked files are not touched', 'restore only handles files Git knows. `git clean` removes the others, and `-n` shows what it would remove.'),
    ],
    failures: [
      f('A day of work is gone after "cleaning up".', '`git restore .` or `git checkout .` overwrote every modified file.', 'Recover from the editor\'s local history if it has one. Next time commit or stash first.'),
      f('`git restore` did not undo the change.', 'The change is already staged, so the index and the file agree.', 'Use `git restore --source=HEAD --staged --worktree app.py`.'),
      f('New files are still in the folder after restoring.', 'They are untracked.', 'Look with `git clean -n`, then remove them with `git clean -f` if you are sure.'),
    ],
    tradeoffs: [
      c('Discard', 'A clean folder at once.', 'No way back for unsaved edits.'),
      c('Stash instead', 'The same clean folder, and the edit can return.', 'One more thing to drop later.'),
      c('`git restore -p`', 'Throw away some changes and keep others, chunk by chunk.', 'Slower, and you must read each chunk.'),
    ],
    notFor: ['To undo a change that is already committed, use revert or reset. restore only changes files and the index.'],
    security: ['Discarding a file with a secret does not remove it if it was ever added or committed. Rotate the secret in that case.'],
    cost: ['The only cost that matters here is lost work, so make throwing away a deliberate step: diff, then restore.'],
    traps: [
      t('`git checkout -- file` is safer than `git restore file`.', 'They do the same thing here, and both overwrite your edit without asking.'),
      t('`git clean -f` also removes ignored files.', 'Ignored files are kept unless you add `-x`, or `-X` for only those.'),
      t('`git restore` moves HEAD.', 'It never moves HEAD or a branch.'),
    ],
    senior: [
      q('A colleague ran `git restore .` and lost changes. What can still help?', 'Git only if the content was staged or stashed, through `git fsck --lost-found`. Otherwise the editor history or a system backup. Then add the habit of committing small and often.'),
      q('What is the difference between restore, reset and revert?', 'restore changes files or the index. reset moves the current branch to another commit. revert adds a new commit that undoes an earlier one.'),
      q('How do you keep local debug settings out of commits?', 'Put them in a file that is ignored, or list it in `.git/info/exclude` for your clone only. Do not rely on remembering to restore them.'),
    ],
    links: [l('git restore: the manual', `${DOC}/git-restore`), l('git clean: the manual', `${DOC}/git-clean`), l('Pro Git: reset demystified', `${BOOK}/Git-Tools-Reset-Demystified`)],
  },

  'git/unstage': {
    basics: {
      plain: 'Staging a file only says "put this in the next commit". You can take it out again, and your file on disk stays as it is. This matters most for files that must never be committed, such as `.env` with a password or key.',
      like: like(
        'A shopping basket: you can put an item back on the shelf any time before you pay.',
        'After payment, returning is harder. After a push, others may already have a copy of the file.',
        ['putting in the basket', 'git add'],
        ['putting back on the shelf', 'git restore --staged'],
        ['paying', 'git commit'],
      ),
      example: {
        title: '`git add .` picked up .env',
        steps: [
          s('git status', 'Two files are staged: your fix in app.py and, by mistake, .env with a payment key.', ['staged', 'app.py, .env'], ['.env in history', 'no']),
          s('git restore --staged .env', 'The index goes back to what the last commit says about .env: it does not exist. The file on disk is not touched.', ['staged', 'app.py'], ['untracked', '.env']),
          s('git commit', 'The commit is built from the index, so it holds only app.py.', ['new commit', 'app.py'], ['.env', 'still on disk, not committed']),
          s('Add .env to .gitignore', 'Now `git add .` skips it, so the same mistake cannot happen tomorrow.', ['.gitignore', '.env']),
        ],
      },
      myths: [
        m('Unstaging deletes my change.', 'It changes only the index. Your file keeps every edit.'),
        m('Adding a file to .gitignore removes it from Git.', 'It only affects files Git does not track yet. A tracked file stays tracked.'),
      ],
      remember: 'Before a commit, `git status` is the list of what you are about to publish.',
      first: ['git/readme-typo'],
    },
    inside: [
      b('The index is a list', '`.git/index` holds, for every tracked path, the hash of the content for the next commit. `git add .` adds every changed and new file under the folder you are in that is not ignored.'),
      b('restore --staged copies from HEAD', 'The entry for that path is reset to the version in the last commit. A file that is new has no such version, so its entry is removed.', ['New file', 'back to untracked'], ['Changed file', 'change stays on disk']),
      b('The object stays behind', '`git add` already stored the content of .env in `.git/objects`. Unstaging does not delete it. It is never pushed, because no commit points to it.'),
      b('ignore works before tracking', 'Patterns in `.gitignore` keep untracked files out of `add` and `status`. For a tracked file use `git rm --cached` first.'),
    ],
    failures: [
      f('A key is found in the repository weeks later.', 'It was committed, then removed in a later commit, which leaves it in history.', 'Revoke or rotate the key first. Rewriting history comes second.'),
      f('.env keeps showing as modified although it is in .gitignore.', 'The file was tracked before the ignore rule.', 'Run `git rm --cached .env` and commit. The file stays on your disk.'),
      f('Debug files and build output reach the pull request.', '`git add .` was used without reading status.', 'Add by name or with `git add -p`, and keep a good `.gitignore`.'),
    ],
    tradeoffs: [
      c('`git add .`', 'Fast, and new files are not forgotten.', 'Takes whatever is lying around.'),
      c('`git add -p`', 'You read and accept each change, so surprises are rare.', 'Slower, and it does not offer new files.'),
    ],
    notFor: ['`.gitignore` is not a security tool. It does nothing for a file already committed or added with `-f`.'],
    security: [
      'A pushed secret must be treated as known to others. Revoke or rotate it at the service that issued it.',
      'Turn on secret scanning with push protection, so that known key formats are stopped before they land.',
      'Commit a `.env.example` with the names and no values.',
    ],
    cost: ['Unstaging costs seconds. Cleaning a pushed secret means new keys, rewritten history and every teammate cloning or resetting.'],
    traps: [
      t('`git rm --cached file` deletes the file.', 'It only removes it from the index. The next commit records a deletion for others, and their copy is removed when they pull.'),
      t('`git reset HEAD file` and `git restore --staged file` differ.', 'Both put the index entry back to HEAD. restore is the newer, narrower command.'),
      t('Removing a secret in a new commit is enough.', 'Every old commit still holds it.'),
    ],
    senior: [
      q('A developer pushed a cloud key. What do you do, in order?', 'Disable and replace the key, check the logs for use, then remove it from history if it is worth the disruption, and add a check so it cannot happen again.'),
      q('How do you keep a personal ignore rule out of the shared .gitignore?', 'Put it in `.git/info/exclude` for one clone, or in the file named by `core.excludesFile` for all your repositories.'),
      q('Why does an ignore rule `logs/` not hide `logs/app.log` that is already committed?', 'Ignore rules only filter untracked files. Remove it from the index with `git rm --cached` and commit.'),
    ],
    links: [l('gitignore: how patterns work', `${DOC}/gitignore`), l('GitHub: removing sensitive data', `${HUB}/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository`), l('GitHub: push protection', `${HUB}/code-security/concepts/secret-security/about-push-protection`)],
  },

  'git/amend-message': {
    basics: {
      plain: 'A commit cannot be edited. What `git commit --amend` does is make a new commit that replaces the last one. With nothing new staged, only the message changes. That is harmless while the commit exists only on your computer.',
      like: like(
        'Rewriting the label on a parcel before posting it: you stick a new label over, and the old parcel record is gone.',
        'Git really creates a second commit with a new ID. The old one still exists for a while.',
        ['the label', 'the commit message'],
        ['before posting', 'before push'],
        ['a new label', 'a new commit ID'],
      ),
      example: {
        title: '"fix stuff" becomes a real message',
        steps: [
          s('git log --oneline', 'The newest commit on your branch is called "fix stuff". It has not been pushed.', ['feat/empty-cart', 'a1: fix stuff'], ['its parent', 'c3']),
          s('git commit --amend -m "Reject empty carts at checkout"', 'Git writes a new commit with the same files and the same parent, and moves the branch to it.', ['feat/empty-cart', 'a2: Reject empty carts at checkout'], ['a1', 'no longer on a branch']),
          s('git push -u origin feat/empty-cart', 'Only the new commit is sent. Reviewers never see the old message.', ['on GitHub', 'a2']),
        ],
      },
      myths: [
        m('amend changes the message of the commit in place.', 'The message is part of what the ID is computed from, so there is a new commit.'),
        m('I can amend any old commit this way.', 'amend replaces only the latest one. Older ones need an interactive rebase.'),
      ],
      remember: 'Amend freely before pushing, and think twice after.',
      first: ['git/readme-typo'],
    },
    inside: [
      b('The ID covers everything', 'A commit ID is a hash of the tree, parents, author, committer, dates and message. Change one letter of the message and it is another commit.', ['Old', 'a1'], ['New', 'a2']),
      b('Same parent, new tip', 'The new commit takes the parent of the old one, not the old one itself. The branch then points at the new commit.'),
      b('Two dates are kept', 'The author date stays from the first commit. The committer date is the time of the amend.', ['git log --format=fuller', 'AuthorDate, CommitDate']),
      b('The old commit is in the reflog', '`git reflog` shows "commit (amend)". `git reset --soft HEAD@{1}` brings the old commit back.'),
    ],
    numbers: [REFLOG_KEEP],
    failures: [
      f('The push is rejected right after amending.', 'The old commit was already pushed, so your branch no longer contains what the server has.', 'If the branch is yours alone, `git push --force-with-lease`. If not, leave history and add a new commit.'),
      f('A colleague\'s pull creates the old commit again beside the new one.', 'They had the old commit and merged your rewritten branch.', 'Tell them to reset or rebase onto the new branch. Avoid rewriting shared branches.'),
      f('Files you did not mean to include went into the amended commit.', 'They were staged when you amended.', 'Check `git diff --cached` first, or use `--amend --only` to change just the message.'),
    ],
    tradeoffs: [
      c('Amend', 'History shows one clean commit.', 'Needs a forced push if it was already published.'),
      c('A second commit', 'Safe on shared branches and easy to review.', '"fix typo" commits clutter the history unless squashed at merge.'),
    ],
    notFor: ['Do not amend a commit that is merged into a shared branch or tagged.'],
    security: ['Amending a secret away only helps if the commit was never pushed. The old commit is also still in your reflog.'],
    cost: ['Free before a push. After a push it costs everyone who has the old commit some repair work.'],
    traps: [
      t('`--amend` keeps the same commit ID when only the message changes.', 'It always makes a new ID.'),
      t('`git commit --amend` without `-m` keeps the message silently.', 'It opens the editor with the old message. `--no-edit` keeps it without asking.'),
      t('The old commit is deleted at once.', 'It stays reachable from the reflog until that entry expires and Git cleans up.'),
    ],
    senior: [
      q('How do you change the message of the third commit from the top?', '`git rebase -i HEAD~3` and mark it `reword`. All commits from there up get new IDs.'),
      q('What should a commit message tell?', 'A short summary line in the form the team uses, then why the change was needed and anything surprising about it. The diff already shows what changed.'),
      q('Why do some teams not care about branch commit messages?', 'With squash merge only the pull request title and description reach main, so that is where the care goes.'),
    ],
    links: [l('git commit: the manual', `${DOC}/git-commit`), l('GitHub: about merge methods', `${HUB}/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/about-merge-methods-on-github`)],
  },

  'git/amend-file': {
    basics: {
      plain: 'You committed and then saw that a file is missing. Stage it and run `git commit --amend --no-edit`. Git replaces the last commit with one that holds both, under the same message. The commit then works on its own.',
      like: like(
        'Opening a sealed envelope before posting to add the page you left on the desk.',
        'Git does not open the old commit. It writes a new one with all the pages.',
        ['the forgotten page', 'the file you did not stage'],
        ['a fresh envelope', 'the amended commit'],
      ),
      example: {
        title: 'Tests committed, the function forgotten',
        steps: [
          s('git status', 'The last commit holds test_prices.py. prices.py, with the function the test calls, shows as modified.', ['last commit', 'test_prices.py'], ['not staged', 'prices.py']),
          s('git add prices.py', 'The new function is now in the index, on top of everything the last commit already has.', ['index', 'test_prices.py, prices.py']),
          s('git commit --amend --no-edit', 'A new commit replaces the last one, with both files and the same message.', ['commits on branch', 'still one'], ['files in it', 'both']),
          s('git push -u origin feat/discount-tests', 'Whoever checks out this commit can run the test and it passes.', ['on GitHub', 'one complete commit']),
        ],
      },
      myths: [
        m('amend adds a second commit that is hidden.', 'There is one commit on the branch. The earlier one is only in your reflog.'),
        m('I have to retype the message.', '`--no-edit` keeps it.'),
      ],
      remember: 'Stage what was missing, amend, and check with `git show --stat`.',
      first: ['git/amend-message', 'git/readme-typo'],
    },
    inside: [
      b('The new commit is built from the index', 'The index still holds everything of the last commit, plus what you just added. amend snapshots all of it.'),
      b('The test and the code stay together', 'A commit that builds and passes on its own can be reverted, cherry-picked and bisected without surprises.'),
      b('show confirms it', '`git show --stat HEAD` lists the files in the commit, so you can see both before pushing.', ['git show --stat', 'prices.py, test_prices.py']),
      b('Older commits use fixup', '`git commit --fixup <id>` records a correction, and `git rebase -i --autosquash` folds it into that commit.'),
    ],
    failures: [
      f('The amend swept in half finished changes.', 'Everything staged goes into it.', 'Read `git status` first. To get them out again: `git reset --soft HEAD@{1}` and stage with care.'),
      f('The build fails on a commit in the middle of the branch.', 'A file was added one commit too late.', 'Fold it back with `--fixup` and autosquash before review.'),
      f('The test passes locally but fails in CI.', 'A new file is untracked and exists only on your machine.', 'Check `git status` for untracked files before you push.'),
    ],
    tradeoffs: [
      c('Amend the commit', 'Every commit is complete.', 'Rewrites history, so it suits unpushed or private branches.'),
      c('Add a follow up commit', 'Nothing is rewritten.', 'One commit in history does not work by itself.'),
    ],
    notFor: ['If others already built on the commit, do not replace it. Add a new commit.'],
    security: ['`git add -A` before an amend can pull in local config with keys. Read the file list.'],
    cost: ['A broken commit in main makes later bisect runs stop on noise, which costs far more than the seconds an amend takes.'],
    traps: [
      t('`git commit --amend` includes unstaged changes.', 'Only the index. Use `-a` to take tracked changes, which still skips new files.'),
      t('After amending you need `git push --force` even if you never pushed.', 'A first push of the branch is an ordinary push.'),
      t('amend can add a file to any commit.', 'Only to the last one.'),
    ],
    senior: [
      q('How do you fix a review comment that belongs to the second of five commits?', '`git commit --fixup` for that commit, then `git rebase -i --autosquash` on the base, then force push with lease. Say in the review what changed.'),
      q('When is rewriting a branch during review unfriendly?', 'When the reviewer wants to see only what changed since last time. Push new commits during review and squash at merge.'),
      q('How can you prove every commit on a branch passes?', '`git rebase -x "pytest -q" origin/main` runs the command after each commit and stops at the first failure.'),
    ],
    links: [l('git commit: amend and fixup', `${DOC}/git-commit`), l('git rebase: autosquash and exec', `${DOC}/git-rebase`)],
  },

  'git/wrong-branch': {
    basics: {
      plain: 'A branch is only a name that points to a commit. So a commit made on the wrong branch is not stuck there. Put a new name on it, then move the wrong branch back to where it was.',
      like: like(
        'A sticky note on the wrong page of a notebook: stick a second marker on the new page, then move the first one back.',
        'Moving a marker is safe in a notebook. `reset --hard` also rewrites your files, so uncommitted work is lost.',
        ['the page', 'your commit'],
        ['the markers', 'branch names'],
        ['moving a marker back', 'git reset'],
      ),
      example: {
        title: 'Free shipping committed on main',
        steps: [
          s('git status', 'Your main is one commit ahead of origin/main. main is protected, so this commit cannot be pushed.', ['main', 'c4'], ['origin/main', 'c3']),
          s('git branch feat/free-shipping', 'A second name now points at c4. You are still on main, and no file changes.', ['main', 'c4'], ['feat/free-shipping', 'c4']),
          s('git reset --hard origin/main', 'main moves back to c3 and the files become those of c3. c4 is safe, because the other branch holds it.', ['main', 'c3'], ['feat/free-shipping', 'c4'], ['FREE_SHIPPING_OVER', 'not in files']),
          s('git switch feat/free-shipping', 'Your change is back in the files. Push the branch and open a pull request.', ['files', 'FREE_SHIPPING_OVER = 999']),
        ],
      },
      myths: [
        m('A commit belongs to the branch where it was made.', 'It only knows its parent. Any branch can point at it.'),
        m('git reset --hard deletes commits.', 'It moves a branch name. A commit with no name left is still in the reflog for a while.'),
      ],
      remember: 'Name the commit first, move main back second.',
      first: ['git/readme-typo'],
    },
    inside: [
      b('A branch is one small file', '`git branch name` writes the current commit hash into `.git/refs/heads/name`. Nothing is copied.'),
      b('reset moves the current branch', '`--hard` points main at origin/main and makes the index and files match. `--soft` would move only the branch.', ['--soft', 'branch'], ['--mixed', 'branch and index'], ['--hard', 'branch, index and files']),
      b('origin/main is your last view', 'It is the position main had on the server when you last fetched. Run `git fetch` first if in doubt.'),
      b('ORIG_HEAD remembers', 'reset writes the old tip into ORIG_HEAD, so `git reset --hard ORIG_HEAD` takes it back straight away.'),
    ],
    failures: [
      f('Uncommitted edits vanished with the reset.', '`--hard` overwrites tracked files, and unsaved edits are stored nowhere.', 'Check `git status` first, and stash or commit what is there. `git reset --keep` refuses instead of overwriting.'),
      f('The commit disappeared entirely.', 'main was reset before any other name pointed at the commit.', 'Find it in `git reflog` and make a branch there.'),
      f('The new branch contains several unrelated commits.', 'main had more local commits than you thought.', 'Look at `git log origin/main..HEAD` before moving anything.'),
    ],
    tradeoffs: [
      c('Branch then reset', 'Simple, and keeps the commit as it is.', 'Uses `--hard`, which needs a clean working folder.'),
      c('`git switch -c name` then `git branch -f main origin/main`', 'Never touches your files.', '`branch -f` moves a branch without any question, so type it carefully.'),
    ],
    notFor: ['If the commit was already pushed to main, do not reset the shared branch. Revert it.'],
    security: ['Protected branches stop this mistake at the server: direct pushes to main are refused.'],
    cost: ['Caught before the push, this is a one minute fix. Caught after, it needs a revert and a second pull request.'],
    traps: [
      t('`git branch name` switches to the new branch.', 'It only creates it. `git switch -c name` creates and switches.'),
      t('`git reset --hard` is the same as `git reset`.', 'The default is `--mixed`, which keeps your files and only unstages.'),
      t('After the reset the commit cannot be reached.', 'It is on the branch you created, and also in the reflog.'),
    ],
    senior: [
      q('You committed to the wrong feature branch, not main. How do you move one commit?', 'Switch to the right branch, `git cherry-pick` the commit, then remove it from the other branch with reset if unpushed, or revert if shared.'),
      q('What do you check before any `reset --hard`?', 'That `git status` is clean, that the commits to be left behind have another name, and that the branch is not one others pull from.'),
      q('How can tooling prevent commits to main?', 'Branch protection on the server is the real control. A local pre-commit hook helps, but it is not cloned and can be skipped.'),
    ],
    links: [l('Pro Git: reset demystified', `${BOOK}/Git-Tools-Reset-Demystified`), l('GitHub: protected branches', `${HUB}/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches`)],
  },

  'git/squash-local': {
    basics: {
      plain: 'While working you may commit often, with messages such as "wip". Before others read it, you can join those commits into one. `git reset --soft` takes back the commits and keeps all their changes staged, ready to be committed once.',
      like: like(
        'Writing three drafts on scrap paper, then copying the final text onto one clean sheet.',
        'The drafts are not burned. Git keeps the old commits in the reflog for some weeks.',
        ['the drafts', 'the "wip" commits'],
        ['the clean sheet', 'one commit with a good message'],
      ),
      example: {
        title: 'Three commits become one',
        steps: [
          s('git log --oneline', 'Three commits sit on your branch above main. All of them build one file, receipt.py.', ['w3', 'fix typo'], ['w2', 'wip 2'], ['w1', 'wip']),
          s('git reset --soft HEAD~3', 'The branch moves back three commits to where main is. The index and the files are not touched.', ['feat/receipt', 'c3'], ['staged', 'receipt.py, finished'], ['files', 'unchanged']),
          s('git commit -m "Add printable receipt"', 'One commit holds the final content, with a message that says what it does.', ['feat/receipt', 'r1: Add printable receipt'], ['commits above main', '1']),
          s('git push -u origin feat/receipt', 'The reviewer sees one change, without the steps on the way.', ['on GitHub', 'r1']),
        ],
      },
      myths: [
        m('Squashing loses code.', 'The final files are identical. Only the in between snapshots leave the branch.'),
        m('`HEAD~3` is the third newest commit.', 'It is three steps back from HEAD, so the three newest commits are undone.'),
      ],
      remember: 'Soft reset keeps the work and drops the commits.',
      first: ['git/amend-message', 'git/wrong-branch'],
    },
    inside: [
      b('soft moves only the branch', 'HEAD and the branch go to the older commit. Index and files stay, so everything since then appears as staged.', ['git diff --cached', 'all three changes together']),
      b('One snapshot is written', 'The new commit has the same tree as the last "wip" commit, with c3 as its parent.'),
      b('rebase -i gives finer control', 'The interactive rebase lists the commits, and you mark each one to pick, squash, fixup, reword or drop.', ['squash', 'joins messages'], ['fixup', 'keeps the first message']),
      b('Count before you move', '`git log --oneline origin/main..` shows exactly the commits that are yours, so you know how far back to go.'),
    ],
    numbers: [REFLOG_KEEP],
    failures: [
      f('The combined commit also undoes other people\'s work.', 'The reset went past your own commits, for example after merging main into the branch.', 'Reset to the merge base: `git reset --soft $(git merge-base origin/main HEAD)`.'),
      f('The push is rejected after squashing.', 'The separate commits were already on the server.', '`git push --force-with-lease`, only if the branch is yours alone.'),
      f('One commit of 2,000 lines that nobody can review.', 'Everything was squashed, including unrelated changes.', 'Keep one commit per logical change.'),
    ],
    tradeoffs: [
      c('Squash into one', 'A clean history, and one commit to revert.', 'The reasoning of the steps is gone.'),
      c('Several focused commits', 'Easier to review and bisect.', 'You have to keep each one working.'),
      c('Squash at merge on GitHub', 'No local rewriting at all.', 'The team gets one commit per pull request, whatever its size.'),
    ],
    notFor: ['Do not squash commits that others have pulled or that are already in main.'],
    security: ['Squashing a commit with a secret before any push keeps it off the server. After a push, rotate the secret anyway.'],
    cost: ['A tidy history costs a minute now and saves reading time on every later investigation.'],
    traps: [
      t('`git reset --soft` changes the files.', 'Neither files nor index change. Only where the branch points.'),
      t('`git reset HEAD~3` keeps the changes staged.', 'Without `--soft` the index is reset too, so the changes are unstaged and new files are untracked.'),
      t('Squash merge lets you delete the branch with `-d`.', 'Git does not see your commits in main, so it refuses and you need `-D`.'),
    ],
    senior: [
      q('Squash merge or merge commit for a team?', 'Squash keeps main readable and reverts easy. Merge commits keep the steps and make long lived branches merge cleanly. Choose one and protect main accordingly.'),
      q('What happens if you keep working on a branch after it was squash merged?', 'Git does not know the old commits are in main, so merging again can conflict with your own work. Start a new branch from main.'),
      q('How do you squash without counting?', '`git rebase -i origin/main`, or reset softly to the merge base. Both use the point where the branch left main.'),
    ],
    links: [l('git reset: the manual', `${DOC}/git-reset`), l('git rebase: the manual', `${DOC}/git-rebase`), l('GitHub: about merge methods', `${HUB}/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/about-merge-methods-on-github`)],
  },

  'git/merge-abort': {
    basics: {
      plain: 'A merge that hits a conflict stops half way and waits for you. You do not have to solve it now. `git merge --abort` returns the branch and the files to how they were before you started, so you can ask the right person first.',
      like: like(
        'Two people edited the same sentence of a letter. Before choosing, you put both drafts back and phone the author.',
        'Abort restores what Git saved. Edits you had not committed before merging may not come back cleanly.',
        ['the same sentence', 'the same lines of app.py'],
        ['putting the drafts back', 'git merge --abort'],
        ['the phone call', 'asking the file owner'],
      ),
      example: {
        title: 'Two welcome messages',
        steps: [
          s('Two branches changed one line', 'You changed the welcome text on feat/welcome. A colleague changed the same line on main.', ['yours', 'Welcome to Shop'], ['main', 'Welcome back to the shop']),
          s('git merge origin/main', 'Git cannot choose between the two, so it writes both into app.py with markers and stops.', ['status', 'both modified: app.py'], ['.git/MERGE_HEAD', 'exists'], ['new commit', 'none']),
          s('git status', 'It says the branch is in the middle of a merge and lists what is unresolved.', ['app.py', 'markers in the file']),
          s('git merge --abort', 'The files and index return to your last commit. The fetched origin/main stays.', ['app.py', 'Welcome to Shop'], ['merge in progress', 'no']),
        ],
      },
      myths: [
        m('A conflict means something is broken.', 'It is Git asking a question it will not guess at. Nothing is lost.'),
        m('Once a merge starts you have to finish it.', 'Until you commit, you can abort.'),
      ],
      remember: 'Commit or stash before merging, and abort when you are not sure.',
      first: ['git/readme-typo'],
    },
    inside: [
      b('Three versions are compared', 'Git takes the common ancestor, your side and their side. A line changed on one side only is taken. Changed differently on both, it is a conflict.', ['base', 'Welcome to the shop'], ['ours', 'Welcome to Shop'], ['theirs', 'Welcome back to the shop']),
      b('The index holds all three', 'For a conflicted file the index keeps stage 1, 2 and 3. That is how Git knows it is unresolved.', ['git ls-files -u', '1 base, 2 ours, 3 theirs']),
      b('A merge leaves notes', 'MERGE_HEAD records the other side and ORIG_HEAD your old tip. They are what tell status and abort that a merge is running.'),
      b('abort rewinds the attempt', 'It restores the index and the files the merge touched to your tip and removes the merge notes.'),
    ],
    failures: [
      f('"You have not concluded your merge" when pulling or switching.', 'An earlier merge is still open.', 'Finish it with `git add` and `git commit`, or `git merge --abort`.'),
      f('Abort did not bring back your uncommitted edits as they were.', 'The merge started on a dirty folder, and Git warns that it may not be able to rebuild that state.', 'Stash or commit before every merge or pull.'),
      f('A colleague\'s change silently disappeared after "resolving".', 'Someone took "ours" for the whole file without reading theirs.', 'Resolve block by block, run the tests and ask the author of the other side.'),
    ],
    tradeoffs: [
      c('Abort and ask', 'The person who knows the code decides.', 'The branch stays behind main a little longer.'),
      c('Resolve now', 'You move on at once.', 'A wrong guess reaches review, or slips through it.'),
      c('Merge main often', 'Conflicts are small and fresh.', 'More merge commits on the branch.'),
    ],
    notFor: ['Do not use abort as a routine way to avoid conflicts. The same conflict comes back at the pull request.'],
    security: ['Never resolve a conflict in access rules or permissions by taking one side unread. That can quietly remove a check.'],
    cost: ['A conflict grows with the age of the branch. Short lived branches are the cheapest way to avoid them.'],
    traps: [
      t('`git merge --abort` works after the merge commit is made.', 'There is no merge to abort then. Use `git reset --hard ORIG_HEAD` if unpushed, or revert.'),
      t('During a rebase you use `git merge --abort`.', 'A stopped rebase is left with `git rebase --abort`.'),
      t('"ours" always means my change.', 'In a merge it is your branch. In a rebase it is the branch you are moving onto.'),
    ],
    senior: [
      q('How do you see whether a merge will conflict without doing it?', '`git merge-tree --write-tree branchA branchB` computes the merge without touching your folder and reports conflicts.'),
      q('What helps you understand both sides of a conflict?', 'Set `merge.conflictStyle` to `diff3` or `zdiff3` to see the original text, and use `git log --merge -p` for the commits that collide.'),
      q('Who should resolve a conflict in code you do not own?', 'The owner, or you together with them. Code owner rules make sure they see the result in review.'),
    ],
    links: [l('git merge: conflicts and abort', `${DOC}/git-merge`)],
  },

  'git/reflog-recover': {
    basics: {
      plain: 'Git keeps a diary of every commit your HEAD has been on, called the reflog. So when a branch is moved back by mistake, the commits it left behind are still there. Find the line in the diary and point the branch at it again.',
      like: like(
        'The back button history of a browser: the page is gone from the screen, not from the list.',
        'The list is private to your computer and old entries expire. It is not a backup.',
        ['pages you visited', 'commits HEAD was on'],
        ['the history list', 'git reflog'],
        ['going back to one', 'git reset --hard HEAD@{1}'],
      ),
      example: {
        title: 'Two report commits after reset --hard',
        steps: [
          s('git log --oneline', 'The branch ends at c3. The two report commits are not listed, and report.py is gone from the folder.', ['feat/report', 'c3'], ['report.py', 'missing']),
          s('git reflog', 'Each line is a move of HEAD, newest first. The reset is on top, the second report commit right below.', ['HEAD@{0}', 'reset: moving to HEAD~2'], ['HEAD@{1}', 'commit: Add totals to monthly report'], ['HEAD@{2}', 'commit: Add monthly report']),
          s('git reset --hard HEAD@{1}', 'The branch moves to where HEAD was one move ago. Both commits and the file are back.', ['feat/report', 'the totals commit'], ['report.py', 'restored']),
        ],
      },
      myths: [
        m('reset --hard destroys commits.', 'It moves the branch. The commits stay until Git cleans up unreachable ones much later.'),
        m('The reflog can rescue any lost work.', 'Only what was committed. Edits that were never added are not there.'),
      ],
      remember: 'If it was committed, look in the reflog before you despair.',
      first: ['git/wrong-branch'],
    },
    inside: [
      b('Every move is logged', 'commit, switch, merge, rebase, reset and pull add a line to `.git/logs/HEAD` with the old and new hash.'),
      b('HEAD@{n} counts moves', '`HEAD@{1}` is one move ago, which is not the same as `HEAD~1`, the parent commit.', ['HEAD@{1}', 'previous position'], ['HEAD~1', 'parent']),
      b('Branches have their own log', '`git reflog show feat/report` lists only the moves of that branch.'),
      b('Unreachable commits are kept for a while', 'A commit with no branch or tag is protected by its reflog entry. After that expires, cleanup may remove it.'),
      b('A rescue branch is the careful way', '`git branch rescue HEAD@{1}` gives the commit a name without moving anything. Look first, then decide.'),
    ],
    numbers: [REFLOG_KEEP],
    failures: [
      f('The reflog on a new clone or a build server shows one line.', 'The reflog records moves made in that copy only and is never fetched.', 'Recover on the machine where the work was done.'),
      f('The commits are not in the reflog at all.', 'They were never made: the work was only saved or staged.', 'Try `git fsck --lost-found` for staged content.'),
      f('Recovering with `reset --hard` lost new edits.', 'The recovery itself overwrote uncommitted files.', 'Use `git branch rescue <id>` first, or stash.'),
    ],
    tradeoffs: [
      c('`reset --hard` to the entry', 'The branch is exactly as before.', 'Drops anything done since then on this branch.'),
      c('A new branch at the entry', 'Changes nothing that exists.', 'You still have to merge or cherry-pick.'),
    ],
    notFor: ['The reflog does not protect you from a deleted folder or a dead disk. Push your work.'],
    security: ['A commit with a secret stays recoverable locally after you reset it away. Treat the machine accordingly and rotate the secret if it was shared.'],
    cost: ['Recovery takes a minute when you know the reflog. Without it, people redo days of work.'],
    traps: [
      t('The reflog is shared with your team.', 'It is local to one clone.'),
      t('`git log` and `git reflog` show the same thing.', 'log follows parent links from a commit. reflog lists where a name has pointed over time.'),
      t('A deleted branch is gone for good.', 'Git prints its hash when deleting, and the HEAD reflog still has the commits if you were on them.'),
    ],
    senior: [
      q('Someone force pushed over a shared branch. How do you recover?', 'From any clone that had the old tip: its reflog of the remote branch, `git reflog show origin/main`, gives the hash. Push it back after agreeing with the team.'),
      q('How would you find a commit that is not in the reflog but still exists?', '`git fsck --unreachable --no-reflogs` lists objects nothing points to. Inspect them with `git show`.'),
      q('Which settings decide how long recovery stays possible?', '`gc.reflogExpire`, `gc.reflogExpireUnreachable` and `gc.pruneExpire`. Raise them in a repository where mistakes are costly.'),
    ],
    links: [l('git reflog: the manual', `${DOC}/git-reflog`), l('git fsck: finding lost objects', `${DOC}/git-fsck`)],
  },

  'git/review-feedback': {
    basics: {
      plain: 'A pull request follows a branch, not a single commit. When a reviewer asks for a change, you commit on the same branch and push again, and the pull request updates itself. After the merge you bring your own main up to date and delete the finished branch.',
      like: like(
        'Handing in a draft, getting notes in the margin and handing back the same folder with new pages.',
        'The reviewer sees every page you add, in order. There is no quiet swap.',
        ['the folder', 'the branch'],
        ['the notes', 'review comments'],
        ['new pages', 'new commits pushed'],
      ),
      example: {
        title: 'Tax at checkout, then rounding',
        steps: [
          s('Branch, commit, push', 'You add tax to checkout() and publish the branch. Then you open a pull request to main.', ['feat/checkout-tax', 'p1: Include tax'], ['pull request', 'open, 1 commit']),
          s('The reviewer asks for rounding', 'You wrap the total in round(total, 2) and commit on the same branch.', ['local branch', 'p2, ahead by 1'], ['on GitHub', 'still p1']),
          s('git push', 'The branch on GitHub gets p2, and the pull request shows it at once.', ['pull request', '2 commits']),
          s('Merge, then git switch main && git pull', 'GitHub writes the merge on main. Your local main only learns it when you pull.', ['origin/main', 'm1: merge'], ['your main', 'm1']),
          s('git branch -d feat/checkout-tax', 'The commits are now part of main, so Git agrees to delete the branch name.', ['branches', 'main'], ['history', 'keeps p1 and p2']),
        ],
      },
      myths: [
        m('Every round of feedback needs a new pull request.', 'Push to the same branch and the open one updates.'),
        m('Merging on GitHub updates my local main.', 'Nothing on your computer changes until you fetch or pull.'),
      ],
      remember: 'Same branch, new commit, push: the review carries on.',
      first: ['git/readme-typo'],
    },
    inside: [
      b('A pull request is a comparison', 'GitHub shows the changes on your branch since it left main. New commits on the branch join that list.', ['compared as', 'main...feat/checkout-tax']),
      b('commit -a stages tracked files', 'It picks up changes and deletions of files Git already knows. A new file would be left behind.'),
      b('Checks run on each push', 'Teams attach tests to the pull request. A new commit starts them again, and protection rules can require them to pass.'),
      b('Approval can expire', 'A repository may dismiss approvals when new commits arrive, so that nobody merges code that was not reviewed.'),
      b('The merge is a new commit on main', 'With a merge commit, main gains a commit with two parents. Your pull then only moves your main forward to it.'),
    ],
    failures: [
      f('The reviewer says the fix is not there.', 'It is committed but not pushed.', 'Check `git status`: "ahead 1" means push.'),
      f('The pull request shows dozens of unrelated commits.', 'The branch started from an old or wrong base.', 'Check the base branch of the pull request, and rebase your commits onto main.'),
      f('The new file in the fix is missing.', '`git commit -am` skips untracked files.', 'Add it with `git add`, commit and push.'),
    ],
    tradeoffs: [
      c('New commits during review', 'The reviewer sees exactly what changed since last time.', 'A noisier history unless squashed at merge.'),
      c('Amend and force push', 'The branch stays clean.', 'Review comments can lose their context and others\' copies break.'),
    ],
    notFor: ['A pull request is not the place for a design that was never discussed. Agree large changes before writing them.'],
    security: ['Require review and passing checks on main. Give approval rights to people who know the code, and do not let authors approve their own work.'],
    cost: ['Small pull requests are reviewed faster and more carefully. A large one waits and then gets a shallow look.'],
    traps: [
      t('`git commit -am` adds all your files.', 'Only tracked ones.'),
      t('Deleting the branch deletes its commits.', 'After a merge the commits are part of main.'),
      t('An approved pull request stays approved.', 'It depends on the repository settings. New commits can dismiss the approval.'),
    ],
    senior: [
      q('What do you look for when you review?', 'Whether it solves the ticket, what happens on bad input and failure, tests that would catch a regression, security of data, and whether the next person can read it. Style is left to tools.'),
      q('How do you disagree with a review comment?', 'Say why, with a fact or an example, and offer an alternative. If it stays open, talk directly and record the decision in the thread.'),
      q('Why keep pull requests small?', 'Review quality falls with size, conflicts grow with age and a small change is easy to revert.'),
    ],
    links: [l('GitHub: about pull requests', `${HUB}/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests`), l('GitHub: protected branches', `${HUB}/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches`)],
  },

  'git/main-moved': {
    basics: {
      plain: 'While you work, others merge into main, so your branch starts from an older point. Rebasing takes your commits and applies them again on top of the newest main. The result reads as if you had started today, but your commits are new ones with new IDs.',
      like: like(
        'You wrote your pages to follow page 10, but the book now ends at page 12. You copy your pages again so they follow page 12.',
        'The copies are new pages. Anyone holding your old ones now has different pages from you.',
        ['the book', 'main'],
        ['your pages', 'your commits'],
        ['copying after page 12', 'git rebase origin/main'],
      ),
      example: {
        title: 'A discount helper while main moved',
        steps: [
          s('Your branch', 'You add discount() on feat/discount, push it and open a pull request.', ['main', 'c3'], ['feat/discount', 'c3 then d1']),
          s('git fetch', 'A colleague merged a change. Only your record of the server moves; your branches stay.', ['origin/main', 'c3 then x1'], ['feat/discount', 'c3 then d1']),
          s('git rebase origin/main', 'Git sets d1 aside, moves your branch to x1 and applies the change of d1 as a new commit.', ['feat/discount', 'x1 then d1\''], ['old d1', 'still on GitHub']),
          s('git push --force-with-lease', 'The server branch has d1, which your branch no longer contains. A plain push is refused, so you replace it, on condition that nobody else has pushed.', ['on GitHub', 'x1 then d1\'']),
          s('Merge, pull, delete', 'The pull request is now up to date with main. After the merge you update main and remove the branch.', ['main', 'has both changes']),
        ],
      },
      myths: [
        m('git fetch changes my branches.', 'It only updates the origin/ names.'),
        m('Rebase moves my commits.', 'It makes new copies with a new parent. The originals remain for a while.'),
      ],
      remember: 'Fetch, rebase, push with lease, and only on a branch that is yours.',
      first: ['git/review-feedback'],
    },
    inside: [
      b('origin/main is a cached position', 'fetch downloads new commits and moves `origin/main`. It never touches `main` or your working files.'),
      b('rebase replays changes one by one', 'For each of your commits Git applies its change on the new base and commits. A conflict stops at that commit.', ['continue', 'git rebase --continue'], ['give up', 'git rebase --abort']),
      b('New parent, new ID', 'd1 and its copy hold the same change, but the parent differs, so the hashes differ.'),
      b('lease compares before overwriting', '`--force-with-lease` overwrites the server branch only if it is still where your `origin/` name says.'),
      b('A background fetch weakens the lease', 'If a tool fetches for you, your `origin/` name already includes a colleague\'s commit. Add `--force-if-includes`.', ['git push', '--force-with-lease --force-if-includes']),
    ],
    failures: [
      f('A teammate\'s commit disappeared from the branch.', 'Someone used `git push --force` over it.', 'Recover the hash from a clone that has it, and use `--force-with-lease` from now on.'),
      f('The same commits appear twice in the pull request.', 'After a rebase, `git pull` merged the old server branch back in.', 'Reset to your rebased tip from the reflog, then push with lease instead of pulling.'),
      f('The same conflict is asked for commit after commit.', 'Each replayed commit touches the same lines.', 'Squash your commits first, or turn on `rerere` so Git reuses your answer.'),
    ],
    tradeoffs: [
      c('Rebase onto main', 'A straight history that is easy to read.', 'Rewrites commits and needs a forced push.'),
      c('Merge main into the branch', 'Nothing is rewritten and a plain push works.', 'Merge commits pile up on long branches.'),
      c('A merge queue', 'GitHub tests each change on top of the others before it lands.', 'Needs setting up and adds waiting time.'),
    ],
    notFor: ['Do not rebase a branch that other people commit to without agreeing first.'],
    security: ['Block force pushes on main and release branches. History there is evidence of what was shipped.'],
    cost: ['The longer a branch lives, the more main moves and the more time goes into catching up.'],
    traps: [
      t('`git pull` and `git fetch` are the same.', 'pull is a fetch followed by a merge or a rebase.'),
      t('`--force-with-lease` is always safe.', 'It trusts your last fetch. If you fetched without looking, it can still overwrite new work.'),
      t('In a rebase conflict "ours" is your commit.', 'It is the other way round: "ours" is the base you are replaying onto and "theirs" is your commit.'),
    ],
    senior: [
      q('Why require branches to be up to date before merge?', 'Two changes can pass alone and fail together. Testing on top of the current main catches that, at the price of more rebases. A merge queue automates it.'),
      q('How do you rebase a stack of branches that build on each other?', '`git rebase --update-refs` from the top moves the branch names in between along with their commits.'),
      q('A merge was clean but the build broke. How?', 'A semantic conflict: one change renamed a function and another added a call to the old name, in different lines. Only tests or a compiler find it.'),
    ],
    links: [l('git rebase: the manual', `${DOC}/git-rebase`), l('git push: forcing with a lease', `${DOC}/git-push`)],
  },

  'git/conflict': {
    basics: {
      plain: 'A conflict happens when two branches changed the same lines in different ways. Git keeps both versions in the file, between markers, and asks you to decide. You edit the file to what it should be, add it, and commit the merge.',
      like: like(
        'Two editors changed the same sentence. Someone has to write the sentence that goes to print.',
        'The right sentence may be neither of the two. Resolving is writing, not only picking.',
        ['the two editors', 'your branch and main'],
        ['the sentence', 'the conflicting lines'],
        ['the printed version', 'the merge commit'],
      ),
      example: {
        title: 'The welcome line',
        steps: [
          s('git fetch && git merge origin/main', 'Your branch and main both rewrote the print line. Git stops.', ['status', 'both modified: app.py'], ['merge commit', 'not yet']),
          s('Read the file', 'Above the ======= line is your version, below it is the one from main.', ['<<<<<<< HEAD', 'your line'], ['>>>>>>> origin/main', 'the line from main']),
          s('Edit app.py, then git add app.py', 'You write the line the ticket asks for and delete all three markers. add tells Git this file is decided.', ['app.py', 'Welcome to Shop, prices include tax'], ['unmerged files', 'none']),
          s('git commit', 'The merge commit has two parents: your tip and the tip of main.', ['feat/welcome', 'merge of both']),
          s('git push, then merge the pull request', 'Nothing was rewritten, so a plain push works.', ['main', 'has the agreed line']),
        ],
      },
      myths: [
        m('Git checks my resolution.', 'It accepts whatever you add, even a file that still has markers or does not run.'),
        m('A merge with no conflict is correct.', 'It only means the changes did not touch the same lines.'),
      ],
      remember: 'Read both sides, write the right result, run it, then add.',
      first: ['git/merge-abort', 'git/review-feedback'],
    },
    inside: [
      b('The merge base decides', 'Git finds the newest commit both branches share and compares each side with it. Only lines changed on both sides conflict.'),
      b('Markers show the two sides', 'Between `<<<<<<<` and `=======` is your branch, between `=======` and `>>>>>>>` the branch being merged.', ['diff3 style', 'also shows the original']),
      b('add ends the conflict', 'Adding the file replaces the three versions in the index with one. That is all "resolved" means to Git.'),
      b('The merge commit records both parents', 'History then knows these two lines of work were joined, so the next merge starts from here.'),
      b('ort is the engine', 'Recent Git merges with the `ort` strategy by default, which handles renames and works without touching unrelated files.'),
    ],
    failures: [
      f('`<<<<<<<` reaches main and the program will not start.', 'The file was added with markers still in it.', 'Run `git diff --check` and the tests before committing the merge. Add a hook or CI check for markers.'),
      f('Another person\'s fix vanished after a merge.', 'The whole file was taken from one side.', 'Compare the merge with both parents, restore the lost lines and add a test for them.'),
      f('The same files conflict every week.', 'Everyone edits one large file, such as a list of routes or settings.', 'Split the file, and merge small branches sooner.'),
    ],
    tradeoffs: [
      c('Resolve with a merge', 'One round of conflicts, history unchanged.', 'An extra merge commit on the branch.'),
      c('Resolve during a rebase', 'A straight history.', 'You may resolve once per commit.'),
      c('`-X ours` or `-X theirs`', 'Settles conflicting blocks without asking.', 'Silently discards one side of each, so it needs a real reason.'),
    ],
    notFor: ['Generated files such as lock files are not resolved by hand. Take one side and run the tool again.'],
    security: ['Review merge commits that touch permissions, secrets handling or payment code. A resolution is new code that may never have been reviewed.'],
    cost: ['Conflicts cost attention, which is scarce at the end of a task. Frequent small merges keep them cheap.'],
    traps: [
      t('`git checkout --ours file` is the same as `-X ours`.', 'The first takes your whole file. The second takes your side only for conflicting blocks.'),
      t('A resolved merge needs a forced push.', 'A merge adds commits, so a plain push works.'),
      t('`git add` verifies the conflict is solved.', 'It accepts the file as it is.'),
    ],
    senior: [
      q('How does a conflict differ in a rebase?', 'It stops at one of your commits, the sides are swapped in name, and you finish with `git rebase --continue` instead of a commit.'),
      q('What is a semantic conflict and how do you catch it?', 'Changes that merge cleanly but break together, such as a rename and a new caller of the old name. Compile and run tests on the merged result, ideally before it lands.'),
      q('How do you audit what someone did while resolving?', '`git show --remerge-diff <merge>` shows how the committed result differs from what Git would have produced by itself.'),
    ],
    links: [l('git merge: how conflicts are shown', `${DOC}/git-merge`), l('git rerere: reuse a resolution', `${DOC}/git-rerere`)],
  },

  'git/shared-branch': {
    basics: {
      plain: 'When two people work on one branch, the server may have a commit you do not have. Git then refuses your push, so that your colleague\'s work is not overwritten. `git pull --rebase` downloads their commit and puts yours on top of it.',
      like: like(
        'Two people adding to one list. Before you add your line, you copy in the line your colleague added.',
        'Git does this by copying your commit, so it gets a new ID.',
        ['the shared list', 'origin/feat/search'],
        ['your line', 'your local commit'],
        ['copying theirs in first', 'git pull --rebase'],
      ),
      example: {
        title: 'Dev pushed before you',
        steps: [
          s('git push is rejected', 'You have "Add search function" and the server has "Add search tests" from Dev. Neither contains the other.', ['yours', 's0 then y1'], ['server', 's0 then d1'], ['push', 'rejected']),
          s('git pull --rebase', 'Git fetches d1, moves your branch there and applies your change again as a new commit.', ['your branch', 's0 then d1 then y1\'']),
          s('git push', 'The server only has to move forward, so it accepts.', ['server', 's0 then d1 then y1\''], ['Dev\'s commit', 'kept']),
        ],
      },
      myths: [
        m('A rejected push means something is broken.', 'The server is protecting commits you have not seen.'),
        m('Forcing the push is the fix.', 'That removes your colleague\'s commit from the branch.'),
      ],
      remember: 'Rejected push: fetch first, put your work on top, push again.',
      first: ['git/main-moved'],
    },
    inside: [
      b('A push must fast forward', 'The server accepts a push only if its current tip is an ancestor of what you send.', ['rejected', 'fetch first']),
      b('pull is two steps', 'It fetches, then integrates. With `--rebase` it replays your commits; without it, it merges.'),
      b('Git asks which you want', 'When both sides have new commits and nothing is configured, recent Git stops and asks you to choose.', ['setting', 'pull.rebase or pull.ff']),
      b('Different files, no conflict', 'Dev added a test file and you changed app.py, so the replay needs no decision from you.'),
    ],
    failures: [
      f('"Need to specify how to reconcile divergent branches."', 'No pull policy is set.', 'Use `git pull --rebase`, or set `pull.rebase` to `true` for yourself.'),
      f('History fills with "Merge branch feat/search of origin" commits.', 'Each pull on a shared branch merged.', 'Pull with rebase.'),
      f('A colleague\'s commit is gone.', 'Someone force pushed to the shared branch.', 'Restore it from their clone or your reflog of `origin/feat/search`, and forbid force pushes there.'),
    ],
    tradeoffs: [
      c('Pull with rebase', 'A straight line on the shared branch.', 'Your local commits are rewritten, which is fine while unpushed.'),
      c('Pull with merge', 'Records that the work happened in parallel.', 'Noise in the history.'),
      c('One branch per person', 'No rejected pushes at all.', 'The parts meet later, in pull requests.'),
    ],
    notFor: ['A shared long lived branch is a poor way to coordinate. Small branches into main meet problems sooner.'],
    security: ['Block force pushes on any branch that more than one person uses.'],
    cost: ['Seconds when pulled often. A week of separate work on one branch can take a day to combine.'],
    traps: [
      t('`git pull --rebase` rewrites your colleague\'s commit.', 'Theirs keeps its ID. Only your unpushed commits are copied.'),
      t('`git fetch` is enough to be able to push.', 'You still have to merge or rebase onto what you fetched.'),
      t('Pull with rebase needs a forced push afterwards.', 'No: you only add on top of what the server has.'),
    ],
    senior: [
      q('How do you pull when you also have uncommitted changes?', 'Commit first, or `git pull --rebase --autostash`, which stashes, rebases and applies again. Watch for conflicts in the last step.'),
      q('What rules would you set for a shared release branch?', 'No direct or force pushes, changes only by pull request, required checks, and named owners.'),
      q('Why can a clean replay still break the code?', 'The change applies without a line conflict but relies on something the other commit changed. Run the tests after every pull.'),
    ],
    links: [l('git pull: the manual', `${DOC}/git-pull`), l('git push: fast forward rules', `${DOC}/git-push`)],
  },

  'git/review-locally': {
    basics: {
      plain: 'To review a change properly you can get the branch onto your own computer. Fetch it, switch to it, read the difference from main and run the code. The approval itself is given on GitHub.',
      like: like(
        'Test driving a car before signing, not only reading the brochure.',
        'Running code from a stranger can harm your computer, which a test drive does not.',
        ['the brochure', 'the diff on the web page'],
        ['the test drive', 'running the branch locally'],
        ['signing', 'approving the pull request'],
      ),
      example: {
        title: 'Reviewing feat/coupons',
        steps: [
          s('git fetch', 'Your copy learns that the branch exists. No file of yours changes.', ['new', 'origin/feat/coupons'], ['local branches', 'main']),
          s('git switch feat/coupons', 'Git creates a local branch from origin/feat/coupons and checks out its files.', ['files', 'now include coupons.py'], ['tracking', 'origin/feat/coupons']),
          s('git diff main...feat/coupons', 'The changes made on the branch since it left main: one new file.', ['coupons.py', 'new, CODES and apply()']),
          s('Run it, then approve on GitHub', 'You try a wrong code and an empty one, leave your comments and approve.', ['pull request', 'approved']),
          s('git switch main', 'coupons.py disappears from the folder, because main does not have it yet.', ['files', 'as on main']),
        ],
      },
      myths: [
        m('fetch gives me the files of the new branch.', 'It downloads the commits. The files appear when you switch to the branch.'),
        m('Reading the diff is a full review.', 'It does not show what the code does with inputs the author did not try.'),
      ],
      remember: 'Fetch, switch, compare with three dots, run, then decide.',
      first: ['git/review-feedback'],
    },
    inside: [
      b('fetch creates remote tracking names', '`origin/feat/coupons` records where the branch is on the server. You do not commit to it.'),
      b('switch guesses the branch', 'A name that exists only on one remote becomes a local branch that tracks it.', ['same as', 'git switch -c x --track origin/x']),
      b('Two dots or three', '`main...branch` compares with the point where the branch left main, which is what GitHub shows. `main..branch` compares the two tips, so newer work on main appears reversed.'),
      b('Pull requests have their own refs', 'GitHub offers `pull/45/head`, so you can fetch a pull request even from a fork. These refs are read only.'),
      b('A worktree keeps your work open', '`git worktree add ../review origin/feat/coupons` puts the branch in another folder.'),
    ],
    failures: [
      f('The diff shows deletions the author never made.', 'Two dots were used and main has moved on.', 'Use `git diff main...branch`.'),
      f('You tested an old version.', 'The author pushed after you fetched.', 'Fetch and check the tip before approving.'),
      f('The code works for you and fails in CI.', 'Your machine has a setting or package the branch does not declare.', 'Trust the clean environment and ask for the dependency to be listed.'),
    ],
    tradeoffs: [
      c('Review in the browser', 'Quick, with comments on the lines.', 'You only see the changed lines.'),
      c('Review locally', 'You can run, search and test.', 'Takes longer and runs foreign code on your machine.'),
    ],
    notFor: ['Do not push fixes onto a colleague\'s branch without asking. Suggest them in the review.'],
    security: [
      'Read the changes to build scripts, dependencies and workflow files before you run anything.',
      'Run code from unknown contributors in a container or a throwaway environment, without your tokens.',
    ],
    cost: ['A local review of a small change takes minutes. Spend it on code where a mistake is expensive.'],
    traps: [
      t('`git checkout origin/feat/coupons` gives you a local branch.', 'It detaches HEAD. Switch to the name without `origin/`.'),
      t('Approving locally approves the pull request.', 'Git has no approval. It is a feature of the hosting service.'),
      t('`main..branch` and `main...branch` always differ.', 'They match only while main has not moved since the branch began.'),
    ],
    senior: [
      q('What do you do with a 3,000 line pull request?', 'Ask for it to be split into reviewable parts. If it cannot be, agree the design first and review by commit, saying what you did and did not check.'),
      q('Which changes deserve the closest look?', 'Authentication, permissions, data migrations, money, new dependencies and CI configuration.'),
      q('How does a reviewer see only what changed since the last review?', 'GitHub offers it for new commits. After a force push, `git range-diff` compares the old and new series of commits.'),
    ],
    links: [l('GitHub: check out a pull request locally', `${HUB}/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/checking-out-pull-requests-locally`), l('GitHub: comparing branches', `${HUB}/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-comparing-branches-in-pull-requests`), l('git worktree: the manual', `${DOC}/git-worktree`)],
  },

  'git/stale-branches': {
    basics: {
      plain: 'Branches that have been merged do no harm, but they pile up and hide the ones that matter. A branch can exist in three places: on your computer, on the server, and as your local record of the server one. Cleaning up means removing each of them.',
      like: like(
        'Clearing a shared noticeboard: take down the notes that are dealt with, leave the open ones.',
        'Deleting a branch removes a name, not the work. Merged commits stay in main.',
        ['your own notes', 'local branches'],
        ['the noticeboard', 'branches on GitHub'],
        ['your memo of what is on the board', 'origin/ names'],
      ),
      example: {
        title: 'banner, footer and experiment',
        steps: [
          s('git branch -a', 'Local branches and your records of the server are listed. banner was already deleted on GitHub, but your copy does not know.', ['local', 'banner, footer, experiment, main'], ['origin/', 'banner, footer, main']),
          s('git fetch --prune', 'The records of branches that no longer exist on the server are removed.', ['origin/', 'footer, main']),
          s('git branch -d feat/banner feat/footer', 'Both are merged, so Git agrees. experiment would be refused.', ['local', 'experiment, main']),
          s('git push origin --delete feat/footer', 'This removes the branch on GitHub and your record of it.', ['on GitHub', 'main'], ['experiment', 'still on your computer']),
        ],
      },
      myths: [
        m('Deleting a branch on GitHub deletes it on my computer.', 'Your local branch and even your origin/ record stay until you remove them.'),
        m('`git branch -d` can lose work.', 'It refuses when the commits are not merged. `-D` is the one that forces.'),
      ],
      remember: 'Prune the records, delete the merged, keep what is not merged.',
      first: ['git/review-locally', 'git/review-feedback'],
    },
    inside: [
      b('Three names, three deletions', 'The local branch, the remote branch and the remote tracking name are separate refs.', ['local', 'refs/heads/x'], ['record', 'refs/remotes/origin/x'], ['server', 'refs/heads/x on GitHub']),
      b('prune only removes records', '`fetch --prune` deletes remote tracking names with no branch behind them on the server. It never deletes your local branches.'),
      b('-d checks reachability', 'Git deletes if the branch tip is already contained in its upstream, or in your current commit when it has none.'),
      b('"gone" marks leftovers', '`git branch -vv` shows `gone` for a local branch whose server branch was removed.'),
      b('Deleting on the server is a push', '`git push origin --delete x` sends an update that removes the ref.'),
    ],
    failures: [
      f('A merged branch is refused by `-d`.', 'It was squash or rebase merged, so its commits are not in main.', 'Confirm with `git cherry -v main branch` or the closed pull request, then `-D`.'),
      f('`git branch -a` lists dozens of branches that no longer exist.', 'fetch keeps old records by default.', 'Run `git fetch --prune`, or set `fetch.prune` to `true`.'),
      f('Someone deleted a branch with unmerged work.', '`-D` was used without looking.', 'Git printed the hash on deletion: `git branch name <hash>`. Otherwise search the reflog.'),
    ],
    tradeoffs: [
      c('Delete on merge, automatically', 'The server stays tidy with no effort.', 'Stacked branches and late follow ups need care.'),
      c('Keep branches around', 'Easy to look back.', 'The list becomes noise. Tags and merged pull requests already keep the history.'),
    ],
    notFor: ['Do not delete release or long lived environment branches in a clean up. Protect them so you cannot.'],
    security: ['Old branches can hold secrets or unreviewed code long after anyone thinks about them. Removing them shrinks what a leak exposes.'],
    cost: ['Branches cost almost no storage. The cost is confusion, and build pipelines that still run for them.'],
    traps: [
      t('`git fetch` removes deleted branches from the list.', 'Only with `--prune` or the matching setting.'),
      t('`git branch --merged` lists every branch that is safe to delete.', 'It misses squash merged ones, whose commits differ.'),
      t('Deleting a branch deletes its commits at once.', 'They remain until nothing, including the reflog, refers to them and cleanup runs.'),
    ],
    senior: [
      q('How would you clean up a repository with 500 branches?', 'List them by last commit date with their authors, delete what is merged, ask about the rest with a deadline, tag anything worth keeping, then turn on delete after merge.'),
      q('What is an archive tag?', 'A tag such as `archive/experiment` on the tip of a branch before deleting it. The commits stay reachable without cluttering the branch list.'),
      q('Why might a deleted branch come back?', 'Someone who still has it locally pushed it again. Tell the team, and restrict who may create branches if it keeps happening.'),
    ],
    links: [l('git branch: the manual', `${DOC}/git-branch`), l('git fetch: pruning', `${DOC}/git-fetch`)],
  },

  'git/release-tag': {
    basics: {
      plain: 'A tag is a fixed name for one commit, used to mark releases such as v1.0.0. A branch moves with every commit; a tag stays. That lets anyone find exactly what was shipped. Tags are not sent by a normal push.',
      like: like(
        'A dated label on a jar: it says which batch this is, long after the kitchen has moved on.',
        'A label can be peeled off and put on another jar. Git allows it too, and you should not.',
        ['the batch', 'the commit'],
        ['the label', 'the tag'],
        ['the kitchen moving on', 'main getting new commits'],
      ),
      example: {
        title: 'Marking the first release',
        steps: [
          s('git status', 'You are on main, clean and level with GitHub. What you tag is what was reviewed.', ['main', 'c3'], ['origin/main', 'c3']),
          s('git tag -a v1.0.0 -m "First release"', 'Git stores a tag object with your name, the date and the message, pointing at c3.', ['v1.0.0', 'c3']),
          s('git show v1.0.0', 'It prints the tag message and then the commit.', ['shows', 'tagger, message, commit c3']),
          s('git push origin v1.0.0', 'The tag is copied to GitHub. Without this it exists only on your computer.', ['on GitHub', 'v1.0.0 at c3']),
        ],
      },
      myths: [
        m('git push sends my tags.', 'Name the tag, or use a follow option.'),
        m('A tag is a kind of branch.', 'It does not move when you commit.'),
      ],
      remember: 'Tag the merged commit with `-a`, push the tag by name, and never move it.',
      first: ['git/review-feedback'],
    },
    inside: [
      b('Two kinds of tag', 'A lightweight tag is a ref that holds a commit hash. An annotated tag is an object of its own with tagger, date and message.', ['release', 'annotated'], ['private bookmark', 'lightweight']),
      b('refs/tags holds them', 'The name lives beside branches, but no command moves it for you.'),
      b('describe reads tags', '`git describe` names a commit by the nearest annotated tag, the number of commits since, and a short hash.', ['example form', 'v1.0.0-2-g<hash>']),
      b('A release builds on a tag', 'GitHub releases are attached to tags, and many pipelines deploy when a version tag arrives.'),
      b('Signing proves the author', '`git tag -s` adds a signature that `git tag -v` can check.'),
    ],
    failures: [
      f('The release pipeline did not run.', 'The tag was never pushed.', '`git push origin v1.0.0`.'),
      f('Two people have different commits for the same version.', 'The tag was moved and pushed again. Clones that had it keep the old one.', 'Do not move published tags. Release a new version number.'),
      f('The tagged build does not match what was tested.', 'The tag was put on a local commit or an outdated main.', 'Pull first, tag the exact commit that passed, and check with `git show`.'),
    ],
    tradeoffs: [
      c('Annotated tags', 'Who, when and why are recorded.', 'You must write a message.'),
      c('Tags created by the pipeline', 'Consistent and tied to a passing build.', 'The pipeline needs write access, which must be guarded.'),
      c('Version numbers with meaning', 'major.minor.patch tells users how risky an upgrade is.', 'Someone has to judge it honestly.'),
    ],
    notFor: ['A tag is not an environment pointer. To record what runs in production now, use deployment records rather than moving a tag.'],
    security: ['Limit who can create and delete version tags, since a tag can trigger a deployment. Sign tags where the source of a release matters.'],
    cost: ['Tags are tiny. Missing ones are expensive: finding out what was shipped becomes guesswork.'],
    traps: [
      t('`git push --tags` pushes only release tags.', 'It pushes every local tag, including private ones. `--follow-tags` sends annotated tags that belong to what you push.'),
      t('Deleting a tag locally deletes it on GitHub.', 'Delete it there too with `git push origin --delete v1.0.0`.'),
      t('`git fetch` updates a tag that was moved.', 'It keeps your old tag, and `fetch --tags` refuses to overwrite it.'),
    ],
    senior: [
      q('A release was tagged on the wrong commit and already published. What now?', 'Publish a new patch version from the right commit and mark the bad release as withdrawn. Moving the tag leaves copies disagreeing.'),
      q('How do you list what goes into the next release?', '`git log v1.0.0..main --first-parent` shows the merged work since the last tag.'),
      q('How do you make sure the artifact matches the tag?', 'Build it in CI from the tag, record the commit hash inside the artifact and promote that same artifact between environments without rebuilding.'),
    ],
    links: [l('git tag: the manual', `${DOC}/git-tag`), l('git describe: the manual', `${DOC}/git-describe`), l('GitHub: about releases', `${HUB}/repositories/releasing-projects-on-github/about-releases`)],
  },

  'git/revert': {
    basics: {
      plain: 'To undo a change that others already have, do not remove it from history. `git revert` makes a new commit that does the opposite. History only grows, so nobody has to repair their copy, and the record shows what happened.',
      like: like(
        'Accountants do not tear out a wrong entry. They add a correcting entry below it.',
        'A correcting entry restores the numbers. It does not recall what was already paid, and revert does not undo data a bad release wrote.',
        ['the ledger', 'the history of main'],
        ['the wrong entry', 'the bad commit'],
        ['the correcting entry', 'the revert commit'],
      ),
      example: {
        title: 'The tax rate of 28% is live',
        steps: [
          s('git log --oneline', 'The bad commit is the newest on main. Note its ID.', ['b1', 'Raise tax rate to 28%'], ['TAX_RATE', '0.28']),
          s('git switch -c revert/tax-rate', 'Even an undo is reviewed, so it gets a branch.', ['revert/tax-rate', 'at b1']),
          s('git revert b1', 'Git works out the opposite of b1 and commits it.', ['revert/tax-rate', 'b1 then r1'], ['TAX_RATE', '0.18']),
          s('Push, review, merge, pull', 'main now contains both the mistake and its reversal.', ['main history', 'c3, b1, r1'], ['effect', 'as before b1']),
        ],
      },
      myths: [
        m('revert removes the commit.', 'It adds one. The old commit stays readable.'),
        m('Reverting a bad release fixes everything.', 'It restores code. Wrong invoices, migrated data or sent mail need their own repair.'),
      ],
      remember: 'Shared history: revert. Private history: reset.',
      first: ['git/review-feedback', 'git/wrong-branch'],
    },
    inside: [
      b('The inverse is applied', 'Git takes what the commit changed and applies it backwards to where you are now, using the same merge machinery.'),
      b('It can conflict', 'If later commits changed the same lines, Git cannot tell what "before" should be and asks you.'),
      b('A new commit records why', 'The message names the reverted commit. Add the reason and the ticket.', ['default', 'Revert "Raise tax rate to 28%"']),
      b('Merges need a parent number', 'A merge has two parents, so `git revert -m 1` says: undo what the second brought, keeping the first.'),
      b('A reverted merge stays merged', 'Merging the same branch again brings only its new commits. To get the old work back, revert the revert first.'),
    ],
    failures: [
      f('The feature merged again is half missing.', 'Its merge had been reverted, so Git counts the old commits as already merged.', 'Revert the revert, then merge the new commits.'),
      f('The revert conflicts in the middle of an incident.', 'Later changes built on the bad commit.', 'Redeploy the last good version first, then sort out the history calmly.'),
      f('The old code cannot read the new data.', 'The release included a database migration.', 'Plan migrations so the previous version still works, and repair data with a script.'),
    ],
    tradeoffs: [
      c('Revert', 'Safe for everyone who already pulled, and documented.', 'The mistake stays visible and history grows.'),
      c('Reset and force push', 'History looks clean.', 'Breaks every other copy and can drop others\' commits.'),
      c('Roll back the deployment', 'Fastest way to restore service.', 'main still holds the bad change until you revert it.'),
    ],
    notFor: ['Revert does not remove a secret. The value remains in history and must be rotated.'],
    security: ['Keep reverts on protected branches in the normal review flow. An "emergency" push path is an attractive target.'],
    cost: ['With small pull requests a revert takes minutes. With one giant merge it takes good features down together with the bad.'],
    traps: [
      t('`git revert HEAD~3` undoes the last three commits.', 'It undoes that one commit. A range needs `git revert HEAD~3..HEAD`.'),
      t('Reverting a merge is like reverting any commit.', 'It needs `-m` and affects later merges of that branch.'),
      t('revert changes history.', 'It only adds to it.'),
    ],
    senior: [
      q('Production is broken after a release. What do you do first?', 'Restore service: roll back to the last good version or switch the feature off. Then revert on main, so the next deployment does not bring the fault back.'),
      q('How do feature flags change this?', 'A change behind a flag can be turned off without any commit or deployment. The flag code is removed later.'),
      q('What goes into the revert message?', 'What broke, who was affected, the ticket or incident, and what has to be done before the change can return.'),
    ],
    links: [l('git revert: the manual', `${DOC}/git-revert`)],
  },

  'git/cherry-pick-release': {
    basics: {
      plain: '`git cherry-pick` copies the change of one commit onto the branch you are on. It is used to bring a single fix to an older release without taking all the other new work with it. The copy is a new commit with a new ID.',
      like: like(
        'Copying one paragraph of a correction into an older printed edition, not the whole new book.',
        'The paragraph must make sense there. A fix may rely on things the old version does not have.',
        ['the new book', 'main'],
        ['the older edition', 'release/1.0'],
        ['the one paragraph', 'the fix commit'],
      ),
      example: {
        title: 'Rounding for release 1.0, without the wishlist',
        steps: [
          s('git log --oneline', 'main has two new commits. Only the older one is wanted on 1.0.', ['r1', 'Round totals to 2 decimals'], ['w1', 'Add wishlist (not for 1.0)']),
          s('git switch release/1.0', 'This branch is still at the released code.', ['files', 'no rounding, no wishlist']),
          s('git cherry-pick r1', 'Git applies the change of r1 here and commits it with the same message.', ['release/1.0', 'c3 then r1\''], ['wishlist.py', 'not present']),
          s('git push', 'The release branch on GitHub now has the fix.', ['origin/release/1.0', 'r1\'']),
        ],
      },
      myths: [
        m('cherry-pick moves the commit.', 'The original stays on main. You get a copy.'),
        m('It takes the files as they were in that commit.', 'It takes only what the commit changed.'),
      ],
      remember: 'Fix on main, copy the one commit to the release, and say where it came from.',
      first: ['git/revert', 'git/release-tag'],
    },
    inside: [
      b('A change is computed and applied', 'Git compares the commit with its parent and merges that difference into your branch.'),
      b('The copy has its own ID', 'Parent, committer and date differ. Git does not remember that the two are related.'),
      b('-x writes the origin down', '`git cherry-pick -x` adds a line "(cherry picked from commit ...)" to the message, which helps audits.'),
      b('Patches can be compared', '`git cherry -v release/1.0 main` marks with `-` the commits whose change is already there.'),
      b('Conflicts stop it', 'Resolve, `git add`, then `git cherry-pick --continue`, or `--abort`.'),
    ],
    failures: [
      f('The release build breaks after the pick.', 'The fix uses a function added by another commit that was not picked.', 'Pick the needed commits too, or write a smaller fix for the release, and test the release branch.'),
      f('A bug returns in the next version.', 'It was fixed only on the release branch.', 'Fix on main first and pick backwards.'),
      f('Nobody knows which releases contain a fix.', 'Copies have new IDs and no note.', 'Use `-x`, reference the ticket, and tag each patch release.'),
    ],
    tradeoffs: [
      c('Cherry-pick', 'Takes exactly one fix.', 'The same change exists twice, and conflicts can come later.'),
      c('Merge main into the release', 'Simple and complete.', 'Ships everything new, which a patch release must not.'),
      c('Only move forward', 'No release branches to maintain.', 'Customers must upgrade to get fixes.'),
    ],
    notFor: ['Do not use cherry-pick to move a whole feature between branches as routine work. Merge the branch.'],
    security: ['Security fixes often have to reach several supported versions. Track each one and test each, since a pick that applies cleanly may still leave the hole open.'],
    cost: ['Every supported version multiplies the work of each fix. Decide how many you will support, and for how long.'],
    traps: [
      t('A cherry-picked commit has the same hash.', 'It never does when the parent differs.'),
      t('`git log release/1.0..main` hides picked commits.', 'It still lists the originals. Use `git log --cherry-pick --right-only release/1.0...main` to leave equivalent ones out.'),
      t('cherry-pick of a merge works as usual.', 'It needs `-m` to say which side the change is measured against.'),
    ],
    senior: [
      q('Upstream first or release first?', 'Upstream first: fix on main, then copy to releases, so no fix is ever missing from the future. Go the other way only when main no longer has the code.'),
      q('How do you know a backport is correct?', 'Run the tests of the release branch plus a test that reproduces the bug there. A clean apply proves nothing about behaviour.'),
      q('How can picking cause trouble at a later merge?', 'If the same lines were changed again on one side, the merge sees two different edits and asks you. Note the picks so the reviewer expects it.'),
    ],
    links: [l('git cherry-pick: the manual', `${DOC}/git-cherry-pick`), l('git cherry: what is already there', `${DOC}/git-cherry`)],
  },

  'git/detached-head': {
    basics: {
      plain: 'Normally HEAD points to a branch, and new commits move that branch. If you switch straight to an old commit, HEAD points at the commit itself. This is "detached HEAD". Looking around is safe. Commits made there need a branch name, or they are easy to lose.',
      like: like(
        'A bookmark keeps your place as you write. Open the notebook at an old page without the bookmark and new notes are not marked anywhere.',
        'Git warns you when you leave such notes behind, and keeps them for a while.',
        ['the bookmark', 'a branch'],
        ['an old page', 'an old commit'],
        ['adding a bookmark', 'git switch -c'],
      ),
      example: {
        title: 'Did checkout exist before tax?',
        steps: [
          s('git log --oneline', 'Find the ID of "Add price totals".', ['c2', 'Add price totals']),
          s('git switch --detach c2', 'The files become those of c2. HEAD holds the commit ID and no branch is involved.', ['HEAD', 'c2'], ['main', 'still c3']),
          s('ls', 'app.py is not there: checkout was added by the next commit.', ['files', 'README.md, prices.py']),
          s('git switch -c experiment/old-total', 'A branch is created here, so anything you commit now has a name.', ['HEAD', 'experiment/old-total'], ['experiment/old-total', 'c2']),
          s('git switch main', 'You are back on the newest code.', ['files', 'app.py again']),
        ],
      },
      myths: [
        m('Detached HEAD means the repository is damaged.', 'It is a normal state for looking at a tag or an old commit.'),
        m('Going back in time deletes the newer commits.', 'main still points at them.'),
      ],
      remember: 'Look freely, and name a branch before you commit.',
      first: ['git/explore-history', 'git/wrong-branch'],
    },
    inside: [
      b('HEAD changes its form', 'Normally the file `.git/HEAD` says which branch you are on. Detached, it holds a commit hash.', ['attached', 'ref: refs/heads/main'], ['detached', 'a commit hash']),
      b('Commits move only HEAD', 'A commit made here has the old commit as parent. No branch follows it.'),
      b('Leaving warns you', 'Switching away prints that you are leaving commits behind, with the command to keep them.'),
      b('The reflog still has them', 'Until the entries expire, `git reflog` lists the commits and `git branch name <hash>` saves them.'),
      b('Tools use this state', 'Checking out a tag, `git bisect` and most CI checkouts leave HEAD detached.'),
    ],
    failures: [
      f('A commit made on an old version has disappeared.', 'It was made with a detached HEAD and you switched away.', 'Find it with `git reflog` and give it a branch.'),
      f('A build script fails to find the branch name.', 'CI checked out a commit, not a branch.', 'Use the variables the CI system provides for branch and commit.'),
      f('"You are not currently on a branch" when pulling or pushing.', 'HEAD is detached.', '`git switch main`, or create a branch first.'),
    ],
    tradeoffs: [
      c('Detach to look', 'No branch to create or delete.', 'Easy to commit by accident into nowhere.'),
      c('A worktree on the old commit', 'Your current folder is untouched.', 'One more folder to remove.'),
      c('`git show c2:prices.py`', 'Reads one old file without switching at all.', 'You cannot run the whole project.'),
    ],
    notFor: ['Do not use a detached checkout to fix production. Make a branch from the released tag.'],
    security: ['Old versions may have vulnerable dependencies. Run them only in an isolated place, not against real data.'],
    cost: ['Switching to another commit rewrites the files that differ, which is quick, but dependencies may need installing again.'],
    traps: [
      t('`git checkout <tag>` puts you on the tag.', 'It detaches HEAD at the commit the tag names.'),
      t('Commits made in detached HEAD are deleted when you switch.', 'They become unreachable by name, and can be recovered for a while.'),
      t('`git switch <hash>` works.', 'switch asks for `--detach`, so that you do not do it by accident.'),
    ],
    senior: [
      q('How do you find which commit introduced a fault using this state?', '`git bisect` checks out commits one by one with a detached HEAD while you mark each good or bad, and `git bisect reset` returns you.'),
      q('Why does a submodule often show a detached HEAD?', 'The outer repository records one commit of the inner one, not a branch, so that is what gets checked out.'),
      q('How do you check a file as it was without leaving your branch?', '`git show <commit>:path` prints it, and `git restore --source=<commit> path` copies it into your folder.'),
    ],
    links: [l('git switch: detaching HEAD', `${DOC}/git-switch`), l('git checkout: what detached HEAD means', `${DOC}/git-checkout`)],
  },

  'git/release-flow': {
    basics: {
      plain: 'A patch release ties the whole flow together: fix on a branch, review through a pull request, update your main, tag the merged commit with the next version number and publish the tag. In v1.0.1 the last number went up, which says: only fixes.',
      like: like(
        'A second printing with a typo corrected: fix the plate, have it checked, print, and stamp it as printing two.',
        'Readers keep their old copies. Users get the fix only when the new version is deployed.',
        ['the plate', 'main'],
        ['the check', 'the pull request'],
        ['the stamp', 'the tag v1.0.1'],
      ),
      example: {
        title: 'From "Welcom" to v1.0.1',
        steps: [
          s('git switch -c fix/welcome-typo', 'main already has newer commits than v1.0.0, one of them with the typo.', ['v1.0.0', 'c3'], ['main', 'c3, logo, greeting']),
          s('Fix, commit, push, open a pull request', 'One word changes and goes to review.', ['app.py', 'Welcome to the shop']),
          s('Merge, then git switch main && git pull', 'Your main now has the merge commit, which is what will be released.', ['main', 'm1: merge of the fix']),
          s('git tag -a v1.0.1 -m "Fix welcome typo"', 'The tag points at the merged commit.', ['v1.0.1', 'm1']),
          s('git push --tags', 'GitHub learns the new tag, and the release can be built from it.', ['on GitHub', 'v1.0.0, v1.0.1'], ['since v1.0.0', 'logo, greeting, fix']),
        ],
      },
      myths: [
        m('v1.0.1 contains only the fix.', 'It contains everything on main since v1.0.0, here also the logo change.'),
        m('Merging the fix releases it.', 'Users have it only after that version is built and deployed.'),
      ],
      remember: 'Merge, pull, tag, push the tag, and read what the range since the last tag holds.',
      first: ['git/release-tag', 'git/conflict'],
    },
    inside: [
      b('The tag marks a whole state', 'A version is a snapshot of the project, so all work merged before it is inside.', ['check with', 'git log v1.0.0..main']),
      b('The merge commit is tagged', 'Tag after pulling, so the tag sits on the commit the checks passed on.'),
      b('Numbers carry meaning', 'By the common semantic versioning convention, patch is for fixes, minor for added features and major for breaking changes.'),
      b('The pipeline reacts to the tag', 'A typical workflow builds, tests and publishes when a tag of the form `v*` arrives.'),
      b('A branch appears only if needed', 'To release the fix without the other changes, branch from v1.0.0 and cherry-pick it there.'),
    ],
    failures: [
      f('A patch release broke something unrelated.', 'Unfinished work on main went out with it.', 'Read `git log v1.0.0..main` before tagging. Keep main releasable, or branch from the last tag.'),
      f('The version in the program still says 1.0.0.', 'The number in the code was not updated with the tag.', 'Derive the version from the tag during the build.'),
      f('The tag is on your branch commit, not on main.', 'It was created before the merge or without pulling.', 'Delete it if unpublished and tag the merged commit.'),
    ],
    tradeoffs: [
      c('Release from main', 'One line to maintain.', 'main must always be in a shippable state.'),
      c('A release branch per version', 'Fixes can ship alone.', 'Fixes must be copied between branches.'),
      c('Release often', 'Each release is small and easy to roll back.', 'Needs reliable automation.'),
    ],
    notFor: ['Do not number a release with breaking changes as a patch. Users upgrade patches without reading.'],
    security: ['Give the release pipeline only the permissions it needs, and require review for changes to its workflow file.'],
    cost: ['A manual release costs attention each time and invites mistakes. Automating it pays back quickly.'],
    traps: [
      t('`git push --tags` also pushes your commits.', 'It pushes tags and what they need, not your branches.'),
      t('A later commit is included in a tag if you pushed it.', 'A tag names one commit, and nothing added after it.'),
      t('The third number is for features.', 'In semantic versioning it is for fixes. Features raise the second.'),
    ],
    senior: [
      q('How do you release only a fix when main already holds unfinished work?', 'Branch from the last release tag, cherry-pick the fix, test, tag the patch there and deploy it.'),
      q('What belongs in release notes?', 'What changed for users, anything they must do, known problems and how to go back. A list of commit hashes is not enough.'),
      q('How do you roll back a release?', 'Deploy the artifact of the previous tag, which you kept. Then revert on main so the next release does not repeat it.'),
    ],
    links: [l('git tag: the manual', `${DOC}/git-tag`), l('GitHub: about releases', `${HUB}/repositories/releasing-projects-on-github/about-releases`)],
  },
}
