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
}
