import { py } from './kit'
import type { Def, GitDef } from './kit'

const lesson = (module: string): Pick<GitDef, 'kind' | 'module' | 'topics'> => ({ kind: 'git', module, topics: ['git'] })
const HUB = 'https://docs.github.com/en'
const DOC = 'https://git-scm.com/docs'

/** Git beyond the tickets: setting up, working in a big team, and looking after the history. */
export const GIT: Def[] = [
  {
    ...lesson('git-setup'),
    id: 'git/configure-sign-in',
    title: 'Tell Git who you are, and sign in',
    summary: 'Set your name and mail address once, and prove to GitHub who you are with an SSH key.',
    idea: [
      'Every commit carries a name and a mail address. Git takes them from its settings: --global is for all your repositories, and without it a setting counts for one repository only.',
      'Name and mail prove nothing. To push, GitHub must know that it is you. That is done with an SSH key, or over HTTPS with a token. Your GitHub password does not work in the terminal.',
    ],
    tries: [
      { ask: 'Set the name and address for your commits', lines: [
        ['git config --global user.name "Asha"', 'Git says nothing when a setting is saved. Your next commits carry this name.', []],
        ['git config --global user.email "asha@shop.test"', 'GitHub links commits to your account by this address.', []],
        ['git config --global --list', 'These two settings now count in every repository on this computer.', ['user.name=Asha', 'user.email=asha@shop.test']],
      ] },
      { ask: 'Make a key, give GitHub the public half, and test it', lines: [
        ['ssh-keygen -t ed25519 -C "asha@shop.test"', 'Two files were made. The one ending in .pub is for others, the other one never leaves this computer.', ['Generating public/private ed25519 key pair.', 'Your identification has been saved in /home/asha/.ssh/id_ed25519', 'Your public key has been saved in /home/asha/.ssh/id_ed25519.pub']],
        ['!do Paste the .pub file into GitHub: Settings, SSH and GPG keys', 'GitHub knows your public key now.', []],
        ['ssh -T git@github.com', 'GitHub asked your computer to prove that it has the private half, and it could.', ["Hi asha! You've successfully authenticated, but GitHub does not provide shell access."]],
      ] },
      { ask: 'This one repository needs your work address', lines: [
        ['git config user.email "asha@work.test"', 'Without --global it is written into .git/config of this repository.', []],
        ['git config user.email', 'The setting of the repository wins over the global one.', ['asha@work.test']],
      ] },
    ],
    qs: [
      ['Which file do you give to GitHub?', 'id_ed25519.pub', 'id_ed25519', 'Both', 'The file without .pub is the private key. Whoever has it can push as you.'],
      ['“Permission denied (publickey)”. What is the most likely reason?', 'GitHub does not have the public key this computer uses', 'The repository is too big', 'Your name is spelled wrong', 'Check with ssh -T git@github.com, and compare the keys in your settings.'],
      ['Your commits show a grey picture on GitHub, not yours. Why?', 'The address in the commits is not in your GitHub account', 'You have no SSH key', 'You used HTTPS', 'Commits are matched to accounts by mail address, not by the key.'],
    ],
    terms: [['git config', 'Reads and writes Git’s settings.'], ['Public key', 'The half you give away. It can check, not sign.'], ['Private key', 'The half that proves it is you. It never leaves your computer.'], ['Token', 'A long secret that stands for you over HTTPS, with limits and an end date.']],
    real: { note: 'The way over HTTPS. GitHub’s own command-line tool signs in through the browser and lets Git use that.', shell: true, lines: ['$ gh auth login', '$ gh auth setup-git'] },
    deep: {
      plain: 'Before you share work, two things have to be settled. Your commits need a name, so that others know whom to ask. And the server needs proof that it is really you who sends them. These are two different things in Git.',
      like: ['Sending a parcel', [['The sender’s name you write on it', 'user.name and user.email'], ['Showing your passport at the counter', 'The SSH key']], 'Anyone can write any name on a parcel, and in a commit too. That is why signed commits exist.'],
      example: ['The first morning at a new job', [
        ['Name', 'You set name and work address.', [['user.email', 'asha@work.test']]],
        ['Key', 'ssh-keygen makes a pair, protected by a passphrase.'],
        ['Upload', 'The public half goes into your GitHub settings.', [['Added', 'SHA256:…']]],
        ['Clone', 'git clone git@github.com:acme/shop.git works without a password.'],
      ]],
      myths: [['user.email is a sign-in', 'It is only text in a commit. Nobody checks it.'], ['One key for all your computers is practical', 'If one is lost you must replace it everywhere. Make one key for each computer.']],
      remember: 'Config says who wrote it. The key proves who sends it.',
      inside: [
        ['Three levels', 'Git reads the settings of the system, then of the user in ~/.gitconfig, then of the repository in .git/config. The last one wins.'],
        ['A challenge', 'The server sends data that only the private key can sign. It checks the signature with the public key. The private key is never sent.'],
        ['The agent', 'ssh-agent keeps the opened key in memory, so you type the passphrase once and not with every push.'],
        ['HTTPS', 'Git asks a credential helper for a token and sends it with each request, inside the encrypted connection.'],
      ],
      fails: [['Password authentication is not supported', 'You typed your GitHub password at an HTTPS prompt', 'Use gh auth login, a token, or an SSH address.']],
      traps: [['A classic token with every right is the simplest', 'It opens all your repositories. A fine-grained token opens only those you choose, and ends on a date.']],
      senior: [['How does a build server sign in?', 'Not with the key of a person. It gets a deploy key for one repository, or a short-lived token from a GitHub App or from the workflow itself.']],
      security: ['Give your private key a passphrase. A stolen laptop is then not a stolen account.'],
      links: [['GitHub: connect with SSH', `${HUB}/authentication/connecting-to-github-with-ssh`], ['git config', `${DOC}/git-config`], ['GitHub: personal access tokens', `${HUB}/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens`]],
    },
  },
  {
    ...lesson('git-setup'),
    id: 'git/start-repository',
    title: 'Start, clone and connect a repository',
    summary: 'Turn a folder into a repository, copy one that exists, and connect both ends.',
    idea: [
      'git init makes a repository out of a folder: a hidden folder .git appears, and nothing else changes. git clone copies a whole repository from a server, with all of its history, and connects it.',
      'A remote is a short name for an address. The first one is called origin by habit. Your work reaches it only when you push.',
    ],
    tries: [
      { ask: 'See how a clone is connected', lines: [
        ['git remote -v', 'origin is the name, and the address stands behind it, once for fetch and once for push.', ['origin\tgit@github.com:acme/shop.git (fetch)', 'origin\tgit@github.com:acme/shop.git (push)']],
        ['git log --oneline', 'The clone has the complete history, so this works without a network.'],
      ] },
      { ask: 'Make a new repository beside this one, and connect it', lines: [
        ['git init -b main ../till', 'The folder till now has a .git inside. -b main names the first branch.', ['Initialized empty Git repository in /home/asha/till/.git/']],
        ['git -C ../till status', 'There is no commit yet. -C runs the command in that folder.', ['On branch main', '', 'No commits yet', '', 'nothing to commit (create/copy files and use "git add" to track)']],
        ['git -C ../till remote add origin git@github.com:acme/till.git', 'Now it knows where to send its work. Nothing was sent yet.', []],
      ] },
      { ask: 'Clone another repository beside this one', lines: [
        ['git clone git@github.com:acme/tools.git ../tools', 'One command made the folder, fetched the history, connected origin and checked out main.', ["Cloning into '../tools'...", 'Receiving objects: 100% (42/42), 8.10 KiB | 8.10 MiB/s, done.']],
      ] },
    ],
    qs: [
      ['Your first push says the branch has no upstream. What do you type?', 'git push -u origin main', 'git clone', 'git init', '-u remembers the pair. After that git push is enough.'],
      ['What happens to your files when you delete the folder .git?', 'They stay, and the whole history is gone', 'They are deleted too', 'Nothing at all', 'Everything Git knows is in that folder.'],
      ['The repository has ten years of history and you only want to build it. What saves time?', 'git clone --depth 1', 'git init', 'git fetch --all', 'A shallow clone brings only the latest commit. It is meant for build servers.'],
    ],
    terms: [['Repository', 'A project with its whole history.'], ['Clone', 'A complete copy that knows where it came from.'], ['Remote', 'A short name for the address of another copy.'], ['Upstream', 'The branch on the server that a branch of yours belongs to.']],
    deep: {
      plain: 'A repository is a folder that remembers every version of its files. You get one in two ways: you start with an empty one, or you copy one that others work in. In both cases your computer has the full history, and the server is only another copy.',
      like: ['A family recipe book', [['Starting an empty book', 'git init'], ['Copying Grandma’s book, notes and all', 'git clone'], ['Her address on the first page', 'origin']], 'Copies of a book grow apart for good. Repositories can exchange what is new.'],
      example: ['The till goes online', [
        ['Start', 'git init in the folder of the till.', [['Commits', '0']]],
        ['First commit', 'add and commit save the first version.', [['Commits', '1']]],
        ['Connect', 'You make an empty repository on GitHub and add its address as origin.'],
        ['Push', 'git push -u origin main sends it. Others can clone it now.', [['origin/main', '1 commit']]],
      ]],
      myths: [['The server has the real repository', 'All copies are complete. The server is the one you agree on.'], ['git clone is a download', 'A download has files. A clone has the history and the connection too.']],
      remember: 'init for something new, clone for something that exists, and push to share.',
      first: ['git/configure-sign-in'],
      inside: [
        ['The folder .git', 'It holds objects (all contents and commits), refs (branches and tags), HEAD (where you are) and config.'],
        ['What clone does', 'It runs init, adds origin, fetches all objects in one packed file, and checks out the default branch.'],
        ['Remote names', 'origin/main in your clone is a note of where main was when you last fetched. It moves only on fetch, pull or push.'],
      ],
      fails: [['git init in the wrong folder, such as your home folder', 'Now every file you own belongs to one repository', 'Delete the .git folder there, after you have checked with git log that it holds nothing you need.']],
      traps: [['New branches are always called main', 'Git still uses master when nothing is set, and will change to main in Git 3.0. Set init.defaultBranch to main.']],
      senior: [['The project has moved to another server. What do you do?', 'git remote set-url origin <new address>, then git fetch. History and branches stay, because only an address has changed.']],
      links: [['git init', `${DOC}/git-init`], ['git clone', `${DOC}/git-clone`], ['Pro Git: working with remotes', 'https://git-scm.com/book/en/v2/Git-Basics-Working-with-Remotes'], ['What Git 3.0 will change', `${DOC}/BreakingChanges`]],
    },
  },
  {
    ...lesson('git-setup'),
    id: 'git/ignore-files',
    title: 'Keep files out: .gitignore and line endings',
    summary: 'Say which files Git must never pick up, and stop Windows and Mac from fighting over line endings.',
    idea: [
      '.gitignore lists patterns: a name, *.log, or a folder with a slash at the end. It works only for files Git does not track yet. A file that was committed once stays tracked until you remove it from the index.',
      'Windows ends a line with two characters (CRLF), Mac and Linux with one (LF). .gitattributes with * text=auto lets Git keep LF in the repository, so a file does not look completely changed.',
    ],
    tries: [
      { ask: 'See what Git thinks of a file with a password in it', quiet: ['git switch -c chore/ignore', '!new .env KEY=1'], lines: [
        ['git status', '.env is untracked. One git add . would take it along.'],
      ] },
      { ask: 'Ignore .env, and commit the rule', quiet: ['git switch -c chore/ignore', '!new .env KEY=1', '!new .gitignore .env'], lines: [
        ['git check-ignore -v .env', 'The answer names the file, the line and the pattern that made Git ignore it.', ['.gitignore:1:.env\t.env']],
        ['git add .gitignore', 'The rule itself is committed, so it counts for everyone.'],
        ['git commit -m "Ignore local settings"', 'From now on nobody commits .env by accident.'],
      ] },
      { ask: 'notes.txt was committed before anyone thought of ignoring it', quiet: ['git switch -c chore/notes', '!new notes.txt ideas', 'git add notes.txt', 'git commit -m "Add notes"', '!new .gitignore notes.txt', 'git add .gitignore'], lines: [
        ['git rm --cached notes.txt', 'It is taken out of the index and stays on your disk.'],
        ['git commit -m "Stop tracking notes"', 'Git no longer follows it. Older commits still contain it.'],
      ] },
    ],
    real: { note: 'A start for a Python project, and the file for line endings.', lines: py`
# .gitignore
.venv/
__pycache__/
.env
dist/
*.log

# .gitattributes
* text=auto
*.sh text eol=lf
*.png binary
` },
    qs: [
      ['Why does *.sh have a rule of its own?', 'A shell script with CRLF does not run on Linux', 'Scripts are secret', 'Scripts are too big', 'The extra character becomes part of the first line, and the program is not found.'],
      ['uv.lock changes often. Does it belong in .gitignore?', 'No, it is committed', 'Yes', 'Only on Windows', 'Ignore what can be built again. The lock is the plan it is built from.'],
      ['You want to ignore your editor’s folder in all your projects. Where?', 'In a global ignore file of your own', 'In each .gitignore', 'In README.md', 'git config --global core.excludesFile points to it. The team’s file is for things of the project.'],
    ],
    terms: [['.gitignore', 'Patterns for files that Git leaves alone.'], ['Tracked', 'Git follows the file, because it was added once.'], ['.gitattributes', 'Rules for how Git treats kinds of files.'], ['LF and CRLF', 'The two ways to end a line.']],
    deep: {
      plain: 'Not every file in a project folder belongs in its history. Passwords, files that a tool makes, and notes of your own stay out. A small text file tells Git which ones, and the whole team shares it.',
      like: ['A note for the movers', [['“Leave the cellar as it is”', 'A pattern in .gitignore'], ['A box already on the truck', 'A file that is tracked']], 'Movers read the note again if you ask. Git does not look at the note for files it already has.'],
      example: ['A folder after one day of work', [
        ['Inside', '3 files of yours, a .venv with 4 000 files, and .env.', [['Files', '4 004']]],
        ['Without rules', 'git add . takes all of them, with your password.'],
        ['With rules', 'Two lines leave out .venv/ and .env.', [['Files', '3']]],
        ['A template', 'You commit .env.example with names and no values, so others know what they need.'],
      ]],
      myths: [['.gitignore protects my secret', 'Only from being added. If it was committed before, it is in the history and has to be changed.'], ['Ignored files are deleted', 'Git does not touch them. Only git clean -x would remove them.']],
      remember: 'Write the rules before the first commit, and commit them.',
      first: ['git/start-repository'],
      inside: [
        ['Which rules count', 'Git reads .gitignore in the folder of the file and in all folders above it. The last pattern that fits wins.'],
        ['Exceptions', 'A pattern with ! brings a file back, but not when its whole folder is ignored.'],
        ['Line endings', 'On git add, Git turns CRLF into LF for text files. On checkout it can turn them back.'],
      ],
      fails: [['Every line of a file is shown as changed', 'An editor saved it with the other line ending', 'Add .gitattributes, run git add --renormalize ., and commit that alone.']],
      traps: [['git update-index --assume-unchanged ignores my local change', 'It is a hint for speed, and Git may drop it. Keep local settings in a file that is ignored.']],
      senior: [['Which files that are built do you still commit?', 'Those that others cannot build, or that must be reviewed: lock files, and sometimes generated API clients. Then a check in CI proves that they match their source.']],
      links: [['gitignore', `${DOC}/gitignore`], ['gitattributes', `${DOC}/gitattributes`], ['Templates for .gitignore', 'https://github.com/github/gitignore']],
    },
  },
  {
    ...lesson('git-first-commit'),
    id: 'git/add-patch',
    title: 'Commit only a part of a file',
    summary: 'You changed two things in one file. Put them into two commits with git add -p.',
    idea: [
      'git add -p shows your changes piece by piece and asks for each: y takes it, n leaves it, s splits it into smaller ones, and q stops. A piece is called a hunk.',
      'Small commits with one subject can be understood, undone and copied to another branch one by one.',
    ],
    tries: [
      { ask: 'Look at two changes in one file', quiet: ['git switch -c docs/wording', '!swap README.md API. shop.', '!edit README.md Open every day.'], lines: [
        ['git diff', 'One line is a correction, the other is new text. They have nothing to do with each other.'],
      ] },
      { ask: 'Take the correction, and leave the new line', quiet: ['git switch -c docs/wording', '!swap README.md API. shop.', '!edit README.md Open every day.'], lines: [
        ['git add -p', 'Git shows both changes as one hunk, because they stand close together.', ['@@ -1,3 +1,4 @@', ' # Shop', '-A small online shop API.', '+A small online shop shop.', ' Run it with: python app.py', '+Open every day.', '(1/1) Stage this hunk [y,n,q,a,d,s,e,p,P,?]?']],
        ['s', 's cut it in two. Now you are asked about the first part.', ['Split into 2 hunks.', '(1/2) Stage this hunk [y,n,q,a,d,k,K,j,J,g,/,e,p,P,?]?']],
        ['y', 'The correction is staged.', ['(2/2) Stage this hunk [y,n,q,a,d,K,J,g,/,e,p,P,?]?']],
        ['n', 'The new line stays in your file only.', [], ['!swap README.md \nOpen_every_day.', 'git add README.md']],
      ] },
      { ask: 'The wrong file was staged. Take it back out', quiet: ['git switch -c docs/wording', '!edit README.md Open every day.', '!edit app.py # todo', 'git add -A'], lines: [
        ['git restore --staged app.py', 'app.py left the staging area, and your edit is still in the file.'],
        ['git commit -m "Add opening days"', 'Only README.md went into the commit.'],
      ] },
    ],
    qs: [
      ['How do you check what will be in the next commit?', 'git diff --staged', 'git diff', 'git log', 'Without --staged you see what is not staged.'],
      ['git add -p does not show your new file. Why?', 'Git does not track it yet', 'It is too short', 'It is ignored for ever', 'git add -N name announces it, and then -p shows its lines.'],
      ['What is the risk of committing half of a file?', 'Nobody has tested exactly this half', 'Git may lose the rest', 'The commit has no message', 'git stash --keep-index puts the rest away, so you can run the tests on what is staged.'],
    ],
    terms: [['Hunk', 'A group of changed lines that stand together.'], ['Stage', 'Choose what goes into the next commit.'], ['git restore -p', 'Throws changes away piece by piece.']],
    deep: {
      plain: 'While you work on one thing you often repair another on the way. If both land in one commit, nobody can undo one without the other. git add -p lets you choose the lines that belong together.',
      like: ['Packing two parcels from one table', [['The things on the table', 'All your changes'], ['Taking each in your hand and asking “this one?”', 'git add -p'], ['The closed parcel', 'A commit']], 'Things on a table are separate. Lines of code can depend on each other, so test what you packed.'],
      example: ['A bug on the way', [
        ['The task', 'You add a search, and see that a price is rounded wrongly. You repair both.'],
        ['First commit', 'With -p you stage only the rounding.', [['Commit 1', 'Round prices to two digits']]],
        ['Second commit', 'The rest is the search.', [['Commit 2', 'Add search']]],
        ['Later', 'The rounding is needed in the old release. It can be copied alone.'],
      ]],
      myths: [['One commit per day is tidy', 'One commit per idea is. The clock does not matter.'], ['-p is only for experts', 'You need four letters: y, n, s and q.']],
      remember: 'One idea, one commit. Read what you stage.',
      first: ['git/readme-typo'],
      inside: [
        ['The difference', 'Git compares your file with the index and groups nearby lines into hunks.'],
        ['Your answer', 'A hunk you take is applied to the copy of the file in the index. Your file on disk is not changed.'],
        ['The commit', 'It takes the index as it is. That is why a commit can hold a version of the file that was never on your disk.'],
      ],
      fails: [['s says it cannot split', 'The changed lines touch each other', 'Use e to edit the hunk by hand, or commit them together.']],
      traps: [['git commit -am respects what I staged', '-a stages every changed file first, so your choice is gone.']],
      senior: [['When do you clean up commits?', 'Before review. While you work, commit as you like. Before you ask others to read, put them in an order that tells the story, with interactive rebase.']],
      links: [['git add: interactive mode', `${DOC}/git-add#_interactive_mode`], ['Pro Git: interactive staging', 'https://git-scm.com/book/en/v2/Git-Tools-Interactive-Staging']],
    },
  },
  {
    ...lesson('git-main-moved'),
    id: 'git/interactive-rebase',
    title: 'Tidy up your commits before review',
    summary: 'Join, reorder and rename the commits of your own branch with git rebase -i.',
    idea: [
      'git rebase -i opens a list of your commits in the editor, oldest first. You change the word before each one: pick keeps it, reword changes the message, fixup joins it to the one above and drops its message, drop leaves it out.',
      'All commits from the first change on are made new, with new ids. So do it only with commits that nobody else has built on.',
    ],
    tries: [
      { ask: 'Look at a branch as it often is', quiet: ['git switch -c feat/search', '!edit app.py print("search")', 'git commit -am "Add search"', '!edit app.py # typo', 'git commit -am "typo"', '!edit app.py # again', 'git commit -am "again"'], lines: [
        ['git log --oneline', 'Three commits on top of main, and only one has a message that says something.'],
      ] },
      { ask: 'Join the last two to the first', quiet: ['git switch -c feat/search', '!edit app.py print("search")', 'git commit -am "Add search"', '!edit app.py # typo', 'git commit -am "typo"', '!edit app.py # again', 'git commit -am "again"'], lines: [
        ['git rebase -i HEAD~3', 'The editor opens with this list, oldest at the top.', ['pick {HEAD~2} # Add search', 'pick {HEAD~1} # typo', 'pick {HEAD} # again']],
        ['!do Change the second and third “pick” to “fixup”, save and close', 'Git replayed the commits and joined them.', ['Successfully rebased and updated refs/heads/feat/search.'], ['git reset --soft HEAD~3', 'git commit -m "Add search"']],
        ['git log --oneline', 'One commit is left, with a new id. The content is the same as before.'],
      ] },
      { ask: 'Mark a repair while you work, and let Git sort it in', quiet: ['git switch -c feat/search', '!edit app.py print("search")', 'git commit -am "Add search"', '!edit README.md Search added.', 'git commit -am "Describe search"', '!edit app.py # limit 20', 'git add app.py'], lines: [
        ['git commit --fixup HEAD~1', 'The message says which commit it belongs to.', ['[feat/search] fixup! Add search', ' 1 file changed, 1 insertion(+)'], ['git commit -m "fixup! Add search"']],
        ['git rebase -i --autosquash main', 'The list was already in the right order with fixup in it. You only had to save.', ['Successfully rebased and updated refs/heads/feat/search.'], ['git reset --soft HEAD~3', 'git commit -m "Add search and describe it"']],
      ] },
    ],
    qs: [
      ['You had pushed the branch before the rebase. How do you push now?', 'git push --force-with-lease', 'git push --force to main', 'git pull first', 'The commits are new, so the old ones must be replaced. --force-with-lease stops if someone else pushed.'],
      ['In the middle of a rebase everything looks wrong. What brings you back?', 'git rebase --abort', 'Delete the folder', 'git push', 'And after it has ended, git reflog still knows where the branch was before.'],
      ['Your team squashes every pull request when it merges. Do you still need this?', 'Less, but it helps reviewers read step by step', 'It is forbidden then', 'Yes, or the merge fails', 'With squash merging main gets one commit in any case.'],
    ],
    terms: [['Interactive rebase', 'Replaying commits while you decide about each.'], ['fixup', 'Joins a commit to the one before and drops its message.'], ['squash', 'Joins like fixup, and lets you edit both messages.'], ['reword', 'Keeps the commit and changes its message.']],
    deep: {
      plain: 'While you work, your commits are notes to yourself: “try again”, “typo”. A reviewer needs a story: first this, then that. Interactive rebase lets you rewrite your notes into that story before anybody reads them.',
      like: ['Editing a letter before you send it', [['The draft', 'Your commits'], ['Crossing out and joining', 'fixup and squash'], ['The post box', 'Merging']], 'A letter you sent is gone. A pushed branch can still be replaced, as long as you are the only one who uses it.'],
      example: ['Seven commits become two', [
        ['Before', 'Add search, typo, typo 2, tests, fix tests, readme, fix readme.', [['Commits', '7']]],
        ['The list', 'You mark five of them as fixup.'],
        ['After', '“Add search with tests” and “Describe search”.', [['Commits', '2']]],
        ['The review', 'It takes ten minutes, because each step makes sense.'],
      ]],
      myths: [['Rebase changes history, so it is bad', 'It is bad for history that others share. Your own branch is yours.'], ['The list is newest first, as in the log', 'It is oldest first, in the order in which the commits are replayed.']],
      remember: 'Tidy your own branch, never a shared one.',
      first: ['git/main-moved', 'git/squash-local'],
      inside: [
        ['The to-do list', 'Git writes it into a file in .git/rebase-merge and works through it line by line.'],
        ['Replay', 'It goes to the starting commit and applies one change after the other, making a new commit each time.'],
        ['Stop', 'With edit, or at a conflict, it stops and waits. git rebase --continue goes on.'],
        ['Move the branch', 'Only at the end the branch name jumps to the new commits. Until then --abort costs nothing.'],
      ],
      fails: [['The same conflict comes again for each commit', 'Several commits touch the same lines', 'Join those commits first, then rebase on main. git rerere can also remember your answer.']],
      traps: [['A commit in the middle that does not run is fine, the end works', 'git bisect lands on it one day. git rebase -i --exec "pytest" main tests each one.']],
      senior: [['Squash, rebase or merge commit when a pull request goes in?', 'Squash gives one commit for each change and forgives messy branches. Rebase keeps each step. A merge commit shows that a group of commits came together. Choose one for the team, and set it on GitHub.']],
      links: [['git rebase: interactive mode', `${DOC}/git-rebase#_interactive_mode`], ['Pro Git: rewriting history', 'https://git-scm.com/book/en/v2/Git-Tools-Rewriting-History']],
    },
  },
  {
    ...lesson('git-undo'),
    id: 'git/bisect',
    title: 'Find the commit that broke it',
    summary: 'It worked last week and does not work today. Let git bisect find the guilty commit in a few steps.',
    idea: [
      'You name one commit that is good and one that is bad. Git checks out the one in the middle, you test it and answer good or bad, and half of the commits are ruled out each time.',
      'A thousand commits need about ten tests. If a command can test it, git bisect run does all of it alone.',
    ],
    tries: [
      { ask: 'Look at the week’s commits. The first is good, the last is bad', quiet: ['git switch -c week', ...[1, 2, 3, 4, 5, 6, 7].flatMap((n) => [`!edit app.py # change ${n}`, `git commit -am "Change ${n}"`])], lines: [
        ['git log --oneline', 'Seven commits came after “Add checkout”, which worked. One of them broke the total.'],
      ] },
      { ask: 'Let Git choose what to test, and answer', quiet: ['git switch -c week', ...[1, 2, 3, 4, 5, 6, 7].flatMap((n) => [`!edit app.py # change ${n}`, `git commit -am "Change ${n}"`])], lines: [
        ['git bisect start', 'Git waits for both ends.', ['status: waiting for both good and bad commits']],
        ['git bisect bad', 'The commit you are on is bad.', ['status: waiting for good commit(s), bad commit known']],
        ['git bisect good HEAD~7', 'Git took you to the middle, Change 3. You test it, and it works.', ['Bisecting: 3 revisions left to test after this (roughly 2 steps)', '[{week~4}] Change 3'], ['git switch --detach week~4']],
        ['git bisect good', 'Changes 1 to 3 are ruled out. Change 5 is next, and there the total is wrong.', ['Bisecting: 1 revision left to test after this (roughly 1 step)', '[{week~2}] Change 5'], ['git switch --detach week~2']],
        ['git bisect bad', 'Only Change 4 is left. It is wrong there too.', ['Bisecting: 0 revisions left to test after this (roughly 0 steps)', '[{week~3}] Change 4'], ['git switch --detach week~3']],
        ['git bisect bad', 'Three tests for seven commits. Now you read one small change and not a week of work.', ['{week~3} is the first bad commit']],
      ] },
      { ask: 'You are done. Go back to where you were', quiet: ['git switch -c week', '!edit app.py # change 1', 'git commit -am "Change 1"', 'git switch --detach HEAD~1'], lines: [
        ['git bisect reset', 'You are on your branch again, and Git has forgotten the search.', ['Previous HEAD position was {HEAD} Add checkout', "Switched to branch 'week'"], ['git switch week']],
      ] },
    ],
    real: { note: 'With a test that ends with 0 when all is well, Git does it alone. 125 means: this one cannot be tested, skip it.', shell: true, lines: ['$ git bisect start HEAD v1.4.0', '$ git bisect run pytest tests/test_total.py'] },
    qs: [
      ['Your test file did not exist in the older commits. What do you do?', 'Keep the test outside the repository and run it from there', 'Give up', 'Mark them all bad', 'bisect changes the files in the folder. A script outside of it stays.'],
      ['How many tests do 500 commits need?', 'About 9', 'About 250', '500', 'Each test halves the rest: 500, 250, 125 and so on.'],
      ['One commit does not even start. What do you answer?', 'git bisect skip', 'git bisect good', 'git bisect bad', 'It says nothing about your bug, so Git tries a neighbour.'],
    ],
    terms: [['Bisect', 'Find something by cutting the rest in half each time.'], ['Good and bad', 'The commit works, or it does not.'], ['Regression', 'Something that worked before and is broken now.'], ['Exit code', '0 means good to git bisect run, 1 to 124 mean bad.']],
    deep: {
      plain: 'When something breaks and nobody knows since when, reading all changes takes days. Git can find the commit by halving: test the middle, throw away the half that cannot be guilty, and repeat.',
      like: ['Guessing a number between 1 and 100', [['“Higher”', 'good'], ['“Lower”', 'bad'], ['The number', 'The first bad commit']], 'In the game the answer is always right. If your test is unsteady, bisect leads you to the wrong commit.'],
      example: ['The total is one cent off', [
        ['Known', 'Release 1.4.0 was right, today is wrong.', [['Commits between', '340']]],
        ['Write a test', 'A script that adds up three prices and compares.'],
        ['Run', 'git bisect run needs under two minutes.', [['Tests', '9']]],
        ['Found', '“Round each line before adding”. The message even says why it was done.'],
      ]],
      myths: [['bisect is a last resort', 'With a test script it is often faster than reading code.'], ['It changes my history', 'It only checks out commits. git bisect reset puts you back.']],
      remember: 'One good, one bad, a clear test, and let Git halve.',
      first: ['git/explore-history', 'git/detached-head'],
      inside: [
        ['Choose', 'Git picks the commit that splits the remaining ones most evenly, also when branches were merged in between.'],
        ['Mark', 'Your answers are kept as refs in refs/bisect, so you can stop for lunch.'],
        ['Run', 'bisect run calls your command each time and reads its exit code.'],
      ],
      fails: [['The found commit cannot be the reason', 'One answer was wrong, or the bug comes and goes', 'git bisect log > file, delete the wrong line, and git bisect replay file.']],
      traps: [['It only finds bugs', 'It finds any change: since when is it slower, since when does the file exist. git bisect start --term-old fast --term-new slow gives the ends other names.']],
      senior: [['What makes a history good for bisect?', 'Small commits that each run. A huge commit is found just as fast, and then you still have to search in it.']],
      links: [['git bisect', `${DOC}/git-bisect`], ['Pro Git: debugging with Git', 'https://git-scm.com/book/en/v2/Git-Tools-Debugging-with-Git']],
    },
  },
  {
    ...lesson('git-undo'),
    id: 'git/leaked-secret',
    title: 'A password is in the repository',
    summary: 'A key was committed and pushed. Make it useless first, then decide whether to clean the history.',
    idea: [
      'Once pushed, a secret counts as known: others have fetched it, and programs search public repositories for keys within minutes. So the first step is always to revoke it and make a new one.',
      'Deleting the line in a new commit does not help, because the old commit still has it. Rewriting the history with git filter-repo removes it, and forces everyone to clone again. When the key is dead, that is often not needed.',
    ],
    tries: [
      { ask: 'See why deleting the line is not enough', quiet: ['git switch -c feat/pay', '!new pay.txt KEY=live-4711', 'git add pay.txt', 'git commit -m "Add payment"', '!new pay.txt KEY=from-the-environment', 'git commit -am "Remove key"'], lines: [
        ['git log --oneline', 'The commit “Remove key” looks good.'],
        ['git show HEAD~1', 'And here the key still is, for everyone who has the repository.'],
      ] },
      { ask: 'Do it in the right order', quiet: ['git switch -c feat/pay', '!new pay.txt KEY=live-4711', 'git add pay.txt', 'git commit -m "Add payment"'], lines: [
        ['!do Revoke the key at the provider and make a new one', 'The old key opens nothing any more. This is the step that matters.', []],
        ['!do Look in the provider’s log for calls with the old key', 'You know now whether somebody used it.', []],
        ['git reset --soft HEAD~1', 'It was not merged yet, so the commit can go. The change is still staged.'],
        ['git rm --cached pay.txt', 'The file with the key leaves the index. It comes back through a secret store, not through Git.'],
      ] },
      { ask: 'The commit is on main, and others have it. Undo it openly', quiet: ['!teamswap README.md shop shop', '!team pay.txt KEY=live-4711', 'git pull'], lines: [
        ['git switch -c fix/remove-key', 'The key was revoked before this. Now you clean up as with any change.'],
        ['git revert --no-edit HEAD', 'main gets a commit that takes the file away. The history still shows a key that no longer works.'],
      ] },
    ],
    real: { note: 'If the history really must be cleaned, for example because of personal data, GitHub’s guide uses git filter-repo 2.47 or newer. Work in a fresh clone, and tell everyone to clone again.', shell: true, lines: ['$ git clone git@github.com:acme/shop.git clean && cd clean', '$ git filter-repo --sensitive-data-removal --invert-paths --path pay.txt', '$ git push --force --mirror origin'] },
    qs: [
      ['A key was public for two minutes. What do you do first?', 'Revoke it', 'Rewrite the history', 'Make the repository private', 'Two minutes are enough for a program that searches. Nothing else makes the key safe.'],
      ['The history on GitHub was rewritten. Where can the secret still be?', 'In clones, forks and pull requests', 'Nowhere', 'Only in your editor', 'Commits stay reachable by their id for a while. GitHub Support can remove cached views.'],
      ['What stops the next key before it arrives?', 'Push protection on GitHub', 'A longer README', 'A tag', 'It checks a push for known kinds of keys and refuses it. A pre-commit hook can warn even earlier.'],
    ],
    terms: [['Revoke', 'Make a key invalid at the place that issued it.'], ['Secret scanning', 'GitHub looks for known kinds of keys in a repository.'], ['Push protection', 'Refuses a push that contains a key.'], ['git filter-repo', 'A tool that rewrites the whole history without a file.']],
    deep: {
      plain: 'Sooner or later someone commits a password. Git never forgets, and that is usually its strength. So you treat the secret like a lost house key: you change the lock. Looking for the key comes second.',
      like: ['A house key lost in the street', [['Changing the lock', 'Revoking the key'], ['Searching the street', 'Cleaning the history'], ['A lock that needs a new code every hour', 'Short-lived credentials']], 'A finder does not know your house. A leaked cloud key often says itself where it fits.'],
      example: ['Friday, 16:40', [
        ['The mistake', 'A cloud key is pushed to a public repository.'],
        ['The alarm', 'Secret scanning sends a mail.', [['16:41', 'Alert']]],
        ['The lock', 'You disable the key in the console and make a new one.', [['16:45', 'Key disabled']]],
        ['The look back', 'The access log shows one call from another country. That is now an incident.', [['17:00', 'Incident opened']]],
      ]],
      myths: [['The repository is private, so it is fine', 'Everyone with access, every laptop and every build has the key.'], ['Force-pushing removes it', 'The old commit is still on the server under its id, and in all clones.']],
      remember: 'Revoke, look at the logs, then tidy up.',
      first: ['git/revert', 'git/ignore-files'],
      inside: [
        ['Commits are complete', 'Each commit points at the whole content of the project, and at its parent. Nothing in it can change without a new id.'],
        ['Rewriting', 'filter-repo makes every commit again from the first one that had the file. All ids after it are new.'],
        ['What stays', 'Pull requests on GitHub keep their own references to old commits, and forks are separate copies.'],
      ],
      fails: [['The secret is back a week later', 'Someone pushed from an old clone', 'After a rewrite everyone has to clone again. A pull from an old clone brings the old commits back.']],
      traps: [['base64 hides it', 'It is only another way to write it. Anyone can turn it back.']],
      senior: [['How do you get rid of keys altogether?', 'Let the platform prove who is calling: workload identity in the cloud, and OpenID Connect from GitHub Actions. Then there are no long-lived keys that could leak.']],
      security: ['Write down who must be told. If personal data was open, legal deadlines may start, such as 72 hours under the GDPR.'],
      links: [['GitHub: removing sensitive data', `${HUB}/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository`], ['GitHub: push protection', `${HUB}/code-security/secret-scanning/introduction/about-push-protection`]],
    },
  },
  {
    ...lesson('git-release'),
    id: 'git/branching-strategies',
    title: 'How teams use branches',
    summary: 'Compare short branches on one main with long-lived release branches, and choose what fits.',
    idea: [
      'Trunk-based: everyone merges small changes into main at least daily, and main can always be released. GitHub flow is the simple form: a branch, a pull request, a merge, a release.',
      'Git flow has long-lived branches such as develop and release. It fits software that is installed at customers in several versions. For a web service it mostly makes merges bigger.',
    ],
    tries: [
      { ask: 'Trunk-based: one small change from start to merge', lines: [
        ['git switch -c feat/opening-hours', 'A branch that lives for hours, not for weeks.'],
        ['!edit README.md Open every day.', 'One small change.'],
        ['git commit -am "Add opening hours"', 'Saved.'],
        ['git push -u origin feat/opening-hours', 'Shared, so that checks and review can start.'],
        ['!pr Add opening hours', 'The pull request is open.'],
        ['!merge', 'It is on main the same day. Nobody had to wait for it.'],
      ] },
      { ask: 'Version 1 is still at customers. Make a release branch for it', quiet: ['git tag v1.0.0', '!team app.py # version 2', 'git pull'], lines: [
        ['git switch -c release/1.x v1.0.0', 'The branch starts at the version customers have, not at today’s main.'],
        ['git push -u origin release/1.x', 'Repairs for version 1 go here, while main works on version 2.'],
      ] },
      { ask: 'A branch lived too long. See how far apart it is', quiet: ['git switch -c feat/new-till', '!edit app.py print("till")', 'git commit -am "Start new till"', '!team README.md One.', '!team README.md Two.', '!team README.md Three.', 'git fetch'], lines: [
        ['git log --oneline HEAD..origin/main', 'These commits are on main and not in your branch. Each day makes the merge harder.'],
        ['git rebase origin/main', 'Bring your branch up to date often, and merge it soon.'],
      ] },
    ],
    qs: [
      ['A web shop is released ten times a day. Which way fits?', 'Short branches on main', 'Git flow with a develop branch', 'One branch per customer', 'There is only one version in use, so there is nothing a second long-lived branch could hold.'],
      ['A big feature takes six weeks. How does it fit into trunk-based work?', 'In small steps behind a feature flag', 'On a branch for six weeks', 'It does not fit', 'The code is on main and switched off. Merges stay small.'],
      ['A bug is in version 1 and on main. Where do you repair it first?', 'On main, then cherry-pick it to the release branch', 'Only on the release branch', 'On both by hand', 'If you start on the release branch, the repair is easily forgotten on main and the bug is back in version 2.'],
    ],
    terms: [['Trunk-based', 'Everybody merges small changes into one branch, often.'], ['GitHub flow', 'Branch, pull request, merge, release.'], ['Git flow', 'Long-lived develop and release branches beside main.'], ['Release branch', 'Holds one version that still gets repairs.']],
    deep: {
      plain: 'A team needs an agreement: where does new work go, and what may be released? Some agree on one main branch and tiny changes. Others keep a branch for each version customers use. Neither is right for everybody. It depends on how you release.',
      like: ['Roads into a city', [['One wide road with steady traffic', 'Trunk-based'], ['Long side roads that meet the main road once a month', 'Long-lived branches'], ['The jam where they meet', 'The big merge']], 'Cars only take up space. Code changes can contradict each other without touching.'],
      example: ['The same team, two ways', [
        ['January', 'Each feature has a branch for three weeks.', [['Merge', 'two days of conflicts']]],
        ['The change', 'Branches may live for two days at most, and unfinished things are behind a flag.'],
        ['March', 'Five small merges a day.', [['Merge', 'minutes']]],
        ['The price', 'They had to write more automatic tests first, because main must always work.'],
      ]],
      myths: [['Git flow is the professional way', 'Its own author wrote in 2020 that teams with continuous delivery should use something simpler.'], ['Trunk-based means no reviews', 'Reviews stay. They are only smaller.']],
      remember: 'One version in use: one main and short branches. Several versions: one release branch each.',
      first: ['git/review-feedback', 'git/release-tag'],
      inside: [
        ['A branch is free', 'It is one small file with a commit id. What costs is the time in which it moves away from main.'],
        ['Why size matters', 'The chance of a conflict grows with the lines you change and with the days you wait.'],
        ['What has to be there', 'Protected main, checks on each pull request, and a quick way to undo or switch off.'],
      ],
      fails: [['Every release needs a week of “stabilising”', 'Work meets for the first time on the release branch', 'Merge daily, and test on main what is merged.']],
      traps: [['One branch for each environment: dev, test, prod', 'They drift apart, and what was tested is not what is released. Build once, and move the same build from one environment to the next.']],
      senior: [['How do you move a team from long to short branches?', 'Start with the checks: fast tests and a protected main. Then lower the allowed age of a branch step by step, and add flags for unfinished work. Changing the rule without the tests only moves the pain to main.']],
      links: [['GitHub flow', `${HUB}/get-started/using-github/github-flow`], ['Pro Git: branching workflows', 'https://git-scm.com/book/en/v2/Git-Branching-Branching-Workflows'], ['Google Cloud: trunk-based development', 'https://dora.dev/capabilities/trunk-based-development/']],
    },
  },
  {
    ...lesson('git-team'),
    id: 'git/ci-checks',
    title: 'Let a machine check every pull request',
    summary: 'Run tests on GitHub for each pull request, and allow a merge only when they pass.',
    idea: [
      'A workflow is a file in .github/workflows. It says when to run, on which machine, and which steps. GitHub starts a fresh machine for each run, so “it works on my computer” no longer counts.',
      'A check only protects when it is required. A ruleset for main says: no push, only pull requests, one approval, and these checks have to be green.',
    ],
    tries: [
      { ask: 'Try to go around the pull request', quiet: ['!edit README.md Open every day.', 'git commit -am "Add opening days"'], lines: [
        ['git push', 'main is protected, so the server refuses. The rule counts for everyone.'],
      ] },
      { ask: 'Add a workflow in a pull request', quiet: ['git switch -c ci/tests', '!new ci.yml on: pull_request'], lines: [
        ['git add ci.yml', 'In a real project the file is .github/workflows/ci.yml.'],
        ['git commit -m "Run tests on pull requests"', 'The checks are code as well, with a history and a review.'],
        ['git push -u origin ci/tests', 'With the push, the branch is on GitHub.'],
        ['!pr Run tests on pull requests', 'The pull request starts the workflow for the first time.'],
      ] },
      { ask: 'The check is red. Repair it on the same branch', quiet: ['git switch -c feat/tax', '!edit prices.py TAX_RATE = "0.18"', 'git commit -am "Change tax"', 'git push -u origin feat/tax', '!pr Change tax'], lines: [
        ['!do Open the red check on GitHub and read the last lines', 'test_total failed: a text was added to a number.', []],
        ['!swap prices.py "0.18" 0.18', 'The quotes are gone.'],
        ['git commit -am "Keep tax a number"', 'A new commit on the same branch.'],
        ['git push', 'The pull request sees the new commit and runs all checks again.'],
      ] },
    ],
    real: { note: 'The whole workflow for a Python project. permissions gives it only the right to read. In a real file, pin each action to a full commit id.', lines: py`
name: ci
on:
  pull_request:
  push: { branches: [main] }
permissions:
  contents: read
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: astral-sh/setup-uv@v10.4.2
      - run: uv sync --locked
      - run: uv run ruff check .
      - run: uv run pytest
` },
    qs: [
      ['Why pin an action to a full commit id?', 'A tag can be moved to other code', 'It runs faster', 'Tags are not allowed', 'If the action’s owner is attacked, the tag may point to bad code tomorrow. An id cannot change.'],
      ['The checks take 40 minutes. What is the harm?', 'People stop waiting and merge bigger, riskier changes', 'None', 'GitHub deletes the branch', 'Run quick checks first, run parts side by side, and cache what is downloaded.'],
      ['A workflow from a fork wants a secret. What is the rule?', 'Runs for pull requests from forks get no secrets', 'It gets all of them', 'It gets them after an hour', 'Otherwise a stranger could open a pull request that prints them.'],
    ],
    terms: [['CI', 'Continuous integration: every change is built and tested by a machine.'], ['Workflow', 'A file that says what GitHub Actions runs, and when.'], ['Required check', 'A check that has to be green before a merge.'], ['Ruleset', 'Rules for a branch, such as no direct push.']],
    deep: {
      plain: 'People forget to run the tests. A machine does not. Each time somebody proposes a change, a clean computer on the internet takes it, installs everything, runs the tests and says yes or no. Only then do people look at it.',
      like: ['The security gate at an airport', [['Every passenger, every time', 'Every pull request'], ['The gate opens only on green', 'A required check'], ['The officer who looks at the unusual', 'The reviewer']], 'A gate looks for known things. Tests find only what someone wrote a test for.'],
      example: ['Pull request 214', [
        ['Pushed', '14:02. Three jobs start side by side.', [['Status', 'pending']]],
        ['Lint', '20 seconds.', [['lint', 'passed']]],
        ['Tests', 'One of 310 tests fails.', [['test', 'failed']]],
        ['Repaired', '14:15. A new commit, all green, and the merge button is free.', [['Status', 'passed']]],
      ]],
      myths: [['CI is a tool', 'It is a habit: merge small changes often, and repair main at once when it breaks. The tool only helps.'], ['Green means correct', 'It means that nothing you test for is broken.']],
      remember: 'Every change, a clean machine, and no merge on red.',
      first: ['git/review-feedback', 'python/testing'],
      inside: [
        ['The event', 'GitHub sees a push or pull request and looks for workflows whose on: fits.'],
        ['The runner', 'A new virtual machine starts for each job. It is thrown away afterwards, so nothing is left from the last run.'],
        ['The merge result', 'For a pull request GitHub tests your branch merged with main, not the branch alone.'],
        ['The status', 'Each job reports to the commit. The ruleset compares these reports with the list of required checks.'],
      ],
      fails: [['A test fails now and then, and people press “re-run”', 'The test depends on time, order or network', 'Repair or remove it the same day. A check that is often wrong is soon ignored.']],
      traps: [['Two green pull requests are green together', 'Each was tested alone. A merge queue tests them in the order in which they go in.']],
      senior: [['Which checks do you make required?', 'Those that are fast and always right: build, tests, types, secrets. Slow or unsteady ones run on main or at night, and tell somebody.']],
      security: ['Never use pull_request_target to check out and run code from a fork. It runs with your secrets.'],
      links: [['GitHub Actions: quickstart', `${HUB}/actions/get-started/quickstart`], ['GitHub Actions: secure use', `${HUB}/actions/reference/security/secure-use`], ['GitHub: rulesets', `${HUB}/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets`]],
    },
  },
  {
    ...lesson('git-team'),
    id: 'git/hooks',
    title: 'Checks before you commit: hooks',
    summary: 'Let Git run a small script before each commit, so that mistakes never leave your computer.',
    idea: [
      'Git runs a script in .git/hooks when something happens: pre-commit before a commit, commit-msg to check the message, pre-push before a push. If the script ends with an error, Git stops.',
      'Hooks are not part of the repository, so nobody gets yours by cloning. The tool pre-commit solves that: its settings are committed, and each person installs it once.',
    ],
    tries: [
      { ask: 'A hook looks for keys. See it stop a commit', quiet: ['git switch -c feat/pay', '!edit app.py KEY = "AKIA4711"'], lines: [
        ['git commit -am "Add payment"', 'The hook found something that looks like a key. There is no commit.', ['Looks like an AWS key. Commit stopped.']],
      ] },
      { ask: 'Set up pre-commit for this project', quiet: ['git switch -c chore/hooks', '!new .pre-commit-config.yaml repos: ruff', 'git add .pre-commit-config.yaml', 'git commit -m "Add hook settings"'], lines: [
        ['pre-commit install', 'This wrote the hook into .git/hooks. Everybody does this once after cloning.', ['pre-commit installed at .git/hooks/pre-commit']],
        ['pre-commit run --all-files', 'It ran on all files once, so old mistakes are repaired in one go.', ['ruff check...............................................................Passed', 'ruff format..............................................................Passed']],
      ] },
      { ask: 'It is an emergency, and the hook is in the way', quiet: ['git switch -c fix/now', '!edit app.py # fixed'], lines: [
        ['git commit --no-verify -am "Fix checkout"', 'The hook was skipped. This is why the same checks must run on the server as well.', ['[fix/now] Fix checkout', ' 1 file changed, 1 insertion(+)'], ['git commit -am "Fix checkout"']],
      ] },
    ],
    real: { note: 'The settings file. rev is a fixed version, and pre-commit autoupdate moves it on.', lines: py`
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.17.8
    hooks:
      - id: ruff-check
        args: [--fix]
      - id: ruff-format
` },
    qs: [
      ['What belongs in a pre-commit hook?', 'Checks that take a second or two', 'All tests', 'The release', 'If it is slow, people skip it with --no-verify.'],
      ['Hooks run on every computer. Why run the same checks in CI?', 'A hook can be skipped or missing', 'CI is faster', 'Hooks are forbidden on main', 'The hook is a help for you. The check on the server is the rule.'],
      ['Which hook can refuse the message “fix”?', 'commit-msg', 'pre-push', 'post-merge', 'It gets the file with the message and can say no.'],
    ],
    terms: [['Hook', 'A script that Git runs when something happens.'], ['pre-commit', 'The hook before a commit, and a tool that manages hooks.'], ['--no-verify', 'Skips the hooks once.'], ['Exit code', 'Anything but 0 makes Git stop.']],
    deep: {
      plain: 'The earlier a mistake is found, the cheaper it is. A hook is a small script on your own computer that Git runs at the right moment. It can tidy the code, look for passwords, or check the message, before anybody else sees it.',
      like: ['The mirror beside the front door', [['A short look before you leave', 'pre-commit'], ['A dress code at the entrance', 'The check on the server']], 'Nobody forces you to look in the mirror. That is why the entrance checks again.'],
      example: ['One typo, three places to find it', [
        ['Hook', 'You see it after a second.', [['Cost', '1 second']]],
        ['CI', 'You see it after five minutes, when you were doing something else.', [['Cost', '5 minutes']]],
        ['Customer', 'You see it in a complaint.', [['Cost', 'a day']]],
        ['So', 'Cheap checks go as far to the front as they can.'],
      ]],
      myths: [['Hooks come with the clone', 'They do not, for safety: a clone must not run code by itself.'], ['A hook makes CI unnecessary', 'It runs only where someone installed it.']],
      remember: 'Hooks are a help, not a wall. Keep them fast.',
      first: ['git/ci-checks'],
      inside: [
        ['Find', 'Git looks into .git/hooks, or into the folder core.hooksPath names, for a file that can be run and has the right name.'],
        ['Run', 'It starts the file in the top folder of the project, and passes on details such as the name of the message file.'],
        ['Decide', 'For hooks named pre-, an exit code that is not 0 stops the command. After hooks named post-, it is too late to stop.'],
      ],
      fails: [['The commit is refused, and the files have changed', 'The formatter repaired them', 'Look at the changes, stage them, and commit again.']],
      traps: [['The hook checks the file on disk', 'It should check what is staged. pre-commit puts unstaged changes away while it runs.']],
      senior: [['How do you bring hooks to a team that does not want them?', 'Start with formatting only, because it saves work at once. Keep it under two seconds, and never make it the only place where a rule is checked.']],
      links: [['githooks', `${DOC}/githooks`], ['pre-commit', 'https://pre-commit.com/']],
    },
  },
  {
    ...lesson('git-team'),
    id: 'git/reviews-owners',
    title: 'Drafts, owners and linked issues',
    summary: 'Get early feedback with a draft, let the right people be asked by themselves, and close issues with a merge.',
    idea: [
      'A draft pull request says: look if you like, it is not finished. It cannot be merged, and owners are not asked yet.',
      'The file CODEOWNERS says who looks after which part. GitHub asks them for a review as soon as a pull request touches it. And the words “Closes #42” in the description close the issue when the change reaches the default branch.',
    ],
    tries: [
      { ask: 'Share unfinished work early', quiet: ['git switch -c feat/gift-cards', '!edit app.py print("gift cards")', 'git commit -am "Start gift cards"'], lines: [
        ['git push -u origin feat/gift-cards', 'The branch is on GitHub.'],
        ['gh pr create --draft --title "Gift cards" --body "Closes #42"', 'The draft is open and linked to issue 42. Checks run, and nobody has been asked for a review.', ['https://github.com/acme/shop/pull/57'], ['!pr Gift cards']],
      ] },
      { ask: 'Say who looks after what', quiet: ['git switch -c chore/owners'], lines: [
        ['!new CODEOWNERS /prices.py @acme/billing', 'One line: a path, then the team or person.', ['/prices.py @acme/billing'], ['!new CODEOWNERS /prices.py @acme/billing']],
        ['git add CODEOWNERS', 'In a real project it lies in .github/CODEOWNERS.'],
        ['git commit -m "Billing owns prices"', 'It counts as soon as it is on main.'],
      ] },
      { ask: 'The draft is finished', quiet: ['git switch -c feat/gift-cards', '!edit prices.py # gift cards', 'git commit -am "Add gift cards"', 'git push -u origin feat/gift-cards', '!pr Gift cards'], lines: [
        ['gh pr ready', 'Now it is open for review. prices.py was touched, so the billing team was asked by itself.', ['✓ Pull request acme/shop#57 is marked as "ready for review"']],
        ['!merge', 'Billing approved, it is merged, and issue 42 was closed with it.'],
      ] },
    ],
    qs: [
      ['Two lines in CODEOWNERS fit the same file. Which one counts?', 'The last one', 'The first one', 'Both', 'So put general rules at the top and special ones below.'],
      ['Your pull request says “Closes #42” and goes into a release branch. Is the issue closed?', 'No, only a merge into the default branch closes it', 'Yes', 'Only after a day', 'The link is shown all the same.'],
      ['How big should a pull request be?', 'Small enough to read in one sitting', 'As big as the feature', 'At least 1 000 lines', 'Reviewers find less in long ones. Several small ones are reviewed sooner.'],
      ['Does CODEOWNERS alone stop a merge without the owner?', 'No, the rule “require review from code owners” does', 'Yes', 'Only at weekends', 'The file asks. The ruleset enforces.'],
    ],
    terms: [['Draft', 'A pull request that is open and not ready to merge.'], ['CODEOWNERS', 'A file that says who looks after which files.'], ['Closing keyword', 'Closes, Fixes or Resolves with the number of an issue.'], ['Template', 'A text that every new pull request starts with.']],
    deep: {
      plain: 'In a small team everyone knows whom to ask. In a big one nobody does. A few files in the repository can take that over: who is responsible, what a request should say, and which task it belongs to.',
      like: ['The mail room of a company', [['The list of departments', 'CODEOWNERS'], ['An envelope marked “draft”', 'A draft pull request'], ['The case number on the letter', 'Closes #42']], 'A mail room sorts by address. CODEOWNERS sorts by the files you touched, whatever your title says.'],
      example: ['Gift cards', [
        ['Issue 42', '“Customers want gift cards.”', [['State', 'open']]],
        ['Draft', 'After one day there is a draft, and a colleague sees that tax is missing.'],
        ['Ready', 'Billing is asked by itself, because prices.py was changed.', [['Reviewer', '@acme/billing']]],
        ['Merged', 'The issue closes, and in a year anyone can find out why the code is there.', [['State', 'closed']]],
      ]],
      myths: [['A draft is embarrassing', 'It is the cheapest time to hear that you are on the wrong track.'], ['The more reviewers, the better', 'With five, each believes that another one looks. One or two named people are enough.']],
      remember: 'Early as a draft, small in size, and linked to its reason.',
      first: ['git/review-feedback'],
      inside: [
        ['Match', 'GitHub reads CODEOWNERS from the branch you merge into, and compares each changed path from the bottom of the file upwards.'],
        ['Ask', 'A team is asked as a whole. Its settings can choose one person in turn.'],
        ['Link', 'The keyword makes a link between pull request and issue, which also shows up on project boards.'],
      ],
      fails: [['Nobody is asked, although the file is there', 'The team has no write access to the repository', 'Give the team access. GitHub ignores owners without it, and shows the error in the file.']],
      traps: [['The author can repair CODEOWNERS in the same pull request', 'The version on the target branch counts, so one cannot make oneself the owner.']],
      senior: [['What do you write in a good description?', 'Why it is needed, what you decided and what you left out, how you tested it, and where the reader should look closely. What changed is in the diff already.']],
      links: [['GitHub: about code owners', `${HUB}/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners`], ['GitHub: linking issues', `${HUB}/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue`], ['GitHub: draft pull requests', `${HUB}/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests#draft-pull-requests`]],
    },
  },
  {
    ...lesson('git-team'),
    id: 'git/forks',
    title: 'Work with forks',
    summary: 'Propose a change to a project you may not push to, and keep your copy up to date.',
    idea: [
      'A fork is your own copy of a repository on GitHub. You push there, and open a pull request from your fork to the original.',
      'Your clone then has two remotes: origin is your fork, and upstream is the original. New work comes from upstream and goes to origin.',
    ],
    tries: [
      { ask: 'Connect the original as a second remote', lines: [
        ['git remote add upstream git@github.com:acme/shop.git', 'origin is your fork. upstream is the project you forked.', []],
        ['git remote -v', 'Two names, two addresses.', ['origin\tgit@github.com:asha/shop.git (fetch)', 'origin\tgit@github.com:asha/shop.git (push)', 'upstream\tgit@github.com:acme/shop.git (fetch)', 'upstream\tgit@github.com:acme/shop.git (push)']],
      ] },
      { ask: 'Bring your fork up to date, then start a change', quiet: ['!team README.md New upstream line.'], lines: [
        ['git fetch upstream', 'You have the latest commits of the project, and your files are unchanged.', ['From github.com:acme/shop', ' * [new branch]      main       -> upstream/main'], ['git fetch']],
        ['git merge --ff-only upstream/main', 'Your main is the same as the project’s. --ff-only refuses if you had commits of your own on it.', ['Updating {HEAD}..{origin/main}', 'Fast-forward', ' README.md | 1 +'], ['git merge origin/main']],
        ['git switch -c fix/typo', 'Each proposal gets a branch of its own, never main.'],
      ] },
      { ask: 'Send your proposal', quiet: ['git switch -c fix/typo', '!edit README.md Thanks for reading.', 'git commit -am "Thank the reader"'], lines: [
        ['git push -u origin fix/typo', 'It went to your fork. You may push there.'],
        ['!pr Thank the reader', 'The pull request goes from your fork to the original. The people there decide.'],
      ] },
    ],
    qs: [
      ['Why not work on main in your fork?', 'It can no longer simply follow the original', 'It is forbidden', 'main cannot be pushed', 'Keep main as a clean copy, and update it with a fast-forward.'],
      ['Inside a company, all have write access. Do you need forks?', 'No, branches are enough', 'Yes, always', 'Only for main', 'Forks are for people without write access, as in open source.'],
      ['May the maintainers push to your branch?', 'Yes, if you leave that option on', 'Never', 'Always', '“Allow edits by maintainers” lets them make small repairs themselves.'],
    ],
    terms: [['Fork', 'Your own copy of a repository on the server.'], ['Upstream', 'The original project that a fork comes from.'], ['Maintainer', 'Someone who decides what goes into a project.'], ['Fast-forward', 'Moving a branch on without a merge commit.']],
    deep: {
      plain: 'You want to repair something in a project of strangers. They do not let everybody write into it, and rightly so. So you make your own copy, repair it there, and ask them to take your change over.',
      like: ['A suggestion for a cookbook', [['Your photocopy with notes', 'The fork'], ['Sending the author one page', 'The pull request'], ['Buying the new edition', 'Fetching from upstream']], 'A photocopy never changes by itself. A fork does not either: you have to update it.'],
      example: ['Your first open-source change', [
        ['Fork', 'gh repo fork acme/shop --clone makes the copy and sets both remotes.'],
        ['Read', 'CONTRIBUTING.md says how to run the tests.'],
        ['Change', 'A branch, one small repair, a test.', [['Branch', 'fix/rounding']]],
        ['Propose', 'The maintainers ask for one change, then merge it. Your name is in the history.', [['Merged into', 'acme/shop main']]],
      ]],
      myths: [['A fork is a hostile split', 'It used to mean that. On GitHub it is the normal way to help.'], ['Deleting the fork deletes my contribution', 'Once merged, the commits belong to the original.']],
      remember: 'Fetch from upstream, push to origin, one branch per proposal.',
      first: ['git/start-repository', 'git/review-feedback'],
      inside: [
        ['Shared storage', 'On GitHub, forks of one project share their objects. That is why forking a huge repository takes a second.'],
        ['The pull request', 'It compares a branch in one repository with a branch in another. The original can fetch it as refs/pull/57/head.'],
        ['Checks', 'Workflows from a fork run with read rights and without secrets, and for newcomers only after someone allows it.'],
      ],
      fails: [['Your pull request shows 40 commits that are not yours', 'The branch started from an old main', 'git fetch upstream, git rebase upstream/main, and push with --force-with-lease.']],
      traps: [['A private fork of a public project hides my work', 'Commits in a network of forks can be reachable by their id. Do not put secrets into any fork.']],
      senior: [['Your company must keep changes of its own to an open-source project. How?', 'As few as possible, each as one clean commit on a branch that is rebased on every release. And offer them upstream: what is accepted there costs you nothing any more.']],
      links: [['GitHub: fork a repository', `${HUB}/pull-requests/collaborating-with-pull-requests/working-with-forks/fork-a-repo`], ['GitHub: syncing a fork', `${HUB}/pull-requests/collaborating-with-pull-requests/working-with-forks/syncing-a-fork`]],
    },
  },
  {
    ...lesson('git-team'),
    id: 'git/signed-commits',
    title: 'Prove that a commit is yours',
    summary: 'Sign your commits with the SSH key you already have, so that GitHub shows “Verified”.',
    idea: [
      'Anyone can set user.name to your name and commit. A signature proves that the commit was made by someone with your private key, and that nothing in it was changed afterwards.',
      'Git can sign with an SSH key. You tell Git which key, upload the public half to GitHub once more as a signing key, and switch signing on.',
    ],
    tries: [
      { ask: 'See how easy it is to use a strange name', quiet: ['git switch -c feat/hours', '!edit README.md Open every day.'], lines: [
        ['git -c user.name="Priya" commit -am "Add hours"', 'The commit says Priya, and you are not Priya. Nothing stopped you.', ['[feat/hours] Add hours', ' 1 file changed, 1 insertion(+)'], ['git commit -am "Add hours"']],
      ] },
      { ask: 'Switch signing on', lines: [
        ['git config --global gpg.format ssh', 'Use SSH keys for signatures and not GPG.', []],
        ['git config --global user.signingkey ~/.ssh/id_ed25519.pub', 'This key signs. Git finds the private half beside it or in the agent.', []],
        ['git config --global commit.gpgsign true', 'From now on every commit is signed, without -S.', []],
        ['!do Add the same public key on GitHub as a “Signing key”', 'GitHub can check your signatures now.', []],
      ] },
      { ask: 'Commit as usual', quiet: ['git switch -c feat/hours', '!edit README.md Open every day.'], lines: [
        ['git commit -am "Add opening hours"', 'It looks as before. The signature is inside the commit.'],
        ['git push -u origin feat/hours', 'GitHub shows “Verified” beside it.'],
      ] },
    ],
    qs: [
      ['What does “Verified” tell you?', 'The commit was signed with a key of that account', 'The code is correct', 'It was reviewed', 'It is about who, not about how good.'],
      ['You rebase a branch with commits of a colleague. What happens to their signatures?', 'They are gone, because the commits are new', 'They stay', 'They become yours and stay verified as theirs', 'A signature covers the exact commit. A new one can be signed only by you.'],
      ['How does a team make sure that all commits on main are signed?', 'With the rule “require signed commits”', 'With a mail', 'With a tag', 'Without a rule it is only a habit.'],
    ],
    terms: [['Signature', 'Proof that something was made with a certain private key.'], ['Verified', 'GitHub’s mark for a signature that fits the account.'], ['Signing key', 'The key that signs. It is registered apart from the one for sign-in.'], ['Provenance', 'Where something comes from, in a way you can check.']],
    deep: {
      plain: 'The author’s name in a commit is only typed text. For a shop that hardly matters. For software that thousands install, someone who pretends to be a maintainer is a real danger. A signature closes that hole.',
      like: ['A letter with a wax seal', [['The name at the bottom', 'user.name'], ['The seal', 'The signature'], ['Knowing what the seal looks like', 'The public key on GitHub']], 'A seal can be copied with skill. A signature cannot, unless the private key is stolen.'],
      example: ['A strange commit', [
        ['Seen', 'A commit “by Priya” switches a check off.', [['Author', 'Priya']]],
        ['Looked at', 'It has no “Verified”, and all her others have.'],
        ['Asked', 'Priya knows nothing about it.'],
        ['Result', 'It is removed, and main now requires signatures.', [['Rule', 'signed commits only']]],
      ]],
      myths: [['Pushing with SSH signs my commits', 'It proves who pushed. The commits themselves carry no proof.'], ['You need GPG for it', 'SSH keys work since Git 2.34, and are simpler.']],
      remember: 'A name is a claim, a signature is proof.',
      first: ['git/configure-sign-in'],
      inside: [
        ['What is signed', 'The complete text of the commit: tree, parents, author, message. Any change makes the signature wrong.'],
        ['Where it is kept', 'It is a field in the commit itself, so it travels with every clone.'],
        ['How it is checked', 'GitHub looks for the public key among those of the account with that mail address. On your computer Git uses a file of allowed signers.'],
      ],
      fails: [['“Unverified” in yellow', 'The key is on GitHub only as an authentication key, or the mail address does not fit', 'Add it as a signing key as well, and use an address that is verified in your account.']],
      traps: [['Squash merging keeps my signature', 'GitHub makes a new commit and signs it with its own key.']],
      senior: [['Is signing commits enough to trust a release?', 'No. It says who wrote the source. For the finished package you want proof of which workflow built it from which commit. GitHub’s artifact attestations give that.']],
      links: [['GitHub: commit signature verification', `${HUB}/authentication/managing-commit-signature-verification/about-commit-signature-verification`], ['GitHub: tell Git your signing key', `${HUB}/authentication/managing-commit-signature-verification/telling-git-about-your-signing-key`]],
    },
  },
  {
    ...lesson('git-team'),
    id: 'git/worktrees',
    title: 'Two branches at the same time',
    summary: 'Open a second folder for an urgent fix, and leave your half-finished work as it is.',
    idea: [
      'git worktree add makes a second folder with another branch checked out. Both folders share one history, so there is no second clone and nothing to stash.',
      'A branch can be checked out in one folder at a time. When you are done, you remove the folder and keep the branch.',
    ],
    tries: [
      { ask: 'You are in the middle of something when an urgent bug comes in', quiet: ['git switch -c feat/new-till', '!edit app.py # half done'], lines: [
        ['git status', 'You cannot commit this yet, and you do not want to stash it either.'],
      ] },
      { ask: 'Open a second folder for the fix', quiet: ['git switch -c feat/new-till', '!edit app.py # half done'], lines: [
        ['git worktree add -b hotfix ../shop-hotfix main', 'The folder shop-hotfix has a clean copy of main on the new branch hotfix.', ["Preparing worktree (new branch 'hotfix')", 'HEAD is now at {origin/main} Add checkout']],
        ['git worktree list', 'Two folders, two branches, one history.', ['/home/asha/shop         {origin/main} [feat/new-till]', '/home/asha/shop-hotfix  {origin/main} [hotfix]']],
        ['git status', 'And your half-finished work is still here, untouched.'],
      ] },
      { ask: 'The fix is merged. Tidy up', quiet: ['git switch -c feat/new-till', '!edit app.py # half done'], lines: [
        ['git worktree remove ../shop-hotfix', 'The folder is gone. The branch would stay until you delete it.', []],
        ['git worktree list', 'Only your main folder is left.', ['/home/asha/shop  {origin/main} [feat/new-till]']],
      ] },
    ],
    qs: [
      ['What does the new folder not have?', 'Ignored files, such as .venv and .env', 'The history', 'The branches', 'They are not in Git, so you set the environment up again there.'],
      ['You try to check out main in both folders. What happens?', 'Git refuses the second one', 'Both work', 'main is copied', 'Otherwise a commit in one folder would pull the ground away from the other.'],
      ['When is stash still the better choice?', 'For a change of one minute', 'For a fix that takes a day', 'For running tests on two branches side by side', 'A worktree is worth it when both stay open for a while.'],
    ],
    terms: [['Worktree', 'A folder with the files of one branch.'], ['Main worktree', 'The folder in which the repository was made.'], ['Prune', 'Forget worktrees whose folder is gone.']],
    deep: {
      plain: 'Usually a repository shows one branch at a time. If something urgent comes in, you have to put your work away first. A worktree gives you a second desk: another folder with another branch, connected to the same history.',
      like: ['A second desk in the same office', [['The first desk with papers on it', 'Your unfinished branch'], ['The second desk', 'The new worktree'], ['The shared filing cabinet', 'The one history']], 'Two people can sit at two desks. The same paper, though, cannot lie on both, and neither can the same branch.'],
      example: ['A bug at 11:00', [
        ['11:00', 'Half of the new till is written, nothing runs.', [['shop', 'feat/new-till']]],
        ['11:01', 'A second folder is open on a clean main.', [['shop-hotfix', 'hotfix']]],
        ['11:20', 'Fixed, tested, pushed from there.'],
        ['11:21', 'You close that window and go on in the first, where the cursor still blinks.'],
      ]],
      myths: [['A second clone is the same', 'It has a history of its own, which must be fetched and takes space. A worktree sees each new commit at once.'], ['It is a rare trick', 'Coding agents made it common: each one works in a folder of its own.']],
      remember: 'Two things at once: two folders, one repository.',
      first: ['git/stash-named', 'git/hotfix'],
      inside: [
        ['A small file .git', 'In the new folder .git is not a folder but a file that points to the main repository.'],
        ['What is shared', 'Commits, branches, tags, stashes and settings.'],
        ['What is not', 'HEAD, the index and the files. So each folder has its own branch and its own staging area.'],
      ],
      fails: [['“is already checked out at …”', 'The branch is open in another folder', 'Switch there to another branch, or make a new one here.']],
      traps: [['Deleting the folder by hand is enough', 'Git still believes the branch is in use. git worktree prune tidies that up.']],
      senior: [['How do you let several tools work on one repository?', 'One worktree and branch for each, with its own environment and its own port for the test server. They meet again in pull requests.']],
      links: [['git worktree', `${DOC}/git-worktree`]],
    },
  },
  {
    ...lesson('git-team'),
    id: 'git/big-repositories',
    title: 'Big repositories: monorepo, submodules and large files',
    summary: 'Decide whether projects share one repository, and handle files that Git was not made for.',
    idea: [
      'A monorepo holds many projects, so one commit can change all of them together. With sparse checkout you see only the folders you need. A submodule is the opposite: a link to one exact commit of another repository.',
      'Git keeps every version of every file for ever. Large files that change make each clone slow. Git LFS keeps such files on a server beside Git, and commits only a small pointer. GitHub blocks files above 100 MB without it.',
    ],
    tries: [
      { ask: 'Show only one folder of a big repository', lines: [
        ['git sparse-checkout set api', 'Only api and the files at the top are on your disk now. The history has everything.', []],
        ['git sparse-checkout list', 'This is what you chose.', ['api']],
      ] },
      { ask: 'Keep videos out of the normal history', quiet: ['git switch -c chore/lfs'], lines: [
        ['git lfs install', 'Once for each computer: Git now knows the LFS filter.', ['Git LFS initialized.']],
        ['git lfs track "*.mp4"', 'The rule was written into .gitattributes.', ['Tracking "*.mp4"'], ['!new .gitattributes *.mp4 filter=lfs diff=lfs merge=lfs -text']],
        ['git add .gitattributes', 'Commit this rule before the first video.'],
        ['git commit -m "Keep videos in LFS"', 'Videos added from now on are stored beside Git.'],
      ] },
      { ask: 'Go back to seeing everything', lines: [
        ['git sparse-checkout disable', 'All folders are there again.', []],
      ] },
    ],
    real: { note: 'A partial clone fetches file contents only when they are needed. A submodule has to be fetched on purpose.', shell: true, lines: py`
$ git clone --filter=blob:none --sparse git@github.com:acme/everything.git
$ git sparse-checkout set services/api libs/prices

$ git submodule add git@github.com:acme/theme.git libs/theme
$ git clone --recurse-submodules git@github.com:acme/shop.git
$ git submodule update --init
` },
    qs: [
      ['A colleague cloned the shop and libs/theme is empty. Why?', 'Submodules are not fetched by a plain clone', 'The theme was deleted', 'The disk is full', 'git submodule update --init fetches it.'],
      ['Three services always change together. What fits?', 'One repository', 'Three repositories with submodules', 'Three forks', 'One pull request then changes all three, and they are tested together.'],
      ['A 300 MB file was committed last year and deleted since. Why is cloning still slow?', 'It is still in the history', 'Deleted files double', 'The server is slow', 'Only a rewritten history gets rid of it, or a partial clone, which leaves it on the server.'],
    ],
    terms: [['Monorepo', 'One repository for many projects.'], ['Sparse checkout', 'Only chosen folders are on your disk.'], ['Submodule', 'A link to one commit of another repository.'], ['Git LFS', 'Stores large files beside Git, with a pointer in it.'], ['Partial clone', 'Fetches file contents only when they are needed.']],
    deep: {
      plain: 'Git was made for source code: many small text files. Some projects are different. They have hundreds of parts, or videos and models of many gigabytes. For these cases there are extra tools, and a decision to take: one repository or many.',
      like: ['Moving in together or living apart', [['One big house', 'A monorepo'], ['Your own room with the door closed', 'Sparse checkout'], ['Separate flats with a spare key', 'Submodules'], ['The storage unit for the piano', 'Git LFS']], 'Moving house takes a day. Splitting or joining repositories with their history takes weeks, so think first.'],
      example: ['Renaming a price field', [
        ['Many repositories', 'Five pull requests, in the right order, in five repositories.', [['Pull requests', '5']]],
        ['In between', 'For two days some parts know the old name and some the new one.'],
        ['A monorepo', 'One pull request changes the field and all who use it.', [['Pull requests', '1']]],
        ['The price', 'The build must be clever enough to test only what the change touches.'],
      ]],
      myths: [['A monorepo is one big program', 'The parts can still be built and released apart. They only share a history.'], ['LFS makes files smaller', 'It moves them. They still cost space and traffic, and on GitHub beyond a free amount also money.']],
      remember: 'What changes together lives together, and big files live beside Git.',
      first: ['git/start-repository', 'git/ignore-files'],
      inside: [
        ['Sparse checkout', 'Git marks files outside your folders as skipped in the index. They are in the commits, only not on the disk.'],
        ['A submodule', 'The commit stores the id of a commit in the other repository. .gitmodules holds the address.'],
        ['The LFS pointer', 'On git add a filter puts the file into LFS storage and hands Git three lines of text with its hash and size.'],
        ['Partial clone', 'The server leaves out file contents, and Git asks for them when a command needs them. So git blame on an old file may need the network.'],
      ],
      fails: [['The build says the video is only 130 bytes', 'The machine cloned without LFS and has the pointer', 'Install LFS there, or switch it on: actions/checkout has lfs: true.']],
      traps: [['A submodule follows the other project', 'It stays on its commit until someone moves it and commits that. That is its purpose.']],
      senior: [['When do you split a repository?', 'When parts have different owners, different access rights or a different release rhythm, and seldom change together. Prefer publishing a package with a version over a submodule: it says clearly what the others depend on.']],
      cost: ['LFS storage and bandwidth are billed on GitHub beyond the free quota, and every CI run that downloads the files counts.'],
      links: [['git sparse-checkout', `${DOC}/git-sparse-checkout`], ['Pro Git: submodules', 'https://git-scm.com/book/en/v2/Git-Tools-Submodules'], ['GitHub: large files', `${HUB}/repositories/working-with-files/managing-large-files/about-large-files-on-github`]],
    },
  },
]
