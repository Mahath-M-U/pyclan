import type { Beat, Depth, ExampleStep, Link } from '../types'

/**
 * What Understand says about each Python lesson, by its id. `basics` follows the
 * program the lesson itself runs first, so both tell one story. Behaviour was
 * run on CPython 3.14, the version Pyodide runs in the browser, and documented
 * numbers were read on the linked pages in December 2026.
 */

const b = (title: string, text: string, ...shows: [string, string][]): Beat => ({ title, text, ...(shows.length && { shows }) })
const s = (title: string, text: string, more?: Omit<ExampleStep, 'title' | 'text'>): ExampleStep => ({ title, text, ...more })
const like = (picture: string, stops: string, ...maps: [string, string][]) => ({ picture, maps, stops })
const m = (myth: string, truth: string) => ({ myth, truth })
const f = (sign: string, cause: string, fix: string) => ({ sign, cause, fix })
const c = (choice: string, gain: string, cost: string) => ({ choice, gain, cost })
const t = (trap: string, truth: string) => ({ trap, truth })
const q = (ask: string, answer: string) => ({ ask, answer })
const l = (label: string, url: string): Link => ({ label, url })
const d = (label: string, value: string, link: Link, note?: string): Depth['numbers'][number] => ({ label, value, ...(note && { note }), basis: 'documented', link })
const i = (label: string, value: string, note?: string): Depth['numbers'][number] => ({ label, value, ...(note && { note }), basis: 'illustrative' })

const PY = 'https://docs.python.org/3'
const COSTS = l('Python docs: time complexity of built-in types', `${PY}/builtins/time-complexity.html`)

