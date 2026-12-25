/**
 * The project lessons that open the modules of this folder. Each goes on from
 * the project of its track (see tasks/projects.ts), and its reading stands with it.
 */
import type { Depth } from '../depth/types'
import type { Task } from '../tasks/types'
import type { Project } from '../tasks/projects'
import type { GitTry } from '../tasks/gitTries'
import { py, stepsParts, toDepth, turnTask, writeTask } from './kit'
import type { CodeDef, Deep, Step, Write } from './kit'

type Try = GitTry & { ask: string }
type Start = { title: string; summary: string; deep: Deep } & (
  | { run: CodeDef['run']; make: Write; turn: CodeDef['turn'] }
  | { tries: [Try, Try, Try] }
  | { start: string; steps: Step[] }
)

export const STARTS: Record<string, Start> = {
  // ---------------------------------------------------------------- Python
  'py-tools': {
    title: 'The till: tested',
    summary: 'The till is used every day now. Give it tests, so that a change cannot break it unnoticed.',
    run: { ask: 'Run the tests of the till, and watch each check', code: py`
def line_total(price, quantity):
    return round(price * quantity, 2)

def test_two_notebooks():
    assert line_total(4.5, 2) == 9.0

def test_nothing_bought():
    assert line_total(4.5, 0) == 0

for test in (test_two_notebooks, test_nothing_bought):
    test()
    print("passed:", test.__name__)
`, why: 'An assert that is true says nothing. Each test ran to its end, so it passed.' },
    make: { ask: 'Write test_three_pens: three pens for 1.20 cost 3.60', starter: py`
def line_total(price, quantity):
    return round(price * quantity, 2)
`.concat(''), answer: ['def test_three_pens():', '    assert line_total(1.2, 3) == 3.6', ''], tail: ['test_three_pens()', 'print("passed")'], expect: ['passed'], hint: 'def test_three_pens(): and below it assert line_total(1.2, 3) == 3.6.', why: 'The test says in one line what the till has to do. It will say so after every change.' },
    turn: { ask: 'Somebody removes the rounding. How does the test end?', code: py`
def line_total(price, quantity):
    return price * quantity

assert line_total(1.2, 3) == 3.6
print("passed")
`, right: 'It stops with an AssertionError', wrong: ['It prints passed', 'It stops with a TypeError'], why: '1.2 * 3 is 3.5999999999999996 for a computer. The test noticed what nobody would have seen on the screen.' },
    deep: {
      plain: 'So far you checked the till by looking at what it prints. That works once. When it is changed every week, nobody looks at everything again. A test is a small program that looks for you, in the same way every time.',
      like: ['The checklist of a pilot', [['The list', 'The file with the tests'], ['One line on it', 'One test'], ['“Not cleared for take-off”', 'A red test']], 'A pilot can notice things that are not on the list. Tests cannot.'],
      example: ['A change on Tuesday', [
        ['The wish', 'Line totals should be shown without rounding.', [['Changed', 'one word']]],
        ['The tests run', 'Three pens suddenly cost 3.5999999999999996.', [['Result', '1 failed, 1 passed']]],
        ['The repair', 'The rounding comes back, in the place where it belongs.', [['Result', '2 passed']]],
      ]],
      myths: [['Tests are for big programs', 'They pay off as soon as a program is changed a second time.'], ['A green run means there are no mistakes', 'It means that nothing you thought of is broken.']],
      remember: 'Whenever you find a bug, write the test first, then repair it.',
      first: ['start/py-classes-project'],
      inside: [
        ['Code and tests apart', 'The function does its work and prints nothing. That is what makes it easy to test.'],
        ['The assert', 'It evaluates what stands behind it. If that is false, it raises an AssertionError.'],
        ['The runner', 'pytest finds every function that starts with test_, runs each one, and goes on after a failure. The loop here does the same in small.'],
      ],
      fails: [['The tests pass one by one and fail together', 'One test changes something the next one uses', 'Let each test make its own data.']],
      traps: [['Compare prices with ==', 'Decimal numbers in binary are rarely exact. Round first, use pytest.approx, or keep money as Decimal.']],
      senior: [['Where do you start with an old program that has no tests?', 'At the edges: feed it a real input, save the output, and compare after each change. Smaller tests come with the parts you touch.']],
      links: [['pytest: get started', 'https://docs.pytest.org/en/stable/getting-started.html'], ['The assert statement', 'https://docs.python.org/3/reference/simple_stmts.html#the-assert-statement']],
    },
  },
  'py-data-web': {
    title: 'The till: talks to other systems',
    summary: 'The web shop sends orders to the till as JSON. Read them, check them, and answer.',
    run: { ask: 'Run it, and watch text become an order', code: py`
import json

message = '{"id": 2041, "lines": [{"name": "Kettle", "price": 32.5, "quantity": 2}]}'
order = json.loads(message)
total = sum(line["price"] * line["quantity"] for line in order["lines"])
answer = json.dumps({"id": order["id"], "total": total})
print(answer)
`, why: 'json.loads turned text into dictionaries and lists. json.dumps turned the answer back into text, which is all that can travel.' },
    make: { ask: 'Print the names of the products in the order, one on each line', starter: py`
import json
order = json.loads('{"lines": [{"name": "Kettle"}, {"name": "Pen"}]}')
`.concat(''), answer: ['for line in order["lines"]:', '    print(line["name"])'], expect: ['Kettle', 'Pen'], hint: 'order["lines"] is a list. Go through it with for, and print line["name"].', why: 'After loading, it is ordinary Python: a dictionary with a list in it.' },
    turn: { ask: 'The connection broke, and half of the message arrived. How does it end?', code: py`
import json
try:
    order = json.loads('{"id": 2041, "lines": [')
    print("order", order["id"])
except json.JSONDecodeError:
    print("please send again")
`, right: 'please send again', wrong: ['order 2041', 'It stops with a KeyError'], why: 'JSON is read completely or not at all. The till notices, and can ask for the order again.' },
    deep: {
      plain: 'Until now all prices stood in the program. In a real shop, data comes from somewhere else: a website, a file, a database. It arrives as text, it may be wrong, and it may not arrive. This module is about that border.',
      like: ['The goods-in desk of a warehouse', [['A parcel with a delivery note', 'A message in JSON'], ['Checking before it goes on the shelf', 'Checking data at the border'], ['“Please send again”', 'An error answer']], 'A clerk sees at a glance that a parcel is damaged. Your program sees only what you check.'],
      example: ['Order 2041 comes in', [
        ['Text', 'The web shop sends 74 characters of JSON.'],
        ['Values', 'json.loads makes a dictionary with a list of lines.', [['order["id"]', '2041']]],
        ['Check', 'Quantity must be above zero, and the product must be known.'],
        ['Answer', 'The till sends the number and the total back.', [['total', '65.0']]],
      ]],
      myths: [['Data from our own systems can be trusted', 'Other teams change things too. Check at the border, whoever sends it.'], ['JSON is a Python thing', 'It came from JavaScript, and every language reads it.']],
      remember: 'Check what comes in once, at the border. Behind it, trust your own types.',
      first: ['start/py-data', 'start/py-functions-errors'],
      inside: [
        ['In', 'Text arrives and becomes values, or an error.'],
        ['Check', 'Fields that are missing or make no sense are refused with a message that says which one.'],
        ['Work', 'The functions of the till do not know where the order came from. So they can be tested without a network.'],
        ['Out', 'The result becomes text again and is sent.'],
      ],
      fails: [['The total is right in the test and wrong in the shop', 'The shop sends prices as text, and "1.2" * 3 repeats the text', 'Convert and check each field when it comes in.']],
      traps: [['Money as a JSON number is exact', 'Most readers make a float of it. Send cents as whole numbers, or amounts as text.']],
      senior: [['The same order arrives twice. What does the till do?', 'It knows the number already and gives the same answer again, without selling twice. That is called idempotent, and every interface that takes orders needs it.']],
      security: ['Never pass text from outside to eval or pickle. json only makes data, and never runs it.'],
      links: [['json', 'https://docs.python.org/3/library/json.html'], ['JSON, the standard', 'https://www.rfc-editor.org/rfc/rfc8259']],
    },
  },
  'py-larger-programs': {
    title: 'The till: a year of sales',
    summary: 'The till has a year of sales now, too many to hold at once. Go through them one by one.',
    run: { ask: 'Run it, and watch sales come one at a time', code: py`
def sales():
    for day in range(1, 4):
        print("reading day", day)
        yield day * 10

total = 0
for amount in sales():
    total += amount
print("total", total)
`, why: 'sales() stopped at each yield and went on when the loop asked for more. Only one day was in memory at any time.' },
    make: { ask: 'Write a generator big(sales) that hands out only the sales above 100', starter: [], answer: ['def big(sales):', '    for s in sales:', '        if s > 100:', '            yield s', ''], tail: ['print(list(big([50, 120, 99, 300])))'], expect: ['[120, 300]'], hint: 'A for loop with an if in it, and yield where a list version would append.', why: 'It works for four sales and for four million, with the same memory.' },
    turn: { ask: 'A generator is added up twice. What is printed?', code: py`
amounts = (n * 10 for n in range(1, 4))
print(sum(amounts), sum(amounts))
`, right: '60 0', wrong: ['60 60', '0 60'], why: 'A generator can be used once. After the first sum it is empty.' },
    deep: {
      plain: 'A program that works for ten sales can fail with ten million: memory runs out, or it takes all night. Larger programs do the work in small pieces, use waiting time, and measure where the time goes.',
      like: ['Emptying a truck', [['Carrying everything at once', 'Reading it all into a list'], ['One box after the other', 'A generator'], ['A second person who carries while you wait at the lift', 'Concurrency']], 'A box can be carried back. A generator only goes forward.'],
      example: ['The yearly report', [
        ['First try', 'All sales are read into a list.', [['Memory', '6 GB']]],
        ['Generator', 'One line at a time is read, added up and forgotten.', [['Memory', '20 MB']]],
        ['Measured', 'The profiler shows that most of the time goes into reading dates.', [['Time', '9 minutes']]],
        ['Repaired', 'The dates are read once for each day.', [['Time', '1 minute']]],
      ]],
      myths: [['Python is too slow for this', 'Most slow programs wait or repeat work. Look before you change the language.'], ['Generators are faster', 'They use less memory. The speed is about the same.']],
      remember: 'One piece at a time, and measure before you change.',
      first: ['start/py-classes-project'],
      inside: [
        ['Reading', 'A file is a generator too: a loop over it gives one line at a time.'],
        ['Filtering', 'Generators can be put behind each other. Each takes a value, decides, and hands it on.'],
        ['Adding up', 'Only the end of the chain pulls. Without it nothing runs at all.'],
      ],
      fails: [['The report is empty the second time', 'The generator was used up', 'Call the function again to get a new one, or make a list if it is small.']],
      traps: [['list(sales()) to be on the safe side', 'That puts everything into memory again, and the point is lost.']],
      senior: [['When is Python code no longer the right place for this?', 'When a database can add it up itself. Send the question to the data, and bring back one line.']],
      cost: ['Memory is what you pay for on small cloud machines. Streaming often lets you take the smallest one.'],
      links: [['Generators', 'https://docs.python.org/3/howto/functional.html#generators'], ['The Python profilers', 'https://docs.python.org/3/library/profile.html']],
    },
  },

  // ---------------------------------------------------------------- Git
  'git-setup': {
    title: 'The shop: your first morning',
    summary: 'You join the team of the shop. Tell Git who you are, and look at the repository you cloned.',
    tries: [
      { ask: 'Look at what the clone brought along', lines: [
        ['git status', 'You are on main, and nothing has been changed.'],
        ['git log --oneline', 'The history of the shop came with the clone.'],
        ['git remote -v', 'origin is the address it came from.', ['origin\tgit@github.com:acme/shop.git (fetch)', 'origin\tgit@github.com:acme/shop.git (push)']],
      ] },
      { ask: 'Say who you are, and commit', lines: [
        ['git config --global user.name "Asha"', 'Your commits carry this name from now on.', []],
        ['git config --global user.email "asha@shop.test"', 'And this address.', []],
        ['git switch -c docs/hello', 'A branch of your own.'],
        ['!edit README.md Asha looks after this page.', 'One small change.'],
        ['git commit -am "Name the owner of the page"', 'Your first commit in this repository.'],
      ] },
      { ask: 'A file that is only yours should stay out', quiet: ['git switch -c docs/hello', '!new notes.txt mine'], lines: [
        ['git status', 'Git offers to take notes.txt along.'],
        ['!new .gitignore notes.txt', 'One line with the name of the file.'],
        ['git check-ignore -v notes.txt', 'From now on Git leaves it alone, and tells you which rule says so.', ['.gitignore:1:notes.txt\tnotes.txt']],
      ] },
    ],
    deep: {
      plain: 'Before the first change you need four things: Git on your computer, your name in its settings, a way to sign in to the server, and a copy of the project. You do this once, and then it is forgotten for a long time.',
      like: ['The first day in an office', [['The name badge', 'user.name and user.email'], ['The door key', 'The SSH key'], ['Your copy of the handbook', 'The clone']], 'A door key opens one building. A key for GitHub opens every repository your account may see.'],
      example: ['From nothing to the first push', [
        ['09:00', 'Git is installed.', [['git --version', 'git version 2.54.0']]],
        ['09:05', 'Name and address are set, and the key is on GitHub.'],
        ['09:10', 'git clone brings the shop with three commits.', [['Commits', '3']]],
        ['09:30', 'The first change is on a branch, and the pull request is open.'],
      ]],
      myths: [['Git and GitHub are the same', 'Git is the program on your computer. GitHub is one of several places where teams share repositories.'], ['You need the internet to commit', 'Only for clone, fetch, pull and push. All the rest is on your disk.']],
      remember: 'Configure once, clone, and look around before you change anything.',
      inside: [
        ['Settings', 'They are plain text in ~/.gitconfig. You can open the file and read it.'],
        ['The clone', 'Files, history and the address of the server are in one folder.'],
        ['The first commit', 'It takes your name from the settings at that moment. Later changes do not touch old commits.'],
      ],
      fails: [['“Author identity unknown”', 'Name and address were never set', 'Run the two git config commands, and commit again.']],
      traps: [['Editing on GitHub’s website is enough', 'It is, for a typo. You cannot run or test anything there.']],
      senior: [['How does a new colleague get started in under an hour?', 'With a README that has been tried out: which tools, which commands, which access. Let each new person correct it on their first day.']],
      links: [['Pro Git: first-time setup', 'https://git-scm.com/book/en/v2/Getting-Started-First-Time-Git-Setup'], ['GitHub: set up Git', 'https://docs.github.com/en/get-started/git-basics/set-up-git']],
    },
  },
  'git-release': {
    title: 'The shop: version 1.0',
    summary: 'The shop is good enough for its first customers. Mark the version, and repair it when it breaks.',
    tries: [
      { ask: 'Mark what customers get', lines: [
        ['git log --oneline', 'The latest commit is what you want to release.'],
        ['git tag -a v1.0.0 -m "First release"', 'The tag has a name, a message and a date, and it stays on this commit.'],
        ['git push origin v1.0.0', 'Tags are pushed by name. Now everyone can get exactly this version.'],
      ] },
      { ask: 'main has moved on. Repair version 1.0', quiet: ['git tag v1.0.0', '!team app.py # half of version 2', 'git pull'], lines: [
        ['git switch -c hotfix/tax v1.0.0', 'You start from what customers have. The half of version 2 is not here.'],
        ['!swap prices.py 0.18 0.20', 'The new tax rate.'],
        ['git commit -am "Use the new tax rate"', 'One commit with only the repair.'],
        ['git tag v1.0.1', 'The repaired version has a name of its own.'],
      ] },
      { ask: 'Bring the repair to main as well', quiet: ['git tag v1.0.0', '!team app.py # half of version 2', 'git pull', 'git switch -c hotfix/tax v1.0.0', '!swap prices.py 0.18 0.20', 'git commit -am "Use the new tax rate"'], lines: [
        ['git switch -c fix/tax main', 'A branch from today’s main.'],
        ['git cherry-pick hotfix/tax', 'The repair was copied. Without it, version 2 would have the old rate again.'],
        ['git push -u origin fix/tax', 'It goes to main through a pull request, as always.'],
      ] },
    ],
    deep: {
      plain: 'A release is a promise: this is the version we stand behind. You mark it, so that months later everybody can get exactly this one. When something is wrong with it, you repair that version, and not whatever your team is working on today.',
      like: ['The printing of a book', [['The edition on sale', 'The tag v1.0.0'], ['A slip with a correction', 'The hotfix v1.0.1'], ['The manuscript of the next edition', 'main']], 'Printed books cannot be changed. A web shop is replaced in a minute, and that is why it still needs a name for each version.'],
      example: ['Version 1.0 and its first bug', [
        ['Monday', 'The team tags v1.0.0 and hands it over.', [['Customers', 'v1.0.0']]],
        ['Wednesday', 'main has half of version 2. The tax rate changes.'],
        ['The fix', 'It starts at the tag, and has one commit.', [['Customers', 'v1.0.1']]],
        ['Back to main', 'The same change is copied there, so that version 2 has it too.'],
      ]],
      myths: [['A release is a branch', 'It is a point. A branch can be made from it when repairs are needed.'], ['The version number is a matter of taste', 'In semantic versioning it says what to expect: major breaks, minor adds, patch repairs.']],
      remember: 'Tag what you ship, repair from the tag, and bring the repair back.',
      first: ['start/git-undo'],
      inside: [
        ['The tag', 'An annotated tag is an object of its own, with author, date and message. It points at one commit.'],
        ['The branch from the tag', 'It has the files of that day. Nothing that came later can slip in.'],
        ['The copy', 'cherry-pick applies the change again on another commit. Both have the same message and different ids.'],
      ],
      fails: [['A bug that was repaired is back in the next version', 'The repair never reached main', 'Repair on main first when you can, or check with git log which fixes are missing.']],
      traps: [['A wrong tag can be moved quietly', 'Whoever has fetched it keeps the old one. Make a new version instead.']],
      senior: [['How do you know what is in a release?', 'git log v1.0.0..v1.0.1 lists it. With good commit messages that is nearly the release note.']],
      links: [['git tag', 'https://git-scm.com/docs/git-tag'], ['GitHub: releases', 'https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases']],
    },
  },
  'git-team': {
    title: 'The shop: thirty people, one main',
    summary: 'The team has grown. Protect main, so that nobody can break the shop by accident.',
    tries: [
      { ask: 'Try to push to main directly', quiet: ['!edit README.md Quick change.', 'git commit -am "Quick change"'], lines: [
        ['git push', 'Refused. The rule stands on the server, so it holds for everyone, also for you.'],
      ] },
      { ask: 'Take the way that is open', quiet: ['!edit README.md Quick change.', 'git commit -am "Quick change"'], lines: [
        ['git switch -c docs/quick-change', 'Your commit is on a branch now.'],
        ['git push -u origin docs/quick-change', 'Branches may be pushed.'],
        ['!pr Quick change', 'Checks run, and the owner of the file is asked.'],
        ['!merge', 'Green and approved, so it is on main.'],
      ] },
      { ask: 'Your main still has the commit you could not push. Clean up', quiet: ['!edit README.md Quick change.', 'git commit -am "Quick change"', 'git switch -c docs/quick-change', 'git push -u origin docs/quick-change', '!pr Quick change', '!merge', 'git switch main'], lines: [
        ['git fetch', 'You have the latest state of the server.'],
        ['git reset --hard origin/main', 'main is the same as on the server again. Your change is in it, through the pull request.'],
      ] },
    ],
    deep: {
      plain: 'With three people you can talk about every change. With thirty you cannot. So the repository itself takes over: it checks each change by machine, asks the right person, and lets nothing through that does not fit the rules.',
      like: ['A crossroads that has become a big junction', [['A nod between two drivers', 'Talking about a change'], ['Traffic lights', 'Required checks'], ['Lanes', 'Branches']], 'Traffic lights also stop you at night when nobody comes. Keep the rules few, or people will look for ways around them.'],
      example: ['Three rules, one week', [
        ['Before', 'Someone pushed to main on Friday evening.', [['Shop down', '2 hours']]],
        ['Rule 1', 'main only through a pull request.'],
        ['Rule 2', 'Tests have to be green.', [['Stopped this week', '4 changes']]],
        ['Rule 3', 'One approval from the owner of the files.', [['Shop down', 'never']]],
      ]],
      myths: [['Rules mean that people are not trusted', 'They protect everyone from a tired evening, also the most experienced.'], ['More approvals are safer', 'After the first careful one, each adds little and costs a day.']],
      remember: 'Rules on the server, few, and the same for all.',
      first: ['start/git-branches-prs'],
      inside: [
        ['The push arrives', 'The server compares it with the rules of the branch before it accepts anything.'],
        ['The pull request', 'It collects the proof: checks, approvals, solved comments.'],
        ['The merge', 'It becomes possible when all of it is there. In busy repositories a queue tests the changes one after the other.'],
      ],
      fails: [['People ask an administrator to skip the rules every week', 'A check is slow or often wrong', 'Repair the check. Exceptions should be rare and leave a trace.']],
      traps: [['Administrators are exempt, that is practical', 'Then the most powerful accounts are the unprotected ones. Let the rules count for them as well.']],
      senior: [['Which rule would you add first to a new repository?', 'No direct push to main. All others need the pull request that it brings.']],
      links: [['GitHub: rulesets', 'https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets']],
    },
  },

  // ---------------------------------------------------------------- Cloud
  'cloud-python': {
    title: 'The shop: its code meets the cloud',
    summary: 'The till of the shop saves its receipts in the cloud now, and does not lose one when the network fails.',
    run: { ask: 'Run it, and watch a receipt being saved at the second try', code: py`
answers = ["503 busy", "200 ok"]

def upload(name, text):
    answer = answers.pop(0)
    print(name, "->", answer)
    return answer.startswith("200")

for attempt in range(3):
    if upload("receipts/2041.txt", "Kettle 32.50"):
        print("saved after", attempt + 1, "tries")
        break
`, why: 'The storage was busy for a moment. The program did not give up, and did not go on for ever either.' },
    make: { ask: 'Write key(day, number), so that receipts are sorted by day in the bucket', starter: [], answer: ['def key(day, number):', '    return f"receipts/{day}/{number}.txt"', ''], tail: ['print(key("2026-12-25", 2041))'], expect: ['receipts/2026-12-25/2041.txt'], hint: 'An f-string that begins with receipts/, then day, a slash, the number and .txt.', why: 'Now all receipts of a day can be listed with one prefix.' },
    turn: { ask: 'The storage does not come back. Change tries to 3 and see how long the customer waits', code: py`
tries = 1
waited = 0
for n in range(tries):
    waited += 2 ** n
print("waited", waited, "seconds")
`, sets: 'tries', to: '3', watch: 'waited', why: '1 + 2 + 4 seconds. A customer at the till does not wait longer than that. Put the receipt into a queue instead.' },
    deep: {
      plain: 'So far you have put parts of a cloud together in a drawing. Now your own program uses them. It calls a storage service as it would call a function, with two differences: it has to prove who it is, and the answer may fail to come.',
      like: ['Sending a parcel instead of carrying it upstairs', [['Handing it in at the counter', 'Calling the service'], ['Your identity card', 'The credentials'], ['“Closed, please come back”', 'A 503']], 'A counter has opening hours. A cloud service is nearly always open, and so its failures come as a surprise.'],
      example: ['A receipt on its way', [
        ['The till', 'It makes the name for the file.', [['Key', 'receipts/2026-12-25/2041.txt']]],
        ['Sign-in', 'The library fetches a token for the identity of the till.', [['Valid for', 'about an hour']]],
        ['First try', 'The service is busy.', [['Answer', '503']]],
        ['Second try', 'Saved.', [['Answer', '200']]],
      ]],
      myths: [['Calling the cloud needs special code', 'It is a normal library, installed like any other.'], ['If it worked once, it works', 'Test the bad day too: no network, no rights, a very long list.']],
      remember: 'One client, no keys, and a plan for the call that fails.',
      first: ['start/py-data-web', 'start/cloud-iam'],
      inside: [
        ['The library', 'It turns your call into an HTTPS request with address, signature and body.'],
        ['The service', 'It checks who is calling and whether they may, and only then does the work.'],
        ['The answer', 'A number says how it went: 200 is good, 4xx is your mistake, 5xx is theirs.'],
      ],
      fails: [['It hangs for minutes', 'No time limit was set', 'Set a timeout for each call, and a limit for all tries together.']],
      traps: [['Catch every error and print “failed”', 'Then nobody knows if a role is missing or the network. Keep the message, and retry only what can pass.']],
      senior: [['How do you keep the cloud from creeping into all of your code?', 'One small module knows the library. The rest calls save_receipt(). That can be tested, and replaced.']],
      links: [['Google Cloud: client libraries', 'https://docs.cloud.google.com/apis/docs/cloud-client-libraries'], ['Boto3', 'https://docs.aws.amazon.com/boto3/latest/'], ['Azure SDK for Python', 'https://learn.microsoft.com/en-us/azure/developer/python/sdk/azure-sdk-overview']],
    },
  },
  'cloud-deliver': {
    title: 'The shop: a new version every day',
    summary: 'The shop is changed daily. Send a change on its way to the customers, and see which step stops what.',
    start: 'A colleague changes the price page',
    steps: [
      ['Repository', 'Keeps the code and the description of the infrastructure, with their history.', 'The change is proposed in a pull request', 'Somebody asks who changed the firewall in May'],
      ['Pipeline', 'Builds and tests every change, without anyone clicking.', 'The tests run on a fresh machine', 'A change with a red test is not merged'],
      ['Registry', 'Keeps every built image under a name that does not change.', 'The image of today’s build is stored', 'Yesterday’s image is still there'],
      ['Infrastructure as code', 'Compares the files with the cloud, and creates what is missing.', 'A second database is created from a file', 'A plan shows that a disk would be deleted'],
      ['Release', 'Gives the new version to a few customers first, then to all.', 'Five per cent of visitors see the new page', 'Errors go up, and the old version takes over again'],
    ],
    deep: {
      plain: 'You can build something in the cloud by clicking, once. The second time you will forget a click. A team that changes its shop every day therefore writes everything down in files, and lets machines do the steps between a file and the customer.',
      like: ['A theatre', [['The script', 'The repository'], ['The rehearsal', 'The tests'], ['The preview for a small audience', 'The canary release']], 'A play is shown as rehearsed. A release meets real data, which no test has seen completely.'],
      example: ['A price page, from idea to customer', [
        ['09:00', 'The pull request is open.', [['Tests', 'green']]],
        ['09:40', 'Merged. The pipeline builds one image.', [['Image', 'shop@sha256:9c…']]],
        ['09:50', 'Five per cent of visitors.', [['Errors', '0.1 %']]],
        ['10:10', 'All visitors. Nobody has typed a command on a server.'],
      ]],
      myths: [['This is only for big companies', 'One person profits as well: nothing depends on their memory.'], ['Automation makes mistakes impossible', 'It makes them repeatable, and so they can be found and repaired once.']],
      remember: 'Everything in files, one image, small steps, a way back.',
      first: ['start/git-team'],
      inside: [
        ['One source', 'What is not in the repository does not exist. That goes for code, for infrastructure and for the pipeline itself.'],
        ['One artifact', 'The image is built once and carried through all environments.'],
        ['Two rhythms', 'Infrastructure changes seldom, code often. They get separate pipelines, so that a new text on a page cannot touch the network.'],
      ],
      fails: [['It works in the test and not in production', 'Somebody changed something by hand in one of the two', 'Compare with the files, put the change there, and take away the rights for changes by hand.']],
      traps: [['Begin with the biggest tool', 'A short workflow file is enough for one service. Add a tool when you feel what is missing.']],
      senior: [['What do you automate first?', 'The way back. A team that can undo a release in a minute may take risks. One that cannot has to be afraid of each Friday.']],
      links: [['DORA: continuous delivery', 'https://dora.dev/capabilities/continuous-delivery/'], ['Google Cloud: DevOps', 'https://cloud.google.com/devops'], ['AWS: what is DevOps?', 'https://aws.amazon.com/devops/what-is-devops/']],
    },
  },
  'cloud-data': {
    title: 'The shop: what do we sell?',
    summary: 'Orders, clicks and stock lie in different places. Bring them together, and answer one question every morning.',
    start: 'The buyer asks what to order today',
    steps: [
      ['Collect', 'Takes in data as it arises, and keeps it unchanged.', 'An order arrives as an event', 'The raw file of last May is still there'],
      ['Clean', 'Brings all data into one form, and puts the broken aside.', '“25.12.26” and “2026-12-25” become the same date', 'An order without a product goes to a separate table'],
      ['Store', 'Keeps clean tables in a warehouse, ready for questions.', 'Sales of three years are asked in two seconds', 'The table is divided by day'],
      ['Calculate', 'Works out the agreed numbers, each defined once.', 'Days until sold out = stock divided by sales per day', 'Returns are taken off the sales'],
      ['Show', 'Gives people the answer where they need it.', 'The buyer sees the five products that run out first', 'The page says that the numbers are from 06:00'],
    ],
    deep: {
      plain: 'A shop leaves traces all day: orders, clicks, deliveries. Each lands in another system. Alone, none of them answers “What should we order today?”. This module is about bringing them together, reliably, every day, and turning them into an answer.',
      like: ['A kitchen', [['Vegetables with earth on them', 'Raw data'], ['Washed and cut', 'Clean tables'], ['The plate', 'The dashboard']], 'In a kitchen the raw vegetables are gone afterwards. Raw data is kept, in case the recipe changes.'],
      example: ['Kettles, on Friday', [
        ['Collected', '14 000 events since midnight.', [['Broken', '12']]],
        ['Stored', 'Added to three years of sales.'],
        ['Calculated', '38 in stock, 12 sold each day.', [['Days left', '3.2']]],
        ['Shown', 'Kettles are at the top of the list. The buyer orders 200.'],
      ]],
      myths: [['More data gives better answers', 'A clear question and three clean tables beat a lake that nobody understands.'], ['The dashboard is the project', 'It is the last tenth. Most of the work is cleaning and agreeing.']],
      remember: 'Start with the question, keep the raw data, define each number once.',
      first: ['start/cloud-design', 'start/py-data-web'],
      inside: [
        ['Raw first', 'Data is stored as it came. If a rule was wrong, you calculate again.'],
        ['Layers', 'Raw, clean, ready for use. Each layer is made only from the one before it.'],
        ['The clock', 'Something starts the chain and notices when a link did not run.'],
      ],
      fails: [['The numbers are different from yesterday, for the same day', 'Late orders came in', 'Say from when a day counts as final, and calculate the last days again.']],
      traps: [['Ask the shop’s own database', 'A big question then slows down the checkout. Ask a copy.']],
      senior: [['Who owns the data?', 'The team that produces it. They know what a field means. The data team gives them tools and rules, and does not repair their data in secret.']],
      links: [['Google Cloud: data warehouse with BigQuery', 'https://docs.cloud.google.com/architecture/big-data-analytics/data-warehouse'], ['AWS: analytics lens', 'https://docs.aws.amazon.com/wellarchitected/latest/analytics-lens/analytics-lens.html']],
    },
  },
  'cloud-operate': {
    title: 'The shop: Friday, 19:00',
    summary: 'The shop is live and it is the busiest evening. Work out if it is well, and what to do if not.',
    run: { ask: 'Run it, and see which minute should wake somebody', code: py`
minutes = [("19:00", 1000, 1), ("19:01", 1040, 2), ("19:02", 980, 74), ("19:03", 990, 81)]
bad_in_a_row = 0
for time, requests, errors in minutes:
    share = round(errors / requests * 100, 1)
    bad_in_a_row = bad_in_a_row + 1 if share > 2 else 0
    print(time, share, "%", "WAKE SOMEBODY" if bad_in_a_row == 2 else "")
`, why: 'One bad minute can be chance. Two in a row are a problem, so the alarm waited for the second.' },
    make: { ask: 'Print the availability of the evening in per cent, rounded to 2 digits', starter: ['requests, errors = 240_000, 480', ''], answer: ['print(round((requests - errors) / requests * 100, 2))'], expect: ['99.8'], hint: 'Good requests are all requests minus errors. Divide by all, times 100.', why: '99.8 sounds good. With a goal of 99.9 it is twice as many errors as allowed.' },
    turn: { ask: 'The alarm goes off at 2 per cent. Somebody finds it annoying. Change limit to 10', code: py`
limit = 2
share_of_errors = 7.6
alarm = share_of_errors > limit
print("alarm:", alarm)
`, sets: 'limit', to: '10', watch: 'alarm', why: 'It is quiet now, and one in thirteen customers cannot pay. Repair the cause of false alarms, not the alarm.' },
    deep: {
      plain: 'A program that is finished has its life still ahead of it. It has to run every day, also when nobody is looking. Running it means: know how it is, hear early when something goes wrong, be able to help it, and get better each time.',
      like: ['Looking after a patient', [['Pulse and temperature', 'Measurements'], ['The bell at the bed', 'The alarm'], ['First aid before the diagnosis', 'Stopping the damage']], 'A patient can say where it hurts. A system says only what you taught it to measure.'],
      example: ['19:00 to 19:25', [
        ['19:02', 'Errors jump to 7.6 per cent.', [['Orders/min', '41 → 9']]],
        ['19:04', 'The alarm calls the person on duty.'],
        ['19:09', 'The dashboard shows that the release of 18:58 is to blame. It is taken back.', [['Orders/min', '43']]],
        ['Monday', 'The team adds a test, and no more releases go out on Friday evenings without a canary.'],
      ]],
      myths: [['With a good cloud, nobody has to be on call', 'The cloud keeps its machines running. Your code is your business.'], ['A dashboard is monitoring', 'Nobody looks at it at three in the morning. An alarm does.']],
      remember: 'See it, stop it, learn from it.',
      first: ['start/cloud-design', 'start/cloud-deliver'],
      inside: [
        ['Measurements', 'Numbers over time, such as errors per minute. They say that something is wrong.'],
        ['Logs', 'Lines about single events. They say what happened.'],
        ['Traces', 'The way of one request through all services. They say where.'],
        ['The alarm', 'It joins a measurement with a limit, a duration, and a person who can do something.'],
      ],
      fails: [['Customers call before the alarm does', 'You measure machines and not orders', 'Set an alarm on orders per minute compared with the same hour last week.']],
      traps: [['Log everything, one never knows', 'It costs money and hides the important line. Log decisions and errors, with an id for each request.']],
      senior: [['What do you want before a service goes live?', 'A goal, two alarms, a page with the most common repairs, a restore that has been tried, and a name. That fits on one sheet.']],
      links: [['Google SRE: monitoring distributed systems', 'https://sre.google/sre-book/monitoring-distributed-systems/'], ['OpenTelemetry: observability primer', 'https://opentelemetry.io/docs/concepts/observability-primer/']],
    },
  },
  'ai-build': {
    title: 'Returns assistant: give it a real model',
    summary: 'Until now the assistant was an idea. Put the first version together: a question goes in, a rule is looked up, an answer comes out.',
    run: { ask: 'Run it, and see the three parts work together. A function stands in for the model', code: py`
POLICY = "Goods can be returned within 30 days."

def model(prompt):
    days = [int(w) for w in prompt.split() if w.isdigit()][-1]
    return "Yes, you can return it." if days <= 30 else "Sorry, that is too late."

def assistant(question):
    prompt = f"Policy: {POLICY}\nCustomer: {question}"
    return model(prompt)

print(assistant("I bought a kettle 12 days ago"))
print(assistant("I bought a kettle 45 days ago"))
`, why: 'Your program put the policy and the question together. The model saw nothing else.' },
    make: { ask: 'Build the prompt: the word Policy, a colon and the rule, a new line, then Customer and the question', starter: ['policy = "30 days"', 'question = "Too late?"', ''], answer: ['prompt = f"Policy: {policy}\\nCustomer: {question}"', 'print(prompt)'], expect: ['Policy: 30 days', 'Customer: Too late?'], hint: 'An f-string with \\n between the two parts.', why: 'What stands in the prompt decides the answer. You build it, piece by piece.' },
    turn: { ask: 'The shop changes its rule. Change policy_days to 60', code: py`
policy_days = 30
bought_days_ago = 45
allowed = bought_days_ago <= policy_days
print("return allowed:", allowed)
`, sets: 'policy_days', to: '60', watch: 'allowed', why: 'The rule lives in your data, not in the model. So a change takes effect with the next question.' },
    deep: {
      plain: 'An assistant is an ordinary program with one unusual function in it: the call to a model. Before the call, your code collects what the model needs. After it, your code checks what came back. This module builds these pieces one after another.',
      like: ['A new colleague on the first day', [['You hand over the folder with the rules', 'The prompt'], ['They write a draft', 'The answer of the model'], ['You read it before it is sent', 'The check in your code']], 'A colleague remembers tomorrow what you said today. The model starts from zero with every call.'],
      example: ['“Can I return this?”', [
        ['Collect', 'Rule and order are looked up.', [['Order', '12 days old']]],
        ['Ask', 'The model gets both, and the question.', [['Tokens', '412']]],
        ['Check', 'The answer names a deadline, and it is the right one.'],
        ['Send', 'The customer reads one sentence.', [['Answer', 'Yes, until 13 January']]],
      ]],
      myths: [['You have to train a model of your own', 'Nearly always a ready model with the right text in the prompt is enough.'], ['The model is the hard part', 'It is one line. Data, checks and tests are the work.']],
      remember: 'Collect, ask, check, and only then send.',
      first: ['start/ai-models', 'start/ai-agents'],
      inside: [
        ['Before', 'Your code picks what matters for this question. Too much text costs money and distracts.'],
        ['During', 'One request over the network. It can be slow or fail, like any other.'],
        ['After', 'The form is checked, then the content, then somebody or something acts on it.'],
      ],
      fails: [['The assistant invents a rule', 'The policy was not in the prompt', 'Print the prompt that was sent. In most cases, you see the reason there.']],
      traps: [['Begin with an agent and ten tools', 'Begin with one call and one rule. Add a tool when a question needs it.']],
      senior: [['What do you build first, the assistant or the test?', 'Ten questions with right answers. They take an hour, and from then on each change shows whether it helped.']],
      links: [['Anthropic: building effective agents', 'https://www.anthropic.com/engineering/building-effective-agents'], ['Claude: get started', 'https://platform.claude.com/docs/en/get-started']],
    },
  },
  'ai-measure': {
    title: 'Returns assistant: is it any good?',
    summary: 'Everybody has an opinion about the assistant. Put ten questions to it, and turn opinions into a number.',
    run: { ask: 'Run it, and see which kind of question it gets wrong', code: py`
def assistant(days, used):
    return "yes" if days <= 30 else "no"

cases = [(5, False, "yes"), (29, False, "yes"), (31, False, "no"), (5, True, "ask a person"), (40, True, "no")]
good = 0
for days, used, right in cases:
    answer = assistant(days, used)
    good += answer == right
    print(days, used, answer, "" if answer == right else f"<- should be: {right}")
print(f"{good}/{len(cases)}")
`, why: 'Four of five is not the interesting part. The wrong one tells you what to build next: it does not know about used goods.' },
    make: { ask: 'Print the share of good answers as a percentage without decimals', starter: ['results = [True, True, False, True, True, True, False, True]', ''], answer: ['print(f"{sum(results) / len(results):.0%}")'], expect: ['75%'], hint: 'sum(results) counts the True ones. Divide by len(results), and format with :.0%.', why: 'With eight cases, one more or less is already 12 points. For small differences you need more cases.' },
    turn: { ask: 'The team wants to go live from 90 per cent. Change good to 28', code: py`
good, cases = 26, 30
good = 26
ready = good / cases >= 0.9
print("ready:", ready)
`, sets: 'good', to: '28', watch: 'ready', why: 'The limit was agreed before the test. If you choose it afterwards, it always fits.' },
    deep: {
      plain: 'After an hour with an assistant, everybody says something different: “great”, “it told me nonsense”. Both are true for the questions they asked. To know if a change makes it better, you need the same questions every time, and an answer that everyone agrees is right.',
      like: ['A driving test', [['The same route for everybody', 'The set of cases'], ['The list of the examiner', 'What a good answer has to contain'], ['A red light: failed', 'A rule that may never be broken']], 'A driver has the licence for life. An assistant has to take the test again with each change.'],
      example: ['Thirty questions on Monday', [
        ['Collected', 'Taken from real mails, without names.', [['Cases', '30']]],
        ['Run', 'The assistant answers all of them in a minute.', [['Good', '24']]],
        ['Sorted', 'Of six wrong ones, four are about used goods.', [['Biggest group', '4 of 6']]],
        ['Improved', 'One paragraph is added to its rules.', [['Good', '28']]],
      ]],
      myths: [['You cannot measure text', 'You can measure whether it names the right deadline, stays with the policy, and is short enough.'], ['Users will tell us', 'Few do. Most just leave.']],
      remember: 'Same questions, agreed answers, before and after each change.',
      first: ['start/ai-build', 'start/ai-rag'],
      inside: [
        ['Cases', 'Easy ones, hard ones, and some that it must refuse.'],
        ['Checks', 'Code for facts, a second model for tone, people for a sample.'],
        ['Groups', 'The number says how good. The groups of failures say what to do.'],
      ],
      fails: [['The number goes up, and users complain more', 'The cases are not what people ask', 'Exchange a few cases each week for real ones that failed.']],
      traps: [['Try five questions by hand after each change', 'You will choose those that work. Let a program run all of them.']],
      senior: [['How many cases do you need?', 'Thirty show big differences, a few hundred show small ones. Begin with thirty good ones today.']],
      links: [['Claude: develop tests', 'https://platform.claude.com/docs/en/test-and-evaluate/develop-tests'], ['OpenAI: evaluation best practices', 'https://developers.openai.com/api/docs/guides/evaluation-best-practices']],
    },
  },
  'ai-media': {
    title: 'Returns assistant: a photo arrives',
    summary: 'A customer does not write what is broken. They send a photo, or call. Turn both into the same form that your program understands.',
    run: { ask: 'Run it, and see three ways in and one way on', code: py`
def from_text(text):
    return {"order": "2041", "problem": text}

def from_photo(labels):
    return {"order": labels.get("order number"), "problem": labels["damage"]}

def from_call(words):
    number = "".join(w for w in words.split() if w.isdigit())
    return {"order": number, "problem": "said on the phone"}

print(from_text("The handle is broken"))
print(from_photo({"damage": "cracked glass"}))
print(from_call("it is order 2 0 4 1 please"))
`, why: 'All three became the same kind of record. In the photo there was no order number, so it says None and does not guess.' },
    make: { ask: 'List the fields that are missing, so that the assistant can ask for them', starter: ['case = {"order": None, "problem": "cracked glass", "date": None}', ''], answer: ['print([k for k, v in case.items() if v is None])'], expect: ["['order', 'date']"], hint: 'Go through case.items(), and keep the keys whose value is None.', why: 'It asks exactly for what is missing. Nobody has to tell the whole story again.' },
    turn: { ask: 'On the phone, the assistant needs 1 400 ms before it says something. Change first_sound to 450', code: py`
first_sound = 1400
patience = 800
caller_says_hello_again = first_sound > patience
print("Hello? Are you there?", caller_says_hello_again)
`, sets: 'first_sound', to: '450', watch: 'caller_says_hello_again', why: 'In writing, 1 400 ms would be fast. Each way of talking has a rhythm of its own.' },
    deep: {
      plain: 'People do not think in text fields. They take a photo, talk, or send a screenshot. Models can read all of that by now. The task is always the same: turn it into fields that your program can check, and answer in the way the person has chosen.',
      like: ['The reception of a repair shop', [['One brings the thing, one calls, one writes', 'Photo, voice, text'], ['The same form for all', 'One record with fields'], ['“I cannot read this number”', 'None instead of a guess']], 'At the reception somebody turns the thing around. A model sees only the one photo.'],
      example: ['A photo of a broken glass', [
        ['Received', 'A photo without a word.', [['Pixels', '4032 × 3024']]],
        ['Read', 'A crack in the glass, brand visible.', [['order', 'None']]],
        ['Asked', '“I see a crack in the glass. What is your order number?”'],
        ['Solved', 'The number arrives, and the exchange is on its way.', [['Messages', '3']]],
      ]],
      myths: [['With pictures, words are not needed any more', 'A photo shows the damage and not what the customer wants: money or a new one.'], ['A talking assistant is a chatbot with a voice', 'It must be fast, brief, and able to be interrupted.']],
      remember: 'Many ways in, one record, and ask for what is missing.',
      first: ['start/ai-build', 'agentic/structured-output'],
      inside: [
        ['In', 'A picture or sound becomes tokens beside the text.'],
        ['Middle', 'Fields with types. From here on, everything is ordinary code.'],
        ['Out', 'Text, voice or a picture. What a machine has made is marked as such.'],
      ],
      fails: [['The assistant is sure of an order number that does not exist', 'It guessed blurred digits', 'Allow “not readable”, and compare the number with the order system.']],
      traps: [['Store every photo and every call, just in case', 'They hold faces, voices and homes. Keep the fields, and delete the original when its time is over.']],
      senior: [['Which way in do you build first?', 'The one people already use when they write to you. If half of the mails have a photo, begin with photos.']],
      links: [['Claude: vision', 'https://platform.claude.com/docs/en/build-with-claude/vision'], ['Google: People + AI Guidebook', 'https://pair.withgoogle.com/guidebook/']],
    },
  },
  'erp-produce': {
    title: 'The laptop: built before it was bought',
    summary: 'One laptop, from the wish for it to the closed books. Before the company could buy it, somebody had to make it. Look into that factory.',
    start: 'The factory needs 100 laptops by the end of March',
    steps: [
      ['Plan', 'Compares what is needed with what is there.', 'See that 100 laptops and 80 screens are missing', 'Propose a start on 12 March, because assembly takes a week'],
      ['Buy parts', 'Gets what the factory does not make itself.', 'Order 80 screens', 'Remind the supplier of the batteries'],
      ['Make', 'Turns parts into laptops, step by step.', 'Screw screen and board into the case', 'Report two laptops as scrap'],
      ['Check', 'Finds mistakes before the customer does.', 'Switch on each laptop, and let it run for an hour', 'Send one with a dead pixel back to the line'],
      ['Calculate', 'Says what it really cost.', 'Add parts, hours and electricity', 'Explain why each laptop cost 20 dollars more than planned'],
    ],
    deep: {
      plain: 'When you order a laptop, you see a price and a date. Behind them stands a factory that has to have 61 parts at the right place, on the right day, and people who know what to do. An ERP holds this together. And at the end it answers the question whether it was worth it.',
      like: ['Cooking for thirty guests', [['Who comes, and what is in the fridge?', 'The plan'], ['Shopping list and recipe', 'Bill of materials and routing'], ['What did the evening cost?', 'The calculation']], 'For guests you cook once. A factory does it every day, and a wrong recipe costs money each time.'],
      example: ['100 laptops in March', [
        ['1 March', 'Planning finds what is missing.', [['Screens', '80']]],
        ['12 March', 'All parts are there, and the order is released.', [['Planned cost', '$520']]],
        ['19 March', 'Assembled, checked, stored.', [['Good', '98']]],
        ['31 March', 'The order is settled.', [['Actual cost', '$540']]],
      ]],
      myths: [['Production is a matter for the factory hall', 'It needs purchasing, warehouse, quality and accounting. One late part stops everyone.'], ['A machine that always runs is good', 'If it makes things nobody has ordered, it only fills the warehouse.']],
      remember: 'Plan, get the parts, make, check, calculate.',
      first: ['start/erp-supply'],
      inside: [
        ['Two lists', 'The bill of materials says of what. The routing says how, where and how long.'],
        ['One order', 'It joins both with a quantity and a date, and collects the costs.'],
        ['Several ways', 'Single orders, a steady flow, recipes, or variants by customer wish. You choose by product.'],
      ],
      fails: [['The line stands still, and all laptops lack the same screw', 'The stock in the system was wrong', 'Count cheap parts too. The cheapest one can stop the dearest product.']],
      traps: [['Begin production early, to be safe', 'Then money lies in half-finished goods, and changes come too late. Begin when it is needed.']],
      senior: [['Which one number shows whether a factory is under control?', 'The share of orders finished on the promised day in full. To be good at it, everything else has to work as well.']],
      links: [['SAP: discrete and process manufacturing', 'https://help.sap.com/docs/SAP_S4HANA_CLOUD/2bba750d1e124e1ea2a039bb1cd9b6c5/26ebed4e2dc24f5ea06491950d3b1b72.html'], ['Infor LN: manufacturing user guide', 'https://docs.infor.com/ln/2026.x/en-us/lnolh/timanufactug/default.html']],
    },
  },
  'erp-people': {
    title: 'The laptop: who gets it, and what may they do with it?',
    summary: 'The laptop is on the desk. Now a person starts work with it. See what has to happen, so that they can do their work and nothing more.',
    run: { ask: 'Run it, and see what Priya can do on her first day', code: py`
roles = {"planner": ["see stock", "change plan"], "buyer": ["see stock", "order goods"]}
people = {"Priya": "planner"}

def may(person, task):
    return task in roles.get(people.get(person), [])

print("Priya changes the plan:", may("Priya", "change plan"))
print("Priya orders goods:", may("Priya", "order goods"))
print("A stranger sees stock:", may("Stranger", "see stock"))
`, why: 'Rights belong to the role, and the person has the role. Who is not known, may do nothing.' },
    make: { ask: 'Priya moves to purchasing. Print which rights go and which come, each sorted', starter: ['old = {"see stock", "change plan"}', 'new = {"see stock", "order goods"}', ''], answer: ['print("gone:", sorted(old - new))', 'print("new:", sorted(new - old))'], expect: ["gone: ['change plan']", "new: ['order goods']"], hint: 'With sets, old - new is what is only in the old one.', why: 'The first line is the one that is forgotten in practice.' },
    turn: { ask: 'Priya has left the company, but her account is still open. Change active to False', code: py`
active = True
password_right = True
can_sign_in = active and password_right
print("can sign in:", can_sign_in)
`, sets: 'active', to: 'False', watch: 'can_sign_in', why: 'The password is still right, and that no longer matters. Block the account on the last day, before anything else.' },
    deep: {
      plain: 'A system is only as good as the people who use it. They need an account, the right rights, and somebody who shows them how. If they have too few rights, they cannot work. If they have too many, a mistake or a thief can do great damage. This module is about the middle.',
      like: ['The first day in a hotel kitchen', [['A key for the kitchen, not for the safe', 'Rights by role'], ['A colleague shows the way', 'Training'], ['The key is given back at the end', 'The last working day']], 'A key is one thing that you can hold in your hand. Rights are spread over many systems.'],
      example: ['Priya starts on 1 May', [
        ['Before', 'HR creates her record with the role planner.', [['Role', 'planner']]],
        ['First day', 'Laptop and account are ready.', [['Rights', '6']]],
        ['First week', 'She practises three tasks with a key user.', [['Alone', '3 of 3']]],
        ['October', 'She moves, and her rights move with her.', [['Rights', '7']]],
      ]],
      myths: [['More rights show more trust', 'They only bring more risk, for her as well.'], ['Training is a cost', 'Each wrong posting costs more than the hour that would have prevented it.']],
      remember: 'Right person, right role, right help, and an end.',
      first: ['start/erp-basics'],
      inside: [
        ['One source', 'HR knows first who comes and goes. All other systems should learn it from there.'],
        ['Roles', 'A role follows a job, not a person. Then a new colleague is ready in a minute.'],
        ['Pairs', 'Some rights are dangerous only together. A check looks for these before a role is given.'],
      ],
      fails: [['A new colleague cannot work for a week', 'Everybody waited for a ticket', 'Tie account and role to the hire date in HR.']],
      traps: [['Give them the same rights as Omar', 'Omar has collected rights for ten years. Give the role.']],
      senior: [['What would you automate first?', 'The last day. A person who cannot work yet will call. An account that is still open does not.']],
      links: [['SAP: Employee Central integration', 'https://help.sap.com/docs/successfactors-employee-central-integration-to-business-suite'], ['NIST: least privilege', 'https://csrc.nist.gov/glossary/term/least_privilege']],
    },
  },
}

