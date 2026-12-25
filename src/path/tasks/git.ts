import { LESSON_STORIES } from '../../git/stories'
import { termsIn, termsOfArea } from '../../lesson/kit'
import { TRIES } from './gitTries'
import { askTask, matchTask, newTerms, orderTask } from './kit'
import type { PathLesson, Task } from './types'

const TERMS = termsOfArea('Git')
const isCommand = (hint: string) => /^git /.test(hint)
/** The word after git. */
const verb = (hint: string) => hint.split(' ')[1]
/** Commands that only look, so nothing changes yet. */
const LOOKS = new Set(['status', 'log', 'show', 'diff', 'fetch', 'reflog'])

const AREAS = ['Your files', 'Staging area', 'Your branch', 'Shared repository']

const MODULE_OF: Record<string, string> = {
  'readme-typo': 'git-first-commit',
  'explore-history': 'git-first-commit',
  'rename-files': 'git-first-commit',
  'stash-named': 'git-first-commit',
  'review-feedback': 'git-branches-prs',
  'review-locally': 'git-branches-prs',
  'stale-branches': 'git-branches-prs',
  'shared-branch': 'git-branches-prs',
  'main-moved': 'git-main-moved',
  conflict: 'git-conflicts',
  'merge-abort': 'git-conflicts',
  hotfix: 'git-release',
  'release-tag': 'git-release',
  'cherry-pick-release': 'git-release',
  'release-flow': 'git-release',
}

/** What goes wrong most often, one for each story. Each has one right answer in any version of Git. */
const TRAPS: Record<string, { ask: string; right: string; wrong: [string, string]; why: string }> = {
  'readme-typo': { ask: 'You edited a file and ran git commit, but Git says there is nothing to commit. Why?', right: 'The change was never staged', wrong: ['The branch has no upstream', 'The commit message is missing'], why: 'A commit takes only what is in the staging area. Run git add first.' },
  'explore-history': { ask: 'You want to know who last changed one line of a file, and in which commit. What shows it?', right: 'git blame', wrong: ['git status', 'git stash list'], why: 'git blame puts a commit and an author beside every line.' },
  'rename-files': { ask: 'You renamed a file in the file manager, not with git mv. What does Git see?', right: 'One file deleted and one new file', wrong: ['Nothing, until you push', 'An error on the next commit'], why: 'Git compares files, not actions. Stage both and it recognises the rename.' },
  'stash-named': { ask: 'You ran git stash, and your brand-new file is still in the folder. Why?', right: 'Untracked files are left out unless you add -u', wrong: ['Stash only works on main', 'The stash is full'], why: 'A plain stash saves changes to files Git already tracks.' },
  hotfix: { ask: 'You start a hotfix from your half-finished feature branch. What goes wrong?', right: 'The fix brings the unfinished work with it', wrong: ['Git refuses to make the branch', 'The fix loses its commits'], why: 'A branch starts from where you are. Start a hotfix from an up-to-date main.' },
  'discard-edit': { ask: 'You ran git restore on a file by mistake. Where are the edits you never staged?', right: 'Gone. Git never saved them', wrong: ['In the stash', 'In the reflog'], why: 'Git can bring back what was committed or stashed, not edits it never saw.' },
  unstage: { ask: 'You ran git restore --staged on a file. What happened to your edit?', right: 'It is still in the file, only not staged', wrong: ['It is gone', 'It moved to the stash'], why: '--staged changes the staging area and leaves your file alone.' },
  'amend-message': { ask: 'You amend a commit that you already pushed. What does the next push do?', right: 'It is rejected, because the histories differ', wrong: ['It updates the message quietly', 'It adds a second commit'], why: 'Amending makes a new commit with a new ID. Amend before you push.' },
  'amend-file': { ask: 'What does git commit --amend do to the last commit?', right: 'Replaces it with a new one', wrong: ['Edits it in place, with the same ID', 'Adds a fix-up after it'], why: 'Commits never change. The new one takes its place, with a different ID.' },
  'wrong-branch': { ask: 'You committed to main by mistake and have not pushed. What keeps the commit safe while you clean up main?', right: 'A new branch that points at it', wrong: ['A pull request', 'A new clone'], why: 'A branch is a name for a commit. Once the commit has one, main can move back.' },
  'squash-local': { ask: 'When is it a bad idea to squash commits?', right: 'After others have pulled them', wrong: ['Before opening a pull request', 'When they are only on your computer'], why: 'Squashing rewrites history. Everyone who has the old commits would have to repair their copy.' },
  'merge-abort': { ask: 'A merge stopped with conflicts and you want to be back where you were. What do you run?', right: 'git merge --abort', wrong: ['git push --force', 'git commit -am "undo"'], why: 'It puts your branch and files back as they were before the merge.' },
  'reflog-recover': { ask: 'You ran git reset --hard and a commit is no longer on any branch. How do you find it?', right: 'In the reflog, by its ID', wrong: ['On GitHub, under Issues', 'It cannot be found'], why: 'The reflog remembers where HEAD has been, so you can put a branch back on that commit.' },
  'review-feedback': { ask: 'A reviewer asks for a change on your open pull request. What do you do?', right: 'Commit to the same branch and push', wrong: ['Open a second pull request', 'Edit main'], why: 'A pull request follows its branch, so new commits appear in it.' },
  'main-moved': { ask: 'After a rebase of your own branch, git push is rejected. What is the safe way on?', right: 'git push --force-with-lease', wrong: ['git pull, then push', 'git push --force on main'], why: 'The rebase made new commits. --force-with-lease replaces the old ones, and stops if someone else has pushed.' },
  conflict: { ask: 'You edited the file with the conflict. How does Git know that it is settled?', right: 'You stage the file with git add', wrong: ['It reads the file and decides', 'You delete the branch'], why: 'Git does not judge the content. A file left with <<<<<<< in it can still be staged, so look before you add.' },
  'shared-branch': { ask: 'A teammate pushed to the branch you both use, and your push is rejected. What comes first?', right: 'Get their commits, then push', wrong: ['Push with --force', 'Delete the branch and start again'], why: 'Forcing would throw their work away. Pull first, so that your push only adds.' },
  'review-locally': { ask: 'You want to run a teammate’s branch on your computer. What does git fetch give you?', right: 'Their commits, without touching your files', wrong: ['Their files, mixed into yours', 'A merged main'], why: 'fetch only updates origin/*. Your files change when you switch to the branch.' },
  'stale-branches': { ask: 'A branch was deleted on GitHub, but origin/that-branch is still in your list. Why?', right: 'Your clone keeps old names until you prune', wrong: ['The deletion failed', 'The branch has unmerged work'], why: 'git fetch --prune removes the names of branches that no longer exist on the server.' },
  'release-tag': { ask: 'You made a tag and ran git push. Your teammates cannot see the tag. Why?', right: 'Tags are not pushed unless you ask', wrong: ['Tags are private to each clone', 'The tag needs a pull request'], why: 'Push it by name, as in git push origin v1.2.0.' },
  revert: { ask: 'A bad commit is on the shared main. Why revert it and not reset?', right: 'Revert adds a commit, so nobody’s history breaks', wrong: ['Reset is slower', 'Revert deletes the commit everywhere'], why: 'The bad commit stays in the history, and a new one undoes it.' },
  'cherry-pick-release': { ask: 'You cherry-pick a fix onto a release branch. Is it the same commit there?', right: 'No, a copy with an ID of its own', wrong: ['Yes, both branches share it', 'No, only the message is copied'], why: 'The change is applied again on another parent, which makes a new commit.' },
  'detached-head': { ask: 'You commit in detached HEAD and switch to main. What happens to the commit?', right: 'No branch holds it, and Git will delete it some day', wrong: ['It moves to main', 'Git refuses to switch'], why: 'Make a branch before you leave, and the commit has a name again.' },
  'release-flow': { ask: 'Why do teams tag a release and not only write down the branch?', right: 'A branch moves on, a tag stays on its commit', wrong: ['Tags run the tests', 'Branches cannot be deployed'], why: 'Anyone can later check out exactly what was shipped.' },
}