export const DEPTH: Record<string, Partial<Depth>> = {
  'python/hello-python': {
    basics: {
      plain: 'A Python program is a text file of instructions. The Python interpreter is the program that reads that file and does what it says, one statement after another. You care because knowing what runs, and in which order, explains almost every early error.',
      like: like(
        'A cook follows a recipe card from the top, one line at a time, and writes notes on sticky labels.',
        'A cook can guess what you meant. Python cannot: one missing quote and it starts nothing at all.',
        ['the recipe card', 'your .py file'],
        ['the cook', 'the interpreter'],
        ['a labelled jar', 'a name that holds a value'],
      ),
      example: {
        title: 'Four lines that print one sentence',
        steps: [
          s('The file', 'Four statements, written top to bottom. Nothing has run yet.', { pieces: ['name = "Asha"', 'cups = 3', 'line = f"{name} drank {cups} cups"', 'print(line)'] }),
          s('Lines 1 and 2 make two names', 'Each `=` creates a value and gives it a name. The names are how later lines find the values.', { shows: [['name', "'Asha'"], ['cups', '3']] }),
          s('Line 3 builds new text', 'The `f` before the quote means: replace each `{name}` with its current value. The result is a new string, stored as `line`.', { shows: [['line', "'Asha drank 3 cups'"]] }),
          s('Line 4 shows it', '`print` sends the text to standard output, which is normally your terminal.', { shows: [['output', 'Asha drank 3 cups']] }),
        ],
      },
      myths: [
        m('Python runs the file line by line as it reads it, so lines before a typo still run.', 'The whole file is checked and compiled first. With a syntax error anywhere, not even the first line runs.'),
        m('Calling print is how a program gives a result to other code.', 'print only writes text for a person. Other code gets a value through a name or a return.'),
      ],
      remember: 'Python compiles the file, then runs it from the top, and a name must be set before it is used.',
    },
    inside: [
      b('The source is compiled', 'CPython parses the whole of `hello.py` and turns it into bytecode: small instructions for its own virtual machine. A syntax error stops everything here.', ['Your line', 'name = "Asha"'], ['Bytecode', "LOAD_CONST 'Asha', STORE_NAME name"]),
      b('A module namespace is created', 'The script runs as a module named `__main__`. Its names live in a dictionary, the global namespace. `STORE_NAME` is simply a write into that dictionary.', ['__name__', "'__main__'"]),
      b('Each name is looked up', '`print(line)` first finds `print`. It is not in your module, so Python looks in the built-ins. This search order is why a variable called `print` hides the function.', ['Order', 'locals, enclosing, globals, built-ins']),
      b('The call builds the output', '`print` turns each argument into text with `str()`, joins them with a space, adds a newline and writes to `sys.stdout`.', ['sep', "' '"], ['end', "'\\n'"]),
      b('Buffers are flushed at exit', 'Output may wait in memory before it is written. A terminal gets it line by line. A pipe or a file gets it in blocks, so logs can arrive late or out of order.', ['Force it', 'print(..., flush=True) or python -u']),
    ],
    numbers: [
      d('Longest number int() reads from text by default', '4300 digits', l('Python docs: integer string conversion length limit', `${PY}/library/stdtypes.html#integer-string-conversion-length-limitation`), 'A guard against very slow conversions of hostile input.'),
    ],
    failures: [
      f('A scheduled job writes its progress messages only when it ends, or loses them when it is killed.', 'Standard output to a pipe or a file is block buffered, so the lines sit in memory.', 'Run with `python -u`, set PYTHONUNBUFFERED, or use the logging module, which writes each record as it happens.'),
      f('TypeError: object is not callable on a line that used to work.', 'A name such as `print`, `list` or `input` was given a value earlier and now hides the built-in.', 'Rename your variable. Linters flag shadowed built-ins before the code runs.'),
      f('EOFError: EOF when reading a line, only on the server.', '`input()` needs someone to type. A job without a terminal has nothing to read.', 'Take settings from arguments or environment variables in anything that runs unattended.'),
    ],
    tradeoffs: [
      c('`print` for messages', 'Nothing to set up, ideal while you learn and for command line results.', 'No levels, no timestamps and no way to switch one part off in production.'),
      c('A script instead of an installed package', 'One file you can copy and run.', 'Imports, versions and tests get harder as it grows past one file.'),
    ],
    notFor: ['`input()` and `print()` are not an interface for a web service or a scheduled job. Those read requests or configuration and write logs.'],
    security: ['Never pass text from a user to `eval()` or `exec()`. It runs as code with your rights. `int()`, `float()` or `json.loads` read data without running it.'],
    cost: ['Start-up is paid on every run: the interpreter starts and imports modules before your first line. For very short, very frequent jobs that can be most of the time.'],
    traps: [
      t('A file with a syntax error on line 50 still runs lines 1 to 49.', 'Nothing runs. Compilation of the whole module happens before execution.'),
      t('`input()` gives back a number when the user types 42.', 'It always returns a string. Convert it, and be ready for `ValueError`.'),
      t('stdout and stderr lines always appear in the order the program wrote them.', 'The two streams are buffered separately. When both are piped to one file, an stderr line can land before an earlier stdout line.'),
    ],
    senior: [
      q('Your container logs show nothing until the process exits. What do you check first?', 'Buffering. In a container stdout is not a terminal, so Python buffers it in blocks. Set PYTHONUNBUFFERED=1 or run `python -u`, or log through the logging module with a stream handler.'),
      q('What is a .pyc file, and does it make the program run faster?', 'It is the saved bytecode of an imported module, kept in `__pycache__`. It skips compiling on the next import, so start-up is quicker. The bytecode runs at the same speed. The script you start directly is not cached this way.'),
      q('Why does `if __name__ == "__main__":` exist?', 'A module runs all its top level code when it is imported. The check keeps the command line behaviour for direct runs only, so tests and other modules can import the functions without side effects.'),
    ],
    links: [l('Python docs: execution model', `${PY}/reference/executionmodel.html`), l('Python docs: command line options and environment', `${PY}/using/cmdline.html`)],
  },

  'python/variables-and-types': {
    basics: {
      plain: 'A value is a piece of data, such as the number 120 or the text "2". A variable is a name you tie to a value so that you can use it again. Every value has a type, which decides what you can do with it: numbers can be multiplied, text can be joined.',
      like: like(
        'Luggage tags tied to suitcases. You can move a tag to another case, or tie two tags to one case.',
        'A suitcase stays when its last tag falls off. Python throws a value away once nothing refers to it.',
        ['a tag', 'a name'],
        ['a suitcase', 'a value in memory'],
        ['what is packed inside', 'the type and content of the value'],
      ),
      example: {
        title: 'A line of an order: price times quantity',
        steps: [
          s('Two names, two values', '`price` and `quantity` are each tied to a whole number, which Python calls `int`.', { shows: [['price', '120 (int)'], ['quantity', '2 (int)']] }),
          s('The right side is worked out first', 'For `total = price * quantity`, Python reads both values, multiplies them and only then ties the name `total` to the answer.', { pieces: ['120', '*', '2', '=', '240'] }),
          s('A third name appears', '`total` now refers to a new value. The other two have not changed.', { shows: [['total', '240 (int)']] }),
          s('The type decides the meaning', 'Had the quantity been the text "2", the same `*` would repeat the text instead. The program would run and the total would be wrong.', { shows: [['"2" * 3', "'222' (str)"], ['2 * 3', '6 (int)']] }),
        ],
      },
      myths: [
        m('A variable is a box that contains the value.', 'It is a name that refers to a value. Two names can refer to the same value.'),
        m('A variable has a type that stays the same.', 'The value has the type. The same name may later refer to a value of another type.'),
      ],
      remember: 'Names refer to values, and the value, not the name, has the type.',
      first: ['python/hello-python'],
    },
    inside: [
      b('A value becomes an object', 'Every value is an object with an identity, a type and a content. `120`, `"Asha"` and `None` are all objects, and `type()` asks an object what it is.', ['type(120)', "<class 'int'>"]),
      b('Binding, not copying', '`total = price * quantity` stores a reference to the result under the name `total`. Writing `b = a` adds a second reference to one object. No data is copied.', ['a is b', 'True']),
      b('References are counted', 'CPython counts how many references each object has. When the count drops to zero the object is freed at once, which is why memory use follows your names closely.', ['After del on the last name', 'object freed']),
      b('A collector handles loops', 'Two objects that refer to each other never reach zero. A separate garbage collector finds such cycles from time to time and frees them.', ['Module', 'gc']),
      b('Small numbers are shared', 'CPython keeps ready made objects for small whole numbers, so two names may hold the very same object by chance. Compare values with `==`, never with `is`.', ['==', 'same value'], ['is', 'same object']),
    ],
    numbers: [
      d('Small ints CPython 3.14 keeps ready made', '-5 to 256', l('Python 3.14 docs: integer objects', 'https://docs.python.org/3.14/c-api/long.html'), 'An implementation detail. Python 3.15 widens the range, so never depend on it.'),
      d('Decimal digits a float keeps reliably', '15 on common hardware', l('Python docs: sys.float_info', `${PY}/library/sys.html#sys.float_info`)),
    ],
    failures: [
      f('A total is wrong by a tiny amount, or `total == 0.3` is False.', 'Floats are binary fractions, so most decimal fractions are only approximated: `0.1 + 0.2` is `0.30000000000000004`.', 'Compare with `math.isclose`, and keep money in integers or `Decimal`.'),
      f('A number from a form or a file multiplies into a long run of digits.', 'It arrived as text, and `"2" * 120` is valid: it repeats the text.', 'Convert at the edge where data comes in, and reject what does not convert.'),
      f('Changing one object also changes something elsewhere.', 'Two names refer to the same mutable object.', 'Copy on purpose where you need a separate one, and prefer immutable values for data that is shared.'),
    ],
    tradeoffs: [
      c('Dynamic types', 'Short code, and one function can work on many kinds of value.', 'A wrong type shows up only when that line runs, so you need tests or a type checker.'),
      c('Type hints checked by a tool', 'Many mistakes are found before running, and editors can help more.', 'Extra words to write and keep true. Python itself does not enforce them.'),
    ],
    notFor: ['`float` is not the type for money or for identifiers. Use `Decimal` or whole cents for money and `str` for codes with leading zeros.'],
    security: ['Data from outside is text until you convert and check it. Check the range as well as the type: `-1` is a valid int and a bad quantity.'],
    cost: ['Each int or float is a full object with its own bookkeeping, so millions of them take far more memory than a raw array. `array` or numeric libraries store them packed.'],
    traps: [
      t('`a = 257; b = int("257")` gives `a is b` as True, because they are equal.', '`is` asks whether they are one object. On CPython 3.14 they are two objects with the same value. Use `==`.'),
      t('`bool` and `int` are unrelated types.', '`bool` is a subclass of `int`: `True + True` is 2, and `True` and `1` are the same dictionary key.'),
      t('Type hints such as `x: int` stop a wrong value at run time.', 'Python stores the hint and ignores it while running. A separate checker or your own code has to enforce it.'),
    ],
    senior: [
      q('How does CPython decide when to free memory, and where can it leak?', 'Reference counting frees most objects at once, and a cycle collector handles rings. Leaks are usually references that live too long: a growing global cache, a list of callbacks, or a saved traceback that keeps whole frames alive.'),
      q('When do you write `is` instead of `==`?', 'For identity with a single object: `is None`, or a sentinel you created yourself. For values always `==`, because whether equal numbers or strings are one object is an implementation detail.'),
      q('Python int has no fixed size. What does that change for you?', 'Sums never overflow silently, but very large numbers get slower and use more memory, and databases or other languages behind your API do have limits. Validate the range where data leaves Python.'),
    ],
    links: [l('Python tutorial: floating point arithmetic', `${PY}/tutorial/floatingpoint.html`), l('Python docs: names and binding', `${PY}/reference/executionmodel.html#naming-and-binding`)],
  },

  'python/making-decisions': {
    basics: {
      plain: 'A program often has to do one thing or another. `if` tests a condition, an expression that is true or false, and runs the indented block below it only when it is true. `elif` adds further tests and `else` catches what is left.',
      like: like(
        'A sorting desk in a post office: each letter is tried against one rule after another until one fits.',
        'A clerk may notice that two rules fit and ask. Python takes the first rule that is true and never looks at the rest.',
        ['a letter', 'the values at hand'],
        ['the rules in order', 'if, elif, else'],
        ['the tray it lands in', 'the block that runs'],
      ),
      example: {
        title: 'Shipping is free from 100',
        steps: [
          s('One value to judge', 'The order comes to 80.', { shows: [['total', '80']] }),
          s('The condition is worked out', '`total >= 100` becomes `80 >= 100`, which is False. The indented block under `if` is skipped.', { pieces: ['80', '>=', '100', 'is', 'False'] }),
          s('The else block runs', 'Because nothing above was true, the `else` branch gives `shipping` its value. The line `shipping = 0` never ran.', { shows: [['shipping', '15']] }),
          s('The paths join again', 'The line after the whole `if` runs in every case, and uses whichever value the branch set.', { shows: [['output', '95']] }),
        ],
      },
      myths: [
        m('Every condition that is true gets its block run.', 'In one `if`, `elif`, `else` chain exactly the first true branch runs.'),
        m('`if x == 1 or 2:` asks whether x is 1 or 2.', 'It asks whether `x == 1`, or else whether `2` counts as true. It always does. Write `x in (1, 2)`.'),
      ],
      remember: 'Python checks the conditions from the top and runs only the first true block.',
      first: ['python/variables-and-types'],
    },
    inside: [
      b('The expression becomes a value', 'A comparison such as `80 >= 100` is evaluated like any other expression and leaves `False` behind. `if` then jumps over the block.', ['COMPARE_OP', 'False']),
      b('Other objects are asked if they are true', 'For a list or your own class, Python calls `__bool__`, or else `__len__`. Zero, empty containers and `None` count as false. Everything else counts as true.', ['bool([])', 'False'], ['bool("0")', 'True']),
      b('and and or stop early', '`a and b` returns `a` if it is false, otherwise it evaluates `b`. `or` does the reverse. The right side may never run, and the result is one of the two values, not always a bool.', ["0 or 'default'", "'default'"]),
      b('Comparisons can be chained', '`1 < x < 10` means `1 < x and x < 10`, with `x` evaluated once.'),
      b('match looks at shape', 'Since Python 3.10, `match` compares a value with patterns: literals, sequences, mappings and classes. A bare name in a pattern captures the value. It does not compare with a variable.', ['case 404:', 'compares'], ['case code:', 'captures']),
    ],
    numbers: [],
    failures: [
      f('A valid value of 0 or an empty string is replaced by the default.', '`value = given or 10` treats every false value as missing.', 'Test for the missing case itself: `if given is None:`.'),
      f('A branch for large orders never runs.', 'A wider condition such as `total > 0` stands above the narrower `total > 1000`.', 'Order from narrowest to widest, and write one test for each boundary.'),
      f('A nested block of ifs that nobody dares to change.', 'Rules were added one inside another until the paths cannot be listed.', 'Return early for the special cases, or move the rules into a table of conditions and results.'),
    ],
    tradeoffs: [
      c('An `if` chain', 'Reads like the rule and handles ranges well.', 'Grows long, and order carries meaning that is easy to break.'),
      c('A dictionary from value to result', 'One lookup, and adding a case is adding a row.', 'Only for exact keys, not for ranges or combined conditions.'),
    ],
    notFor: ['Long lists of business rules that change weekly do not belong in nested `if`s. Keep them as data that can be reviewed and tested on its own.'],
    security: ['Decide access by allowing what is known and refusing the rest. An `else` that grants access gives it to every case you forgot, including `None`.'],
    cost: ['`and` and `or` stop early, so put the cheap test first and the database call last. The skipped side is never evaluated.'],
    traps: [
      t('`float("nan")` is equal to itself.', 'Every comparison with NaN is False, and `nan != nan` is True. Test with `math.isnan`. Yet `nan in [nan]` is True, because `in` checks identity first.'),
      t('`case NOT_FOUND:` compares the subject with the constant NOT_FOUND.', 'A bare name captures anything and rebinds the name. With a later case it is a SyntaxError. Use a dotted name such as `Status.NOT_FOUND`.'),
      t('`x is 5` is just a faster way to write `x == 5`.', '`is` compares identity. Python 3.8 and later warn about `is` with a literal.'),
    ],
    senior: [
      q('How do you test a function with many branches?', 'Cover each branch and each boundary: the value below, on and above every limit. Table driven tests keep this readable, and branch coverage shows what no test reaches.'),
      q('What is wrong with `if len(items) != 0 and items != None`?', 'The order is backwards: `len(None)` raises before the check runs. Write `if items:` if empty and missing mean the same, or test `is None` first when they do not.'),
      q('When is a conditional expression a bad idea?', '`a if cond else b` is good for choosing one of two values. Nest it and the reader has to parse it twice, so use a statement or a lookup once there are three outcomes.'),
    ],
    links: [l('Python docs: truth value testing', `${PY}/library/stdtypes.html#truth-value-testing`), l('Python tutorial: match statements', `${PY}/tutorial/controlflow.html#match-statements`)],
  },

  'python/loops': {
    basics: {
      plain: 'A loop runs the same block of code several times. A `for` loop takes the items of a collection one by one. A `while` loop keeps going as long as a condition is true. Loops are how ten lines of code can handle a million records.',
      like: like(
        'A supermarket cashier scans one item after another from the belt and keeps a running total.',
        'A cashier sees when the belt is empty. A `while` loop only stops when your condition turns false, even if that is never.',
        ['the belt', 'the sequence or iterable'],
        ['the item in hand', 'the loop variable'],
        ['the total on the screen', 'a variable updated in the body'],
      ),
      example: {
        title: 'Adding up 0, 1, 2 and 3',
        steps: [
          s('Start at zero', '`total` is set before the loop, so that every turn can add to it.', { shows: [['total', '0']] }),
          s('range gives the numbers', '`range(4)` offers four numbers. The loop will take them one at a time.', { pieces: ['0', '1', '2', '3'] }),
          s('Turns one and two', '`n` is 0, then 1. Each turn runs `total += n`.', { shows: [['n = 0', 'total 0'], ['n = 1', 'total 1']] }),
          s('Turns three and four', '`n` is 2, then 3, and the total grows with it.', { shows: [['n = 2', 'total 3'], ['n = 3', 'total 6']] }),
          s('The loop ends', 'There are no more numbers, so Python goes on with the line after the loop. `n` still holds its last value.', { shows: [['output', '6'], ['n after the loop', '3']] }),
        ],
      },
      myths: [
        m('`range(4)` goes up to 4.', 'It starts at 0 and stops before 4: four numbers, 0 to 3.'),
        m('A `for` loop counts with an index behind the scenes, so you can change the list while looping.', 'For a list it does walk by position, which is exactly why removing items makes it skip some.'),
      ],
      remember: 'A for loop asks its source for the next item until there is none.',
      first: ['python/making-decisions'],
    },
    inside: [
      b('for asks for an iterator', 'Python calls `iter()` on the thing after `in`. The result is an iterator, a small object that remembers where it is.', ['iter(range(4))', 'range_iterator']),
      b('next hands out one item', 'Before each turn Python calls `next()` on the iterator and binds the result to the loop variable.', ['First call', '0'], ['Second call', '1']),
      b('StopIteration ends the loop', 'When nothing is left, `next()` raises `StopIteration`. The loop catches it quietly and moves on. You only see it if you call `next()` yourself.'),
      b('Items are made on demand', 'Files, generators, `enumerate` and `zip` produce one item per request. A loop over a huge file needs memory for one line, not for the file.', ['range(10**9) takes', '48 bytes']),
      b('break, continue and else', '`break` leaves the loop and `continue` starts the next turn. A loop may have an `else` block that runs only if no `break` happened, which suits searches.'),
    ],
    numbers: [
      i('Time for one million empty turns', 'some tens of milliseconds', 'Depends on the machine. Work inside the loop usually dominates.'),
    ],
    failures: [
      f('Some items that should have been removed are still in the list.', 'The list was changed while it was being looped over, so positions shifted under the iterator.', 'Build a new list with the items to keep, or loop over a copy.'),
      f('RuntimeError: dictionary changed size during iteration.', 'A key was added or deleted inside a loop over the dictionary.', 'Collect the keys first, for example with `list(d)`, then change the dictionary.'),
      f('A worker uses one CPU core fully and stops answering.', 'A `while` loop waits for a condition that nothing in the body changes.', 'Add a limit on turns or time, and sleep or block on a queue instead of spinning.'),
    ],
    tradeoffs: [
      c('`for` over items', 'No index errors and works with any iterable.', 'You need `enumerate` or `zip` when positions or a second list matter.'),
      c('A built-in such as `sum`, `any` or `max`', 'Shorter and the looping happens in C.', 'Only for the questions they answer. A plain loop is clearer for several results at once.'),
    ],
    notFor: ['Do not loop over rows to do what a database query does. One query that filters and sums beats a million round trips.'],
    security: ['A loop whose length comes from a user needs a limit, or one request can keep a worker busy for minutes.'],
    cost: ['A lookup in a list inside a loop multiplies the two lengths. Turn the inner collection into a set or dictionary once, before the loop.'],
    traps: [
      t('`zip(names, scores)` raises an error if the lists differ in length.', 'By default it stops at the shortest and silently drops the rest. Use `zip(..., strict=True)`, from Python 3.10, to get an error.'),
      t('Functions made inside a loop each remember the value of their turn.', 'They look the name up when called, so `[f() for f in [lambda: i for i in range(3)]]` gives `[2, 2, 2]`. Bind it as a default, `lambda i=i: i`.'),
      t('A loop variable disappears after the loop.', 'It stays, with the last value. If the sequence was empty it was never set at all.'),
    ],
    senior: [
      q('What is the difference between an iterable and an iterator?', 'An iterable can give a fresh iterator, like a list. An iterator is one pass with a position, like a generator or an open file. Loop over an iterator twice and the second loop gets nothing.'),
      q('A loop over 5 million records runs out of memory. What do you change?', 'Stop building the whole list. Read and process in a stream with a generator, and group writes into batches. `itertools.batched` does the grouping from Python 3.12.'),
      q('Two nested loops over orders and customers are slow. Why, and what is the fix?', 'The work is orders times customers. Build a dictionary from customer id to customer once, then each order is a single lookup.'),
    ],
    links: [l('Python tutorial: more control flow tools', `${PY}/tutorial/controlflow.html`), l('Python docs: the for statement', `${PY}/reference/compound_stmts.html#the-for-statement`), COSTS],
  },

  'python/lists': {
    basics: {
      plain: 'A list keeps several values in order under one name. Each value has a position, counted from 0, and you can add, remove and replace values after the list is made. Most collections of rows, names or results in Python start as a list.',
      like: like(
        'A shared shopping list on the fridge. Everyone who knows where the fridge is sees the same sheet.',
        'Paper runs out and has to be copied by hand. A list grows by itself, and copying it happens only when you ask.',
        ['the sheet on the fridge', 'the list object'],
        ['"the list" you talk about', 'a name that refers to it'],
        ['line numbers', 'indexes, starting at 0'],
      ),
      example: {
        title: 'One cart, two names',
        steps: [
          s('A cart with two things', 'The list holds two strings, at positions 0 and 1.', { pieces: ['[0] "tea"', '[1] "milk"'] }),
          s('A second name, not a second list', '`copy = cart` does not copy anything. Both names now refer to the same list.', { shows: [['cart', 'the list'], ['copy', 'the same list']] }),
          s('Append changes that list', '`cart.append("eggs")` adds to the end of the one list there is.', { pieces: ['[0] "tea"', '[1] "milk"', '[2] "eggs"'] }),
          s('Both names see it', '`len(copy)` counts the items of the same list, so it prints 3, although nothing was ever added through `copy`.', { shows: [['len(copy)', '3'], ['copy is cart', 'True']] }),
          s('A real copy', '`cart.copy()` makes a new list with the same items. Then an append to one leaves the other alone.', { shows: [['cart.copy() is cart', 'False']] }),
        ],
      },
      myths: [
        m('`copy = cart` makes a copy.', 'It gives the same list a second name. Use `cart.copy()`, `list(cart)` or `cart[:]`.'),
        m('`cart.sort()` gives back the sorted list.', 'It sorts in place and returns `None`. `sorted(cart)` returns a new list.'),
      ],
      remember: 'A name refers to a list, so assigning it never copies the items.',
      first: ['python/variables-and-types', 'python/loops'],
    },
    inside: [
      b('An array of references', 'CPython stores a list as one block of memory holding references, one per item. The items live elsewhere, so a list can mix any types.', ['cart[1]', "reference to 'milk'"]),
      b('Reading by position is one step', 'The address of item `i` is worked out from the start of the block, so `cart[i]` takes the same time in a list of ten or ten million.', ['l[k]', 'O(1)']),
      b('Append uses spare room', 'When the block is full, CPython allocates a bigger one with extra slots and moves the references. Most appends then cost almost nothing.', ['sys.getsizeof while appending', '88, 88, 88, 88, 120']),
      b('The front is expensive', '`insert(0, x)` and `pop(0)` shift every other reference by one place. On a long list used as a queue this is where the time goes.', ['pop(0)', 'O(n)']),
      b('Copies are shallow', 'A slice or `copy()` makes a new block with the same references. A list inside the list is still shared. `copy.deepcopy` copies all the way down.', ['q[:] then append to cp[0]', 'q changes too']),
    ],
    numbers: [
      d('Cost of append', 'O(1), amortised', COSTS),
      d('Cost of `x in list`', 'O(n)', COSTS, 'It compares item by item from the front.'),
      i('pop(0) on a million items, against deque.popleft()', 'about 100 µs against under 0.1 µs', 'Measured once on one laptop with CPython 3.14.'),
    ],
    failures: [
      f('Writing to one cell of a grid changes a whole column.', '`[[0] * 3] * 3` repeats a reference to one inner list three times.', 'Build each row separately: `[[0] * 3 for _ in range(3)]`.'),
      f('A request handler gets slower the longer the service runs.', 'A list is used as a queue or as a set: `pop(0)` or `in` grows with its length.', 'Use `collections.deque` for queues and a `set` for membership.'),
      f('A function changes the caller\'s list unexpectedly.', 'The list itself was passed, not a copy, and the function appended or sorted it.', 'Copy at the top of the function, or return a new list and say so in its name and docs.'),
    ],
    tradeoffs: [
      c('A list', 'Order, fast access by position and cheap growth at the end.', 'Slow search and slow changes at the front.'),
      c('A tuple for fixed data', 'Cannot be changed by accident and can be a dictionary key when its items can.', 'Any change means building a new one.'),
    ],
    notFor: ['Do not look items up by searching a list of records over and over. Keep a dictionary keyed by the field you search for.'],
    security: ['A list that grows with every request and is never trimmed lets a caller fill your memory. Put a limit on anything a user can append to.'],
    cost: ['A list of a million small objects is the references plus a million objects. When you only need to pass through them once, a generator holds one at a time.'],
    traps: [
      t('`t = ([],); t[0] += [1]` either works or does nothing.', 'It does both: the list inside is extended, and then the assignment into the tuple raises `TypeError`.'),
      t('`a += [4]` and `a = a + [4]` do the same thing.', '`+=` changes the existing list, so other names see it. `a + [4]` builds a new list and rebinds only `a`.'),
      t('Sorting is free to reorder items that compare equal.', 'Python sorting is stable: equal keys keep their earlier order, so you can sort by the second key first and then by the first.'),
    ],
    senior: [
      q('Why is append cheap although a full array has to be copied to grow?', 'The new block is larger by a proportion, so copies happen rarely and their total cost stays in line with the number of appends. That is what amortised constant time means.'),
      q('You need the ten largest of ten million numbers. Do you sort?', 'No. `heapq.nlargest(10, numbers)` keeps only ten candidates, so it needs far less memory and fewer comparisons, and it works on a stream.'),
      q('Is it safe for two threads to append to one list?', 'One append does not corrupt the list in CPython, but a check followed by an append is two steps that can interleave. Guard the pair with a lock, or use `queue.Queue` between threads.'),
    ],
    links: [l('Python FAQ: how are lists implemented?', `${PY}/faq/design.html#how-are-lists-implemented-in-cpython`), COSTS],
  },

  'python/dictionaries': {
    basics: {
      plain: 'A dictionary stores pairs: a key and the value that belongs to it. You ask for a value by its key, not by its position, and the answer comes just as fast from a huge dictionary as from a tiny one. Settings, records, counts and JSON data are usually dictionaries.',
      like: like(
        'A cloakroom: you hand over a ticket number and get your own coat, without anyone searching the whole rack.',
        'A cloakroom can hold two coats under similar tickets. A dictionary holds one value per key, and a new value replaces the old one.',
        ['the ticket number', 'the key'],
        ['the coat', 'the value'],
        ['the hook the number points to', 'the slot chosen by the hash'],
      ),
      example: {
        title: 'What does a cup of tea cost?',
        steps: [
          s('A price list', 'Two keys, each with one value.', { shows: [['"tea"', '20'], ['"milk"', '30']] }),
          s('The order names a key', '`order` holds the text `"tea"`. It will be used to look the price up.', { shows: [['order', "'tea'"]] }),
          s('get looks for the key', 'Python turns the key into a number called a hash, goes to that place and finds the entry. The other entries are not read.', { pieces: ['"tea"', 'hash', 'slot', '20'] }),
          s('The price comes back', '`cost` is now 20. Had the key been missing, `get` would have given the 0 passed as its second argument.', { shows: [['cost', '20'], ['prices.get("eggs", 0)', '0']] }),
        ],
      },
      myths: [
        m('A dictionary searches its keys one by one.', 'It computes the place from the key, so size hardly matters.'),
        m('Dictionaries have no order.', 'Since Python 3.7 they keep the order in which keys were first added.'),
      ],
      remember: 'A dictionary finds a value by computing where its key is, not by searching.',
      first: ['python/lists'],
    },
    inside: [
      b('The key is hashed', '`hash("tea")` gives a whole number. For strings it includes a random seed, so it differs from one run of Python to the next.', ['hash("tea") run 1', '2433651246537989275'], ['hash("tea") run 2', '-1115441693559390281']),
      b('The hash picks a slot', 'CPython keeps a hash table. Part of the number chooses where to look. If another key sits there, it tries further slots in a fixed pattern.'),
      b('Equality confirms the match', 'A slot counts as found only when the hash matches and the key is identical or equal with `==`. That is why `1`, `1.0` and `True` are one key.', ["{1: 'a', True: 'b', 1.0: 'c'}", "{1: 'c'}"]),
      b('Insertion order is kept', 'Entries are stored in the order they arrived, and the table holds their positions. Iterating gives that order. Updating a key keeps its place.'),
      b('The table grows', 'When it gets too full, CPython builds a bigger table and places the entries again. One insert is then slower, and the average stays constant.', ['Adding while iterating', 'RuntimeError']),
    ],
    numbers: [
      d('Average cost of lookup, insert and delete', 'O(1)', COSTS),
      d('Worst case when keys collide', 'O(n) per operation', COSTS, 'Random seeds for strings make this hard to force from outside.'),
    ],
    failures: [
      f('KeyError in production for a field that was always there in tests.', 'Real data has records where the field is missing.', 'Use `get` with a default where absence is normal, and validate the record at the edge where it is not.'),
      f('An entry can no longer be found although it is visibly in the dictionary.', 'A custom object used as a key was changed after it was stored, so its hash changed.', 'Use immutable keys: strings, numbers, tuples or frozen dataclasses.'),
      f('Number keys come back as strings after saving and loading.', 'JSON object keys are always text, so `{1: 2}` returns as `{"1": 2}`.', 'Convert the keys after loading, or store a list of pairs.'),
    ],
    tradeoffs: [
      c('A plain dictionary for a record', 'Flexible, and it matches JSON.', 'Misspelled keys fail only when read, and nothing says which keys exist.'),
      c('A dataclass or TypedDict', 'The fields are named in one place and tools can check them.', 'A little more code, and data from outside still has to be checked.'),
    ],
    notFor: ['A dictionary does not answer "all keys between 10 and 20". Keep a sorted list with `bisect`, or ask a database that has an index.'],
    security: ['Do not pass a dictionary from a request straight into a model or a query. A caller can add keys such as `"is_admin"`. Pick the fields you allow by name.'],
    cost: ['Fast lookup is paid with memory: the table keeps free room. Millions of small dictionaries are heavy, and classes with `__slots__` or tuples are leaner.'],
    traps: [
      t('Any object can be a key.', 'A key must be hashable. Lists, dicts and sets are not. A tuple is only if everything inside it is.'),
      t('Defining `__eq__` on a class leaves its objects usable as keys.', 'A class that defines `__eq__` without `__hash__` gets `__hash__` set to None, and its objects cannot be keys.'),
      t('`d.get(k, expensive())` calls `expensive()` only when the key is missing.', 'Arguments are evaluated before the call, so it runs every time. Use `if k not in d:` or `functools.cache`.'),
    ],
    senior: [
      q('What is the difference between `defaultdict` and `dict.get`?', '`get` only reads. A `defaultdict` creates and stores the entry when you read a missing key with `d[key]`, which is handy for grouping and surprising in a membership test.'),
      q('Why are string hashes randomised?', 'So that an attacker cannot send many keys that collide and turn every request into a slow search. It also means you must never store or compare `hash()` values between processes. Use `hashlib` for that.'),
      q('What do `keys()` and `items()` return?', 'Views onto the dictionary, not copies. They reflect later changes, which is useful for set operations and a trap if you change the dictionary while looping over one.'),
    ],
    links: [l('Python FAQ: how are dictionaries implemented?', `${PY}/faq/design.html#how-are-dictionaries-implemented-in-cpython`), l('Python docs: mapping types', `${PY}/library/stdtypes.html#mapping-types-dict`), COSTS],
  },

  'python/sets-and-tuples': {
    basics: {
      plain: 'A set is a collection that keeps each value once and has no positions. A tuple is a fixed row of values: once made, it cannot be changed. Use a set to ask "have I seen this?", and a tuple for values that belong together, such as a date and an amount.',
      like: like(
        'A guest list at a door, against a printed boarding pass.',
        'A guest list usually has an order. A set does not promise any, and printing it may show the names in another order next time.',
        ['the guest list: each name once', 'a set'],
        ['checking whether a name is on it', '`x in s`'],
        ['the boarding pass: seat, gate, time', 'a tuple'],
      ),
      example: {
        title: 'How many different people visited?',
        steps: [
          s('Three visits', 'The list records every visit, so a name can appear twice.', { pieces: ['"asha"', '"ben"', '"asha"'] }),
          s('set keeps each once', '`set(visits)` goes through the list and adds each name. Adding "asha" again changes nothing.', { pieces: ['"asha"', '"ben"'] }),
          s('Count them', '`len(people)` is the number of different names.', { shows: [['visits', '3 entries'], ['count', '2']] }),
          s('A tuple keeps a pair together', 'A visit could be stored as `("asha", "2026-12-24")`. Neither part can be replaced, so the pair can itself go into a set.', { shows: [['pair[0]', "'asha'"], ['pair[0] = "x"', 'TypeError']] }),
        ],
      },
      myths: [
        m('`{}` is an empty set.', 'It is an empty dictionary. An empty set is `set()`.'),
        m('Brackets make a tuple.', 'The comma does. `(5)` is the number 5 and `(5,)` is a tuple.'),
      ],
      remember: 'A set answers "is it there?" fast, and a tuple keeps values that must not change.',
      first: ['python/dictionaries'],
    },
    inside: [
      b('A set is a hash table of keys', 'It works like a dictionary without values. Adding hashes the item, finds its slot and stores it only if no equal item is there.', ['len({1, 1.0, True})', '1']),
      b('Membership is one computation', '`x in s` hashes `x` and looks in one place, whatever the size. The same question on a list compares item after item.', ['set', 'O(1)'], ['list', 'O(n)']),
      b('Order follows the hashes', 'Iteration walks the table, so the order depends on hashes. For strings it can change between runs because of the random hash seed.'),
      b('Set operators combine tables', '`&`, `|`, `-` and `^` give the common, combined, removed and unshared items. Intersection walks the smaller set.', ['a & b', 'O(min(len(a), len(b)))']),
      b('A tuple is a fixed array', 'It stores references in a block that never grows. The references cannot be swapped, but an object they point to may still change.', ['(1, [2]) as a key', 'TypeError']),
    ],
    numbers: [
      d('Cost of `x in s` on a set, on average', 'O(1)', COSTS),
      i('One lookup of a missing item among a million', 'list about 10 ms, set under 0.1 µs', 'Measured once on one laptop with CPython 3.14.'),
    ],
    failures: [
      f('A test passes on your machine and fails on the build server, with the same items in another order.', 'The output was built by iterating a set of strings, whose order changes between runs.', 'Sort before printing or comparing: `sorted(s)`.'),
      f('TypeError: unhashable type when adding to a set.', 'The item is a list or dict, or a tuple that contains one.', 'Convert to a tuple or `frozenset`, all the way down.'),
      f('Removing duplicates also shuffled the records.', 'A set does not remember where items stood.', 'Use `list(dict.fromkeys(items))`, which keeps the first of each in order.'),
    ],
    tradeoffs: [
      c('A set for membership', 'Fast checks and ready made set operations.', 'No positions, no duplicates and more memory than a list.'),
      c('A tuple or a named record', 'A tuple is small and hashable.', '`row[3]` says nothing to a reader. A dataclass or NamedTuple names the fields.'),
    ],
    notFor: ['A set cannot count how often something appears. Use `collections.Counter` for that.'],
    security: ['An allow list belongs in a `frozenset` of exact values. Test `user_type in ALLOWED`, never whether it contains a piece of text.'],
    cost: ['Building a set costs one pass over the data. It pays off as soon as you look things up in it more than a few times.'],
    traps: [
      t('`{1} | [2]` works like `{1}.union([2])`.', 'The operators need sets on both sides and raise `TypeError`. The method accepts any iterable.'),
      t('A tuple can never change.', 'Its slots cannot, but a list inside it can grow. Such a tuple cannot be hashed.'),
      t('`s.remove(x)` and `s.discard(x)` are the same.', '`remove` raises `KeyError` when the item is missing and `discard` does nothing.'),
    ],
    senior: [
      q('Two lists of a hundred thousand ids each. How do you find those only in the first?', '`set(a) - set(b)` in one pass each, not a loop with `in` on a list, which would be ten billion comparisons. Keep the order with a comprehension over `a` that tests `not in set_b`.'),
      q('When do you need a frozenset?', 'When a set has to be a dictionary key or a member of another set, such as a set of permissions that identifies a role. It is immutable, so its hash stays valid.'),
      q('Why can a tuple be a key and a list cannot?', 'A key must keep the same hash while it is stored. A list can change its contents, so Python gives it no hash at all.'),
    ],
    links: [l('Python docs: set types', `${PY}/library/stdtypes.html#set-types-set-frozenset`), l('Python tutorial: tuples and sequences', `${PY}/tutorial/datastructures.html#tuples-and-sequences`), COSTS],
  },

  'python/comprehensions': {
    basics: {
      plain: 'A comprehension builds a new collection from an existing one in a single expression: take each item, keep the ones that pass a test, and change them if you like. It says what the result is, instead of the steps to fill it.',
      like: like(
        'An order to a fruit sorter: "from this crate, the ripe ones, washed."',
        'A worker could stop to weigh or log things on the way. A comprehension should only produce items; other work belongs in a loop.',
        ['the crate', 'the source after `in`'],
        ['"the ripe ones"', 'the condition after `if`'],
        ['"washed"', 'the expression at the front'],
      ),
      example: {
        title: 'Which prices are above the limit?',
        steps: [
          s('The source and the limit', 'Four prices, and a limit of 100.', { pieces: ['40', '120', '90', '300'] }),
          s('Each item is offered to the test', 'The loop part `for p in prices` names one price at a time, and `if p > limit` judges it.', { shows: [['40 > 100', 'False'], ['120 > 100', 'True'], ['90 > 100', 'False'], ['300 > 100', 'True']] }),
          s('Passing items are collected', 'The expression at the front, here just `p`, says what goes into the new list.', { pieces: ['120', '300'] }),
          s('The original is untouched', '`big` is a new list. `prices` still has four items, and the name `p` does not exist outside the brackets.', { shows: [['big', '[120, 300]'], ['len(prices)', '4']] }),
        ],
      },
      myths: [
        m('A comprehension changes the list it reads from.', 'It always builds a new object and leaves the source alone.'),
        m('Round brackets make a tuple comprehension.', 'They make a generator, which produces items one at a time and only once.'),
      ],
      remember: 'Read it from the middle: for each item, if it passes, put this in the new collection.',
      first: ['python/loops', 'python/lists'],
    },
    inside: [
      b('The source is evaluated first', 'Python evaluates the expression after the first `in` in the surrounding code, then walks it. Everything else runs inside the comprehension.'),
      b('The names stay inside', 'Its loop variable is separate from a variable of the same name outside. Since 3.12 CPython inlines comprehensions for speed and keeps that isolation.', ["y = 'outer'; [y for y in range(3)]", "y is still 'outer'"]),
      b('A list is built as it goes', 'Each passing item is appended to the new list, set or dict. The whole result exists in memory when the expression is done.'),
      b('A generator waits to be asked', 'With round brackets nothing is computed yet. `sum()` or a loop pulls one item at a time, and the item is gone once used.', ['sum(g) then sum(g)', '6 then 0']),
      b('Several for parts nest', '`[(a, b) for a in "ab" for b in "12"]` reads like two loops written in the same order: the first `for` is the outer one.', ['First two', "('a', '1'), ('a', '2')"]),
    ],
    numbers: [
      i('A million item list comprehension against a generator', 'about 8 MB against about 200 bytes', 'The size of the container alone, from sys.getsizeof on CPython 3.14.'),
    ],
    failures: [
      f('A second pass over the results finds nothing.', 'They came from a generator, which is used up after one pass.', 'Build a list if you need the items twice, or make a new generator each time.'),
      f('NameError inside a comprehension written in a class body.', 'Names of the class body are not visible inside the comprehension, apart from the first source.', 'Compute the value in a method or at module level.'),
      f('One line that nobody can review.', 'Several loops, conditions and calls were packed into one expression.', 'Unfold it into a loop or a named helper function.'),
    ],
    tradeoffs: [
      c('A list comprehension', 'Short, clear and the result can be reused and measured with `len`.', 'Holds every result in memory at once.'),
      c('A generator expression', 'Almost no memory, and `any()` can stop at the first hit.', 'One pass only, and errors appear where it is consumed, not where it is written.'),
    ],
    notFor: ['Do not use a comprehension only for its side effects, such as sending mail for each item. A `for` loop says that it acts.'],
    security: ['A comprehension over data a user sent has no limit of its own. Check the size before you build lists from an upload.'],
    cost: ['For totals pass a generator: `sum(x for x in rows)` never builds the middle list. For a few hundred items the difference does not matter.'],
    traps: [
      t('`[x for x in data if x else 0]` is valid.', 'A filter `if` stands at the end and takes no `else`. A choice goes in front: `[x if x else 0 for x in data]`.'),
      t('A generator expression runs when you create it.', 'Only the first source is evaluated at once. The rest runs when items are asked for, with the values names have at that moment.'),
      t('`any([check(x) for x in xs])` stops at the first True.', 'The list is built completely first. Without the square brackets `any` stops early.'),
    ],
    senior: [
      q('When do you pick a generator over a list in a data pipeline?', 'When the data is large or endless, read once and passed on. Chain generators so each record flows through all steps before the next is read. Materialise only where you must sort, group or reuse.'),
      q('What does the walrus operator change in a comprehension?', '`:=` binds a name in the surrounding scope, so it does leak out. It helps to compute a value once for both filter and result, and it surprises readers if overused.'),
      q('A generator pipeline hides where an exception came from. How do you handle it?', 'The traceback points at the line that consumed the item. Add the record to the error where it is parsed, for example with `add_note`, so the bad input is named.'),
    ],
    links: [l('Python docs: displays and comprehensions', `${PY}/reference/expressions.html#displays-for-lists-sets-and-dictionaries`), l('PEP 709: inlined comprehensions', 'https://peps.python.org/pep-0709/')],
  },

  'python/your-first-functions': {
    basics: {
      plain: 'A function is a piece of code with a name. You give it values, called arguments, it works on them, and it hands one result back with `return`. You write the steps once and use them wherever you need them, which keeps programs short and testable.',
      like: like(
        'A coffee machine: you choose a size, press the button and take the cup.',
        'A machine gives you a real cup you can see. A function that only prints gives the caller nothing to hold.',
        ['the slots for what you put in', 'parameters'],
        ['the choice you make this time', 'arguments'],
        ['the cup that comes out', 'the return value'],
      ),
      example: {
        title: 'Working out a bill',
        steps: [
          s('def only describes', 'Python reads the two lines and remembers them under the name `total`. No multiplication happens yet.', { shows: [['total', 'a function'], ['body run', 'not yet']] }),
          s('The call passes values', '`total(120, 2)` starts the function. Inside it, `price` is 120 and `quantity` is 2.', { shows: [['price', '120'], ['quantity', '2']] }),
          s('return sends the answer back', '`price * quantity` is worked out and handed to whoever called. The function is over, and its two names are gone.', { pieces: ['120', '*', '2', '=', '240'] }),
          s('The caller keeps it', 'The call is replaced by 240, which gets the name `bill`. Only then is it printed.', { shows: [['bill', '240'], ['output', '240']] }),
        ],
      },
      myths: [
        m('`return` and `print` do the same job.', 'print shows text to a person. return gives a value to the code that called.'),
        m('Writing `def` runs the code inside.', 'It only creates the function. The body runs on each call.'),
      ],
      remember: 'Arguments go in, `return` brings one value back, and nothing inside runs until you call it.',
      first: ['python/variables-and-types'],
    },
    inside: [
      b('def creates an object', '`def` is an ordinary statement. When it runs, it builds a function object from the compiled body and binds the name to it. You can pass that object around like any value.', ['total', '<function total>'], ['total(120, 2)', '240']),
      b('A call gets its own frame', 'Each call creates a frame that holds the local names and the place to return to. Two calls of one function never share locals.', ['Locals of total', 'price, quantity']),
      b('Locals are fixed in advance', 'Python decides at compile time which names are local: any name the body assigns. Reading it before the assignment raises `UnboundLocalError`, even if a global of that name exists.', ['total += 1 with a global total', 'UnboundLocalError']),
      b('Names are searched outwards', 'A name that is not local is looked for in enclosing functions, then in the module, then in the built-ins. The order is called LEGB.'),
      b('return ends the frame', 'The value is passed to the caller and the frame is dropped. A function that reaches its end returns `None`.', ['No return', 'None']),
    ],
    numbers: [
      i('Recursion depth before RecursionError', '1000 frames', 'The default of sys.getrecursionlimit() measured on CPython 3.14. A program can change it.'),
    ],
    failures: [
      f('A variable holds None although the function clearly computed the result.', 'The function prints the result, or one branch ends without `return`.', 'Return the value on every path, and let the caller decide whether to print it.'),
      f('UnboundLocalError after adding one line to a function that worked.', 'The new line assigns to a name that was read from outside, which makes it local for the whole body.', 'Pass the value in and return the new one. Reach for `global` only with a good reason.'),
      f('RecursionError on large input that passed every small test.', 'Each level of recursion is a frame, and the depth grew with the size of the data.', 'Use a loop with your own stack for deep or unbounded structures.'),
    ],
    tradeoffs: [
      c('Many small functions', 'Each can be named and tested alone, and failures point at a small place.', 'A reader jumps around, and each call has a small price.'),
      c('A function that returns a value instead of printing', 'It can be reused and tested.', 'The caller has to do the showing.'),
    ],
    notFor: ['When several functions keep passing the same values to each other, that data and those functions usually belong in a class.'],
    security: ['Check arguments where data enters the program. A function deep inside should not have to guess whether an id from a request is safe.'],
    cost: ['A call costs a little time for its frame. It matters only in the hottest loops, so measure before you inline anything.'],
    traps: [
      t('A function sees the values that globals had when it was defined.', 'It looks a global up when it runs, so it sees the value at call time.'),
      t('`return a, b` returns two values.', 'It returns one tuple, which the caller may unpack into two names.'),
      t('Assigning to a parameter changes the variable the caller passed.', 'Rebinding a parameter only changes the local name. Changing the object itself, such as appending to a list, is visible outside.'),
    ],
    senior: [
      q('What makes a function easy to test?', 'Its result depends only on its arguments, it returns instead of printing, and clocks, random numbers, files and network clients are passed in. Then a test needs no setup and no patching.'),
      q('What is a closure and where have you used one?', 'A function that keeps names from the function it was made in, held in cells after the outer call has ended. It is how decorators and callbacks carry settings without a class.'),
      q('Does Python turn tail recursion into a loop?', 'No. CPython keeps a frame for every level, so a recursive walk over a long chain fails near the recursion limit. Rewrite it as a loop.'),
    ],
    links: [l('Python FAQ: UnboundLocalError and scope', `${PY}/faq/programming.html#why-am-i-getting-an-unboundlocalerror-when-the-variable-has-a-value`), l('Python docs: resolution of names', `${PY}/reference/executionmodel.html#resolution-of-names`)],
  },

  'python/arguments-in-depth': {
    basics: {
      plain: 'When you call a function, Python has to decide which of your values goes to which parameter. It matches by position, then by name, and fills what is left with defaults. A default is a value the function uses when the caller says nothing.',
      like: like(
        'A paper order form with some boxes already filled in: you write only what differs.',
        'On paper each form starts fresh. A Python default is one object, reused by every call that does not replace it.',
        ['the boxes on the form', 'parameters'],
        ['what you write in', 'arguments'],
        ['the pre-printed answer', 'a default value'],
      ),
      example: {
        title: 'A price with tax',
        steps: [
          s('The default is set once', 'When `def` runs, `0.18` is worked out and stored with the function as the default of `tax`.', { shows: [['price.__defaults__', '(0.18,)']] }),
          s('A call with one argument', '`price(100)` matches 100 to `net` by position. Nothing is given for `tax`, so the default is used.', { shows: [['net', '100'], ['tax', '0.18']] }),
          s('The result comes back', '`100 * (1 + 0.18)`, rounded to two places, is 118.0.', { shows: [['bill', '118.0']] }),
          s('Naming an argument', '`price(100, tax=0.05)` says which parameter gets 0.05. The reader of the call does not have to remember the order.', { shows: [['tax', '0.05']] }),
          s('Extras can be collected', 'A parameter `*rest` takes further positional values as a tuple, and `**options` takes further named ones as a dictionary.', { pieces: ['*rest = (1, 2)', "**options = {'size': 3}"] }),
        ],
      },
      myths: [
        m('A default such as `bag=[]` gives each call a new empty list.', 'The list is made once, when the function is defined, and every call without `bag` shares it.'),
        m('Arguments are copied into the function.', 'The function receives the very same objects. Changing a passed list changes the caller\'s list.'),
      ],
      remember: 'Position first, then names, then defaults, and a default is created only once.',
      first: ['python/your-first-functions'],
    },
    inside: [
      b('Defaults are stored on the function', 'Default expressions are evaluated from left to right when `def` runs. The results are kept in `__defaults__` and `__kwdefaults__`.', ['acc.__defaults__ after two calls', '([1, 2],)']),
      b('Positional values are matched', 'Python fills parameters from the left. Extra ones go to `*args`, and without it they raise `TypeError`.', ['po(1, 2, 3)', 'takes 2 positional arguments but 3 were given']),
      b('Keyword values are matched', 'Names are matched next. A parameter given twice, or a name the function does not have, is an error unless `**kwargs` collects it.', ['two(1, a=2)', "got multiple values for argument 'a'"]),
      b('Markers limit how to pass', 'Parameters before `/` can only be given by position. Parameters after `*` can only be given by name. Both protect callers from later changes.', ['def po(a, /, b, *, c)', 'po(1, 2, c=3)']),
      b('Objects are shared, not copied', 'The parameter is a new name for the object the caller passed. `l += [1]` changes that list, while `n += 1` only rebinds the local name.', ['l, n after mut(l, n)', '[1], 0']),
    ],
    numbers: [],
    failures: [
      f('A list or dict grows from call to call, or one request sees the data of another.', 'It is a mutable default, shared by every call.', 'Use `None` as the default and create the object inside the function.'),
      f('All records carry the timestamp of the moment the service started.', 'A default such as `when=time.time()` was evaluated once at definition.', 'Default to `None` and read the clock in the body.'),
      f('A call passes the flags in the wrong order and no error appears.', 'Two parameters of the same type were passed by position, such as two booleans.', 'Make them keyword only with `*`, so every call names them.'),
    ],
    tradeoffs: [
      c('Keyword only parameters', 'Calls read clearly and you can reorder parameters later.', 'Callers type more.'),
      c('`**kwargs` passed on to another function', 'Wrappers keep working when the inner function gains parameters.', 'Editors and type checkers cannot see the names, and a typo travels far before it fails.'),
    ],
    notFor: ['`**kwargs` is not a way to avoid deciding on an interface. Use it for wrappers and pass-through, not for your own public functions.'],
    security: ['Never call `User(**request_json)` with data from outside. A caller can then set any parameter, including ones meant for your own code.'],
    cost: ['Unpacking with `*` and `**` builds new tuples and dictionaries on each call. It is cheap, and still worth avoiding inside very tight loops.'],
    traps: [
      t('A default is re-evaluated every time the function is called.', 'It is evaluated once, when the function is defined.'),
      t('`f(a=1, 2)` passes 2 as the next parameter.', 'It is a SyntaxError: positional arguments cannot follow keyword arguments.'),
      t('`kw(**{"a": 1}, **{"a": 2})` lets the later value win.', 'In a call that raises TypeError. In a dictionary display, `{**x, **y}`, the later value does win.'),
    ],
    senior: [
      q('How do you add a parameter to a function used all over a large codebase?', 'Add it as keyword only with a default that keeps the old behaviour. Existing calls still work, new calls have to name it, and you can make it required later after moving the callers.'),
      q('Is Python call by value or call by reference?', 'Neither word fits. The function gets a new name for the same object. So it can change a mutable object, but it cannot make the caller\'s name point somewhere else.'),
      q('When is `/` useful?', 'When the parameter name carries no meaning or must not become part of the public interface, and when `**kwargs` should be able to accept that same name without a clash.'),
    ],
    links: [l('Python tutorial: more on defining functions', `${PY}/tutorial/controlflow.html#more-on-defining-functions`), l('Python docs: function definitions', `${PY}/reference/compound_stmts.html#function-definitions`)],
  },

  'python/decorators': {
    basics: {
      plain: 'A decorator is a function that takes another function and gives back a new one, usually one that does something extra before or after the original. The `@name` line above a `def` applies it. Logging, caching, retries and access checks are often written this way.',
      like: like(
        'A phone case with a card pocket: the phone inside is unchanged, and together they do one thing more.',
        'A case is taken off easily. A decorated name points to the wrapper, and the plain function is reachable only if the wrapper keeps it.',
        ['the phone', 'your function'],
        ['the case', 'the wrapper'],
        ['putting the case on', 'the @ line'],
      ),
      example: {
        title: 'Making hello shout',
        steps: [
          s('A function that wraps', '`loud` receives a function `func`, defines `wrapper` around it and returns `wrapper`.', { pieces: ['loud(func)', 'def wrapper()', 'return wrapper'] }),
          s('@loud applies it at once', 'When Python reaches the decorated `def`, it creates `hello` and immediately passes it to `loud`. The name `hello` now means the wrapper.', { shows: [['@loud above hello', 'hello = loud(hello)']] }),
          s('A call enters the wrapper', '`hello()` runs `wrapper`, which calls the original function kept in `func`.', { pieces: ['hello()', 'wrapper()', 'func()', "'hello'"] }),
          s('The wrapper adds its part', 'It takes the returned text and makes it upper case before handing it on.', { shows: [['said', "'HELLO'"], ['output', 'HELLO']] }),
        ],
      },
      myths: [
        m('The decorator runs each time the function is called.', 'The decorator runs once, when the function is defined. The wrapper runs on each call.'),
        m('Decorators change the code of the function.', 'The function is untouched. Its name is bound to something else that calls it.'),
      ],
      remember: '`@d` above `def f` means `f = d(f)`, done once at definition time.',
      first: ['python/your-first-functions', 'python/arguments-in-depth'],
    },
    inside: [
      b('def builds the function', 'Python creates the function object for `hello`. Its name is not bound yet, because a decorator is waiting.'),
      b('The decorator is called', 'Python calls `loud` with that function and binds the result to the name `hello`. This happens at import time.', ['hello.__name__ without wraps', "'wrapper'"]),
      b('The wrapper remembers func', '`wrapper` is a closure: it keeps a reference to `func` in a cell, so the original stays alive after `loud` has returned.'),
      b('Stacks apply bottom up', 'With `@A` above `@B`, B wraps the function first and A wraps the result. A call then enters A first.', ['Applied', 'B, then A'], ['Entered', 'A, then B']),
      b('Arguments need a factory', '`@retry(times=3)` first calls `retry(times=3)`, which returns the real decorator. That is three levels: settings, function, call.'),
      b('wraps copies the identity', '`functools.wraps` copies the name and docstring to the wrapper and sets `__wrapped__`, which `inspect.signature` follows.', ['str(inspect.signature(add))', "'(a, b=1)'"]),
    ],
    numbers: [
      d('Default size of functools.lru_cache', '128 results', l('Python docs: functools.lru_cache', `${PY}/library/functools.html#functools.lru_cache`)),
      i('Calls for fib(30), plain against cached', '2,692,537 against 31', 'Counted on CPython 3.14.'),
    ],
    failures: [
      f('A web framework rejects a second route, or a log names every function "wrapper".', 'The wrapper was returned without `functools.wraps`, so all decorated functions share its name.', 'Put `@functools.wraps(func)` on every wrapper.'),
      f('Memory grows with the number of objects a service has handled.', '`lru_cache` on a method keeps `self` as part of the key, so those objects are never freed.', 'Use `functools.cached_property` for per object values, or cache a module level function on plain keys.'),
      f('A timing decorator reports zero for an async function.', 'Calling an async function only creates a coroutine. The wrapper measured that and returned.', 'Write an `async def` wrapper that awaits the call.'),
    ],
    tradeoffs: [
      c('A decorator for logging, retries or access', 'The rule is written once and is visible at each function.', 'It hides control flow: a reader has to open it to know whether the function runs once, three times or not at all.'),
      c('A retry decorator', 'Rides out short failures.', 'Repeats side effects. It is only safe around calls that may happen twice.'),
    ],
    notFor: ['If only one function needs the extra step, write it inside that function. A decorator used once only adds a jump for the reader.'],
    security: ['An access check as a decorator protects only functions that carry it, in the right order. Test that each protected route refuses an anonymous call.'],
    cost: ['A wrapper adds one call. A cache saves repeated work and pays for it in memory, so set `maxsize` for anything keyed by user input.'],
    traps: [
      t('The order of two stacked decorators does not matter.', 'The one nearest the function is applied first. An access check below a cache can hand a cached answer to someone who was never checked.'),
      t('`lru_cache` works with any arguments.', 'Arguments are used as dictionary keys, so they must be hashable. A list raises TypeError.'),
      t('Any callable object works as a decorator on a method.', 'A class instance is not a descriptor, so `self` is not passed and the call fails with a missing argument. A wrapper function binds correctly.'),
    ],
    senior: [
      q('How would you write a retry decorator you would trust in production?', 'Retry only named errors that are known to be temporary, a limited number of times, with growing delays and random jitter, and log each attempt. Keep `wraps`, make an async version, and use it only on calls that are safe to repeat.'),
      q('How do you test a decorated function without the decorator?', 'With `functools.wraps` the original is reachable as `__wrapped__`. Test the behaviour of the decorator separately, with a small fake function that counts its calls.'),
      q('What runs at import time in a decorated module, and why care?', 'Every decorator call runs on import. One that opens a connection or reads configuration makes imports slow and breaks tests. Keep decorators to wrapping and registering.'),
    ],
    links: [l('Python docs: functools', `${PY}/library/functools.html`), l('Python FAQ: how do I cache method calls?', `${PY}/faq/programming.html#how-do-i-cache-method-calls`)],
  },

  'python/reading-files': {
    basics: {
      plain: 'A file keeps data on disk after your program ends. To use one you open it, read or write, and close it. A `with` block does the closing for you, even if something fails on the way. Text files also need an encoding, the rule that turns characters into bytes.',
      like: like(
        'Borrowing a book from an archive: you ask for it at the desk, read it, and hand it back.',
        'A page you write on a real book is there at once. Text you write to a file may wait in memory until the file is flushed or closed.',
        ['asking at the desk', 'open()'],
        ['handing it back', 'close, or leaving the with block'],
        ['the language of the book', 'the encoding'],
      ),
      example: {
        title: 'How many lines are in notes.txt?',
        steps: [
          s('The file on disk', 'Three lines. Each ends with an invisible newline character, written `\\n`.', { pieces: ['tea\\n', 'milk\\n', 'toast\\n'] }),
          s('Open it', '`with open("notes.txt") as f` asks the operating system for the file, in reading mode. `f` is the handle used to read it.', { shows: [['mode', 'r (read text)']] }),
          s('Read the lines', '`f.readlines()` returns a list with one string per line, newline included.', { shows: [['lines', "['tea\\n', 'milk\\n', 'toast\\n']"]] }),
          s('The block ends', 'Leaving the indented block closes the file. The list stays in memory, because it is a copy of what was read.', { shows: [['f.closed', 'True']] }),
          s('Count', '`len(lines)` counts the strings in the list.', { shows: [['count', '3']] }),
        ],
      },
      myths: [
        m('Opening with `"w"` adds to the file.', '`"w"` empties the file the moment it is opened. `"a"` appends.'),
        m('What I wrote is on disk as soon as `write` returns.', 'It is usually still in a buffer in memory until the file is flushed or closed.'),
      ],
      remember: 'Open inside `with`, say the encoding, and know that `"w"` erases first.',
      first: ['python/loops'],
    },
    inside: [
      b('open asks the operating system', 'The system checks that the file exists and that you may use it, and returns a file descriptor, a small number for this open file.', ['Missing file', 'FileNotFoundError']),
      b('Three layers are stacked', 'Python wraps the descriptor: a raw layer moves bytes, a buffer collects them, and a text layer turns bytes into characters with the encoding.', ['Layers', 'TextIOWrapper, BufferedReader, FileIO']),
      b('Reading moves a position', 'Each read continues where the last one stopped. After `f.read()` a second call returns an empty string.', ['Second f.read()', "''"]),
      b('Newlines are translated', 'In text mode `\\r\\n` from Windows arrives as `\\n`. Binary mode, `"rb"`, gives the bytes exactly as stored.'),
      b('Writing fills a buffer first', 'Bytes reach the operating system when the buffer is full, on `flush` or on close. `os.fsync` asks the system to put them on the disk.', ['Size on disk before flush', '0'], ['After flush', '5']),
      b('with calls close for you', 'The file is a context manager. Leaving the block calls its `__exit__` method, on success and on error alike.'),
    ],
    numbers: [
      d('Default encoding of open()', 'UTF-8 from Python 3.15, the system locale before it', l('PEP 686: UTF-8 as the default encoding', 'https://peps.python.org/pep-0686/'), 'Say encoding="utf-8" and the question never comes up.'),
    ],
    failures: [
      f('UnicodeDecodeError on the server for a file that reads fine on your laptop.', 'The two machines have different default encodings, or the file was saved in another one.', 'Pass `encoding=` on every open, and ask the producer which encoding the file uses.'),
      f('A config file is empty after a crash.', 'It was opened with `"w"`, which truncates, and the program died before writing the new content.', 'Write to a temporary file in the same folder, then swap it in with `os.replace`.'),
      f('Too many open files after some hours.', 'Files are opened in a loop and never closed.', 'Use `with` everywhere. Run tests with `-X dev` to see ResourceWarning messages.'),
    ],
    tradeoffs: [
      c('Reading the whole file', 'Simple, and you can go over it as often as you like.', 'Memory grows with the file.'),
      c('Looping over the lines', 'Constant memory, works for files larger than RAM.', 'One pass, in order.'),
    ],
    notFor: ['Plain files are not a database. When several processes write, or you need to search and update records, use SQLite or a server database.'],
    security: ['Never join a file name from a user straight onto a folder. `../../etc/passwd` walks out of it. Resolve the path and check that it is still inside the allowed folder.'],
    cost: ['Many tiny writes with a flush after each are slow, because each goes to the operating system. Let the buffer work and flush where durability matters.'],
    traps: [
      t('A `with` block also catches errors that happen inside it.', 'It only closes the file. The exception keeps travelling to your `except` or ends the program.'),
      t('`open(path, "w")` followed by no write leaves the file as it was.', 'The file is already empty. Use `"x"` to fail instead when the file exists.'),
      t('CPython closes a forgotten file at once, so `with` is only style.', 'Closing on garbage collection is an implementation detail. It may happen late, and buffered data can be lost if the process is killed.'),
    ],
    senior: [
      q('How do you replace a file so that readers never see half of it?', 'Write the new content to a temporary file on the same file system, flush and fsync it, then `os.replace` it over the old name. The rename is atomic on POSIX when it succeeds.'),
      q('How do you process a 20 GB log file on a machine with 4 GB of memory?', 'Loop over the file object, which yields one line at a time, and keep only totals. Chain generators for parsing and filtering, and never call `read()` or `readlines()`.'),
      q('A CSV export from a spreadsheet has a strange first column name. Why?', 'The file starts with a byte order mark, which plain UTF-8 reads as an invisible character in the first header. Open it with `encoding="utf-8-sig"`.'),
    ],
    links: [l('Python docs: open()', `${PY}/library/functions.html#open`), l('Python docs: os.replace and os.fsync', `${PY}/library/os.html#os.replace`), l('Python docs: the io module', `${PY}/library/io.html`)],
  },

  'python/handling-errors': {
    basics: {
      plain: 'An exception is Python\'s way of saying that a step could not be done, such as turning the word "twelve" into a number. If nothing deals with it, the program stops and prints a traceback. `try` and `except` let you name the failure you expect and say what to do then.',
      like: like(
        'A fire alarm on an upper floor: it is passed down the stairs until someone who knows what to do takes over.',
        'An alarm rings and work can go on. An exception abandons the rest of the step where it was raised.',
        ['the alarm', 'the exception'],
        ['the floors on the way down', 'the chain of function calls'],
        ['the person trained for it', 'a matching except block'],
      ),
      example: {
        title: 'Turning text into an amount',
        steps: [
          s('The input is text', 'The value arrives as a string, as it would from a form or a file.', { shows: [['text', "'12'"]] }),
          s('try watches a step', '`int(text)` is the line that might fail, so it sits inside `try`.', { shows: [['amount', '12']] }),
          s('All went well', 'No exception was raised, so the `except` block is skipped.', { shows: [['output', '12']] }),
          s('With "twelve" instead', '`int` cannot read the word and raises `ValueError`. Python leaves the `try` block at once and looks for a matching `except`.', { pieces: ['int("twelve")', 'ValueError', 'except ValueError', 'amount = 0'] }),
          s('The program goes on', 'The handler chose 0, and the line after the whole `try` statement runs as usual.', { shows: [['amount', '0'], ['output', '0']] }),
        ],
      },
      myths: [
        m('Catching every error makes a program more reliable.', 'It hides bugs. Catch what you expect and can do something about.'),
        m('The traceback should be read from the top.', 'Start at the bottom: the last line names the error, and the lines above lead to where it happened.'),
      ],
      remember: 'Catch the specific error where you can act on it, and let the rest travel up.',
      first: ['python/your-first-functions'],
    },
    inside: [
      b('An exception object is created', '`raise`, or a failing operation, makes an object of an exception class. It carries a message and, as it travels, a traceback.', ['type', 'ValueError'], ['message', "invalid literal for int() with base 10: 'x'"]),
      b('The stack unwinds', 'Python leaves the current block, then the current function, then its caller, and drops each frame until a `try` with a matching clause is found.'),
      b('Clauses are tried in order', 'The first `except` whose class fits wins, and a parent class fits its children. `except Exception` above `except ValueError` swallows the second.'),
      b('else and finally', '`else` runs when the `try` block raised nothing. `finally` runs on every way out: success, error and `return`.'),
      b('Errors keep their history', 'Raising inside an `except` block records the first error as context. `raise New(...) from e` marks it as the direct cause, and both are printed.', ['Joined by', 'The above exception was the direct cause']),
      b('Nobody catches it', 'The traceback is written to stderr and the process exits with a non zero code, which job schedulers read as failure.', ['Exit code', '1']),
    ],
    numbers: [
      d('Cost of a try block when nothing is raised', 'none since Python 3.11', l('What is new in Python 3.11', `${PY}/whatsnew/3.11.html`), 'Called zero cost exceptions. Raising one still costs time.'),
    ],
    failures: [
      f('A job reports success although half the records are missing.', '`except Exception: pass` swallowed every failure.', 'Log with `logging.exception`, count the failures, and fail the job above a limit.'),
      f('The log says "something went wrong" and nobody can tell where.', 'The handler replaced the error with a message and dropped the traceback.', 'Re-raise with a bare `raise`, or raise your own error `from` the original.'),
      f('The service cannot be stopped with Ctrl+C.', 'A bare `except:` inside a loop also catches `KeyboardInterrupt`.', 'Catch `Exception` at most. Interrupts derive from `BaseException` on purpose.'),
    ],
    tradeoffs: [
      c('Try first and handle the failure', 'No gap between checking and doing, and the usual case reads straight.', 'A wide `try` block can catch an error you did not mean.'),
      c('Check before you act', 'Clear for simple conditions.', 'The file or record can change between the check and the use.'),
    ],
    notFor: ['Do not use exceptions for the everyday result of a lookup when `get` or a condition says it directly.', 'Do not use `assert` to check input. Running with `-O` removes every assert.'],
    security: ['Tracebacks name files, values and sometimes secrets. Log them on the server and send the caller only a short message and a reference id.'],
    cost: ['An exception that is raised builds an object and a traceback. That is fine for failures and slow as the normal path of a loop over millions of items.'],
    traps: [
      t('`finally` with a `return` still lets the exception through.', 'The return discards the exception silently. Python 3.14 warns about a return inside finally.'),
      t('The name in `except ValueError as e` can be used after the block.', 'Python deletes `e` when the block ends. Keep the value under another name if you need it.'),
      t('`except Exception` catches cancellation in asyncio.', '`asyncio.CancelledError` derives from `BaseException`, so it passes through, which lets tasks be cancelled.'),
    ],
    senior: [
      q('Where in a service do you catch exceptions?', 'Close to the source when you can recover, such as a retry around a network call. Otherwise at the boundary: one handler per request or message that logs the traceback, answers safely and keeps the worker alive.'),
      q('Several tasks in a TaskGroup fail at once. What do you get?', 'An `ExceptionGroup`, from Python 3.11. `except*` handles each type inside it, so a timeout and a bad value can be treated separately and neither is lost.'),
      q('What makes a good custom exception?', 'A small family with one base class for your package, named after what went wrong for the caller, carrying the values needed to act, and always raised `from` the original cause.'),
    ],
    links: [l('Python tutorial: errors and exceptions', `${PY}/tutorial/errors.html`), l('Python docs: built-in exceptions', `${PY}/library/exceptions.html`), l('PEP 765: return in finally', 'https://peps.python.org/pep-0765/')],
  },

  'python/classes': {
    basics: {
      plain: 'A class describes a new kind of thing: what data each one holds and what it can do. An object is one thing made from that description. Classes keep related data and the functions that work on it together, so a program can talk about carts and accounts instead of loose lists.',
      like: like(
        'A form printed in a stack: every copy has the same boxes, and each is filled in separately.',
        'A filled form does nothing by itself. An object also brings the actions that work on its own boxes.',
        ['the blank form', 'the class'],
        ['one filled copy', 'an object'],
        ['a box on the form', 'an attribute'],
      ),
      example: {
        title: 'Two carts that do not share',
        steps: [
          s('The class is described', '`class Cart` defines `__init__`, which sets up a new cart, and `add`, which puts an item into it.', { pieces: ['class Cart', '__init__(self)', 'add(self, item)'] }),
          s('Two objects are made', '`Cart()` creates an object and runs `__init__` on it. Each call makes its own empty list.', { shows: [['mine.items', '[]'], ['yours.items', '[]']] }),
          s('A method works on one object', '`mine.add("tea")` runs `add` with `self` standing for `mine`.', { shows: [['self', 'mine'], ['item', "'tea'"]] }),
          s('Only that cart changed', 'The other object has its own list, which is still empty.', { shows: [['mine.items', "['tea']"], ['yours.items', '[]'], ['output', '0']] }),
        ],
      },
      myths: [
        m('`self` is a keyword that Python fills in by magic.', 'It is an ordinary first parameter. `mine.add("tea")` is the call `Cart.add(mine, "tea")`.'),
        m('A list written directly in the class body gives each object its own.', 'It is one list on the class, shared by all objects. Create it in `__init__`.'),
      ],
      remember: 'A class is the description, each object has its own data, and self is the object in hand.',
      first: ['python/your-first-functions', 'python/dictionaries'],
    },
    inside: [
      b('The class body runs', '`class` executes its block once, like a small script, and collects the names in a namespace. From it Python builds the class object.', ['Cart', "<class 'Cart'>"]),
      b('Calling the class builds an object', '`Cart()` creates an empty instance and calls `__init__` to fill it. The attributes usually live in a dictionary on the object.', ["mine.__dict__ after add('tea')", "{'items': ['tea']}"]),
      b('Attribute lookup has an order', 'A property or other data descriptor on the class comes first, then the object\'s own dictionary, then other names on the class and its parents.'),
      b('Methods are bound on the way out', 'Reading `mine.add` turns the plain function into a bound method that already holds `mine`. A new one is made on each access.', ['ac.d is ac.d', 'False'], ['ac.d == ac.d', 'True']),
      b('Inheritance follows one list', 'Every class has a method resolution order, built by the C3 rules. `super()` calls the next class in that order, which is not always the parent you wrote.', ['class D(L1, R1)', 'D, L1, R1, B0, object']),
    ],
    numbers: [
      i('Memory per object with two attributes, with and without __slots__', 'about 56 bytes against about 96 bytes', 'Measured with tracemalloc on CPython 3.14.'),
    ],
    failures: [
      f('Every account shows the transactions of all the others.', 'A list or dict was written as a class attribute, so there is only one.', 'Create it in `__init__`, or use `field(default_factory=list)` in a dataclass.'),
      f('TypeError: unhashable type, after turning a class into a dataclass.', 'A dataclass that compares by value sets `__hash__` to None, because its fields can change.', 'Use `@dataclass(frozen=True)` for values that belong in sets or keys.'),
      f('A subclass skips the setup of one parent.', 'A class in the chain did not call `super().__init__()`.', 'With multiple inheritance, every class calls `super()` and accepts the arguments it does not use.'),
    ],
    tradeoffs: [
      c('A dataclass', 'Writes `__init__`, a readable printout and equality from the fields.', 'Type hints are not checked, and it is still mutable unless frozen.'),
      c('Inheritance', 'Shares code and lets one kind stand in for another.', 'Changes in a parent ripple to every child. Passing an object in is often looser.'),
    ],
    notFor: ['A class with only `__init__` and one method is usually a function with extra steps.'],
    security: ['A double underscore only renames an attribute to `_Class__name` to avoid clashes. It hides nothing: never treat it as protection for a secret.'],
    cost: ['`__slots__` removes the per object dictionary. It pays off with very many small objects, and it blocks adding new attributes.'],
    traps: [
      t('`self.count += 1` updates a counter shared on the class.', 'It reads the class value and then creates an attribute on this object. Write `type(self).count += 1` or `ClassName.count`.'),
      t('Two objects with equal fields are equal.', 'A plain class compares identity, so they are not. Define `__eq__`, or use a dataclass.'),
      t('`@dataclass` checks that the values match the annotated types.', 'It only reads the annotations to find the fields. `T("not a number")` is accepted for `n: int`.'),
    ],
    senior: [
      q('What does `super()` do in a diamond of classes?', 'It calls the next class in the method resolution order of the actual object, so each class runs exactly once if all cooperate. That is why a mixin must call `super()` even when its own parent is `object`.'),
      q('When do you prefer composition over inheritance?', 'When you only want to use behaviour, not to be that kind of thing. A service that holds a client can swap it in tests and is not tied to the client\'s internals.'),
      q('What is the difference between `@property`, `@classmethod` and `@staticmethod`?', 'A property runs code when an attribute is read or set. A class method receives the class and is used for other constructors. A static method receives neither and could live outside the class.'),
    ],
    links: [l('Python docs: descriptor guide', `${PY}/howto/descriptor.html`), l('Python docs: the method resolution order', `${PY}/howto/mro.html`), l('Python docs: dataclasses', `${PY}/library/dataclasses.html`)],
  },

  'python/number-guessing-game': {
    basics: {
      plain: 'A small game joins the pieces you know: the program picks a number, a loop takes guesses, `if` compares each one, and `break` stops when it is right. Many real programs have the same shape: wait for input, judge it, change some state and repeat until done.',
      like: like(
        'A warmer and colder hunt: someone hides a thing and answers each try with a hint until you find it.',
        'A friend forgives a mumbled answer. `int()` raises an error on anything that is not a number.',
        ['the hidden thing', 'the secret number'],
        ['each try', 'one turn of the loop'],
        ['"found it"', 'break'],
      ),
      example: {
        title: 'Three guesses at the number 7',
        steps: [
          s('Set the state', 'The secret is 7 and no guess has been made.', { shows: [['secret', '7'], ['tries', '0']] }),
          s('First guess: 3', 'The counter goes up. `3 == 7` is False, so the loop takes the next guess.', { shows: [['guess', '3'], ['tries', '1']] }),
          s('Second guess: 9', 'Again the counter goes up and the test fails.', { shows: [['guess', '9'], ['tries', '2']] }),
          s('Third guess: 7', 'This time the test is True and `break` leaves the loop.', { shows: [['guess', '7'], ['tries', '3']] }),
          s('Report', 'After the loop the program prints how many tries it took.', { shows: [['output', '3']] }),
        ],
      },
      myths: [
        m('`random` gives numbers nobody can predict.', 'It is a repeatable formula meant for games and simulations. Use `secrets` for anything that protects something.'),
        m('`input()` gives a number if the player types one.', 'It gives text. Without `int()`, "7" never equals 7.'),
      ],
      remember: 'A game is a loop around some state: ask, compare, update, and stop on purpose.',
      first: ['python/loops', 'python/handling-errors'],
    },
    inside: [
      b('A generator is seeded', 'Python\'s `random` uses the Mersenne Twister. On first use it is seeded from the operating system, unless you call `random.seed` yourself.', ['random.Random(7) twice', 'same numbers']),
      b('randint includes both ends', '`randint(1, 20)` can give 1 and 20. `randrange(1, 20)` stops at 19, like `range`.'),
      b('input blocks the program', 'The call waits until a line arrives on standard input. Nothing else in the script runs meanwhile. At end of input it raises `EOFError`.'),
      b('The loop owns the state', '`tries` and `secret` live outside the loop and `guess` inside it. A secret chosen inside the loop would change on every turn.'),
      b('The main guard', 'With the game in `main()` behind `if __name__ == "__main__":`, a test can import the file without starting a game.', ['Imported', "__name__ is 'g'"], ['Run directly', "'__main__'"]),
    ],
    numbers: [
      d('Period of the random number generator', '2**19937-1', l('Python docs: the random module', `${PY}/library/random.html`), 'A long period does not make it safe for security.'),
      i('Guesses needed with halving, range 1 to 20', '5 at most', 'For 1 to 100 it is 7. Counted by trying every secret.'),
    ],
    failures: [
      f('The game can never be won.', 'The text from `input()` is compared with a number, or the secret is drawn again each turn.', 'Convert with `int()` and choose the secret once, before the loop.'),
      f('Typing "ten" ends the game with a traceback.', '`int()` raised `ValueError` and nothing caught it.', 'Catch `ValueError` around the conversion and ask again with `continue`.'),
      f('A test of the game passes only sometimes.', 'The secret is random, so each run differs.', 'Pass the random source or the secret into the function, or seed a `random.Random` in the test.'),
    ],
    tradeoffs: [
      c('`while True` with `break`', 'Asks first and judges afterwards, which suits input.', 'The exit is inside the body, so a missing `break` loops for ever.'),
      c('`for` over a number of attempts', 'Cannot run for ever, and `else` handles "out of tries".', 'Invalid input uses up an attempt unless you handle it separately.'),
    ],
    notFor: ['Do not use `random` for passwords, reset links or session ids. The `secrets` module exists for those.'],
    security: ['A game on a server must keep the secret and count the tries there. Anything checked only on the player\'s side can be read and changed.'],
    cost: ['A console loop that waits on `input` holds its whole process. A web version keeps the state per player in a store and answers one guess per request.'],
    traps: [
      t('`text.isdigit()` is a safe test before `int(text)`.', 'It is False for "-5" and True for "²", which `int` cannot read. Try the conversion and catch `ValueError`.'),
      t('`else` on a loop runs when the condition was never true.', 'It runs when the loop ends without `break`, including when it had nothing to loop over.'),
      t('Seeding `random` makes it more random.', 'It makes it repeatable: the same seed gives the same sequence, which is what tests want.'),
    ],
    senior: [
      q('How would you make this game testable?', 'Separate the judging from the talking: a pure function takes secret and guess and returns "higher", "lower" or "correct". The loop takes input and output functions as arguments, so a test feeds a list of answers.'),
      q('Why is a predictable random generator a security problem?', 'Its state can be worked out from enough outputs, and then future values are known. Tokens built from it can be guessed. `secrets` draws from the operating system\'s secure source.'),
      q('Five tries for a number up to 20. Can the player always win?', 'Yes, by always guessing the middle: each answer halves what is left, and five halvings cover 31 numbers. Up to 100 it takes seven.'),
    ],
    links: [l('Python docs: the random module', `${PY}/library/random.html`), l('Python docs: the secrets module', `${PY}/library/secrets.html`)],
  },

  'python/expense-tracker': {
    basics: {
      plain: 'An expense tracker stores what was spent and answers questions about it. The data lives in a file, so it survives when the program closes. The program reads the rows, adds them up by category or month, and shows the totals: the same steps as most business reports.',
      like: like(
        'A shoebox of receipts and a sheet of totals: keep every receipt, and work out the sums from them when asked.',
        'A receipt in a box is safe from the next one. Two programs writing one CSV file at once can damage it.',
        ['the box of receipts', 'the CSV file'],
        ['one receipt', 'a row'],
        ['the sheet of totals', 'a dictionary of sums'],
      ),
      example: {
        title: 'What did food cost?',
        steps: [
          s('Three rows', 'Each row has a category and an amount.', { pieces: ['food 120.0', 'travel 450.0', 'food 80.0'] }),
          s('Start with no totals', '`totals` is an empty dictionary. Categories appear as rows are read.', { shows: [['totals', '{}']] }),
          s('First two rows', '`totals.get(category, 0) + amount` reads what is there, or 0, and adds the row.', { shows: [['after food', "{'food': 120.0}"], ['after travel', "{'food': 120.0, 'travel': 450.0}"]] }),
          s('The second food row', 'The key exists now, so 80.0 is added to the 120.0 already there.', { shows: [['totals', "{'food': 200.0, 'travel': 450.0}"]] }),
          s('Ask the question', '`totals["food"]` reads one sum.', { shows: [['output', '200.0']] }),
        ],
      },
      myths: [
        m('A CSV file remembers that a column holds numbers.', 'It holds only text. Every value you read back is a string until you convert it.'),
        m('`float` is exact enough for money.', 'Small errors add up. Use `Decimal` or whole paise or cents.'),
      ],
      remember: 'Store each event as a row, convert when you read, and work out totals from the rows.',
      first: ['python/dictionaries', 'python/reading-files'],
    },
    inside: [
      b('A row becomes a line of text', '`csv.writer` turns a list into one line, and quotes a value that contains a comma, so it stays one field.', ['Read back', "1,\"a,b\" gives ['1', 'a,b']"]),
      b('Appending keeps what is there', 'Mode `"a"` writes at the end. The header is written only when the file does not exist yet.'),
      b('Reading gives strings', '`csv.DictReader` uses the first line as keys. A missing field becomes `None` and extra fields are collected under the key `None`.', ["Row '1' under header a,b", "{'a': '1', 'b': None}"]),
      b('Values are converted', 'The program turns `"120.0"` into a number and `"2026-12-05"` into a date as each row is read, which is where bad data should be caught.', ["date.fromisoformat('05/12/2026')", 'ValueError']),
      b('Grouping builds the report', 'One pass over the rows adds each amount to the sum of its group. `defaultdict` starts each new group at zero.'),
    ],
    numbers: [
      d('Default precision of Decimal', '28 places', l('Python docs: the decimal module', `${PY}/library/decimal.html`)),
      i('Adding 0.1 ten times in a float loop', '0.9999999999999999', 'As printed by CPython 3.14.'),
    ],
    failures: [
      f('The report has a blank line between rows on Windows.', 'The file was opened without `newline=""`.', 'Pass `newline=""` for every file the csv module reads or writes.'),
      f('Totals differ from the accounting system by a few paise.', 'Amounts were added as floats and rounded at the end.', 'Read amounts straight into `Decimal` from the text, and round with an explicit rule.'),
      f('The file is half written or has two headers after a crash or two runs at once.', 'Several writers appended without coordination.', 'Move to SQLite, which has transactions, or allow only one writer.'),
    ],
    tradeoffs: [
      c('A CSV file', 'Readable, opens in a spreadsheet and needs nothing installed.', 'No types, no indexes, no transactions and no protection against concurrent writes.'),
      c('SQLite from the standard library', 'Real columns, queries and safe writes in one file.', 'You need SQL, and the file is no longer readable in an editor.'),
    ],
    notFor: ['A file on one computer is not for a shared ledger. Several users need a server database with access control and backups.'],
    security: ['A value that starts with `=` can run as a formula when the CSV is opened in a spreadsheet. Clean or escape text from users before you export it.', 'Spending data is personal. Keep the file out of the repository and limit who can read it.'],
    cost: ['Reading the whole file for each question is fine for thousands of rows. Past that, keep running totals or let a database do the grouping.'],
    traps: [
      t('`Decimal(0.1)` is exactly one tenth.', 'It copies the error of the float. Build it from text: `Decimal("0.1")`.'),
      t('`round(2.5)` is 3.', 'It is 2: Python rounds halves to the even neighbour. Say which rounding you need with `Decimal.quantize`.'),
      t('`max` of the amounts read from a CSV gives the largest number.', 'They are strings, so `max(["9", "100", "20"])` is "9". Convert first.'),
    ],
    senior: [
      q('How would you handle money in this program?', 'Parse the text into `Decimal`, or store whole minor units as integers. Keep the currency beside the amount, round in one place with a named rule, and never go through float.'),
      q('The tracker is now used by a team. What breaks first?', 'Concurrent writes and missing history. Move to a database with transactions, give each record an id and a creator, and correct mistakes with new entries instead of editing rows.'),
      q('How do you import a bank file safely twice?', 'Give each row a stable key, from the bank reference or a hash of its fields, and skip keys already stored. Then a repeated import changes nothing.'),
    ],
    links: [l('Python docs: the csv module', `${PY}/library/csv.html`), l('Python docs: the decimal module', `${PY}/library/decimal.html`), l('OWASP: CSV injection', 'https://owasp.org/www-community/attacks/CSV_Injection')],
  },
}