const free = (t: Task): Task => ({ ...t, weight: 0 })

/** The opener of a module, or nothing when it is not one of these. */
export function startOf(module: string): Project | undefined {
  const s = STARTS[module]
  if (!s) return undefined
  const base = { title: s.title, summary: s.summary }
  if ('tries' in s) {
    const named = [['run', 'observe', 'Look around'], ['make', 'build', 'Do it once'], ['turn', 'experiment', 'Try it another way']] as const
    return { ...base, bench: 'git', tasks: s.tries.map(({ ask, ...run }, i): Task => ({ kind: 'gittry', id: named[i][0], phase: named[i][1], name: named[i][2], ask, run })) }
  }
  if ('steps' in s) {
    const { modules, run, make, turn } = stepsParts(`start/${module}`, s.start, s.steps)
    return { ...base, bench: 'landscape', modules, tasks: [run, free(make), turn] }
  }
  return {
    ...base,
    bench: 'python',
    tasks: [{ kind: 'watch', id: 'run', phase: 'observe', name: 'Run it once', target: 'run', ask: s.run.ask, code: s.run.code, why: s.run.why }, free(writeTask('make', s.make)), free(turnTask('turn', s.turn))],
  }
}

export const startDepth = (id: string): Depth | undefined => {
  const s = STARTS[id.replace('start/', '')]
  return s && toDepth(s.deep)
}