export const all = (): PathLesson[] => {
  const fresh = newTerms()
  return LESSON_STORIES.map((s): PathLesson => {
    // Two commands are steps of their own; the rest of the ticket is one piece of work.
    const seen = new Set<string>()
    const asked = s.steps
      .map((x, i) => ({ ...x, i }))
      .filter((x) => isCommand(x.hint) && !seen.has(verb(x.hint)) && seen.add(verb(x.hint)))
      .slice(0, 2)
    const text = [s.title, s.ticket.body, ...s.commands, ...(s.hosting ?? []), ...(s.ideas ?? []), ...s.steps.flatMap((x) => [x.title, x.detail])].join(' ')
    const trap = TRAPS[s.id]
    const { ask, ...run } = TRIES[s.id]
    return {
      id: `git/${s.id}`,
      title: s.title,
      summary: s.ticket.body,
      module: MODULE_OF[s.id] ?? 'git-undo',
      needs: [['git']],
      page: `/learn/git/${s.id}`,
      bench: 'git',
      tasks: [
        {
          kind: 'look', id: 'ticket', phase: 'understand', name: 'Read the ticket', ask: s.ticket.title, target: 'places',
          teach: { text: [`${s.ticket.key}. ${s.ticket.body}`] },
          why: 'Your work moves from left to right here. Each command moves it one place, or brings it back.',
        },
        ...asked.map((x, i): Task => ({ kind: 'git', id: `command${i + 1}`, phase: !i && LOOKS.has(verb(x.hint)) ? 'observe' : 'build', name: x.title, ask: x.title, story: s.id, upTo: x.i + 1, weight: 1, why: x.detail })),
        { kind: 'git', id: 'story', phase: 'build', name: 'Finish the ticket', ask: 'Finish the ticket', story: s.id, weight: s.steps.length, why: 'The ticket is done, and you did every step yourself.' },
        { kind: 'gittry', id: 'try', phase: 'experiment', name: 'Try it in a copy', ask, run },
        ...askTask('trap', trap.ask, trap.right, trap.wrong, trap.why, { phase: 'verify', name: 'What went wrong?' }),
        ...(s.id === 'readme-typo' ? orderTask('areas', 'A change passes through four places. Put them in order', AREAS, { phase: 'verify', name: 'The four places' }) : []),
        ...matchTask('terms', 'Match each word with its meaning', fresh(termsIn(text, TERMS, 9)), { phase: 'verify', name: 'The words' }),
      ],
    }
  })
}
