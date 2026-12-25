import { py } from './kit'
import type { CodeDef } from './kit'

const base = { kind: 'code', module: 'py-tools', topics: ['python'] } as const satisfies Partial<CodeDef>

/** Working like a professional: files, environments, tests, logs, checks and releases. */
export const TOOLS: CodeDef[] = [
  {
    ...base,
    topics: ['python'],
    id: 'python/own-modules',
    title: 'Split a program into files',
    summary: 'Move functions into a file of their own, and import them where you need them.',
    idea: [
      'Every .py file is a module. import runs that file once and gives you a name for it. A folder with modules in it is a package.',
      'When a file is run directly, Python sets its __name__ to "__main__". When it is imported, __name__ is the name of the file. That is how a file can be both a program and a library.',
    ],
    run: {
      ask: 'Run it, and watch a file being written and then imported',
      code: py`
from pathlib import Path
Path("prices.py").write_text("TAX = 0.2\ndef gross(net):\n    return net * (1 + TAX)\n")

import prices
print(prices.TAX)
print(prices.gross(100))
`,
      why: 'prices.py ran once, during import. After that its names are reached through prices, with a dot.',
    },
    guess: { code: py`
import math
from math import sqrt as root
print(root(16))
print(math.floor(2.9))
`, expect: ['4.0', '2'], why: 'from ... import takes one name out of the module, and as gives it another name.' },
    write: [{
      ask: 'shop.py is there already. Import only its function total, and print total([4, 6])',
      starter: ['from pathlib import Path', 'Path("shop.py").write_text("def total(xs):\\n    return sum(xs)\\n")', ''],
      answer: ['from shop import total', 'print(total([4, 6]))'],
      expect: ['10'],
      hint: 'The line is: from <file without .py> import <name>. Then call the function by its name.',
      why: 'Your program uses the function and does not have to know how it is written.',
    }],
    turn: { ask: 'The module prints something when it is loaded. It is imported twice. What is printed?', code: py`
from pathlib import Path
Path("loud.py").write_text("print('loading')\n")
import loud
import loud
print("done")
`, right: 'loading / done', wrong: ['loading / loading / done', 'done'], why: 'Python keeps loaded modules in sys.modules. The second import only finds the module that is there.' },
    real: { note: 'A small project on disk. The code that starts the program stands behind the __main__ check.', shell: false, lines: py`
# shop/
#   pyproject.toml
#   src/shop/__init__.py
#   src/shop/prices.py
#   tests/test_prices.py

# src/shop/prices.py
def gross(net):
    return net * 1.2

if __name__ == "__main__":
    print(gross(100))
` },
    qs: [
      ['What does the block under if __name__ == "__main__": do when another file imports this one?', 'Nothing, it is skipped', 'It runs first', 'It stops with an error', 'On import, __name__ is the module’s own name, so the test is false.'],
      ['Your file is called random.py and import random behaves strangely. Why?', 'Python finds your file before the library’s', 'The library is broken', 'random needs pip install', 'The folder of the program is searched first. Never name a file like a standard module.'],
      ['Two modules import each other and one fails with ImportError. What is the best repair?', 'Move what both need into a third module', 'Import both twice', 'Put everything back into one file', 'A circle of imports means the borders are in the wrong place. A shared module opens the circle.'],
    ],
    terms: [['Module', 'One .py file that can be imported.'], ['Package', 'A folder of modules under one name.'], ['Import', 'Loads a module once and gives you a name for it.'], ['__name__', 'The module’s name, or "__main__" in the file you started.']],
    deep: {
      plain: 'A program that grows in one file becomes hard to read. Python lets you put functions that belong together into a file of their own and use them from any other file with import. Each file then has one subject, and can be tested alone.',
      like: ['A kitchen with labelled drawers', [['A drawer', 'A module'], ['The label on it', 'Its name in import'], ['Taking out one knife', 'from drawer import knife']], 'A drawer does nothing when you open it. A module runs all of its lines the first time it is imported.'],
      example: ['The till gets a price file', [
        ['Before', 'till.py has 300 lines: prices, receipts, and questions to the user.'],
        ['Cut', 'gross() and TAX move to prices.py. Nothing else moves.', [['File', 'prices.py'], ['Holds', 'TAX, gross()']]],
        ['Import', 'till.py starts with from prices import gross and works as before.'],
        ['Reuse', 'The monthly report imports the same function, so tax is written in one place.'],
      ]],
      myths: [['import copies the code into my file', 'It runs the module once and gives you a name for it. The code stays where it is.'], ['Every function needs its own file', 'Put things together that change together. A handful of functions in one module is normal.']],
      remember: 'One file, one subject, and import what you need by name.',
      first: ['python/your-first-functions'],
      inside: [
        ['Look in the cache', 'Python first asks sys.modules whether the module is loaded already. If so, import is only a lookup.'],
        ['Search the path', 'If not, it goes through sys.path in order: the folder of the program, then the standard library, then installed packages.'],
        ['Run the file', 'The file is compiled to bytecode, which is kept in __pycache__, and its lines run from top to bottom in a new namespace.'],
        ['Bind the name', 'import x binds the module. from x import y binds only y, and the module is loaded in full all the same.'],
      ],
      fails: [['ModuleNotFoundError for your own package', 'The program was started from a folder that is not on the path', 'Install the project in its environment (uv sync, or pip install -e .) and run it with python -m shop.']],
      traps: [['from module import * saves typing', 'It hides where names come from, and a new name in the module can replace one of yours.']],
      senior: [['Why do many projects use a src folder?', 'With src/, tests cannot import the package by accident from the working folder. They use the installed one, so a file missing from the package shows up in tests and not at the customer.']],
      links: [['Python tutorial: modules', 'https://docs.python.org/3/tutorial/modules.html'], ['src layout and flat layout', 'https://packaging.python.org/en/latest/discussions/src-layout-vs-flat-layout/']],
    },
  },
  {
    ...base,
    topics: ['python'],
    id: 'python/environments',
    title: 'Install packages without breaking other projects',
    summary: 'Give each project its own environment, write down what it needs, and lock the exact versions.',
    idea: [
      'pip installs packages from PyPI, the public index. A virtual environment is a folder with its own Python and its own packages, so two projects can use two versions of the same library.',
      'pyproject.toml says what a project needs, such as requests>=2.34. A lock file says which exact versions were chosen, so everyone gets the same. uv is one fast tool that does all of it: Python itself, the environment, the packages and the lock.',
    ],
    run: {
      ask: 'Run it, and see what a project file holds',
      code: py`
import tomllib
text = """
[project]
name = "till"
requires-python = ">=3.15"
dependencies = ["requests>=2.34", "rich"]
"""
project = tomllib.loads(text)["project"]
for need in project["dependencies"]:
    print(project["name"], "needs", need)
`,
      why: 'pyproject.toml is plain TOML. tomllib in the standard library reads it, and so do pip and uv.',
    },
    write: [{
      ask: 'Print only the package names from this list, without the versions',
      starter: ['needs = ["requests==2.34.2", "rich==15.0.0"]', ''],
      answer: ['for need in needs:', '    print(need.split("==")[0])'],
      expect: ['requests', 'rich'],
      hint: 'Loop over needs. split("==") cuts a text in two, and [0] is the first part.',
      why: 'name==version is how requirements files pin one exact version.',
    }],
    turn: { ask: 'A version is text here. Which one does Python call bigger?', code: ['a = "2.9"', 'b = "2.10"', 'print(a > b)'], right: 'True', wrong: ['False', 'It stops with a TypeError'], why: 'Text is compared letter by letter, and 9 is above 1. Installers compare the parts as numbers, so for them 2.10 is newer.' },
    real: { note: 'The same day with uv, and with the tools that come with Python.', shell: true, lines: py`
$ uv init till          # makes pyproject.toml
$ uv add requests       # adds it, locks it, installs it
$ uv run main.py        # runs in the project's environment

$ python -m venv .venv  # the same by hand
$ source .venv/bin/activate      # Windows: .venv\Scripts\activate
$ python -m pip install requests
` },
    qs: [
      ['Which files of a uv project belong in Git?', 'pyproject.toml and uv.lock', 'Only .venv', '.venv and uv.lock', 'The two files describe the environment. .venv can be built again from them at any time.'],
      ['pip says “externally-managed-environment”. What do you do?', 'Make a virtual environment and install there', 'Use --break-system-packages', 'Reinstall the operating system’s Python', 'The system’s own tools use that Python. A virtual environment leaves it alone.'],
      ['It works for you, and a colleague gets another version of a library. What was missing?', 'A lock file', 'A longer README', 'A newer Python', 'A range such as >=2.34 allows many versions. The lock names the one that was tested.'],
    ],
    terms: [['Virtual environment', 'A folder with a Python and packages for one project.'], ['pyproject.toml', 'The file that says what a project is and what it needs.'], ['Lock file', 'The exact versions that were chosen, for everyone.'], ['PyPI', 'The public index that packages are installed from.']],
    deep: {
      plain: 'Most programs use code that others wrote. That code comes in packages with versions. If every project on a computer shared one set of packages, an update for one would break another. So each project gets its own set, and a file that lists it.',
      like: ['A toolbox for each building site', [['One box per site', 'One environment per project'], ['The packing list in the lid', 'pyproject.toml'], ['Serial numbers of the tools', 'The lock file']], 'A real toolbox is expensive to copy. An environment can be thrown away and rebuilt in seconds.'],
      example: ['Two projects, one library', [
        ['The old report', 'It was written for pandas 2 and still works.', [['Project A', 'pandas 2.x']]],
        ['The new report', 'It wants pandas 3, where some old calls are gone.', [['Project B', 'pandas 3.x']]],
        ['One environment', 'Installing pandas 3 would break project A.'],
        ['Two environments', 'Each has its own folder .venv, and both keep working.'],
      ]],
      myths: [['Activating is what makes an environment work', 'It only puts its python first on your PATH. uv run, or .venv/bin/python, works without it.'], ['requirements.txt is out of date', 'It still works and is widely used. pyproject.toml is the standard place for what a project needs.']],
      remember: 'Describe what you need in pyproject.toml, lock it, and never install into the system’s Python.',
      inside: [
        ['Resolve', 'The tool reads what you ask for and what each package asks for, and looks for versions that suit all of them.'],
        ['Lock', 'The result goes into the lock file with versions and hashes. uv.lock covers all operating systems in one file.'],
        ['Fetch', 'Packages come as wheels, which are ready to use. A source package has to be built first, and may need a compiler.'],
        ['Install', 'The files go into site-packages of the environment. Python finds them there because of the file pyvenv.cfg beside it.'],
      ],
      fails: [['ModuleNotFoundError right after pip install', 'pip belongs to another Python than the one that runs', 'Use python -m pip, or uv run, so both are the same Python.']],
      traps: [['Copying .venv to another computer works', 'It holds fixed paths and files for one system. Copy pyproject.toml and the lock, and build it there.']],
      senior: [['Should a library pin exact versions?', 'No. A library gives ranges, because it has to live beside others. An application locks everything, because it is the last one to decide.']],
      security: ['Anyone can publish on PyPI under a name that looks like a known one. Check the name and the project page before you add a package.'],
      links: [['uv: working on projects', 'https://docs.astral.sh/uv/guides/projects/'], ['Python docs: venv', 'https://docs.python.org/3/library/venv.html'], ['Writing pyproject.toml', 'https://packaging.python.org/en/latest/guides/writing-pyproject-toml/']],
    },
  },
  {
    ...base,
    topics: ['python'],
    id: 'python/testing',
    title: 'Test your code with pytest',
    summary: 'Write small functions that check your code, and let pytest find and run them.',
    idea: [
      'A test calls your code with known values and says what must come out. pytest runs every function whose name starts with test_ in files called test_*.py, and a plain assert is enough.',
      'Test the edges: zero, empty, the limit itself, and bad input. Those are where mistakes live, not in the middle.',
    ],
    run: {
      ask: 'Run a tiny test runner, and watch what it does with a failing test',
      code: py`
def discount(total):
    return total * 0.9 if total > 100 else total

def test_small():
    assert discount(50) == 50

def test_limit():
    assert discount(100) == 90

for test in [test_small, test_limit]:
    try:
        test()
        print("PASS", test.__name__)
    except AssertionError:
        print("FAIL", test.__name__)
`,
      why: 'The rule says “from 100”, and the code says > 100. The test on the limit found it. pytest does the same as this loop, with better messages.',
    },
    write: [
      {
        ask: 'Write test_empty. It asserts that average([]) is 0',
        starter: ['def average(xs):', '    return sum(xs) / len(xs) if xs else 0', ''],
        answer: ['def test_empty():', '    assert average([]) == 0', ''],
        tail: ['test_empty()', 'print("PASS")'],
        expect: ['PASS'],
        hint: 'def test_empty(): and one line below it: assert average([]) == 0.',
        why: 'An empty list is the case that is forgotten most. Now it is written down.',
      },
      {
        ask: 'Check several cases at once: print PASS for each pair where double(value) gives expected',
        starter: ['def double(n):', '    return n * 2', '', 'cases = [(0, 0), (2, 4), (-3, -6)]', ''],
        answer: ['for value, expected in cases:', '    assert double(value) == expected', '    print("PASS", value)'],
        expect: ['PASS 0', 'PASS 2', 'PASS -3'],
        hint: 'for value, expected in cases: then an assert, then print("PASS", value).',
        why: 'In pytest this is @pytest.mark.parametrize: one test, many cases, each reported on its own.',
      },
    ],
    turn: { ask: 'The test compares two floats. How does it end?', code: ['price = 0.1 + 0.2', 'assert price == 0.3', 'print("ok")'], right: 'It stops with an AssertionError', wrong: ['It prints ok', 'It prints 0.3'], why: '0.1 + 0.2 is 0.30000000000000004. In pytest you write price == pytest.approx(0.3).' },
    real: { note: 'The real file and the command that runs it. The fixture gives each test a fresh cart.', lines: py`
# tests/test_cart.py        run with:  uv run pytest
import pytest
from shop.cart import Cart

@pytest.fixture
def cart():
    return Cart()

@pytest.mark.parametrize("n, total", [(0, 0), (2, 9.0)])
def test_total(cart, n, total):
    cart.add("notebook", 4.5, n)
    assert cart.total() == pytest.approx(total)

def test_refuses_negative(cart):
    with pytest.raises(ValueError):
        cart.add("notebook", 4.5, -1)
` },
    qs: [
      ['What does the fixture cart give each test?', 'A new Cart of its own', 'One Cart that all tests share', 'A copy of the last test’s Cart', 'Fixtures run again for each test by default, so one test cannot spoil another.'],
      ['How do you test that bad input is refused?', 'with pytest.raises(ValueError):', 'assert ValueError', 'try and except with pass', 'raises fails the test when no error comes. An except with pass would hide that.'],
      ['You repair a bug. Which test do you write?', 'One that fails without the repair', 'One for a part that works', 'None, it is repaired', 'A test that has been red once proves that it can find the bug, and keeps it from coming back.'],
      ['All tests pass when run together, and one fails when run alone. What is likely?', 'It needs something another test left behind', 'pytest is broken', 'The computer is slow', 'Tests must not depend on each other. Set up what each one needs in a fixture.'],
    ],
    terms: [['assert', 'Stops with an AssertionError when the test is false.'], ['Fixture', 'Prepares what a test needs and hands it over.'], ['Parametrize', 'Runs one test with many sets of values.'], ['Regression', 'Something that worked before and is broken now.']],
    deep: {
      plain: 'A test is a small program that uses your code and checks the answer. You write it once and run it after every change. When something breaks, you hear it within seconds, and not from a customer weeks later.',
      like: ['The smoke alarm in a house', [['The alarm', 'A test'], ['Pressing its test button', 'Seeing the test fail once'], ['One in every room', 'A test for every behaviour']], 'An alarm notices any fire. A test only notices what somebody thought of asking.'],
      example: ['A discount from 100', [
        ['The rule', '10% off from a total of 100.', [['Input', '100'], ['Expected', '90']]],
        ['Three tests', '99 gives 99, 100 gives 90, 101 gives 90.9.'],
        ['Red', 'The test for 100 fails, because the code says >.'],
        ['Green', 'With >= all three pass, and the next change is safe.'],
      ]],
      myths: [['100% coverage means no bugs', 'Coverage says which lines ran, not whether the answers were checked.'], ['Tests slow you down', 'They cost minutes when you write them and save the hours of searching later.']],
      remember: 'Test the edges, see each test fail once, and run them all before you share code.',
      first: ['python/your-first-functions', 'python/own-modules'],
      inside: [
        ['Collect', 'pytest walks through the folders and picks files named test_*.py or *_test.py, and the functions named test_* in them.'],
        ['Rewrite', 'It rewrites assert lines before they run, so a failure can show both sides: assert 100 == 90.'],
        ['Set up', 'For each argument of a test it looks for a fixture with that name, runs it, and passes the result in.'],
        ['Report', 'Every test ends as passed, failed or error. The exit code is not 0 when one failed, so a build can stop there.'],
      ],
      fails: [['A test fails now and then, and passes when repeated', 'It depends on time, on chance, on the network or on the order of tests', 'Fix the seed and the clock, replace the network, and give each test its own data.']],
      traps: [['Testing how a function works inside', 'Test what it promises. Then you can rewrite the inside and the tests still help you.']],
      senior: [['How many tests of which kind?', 'Many small ones without network or disk, some that join real parts such as a database, and a few through the whole system. The higher ones are slower and tell you less about where it broke.']],
      links: [['pytest: get started', 'https://docs.pytest.org/en/stable/getting-started.html'], ['pytest: fixtures', 'https://docs.pytest.org/en/stable/how-to/fixtures.html'], ['pytest: parametrize', 'https://docs.pytest.org/en/stable/how-to/parametrize.html']],
    },
  },
  {
    ...base,
    topics: ['python'],
    id: 'python/mocking',
    title: 'Test code that calls other systems',
    summary: 'Put a stand-in where the network, the clock or the mail server would be.',
    idea: [
      'A test must not send mails or need the internet. unittest.mock gives you an object that accepts any call, returns what you tell it, and remembers how it was called.',
      'Replace the name where it is used, not where it was made: patch("shop.orders.send_mail"), not patch("mailer.send_mail").',
    ],
    run: {
      ask: 'Run it, and see what the stand-in remembers',
      code: py`
from unittest.mock import Mock

def confirm(order, send):
    send(order["email"], f"Order {order['id']} is on its way")
    return True

send = Mock()
confirm({"id": 7, "email": "a@shop.test"}, send)
print(send.call_count)
print(send.call_args.args[1])
`,
      why: 'No mail was sent. The Mock noted the call, and the test can ask about it.',
    },
    guess: { code: py`
from unittest.mock import Mock
rate = Mock(return_value=1.1)
print(rate("EUR", "USD") * 10)
`, expect: ['11.0'], why: 'return_value is what every call gives back, whatever is passed in.' },
    write: [{
      ask: 'Make get a Mock that returns {"price": 20}, so that the line below prints 40',
      starter: ['from unittest.mock import Mock', 'def double_price(get):', '    return get("/item")["price"] * 2', ''],
      answer: ['get = Mock(return_value={"price": 20})'],
      tail: ['print(double_price(get))'],
      expect: ['40'],
      hint: 'get = Mock(return_value=...) with the dictionary as the value.',
      why: 'double_price is tested without a server, because the function that fetches is passed in.',
    }],
    turn: { ask: 'The stand-in raises an error, as a server that is down would. What is printed?', code: py`
from unittest.mock import Mock
get = Mock(side_effect=TimeoutError("too slow"))
try:
    get("/item")
except TimeoutError as e:
    print("no price:", e)
`, right: 'no price: too slow', wrong: ['no price: None', 'It stops with a TimeoutError'], why: 'side_effect lets you try the bad day on purpose. A real server will not fail just when your test needs it.' },
    real: { note: 'patch puts the stand-in in place for the length of a with block, and takes it away again.', lines: py`
from unittest.mock import patch
from shop.orders import place_order

def test_sends_one_mail():
    with patch("shop.orders.send_mail", autospec=True) as send:
        place_order("a@shop.test", ["pen"])
    send.assert_called_once()
` },
    qs: [
      ['What does autospec=True add?', 'The stand-in refuses calls the real function would refuse', 'It calls the real function', 'It makes the test faster', 'Without it a Mock accepts any call, also one with a misspelled argument.'],
      ['orders.py says from mailer import send_mail. What do you patch?', 'orders.send_mail', 'mailer.send_mail', 'send_mail', 'orders has its own name for the function now. Replacing the one in mailer does not change it.'],
      ['A test replaces the database, the clock, the mail and the function itself. What is wrong?', 'Nothing of your own code is tested any more', 'Mocks are too slow', 'There must be more mocks', 'Replace only what lies outside. The part you want to trust has to run.'],
    ],
    terms: [['Mock', 'A stand-in that accepts any call and remembers it.'], ['patch', 'Puts a stand-in in place of a name for a while.'], ['side_effect', 'What a call does, such as raising an error.'], ['autospec', 'Gives the stand-in the same arguments as the real thing.']],
    deep: {
      plain: 'Some code talks to the world outside: servers, mail, payments, the clock. In a test you want the same answer every time, at once, and without paying anyone. So you hand the code a stand-in that behaves the way you decide.',
      like: ['A flight simulator', [['The simulator', 'The mock'], ['An engine fire on request', 'side_effect'], ['The recording of the flight', 'call_args']], 'A simulator is built by the maker of the plane. You build the mock yourself, so it can be wrong about the real thing.'],
      example: ['The mail that must go out once', [
        ['The risk', 'After a retry, customers got two mails.'],
        ['The stand-in', 'send is a Mock, handed to the function under test.', [['Calls so far', '0']]],
        ['The run', 'The order is placed, and the payment is tried twice.'],
        ['The proof', 'send.assert_called_once() passes only when one mail went out.', [['Calls', '1']]],
      ]],
      myths: [['A green test with mocks proves the connection works', 'It proves your side. Whether the real server answers like that needs one test against the real one.'], ['Mocks are only for big projects', 'As soon as a function calls a server, a mock is the simplest way to test it.']],
      remember: 'Fake what is outside, run what is yours.',
      first: ['python/testing'],
      inside: [
        ['Any attribute', 'A Mock makes an attribute the moment you ask for it, and that attribute is a Mock as well.'],
        ['Every call noted', 'Each call is stored with its arguments in call_args_list, which the assert_ methods read.'],
        ['patch swaps a name', 'patch looks up the module, sets the name to the mock, and puts the old object back at the end, also after an error.'],
        ['MagicMock', 'patch gives a MagicMock, which also answers with, len() and other special methods.'],
      ],
      fails: [['The real mail goes out in a test', 'The name was patched where it was made and not where it is used', 'Patch it in the module under test, or pass the function in as an argument.']],
      traps: [['mock.asert_called_once() passes', 'Recent versions stop the common misspellings of assert. Others are only new attributes of the mock and check nothing.']],
      senior: [['When is a fake better than a mock?', 'When the test is about a result and not about calls. A small in-memory repository with save and find behaves like the real one, and tests do not break when the order of calls changes.']],
      links: [['Python docs: unittest.mock', 'https://docs.python.org/3/library/unittest.mock.html'], ['Where to patch', 'https://docs.python.org/3/library/unittest.mock.html#where-to-patch'], ['pytest: monkeypatch', 'https://docs.pytest.org/en/stable/how-to/monkeypatch.html']],
    },
  },
  {
    ...base,
    topics: ['python'],
    id: 'python/debugging-logging',
    title: 'Find out what went wrong: debugger and logging',
    summary: 'Read a traceback, stop a program where you want, and leave notes that help later.',
    idea: [
      'A traceback is read from the bottom: the last line says what went wrong, and the lines above it say where. breakpoint() stops the program there, and you can look at every value.',
      'logging is print for programs that run without you. Every message has a level, and the level decides what is kept: DEBUG, INFO, WARNING, ERROR, CRITICAL.',
    ],
    run: {
      ask: 'Run it, and see which messages get through',
      code: py`
import logging, sys
logging.basicConfig(stream=sys.stdout, level=logging.INFO, format="%(levelname)s %(message)s")
log = logging.getLogger("till")

log.debug("cart is %s", ["pen"])
log.info("order %s placed", 7)
log.warning("stock is low")
`,
      why: 'The level is INFO, so debug was left out. Nothing had to be deleted from the program for that.',
    },
    write: [{
      ask: 'Log the error with log.error, and go on. The message is: bad price x',
      starter: py`
import logging, sys
logging.basicConfig(stream=sys.stdout, format="%(levelname)s %(message)s")
log = logging.getLogger("till")
for text in ["4", "x"]:
    try:
        print(int(text))
    except ValueError:
`,
      answer: ['        log.error("bad price %s", text)'],
      expect: ['4', 'ERROR bad price x'],
      hint: 'Inside except, with eight spaces in front: log.error("bad price %s", text).',
      why: 'The program goes on, and the log says which value was bad. In real code log.exception(...) adds the traceback as well.',
    }],
    turn: { ask: 'Only errors matter in production. Change level to logging.ERROR', code: py`
import logging
level = logging.INFO
log = logging.getLogger("till")
log.setLevel(level)
shown = log.isEnabledFor(logging.WARNING)
print(shown)
`, sets: 'level', to: 'logging.ERROR', watch: 'shown', why: 'A level is a number: WARNING is 30 and ERROR is 40. Everything below the limit is skipped.' },
    real: { note: 'In the terminal, breakpoint() opens pdb, the debugger that comes with Python. Editors have the same with buttons.', shell: true, lines: py`
> till.py(12)total()
-> return price * quantity
(Pdb) p price, quantity     # print values
('4.5', 2)
(Pdb) w                     # where am I
(Pdb) n                     # next line
(Pdb) c                     # continue
` },
    qs: [
      ['In the session above, why is the total wrong?', 'price is text, not a number', 'quantity is 2', 'The line never runs', '\'4.5\' has quotes. Text times 2 repeats the text.'],
      ['Where do you look first in a traceback?', 'At the last line', 'At the first line', 'In the middle', 'It names the error and its message. The line above it is where it happened.'],
      ['Why log.info("order %s", id) and not an f-string?', 'The text is only built when the message is kept', 'f-strings do not work in logging', 'It is shorter', 'A skipped debug message then costs almost nothing, and tools can group messages with the same pattern.'],
      ['What must never be in a log?', 'Passwords, tokens and card numbers', 'Order numbers', 'The time', 'Logs are copied, kept for long, and read by many people.'],
    ],
    terms: [['Traceback', 'The way the program took to the error, latest call last.'], ['Breakpoint', 'A place where the debugger stops the program.'], ['Log level', 'How serious a message is, and whether it is kept.'], ['Logger', 'A named source of messages, one for each module.']],
    deep: {
      plain: 'Programs go wrong when nobody is watching. A debugger lets you stop a running program and look around. A log is the diary the program writes, so that you can find out tomorrow what happened last night.',
      like: ['A doctor and a patient', [['An examination', 'The debugger'], ['The patient’s diary', 'The log'], ['“How bad is it, 1 to 5?”', 'The log level']], 'A doctor cannot stop time. A debugger can, and that is why it is never used on a live system with customers waiting.'],
      example: ['Orders without a total', [
        ['The report', 'Some orders show 0. Nobody knows which.'],
        ['The log', 'A search for WARNING finds one kind of order.', [['WARNING', 'no price for sku=X-9']]],
        ['Repeat it', 'You run the program with X-9 and set a breakpoint in price().'],
        ['The cause', 'p sku shows a space at the end: "X-9 ".', [['sku', '"X-9 "']]],
      ]],
      myths: [['print is good enough', 'For five minutes, yes. It has no time, no level and no source, and it has to be removed again.'], ['More logging is always better', 'Noise hides the message that matters, and storage costs money.']],
      remember: 'Repeat the bug, stop just before it, look at the values, then write the test.',
      first: ['python/handling-errors'],
      inside: [
        ['Make a record', 'log.info() checks the level first. If it passes, it builds a record with time, level, file, line and message.'],
        ['Go up the tree', 'Loggers form a tree by name: shop.orders passes its records up to shop and to the root.'],
        ['Handlers', 'A handler sends the record somewhere: the terminal, a file, a service. Each handler has a level of its own.'],
        ['breakpoint()', 'It calls sys.breakpointhook, which starts pdb. PYTHONBREAKPOINT=0 turns every breakpoint off.'],
      ],
      fails: [['The log stays empty', 'Nothing was configured, so only WARNING and above are shown', 'Call logging.basicConfig(level=...) once, where the program starts.']],
      traps: [['except Exception: pass keeps the program safe', 'It hides the cause. Log it with log.exception, or let it stop.']],
      senior: [['What do logs look like in a cloud service?', 'One JSON object per line on standard output, with a request id in each. The platform collects it, and you can follow one request through many services.']],
      security: ['Take secrets out before they are logged. A leaked log is a leaked password.'],
      links: [['Python: logging how-to', 'https://docs.python.org/3/howto/logging.html'], ['Python docs: pdb', 'https://docs.python.org/3/library/pdb.html']],
    },
  },
  {
    ...base,
    topics: ['python'],
    id: 'python/code-quality',
    title: 'Let tools check your style and types',
    summary: 'Ruff formats and lints, mypy checks types, and both run before anyone reviews.',
    idea: [
      'A formatter decides where spaces and line breaks go. A linter finds likely mistakes, such as a name that is never used. A type checker finds values of the wrong kind. None of them runs your program.',
      'Put the settings in pyproject.toml and run the tools in every pull request. Then reviews are about ideas and not about commas.',
    ],
    run: {
      ask: 'Run a tiny linter that finds unused imports',
      code: py`
import ast
source = "import os\nimport json\nprint(json.dumps([1]))"
tree = ast.parse(source)
imported = [n.names[0].name for n in ast.walk(tree) if isinstance(n, ast.Import)]
used = [n.id for n in ast.walk(tree) if isinstance(n, ast.Name)]
for name in imported:
    if name not in used:
        print(name, "is imported but not used")
`,
      why: 'The program in source was read and never run. That is what a linter does, with many hundreds of rules.',
    },
    write: [{
      ask: 'A linter says: do not use a list as a default value. Repair add so that both calls print one item',
      starter: [],
      answer: ['def add(item, cart=None):', '    if cart is None:', '        cart = []', '    cart.append(item)', '    return cart', ''],
      tail: ['print(add("pen"))', 'print(add("ink"))'],
      expect: ["['pen']", "['ink']"],
      hint: 'Write def add(item, cart=None):. If cart is None, make a new list. Append, then return cart.',
      why: 'A default value is made once, when def runs. Ruff finds this as rule B006.',
    }],
    turn: { ask: 'This is the version the linter warned about. What does it print?', code: py`
def add(item, cart=[]):
    cart.append(item)
    return cart
add("pen")
print(add("ink"))
`, right: "['pen', 'ink']", wrong: ["['ink']", "['pen']"], why: 'Both calls share the same list. No error is shown, so a tool that warns is worth a lot.' },
    real: { note: 'The three commands, and the settings they read.', shell: true, lines: py`
$ uv add --dev ruff mypy
$ uv run ruff format .        # layout
$ uv run ruff check --fix .   # likely mistakes
$ uv run mypy src             # types

# pyproject.toml
[tool.ruff.lint]
select = ["E", "F", "I", "B"]
[tool.mypy]
strict = true
` },
    qs: [
      ['Which tool finds that a function gets a str where it wants an int?', 'mypy', 'ruff format', 'pip', 'It reads the type hints and follows values through the code.'],
      ['An old project has 900 warnings. What is a good start?', 'Switch on a few rules, repair them, then add more', 'Switch off the linter', 'Repair all 900 in one pull request', 'Small steps can be reviewed, and the count only goes down.'],
      ['A line really must break a rule. What do you write?', '# noqa: with the number of the rule', 'Nothing, and hope', '# noqa on every line', 'It silences one rule on one line, and the reader sees which.'],
    ],
    terms: [['Formatter', 'Decides spaces and line breaks, always in the same way.'], ['Linter', 'Finds likely mistakes without running the code.'], ['Type checker', 'Finds values of the wrong kind from the hints.'], ['Static analysis', 'Reading code to find problems, not running it.']],
    deep: {
      plain: 'Many mistakes can be seen without running a program: a name that is misspelled, an import nobody uses, text where a number belongs. Tools find those in a second and never get tired. People then have time for the questions a tool cannot answer.',
      like: ['The spelling check in a word processor', [['Red lines under words', 'The linter'], ['Automatic paragraphs', 'The formatter'], ['Grammar hints', 'The type checker']], 'A spelling check does not know whether your story is true. These tools do not know whether your program does the right thing.'],
      example: ['One pull request', [
        ['You push', 'Three files changed.'],
        ['ruff check', 'It finds one import that is not used.', [['F401', 'os imported but unused']]],
        ['mypy', 'It finds that price may be None in one place.', [['error', 'None has no attribute "round"']]],
        ['The review', 'Your colleague reads code that is clean, and asks about the discount rule.'],
      ]],
      myths: [['Type hints make Python check types when it runs', 'Python ignores them at run time. The checker reads them, before.'], ['The formatter’s style is not mine, so it is worse', 'One style that nobody discusses is worth more than the perfect one.']],
      remember: 'Machines check form, people check meaning.',
      first: ['python/environments'],
      inside: [
        ['Parse', 'The source becomes a tree: this is a function, this is a call, this is a name.'],
        ['Walk', 'Every rule looks at the tree for its own pattern, such as a name that is set and never read.'],
        ['Fix', 'Some rules know a safe repair. ruff check --fix writes it. Others need --unsafe-fixes, and a careful look.'],
        ['Follow types', 'mypy works out the type of every expression, and compares it with what each function says it accepts.'],
      ],
      fails: [['The check passes for you and fails in the build', 'Two versions of the tool with different rules', 'Lock ruff and mypy as development dependencies, and run them through uv run in both places.']],
      traps: [['Any makes the error go away', 'It switches checking off for that value and all that comes from it. Use it at the border, and turn it into a real type at once.']],
      senior: [['How do you bring types into a big old project?', 'Start with the modules that others import most. Allow untyped code elsewhere, and make mypy strict for one package after the other. New files start strict.']],
      links: [['Ruff', 'https://docs.astral.sh/ruff/'], ['mypy: getting started', 'https://mypy.readthedocs.io/en/stable/getting_started.html'], ['Ruff rules', 'https://docs.astral.sh/ruff/rules/']],
    },
  },
  {
    ...base,
    topics: ['python'],
    id: 'python/publishing',
    title: 'Publish a package',
    summary: 'Build a wheel from your project, and publish it to PyPI without a password.',
    idea: [
      'A package is your project as one file that pip can install. A wheel is ready to use, and an sdist holds the source. The build reads name and version from pyproject.toml.',
      'Versions say what to expect: 2.1.3 is major, minor, patch. A new major version may break callers, a minor one adds something, and a patch only repairs.',
    ],
    run: {
      ask: 'Run it, and see what the name of a wheel tells you',
      code: py`
wheel = "till-1.2.0-py3-none-any.whl"
name, version, python, abi, platform = wheel.removesuffix(".whl").split("-")
print(name, version)
print("any system" if platform == "any" else platform)
`,
      why: 'py3-none-any means: any Python 3, no compiled part, any system. A package with C code has one wheel for each system.',
    },
    write: [{
      ask: 'Write bump_minor(version): "1.4.2" becomes "1.5.0"',
      starter: [],
      answer: ['def bump_minor(version):', '    major, minor, patch = version.split(".")', '    return f"{major}.{int(minor) + 1}.0"', ''],
      tail: ['print(bump_minor("1.4.2"))', 'print(bump_minor("0.9.0"))'],
      expect: ['1.5.0', '0.10.0'],
      hint: 'split(".") gives three texts. Turn the middle one into a number, add 1, and put 0 at the end.',
      why: 'After a new minor version the patch starts at 0 again. And 0.10 comes after 0.9.',
    }],
    turn: { ask: 'A caller allows any 2.x version. Which releases may be installed?', code: py`
releases = ["1.9.0", "2.0.0", "2.7.1", "3.0.0"]
ok = [r for r in releases if r.split(".")[0] == "2"]
print(ok)
`, right: "['2.0.0', '2.7.1']", wrong: ["['2.0.0', '2.7.1', '3.0.0']", "['2.7.1']"], why: 'In a requirement that is written ~=2.0. Version 3 may break something, so it is left out.' },
    real: { note: 'A release from GitHub Actions. PyPI trusts this workflow, so no token is stored anywhere. In a real file, pin each action to a full commit id.', lines: py`
# .github/workflows/release.yml
on: { push: { tags: ["v*"] } }
jobs:
  publish:
    runs-on: ubuntu-latest
    environment: release
    permissions:
      id-token: write     # needed for trusted publishing
      contents: read
    steps:
      - uses: actions/checkout@v7
      - uses: astral-sh/setup-uv@v10.4.2
      - run: uv build
      - run: uv publish
` },
    qs: [
      ['Why is there no PyPI password in this workflow?', 'PyPI checks a short-lived identity token from GitHub', 'PyPI is open to everyone', 'uv keeps it in the lock file', 'That is trusted publishing: you tell PyPI once which repository and workflow may publish.'],
      ['You published 1.2.0 with a bug. What now?', 'Publish 1.2.1', 'Upload 1.2.0 again', 'Ask users to delete their copy', 'A file on PyPI can never be replaced. You can yank a bad release, so new installs skip it.'],
      ['Where do you try your first release?', 'On TestPyPI', 'On PyPI under a joke name', 'In production', 'test.pypi.org is a separate index for practice.'],
    ],
    terms: [['Wheel', 'A package that is built and ready to install.'], ['sdist', 'A package that holds the source.'], ['Semantic version', 'major.minor.patch, which says how big a change is.'], ['Trusted publishing', 'PyPI accepts a release from a known workflow, without a token.']],
    deep: {
      plain: 'When others want to use your code, you do not send them a folder. You build one file with a name and a version, and put it on an index such as PyPI. They install it with one line, and get updates the same way.',
      like: ['Printing a book', [['The manuscript', 'Your source'], ['The printed copy', 'The wheel'], ['The edition', 'The version']], 'A publisher reads a book before it is printed. PyPI does not read your code, so users have to trust you.'],
      example: ['The till goes public', [
        ['Name it', 'pyproject.toml has a name nobody uses yet, and version 0.1.0.', [['name', 'pocket-till'], ['version', '0.1.0']]],
        ['Build', 'uv build writes two files into dist/.', [['wheel', 'pocket_till-0.1.0-py3-none-any.whl'], ['sdist', 'pocket_till-0.1.0.tar.gz']]],
        ['Try', 'You install the wheel in an empty environment and run it.'],
        ['Publish', 'A tag v0.1.0 starts the workflow, and PyPI shows the page.'],
      ]],
      myths: [['Only libraries are packages', 'A command-line tool is one as well. [project.scripts] gives it a command.'], ['A company needs PyPI to share code', 'There are private indexes, also from every big cloud, and pip can install from them.']],
      remember: 'Tag, build, publish. And never the same version twice.',
      first: ['python/environments', 'python/own-modules'],
      inside: [
        ['Read the project', 'The build tool reads [build-system] and calls the build backend that is named there.'],
        ['Collect files', 'The backend copies your package and writes the metadata: name, version, needs, licence.'],
        ['Prove who you are', 'GitHub gives the job a signed token. PyPI checks repository, workflow and environment, and hands back a key that lives for minutes.'],
        ['Store forever', 'The files are kept with their hashes. A lock file elsewhere can then check that it gets the same bytes.'],
      ],
      fails: [['The installed package has no data files', 'They were not part of the build', 'Look into the wheel with unzip -l, and tell the build backend which files to include.']],
      traps: [['A long-lived token in the repository is fine if it is private', 'Everyone with access can copy it. Trusted publishing leaves nothing to copy.']],
      senior: [['How do you remove an old function from a public package?', 'Say so in one minor release with a DeprecationWarning, name the replacement, and remove it in the next major release.']],
      security: ['Protect the release environment on GitHub, so that a person has to approve before anything goes to PyPI.'],
      links: [['uv: building and publishing', 'https://docs.astral.sh/uv/guides/package/'], ['PyPI: trusted publishers', 'https://docs.pypi.org/trusted-publishers/'], ['Semantic versions in Python', 'https://packaging.python.org/en/latest/discussions/versioning/']],
    },
  },
]
