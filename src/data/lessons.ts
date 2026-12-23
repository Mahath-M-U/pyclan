/**
 * Course pages, generated with AI. Each course has a mental model (how to
 * picture the idea), short worked sections, common mistakes, practice tasks
 * with solutions, and a quick self-check.
 *
 * scripts/verify_python_snippets.py runs the examples and solutions and
 * compares what they print with `output`.
 *
 * Content licence: CC0 1.0 (see LICENSE-CONTENT).
 */
import type { ContentMeta } from './contentMeta'

export interface LessonSection {
  title: string
  text: string
  code: string[]
  /** What the code prints, when it prints something. */
  output?: string[]
}

export interface Exercise {
  task: string
  hint: string
  /** Code the task takes for granted, such as sample data. The practice editor starts with it. */
  starter?: string[]
  solution: string[]
}

export interface QuizItem {
  question: string
  options: string[]
  answer: number
  /** One sentence shown as soon as the reader picks an option. */
  why: string
}

export interface Lesson extends ContentMeta {
  slug: string
  /** How to picture the idea, as a short chain of boxes. */
  model: { idea: string; boxes: { label: string; detail: string }[] }
  sections: LessonSection[]
  /** Code stands between backticks. */
  mistakes: string[]
  exercises: Exercise[]
  quiz: QuizItem[]
  doc: { label: string; url: string }
}

const PY = 'https://docs.python.org/3'

const SAMPLE_EXPENSES = [
  '# Sample data. Your own load() reads expenses.csv.',
  'def load():',
  '    return [',
  '        {"date": "2026-11-28", "category": "food", "amount": 120.0},',
  '        {"date": "2026-12-02", "category": "travel", "amount": 450.0},',
  '        {"date": "2026-12-05", "category": "food", "amount": 80.0},',
  '    ]',
]

export const lessons: Lesson[] = [
  {
    slug: 'hello-python',
    python_version: '3.10+',
    verified: true,
    last_reviewed: '2026-12-22',
    model: {
      idea: 'Python reads your file from top to bottom, one statement at a time, and does what each line says.',
      boxes: [
        { label: 'You write', detail: 'hello.py, plain text' },
        { label: 'Python reads', detail: 'line 1, then line 2…' },
        { label: 'It runs', detail: 'each statement in order' },
        { label: 'You see', detail: 'output in the terminal' },
      ],
    },
    sections: [
      { title: 'Your first line', text: 'print() shows a value. Text goes in quotes. Save the line in hello.py and run it from a terminal with python3 hello.py. On Windows, use py hello.py or python hello.py.', code: ['print("Hello, Python!")'], output: ['Hello, Python!'] },
      { title: 'Order matters', text: 'Lines run in the order they appear, so a name must be set before it is used.', code: ['name = "Asha"', 'print("Hi", name)'], output: ['Hi Asha'] },
      { title: 'Comments', text: 'Everything after # on a line is a note for people; Python ignores it.', code: ['# This line does nothing', 'print(2 + 3)  # prints 5'], output: ['5'] },
      { title: 'Asking for input', text: 'input() waits for the user to type and always returns a string. For a number, convert it with int(), which raises ValueError if the text is not a whole number.', code: ['name = input("Your name? ")', 'print(f"Nice to meet you, {name}")'] },
    ],
    mistakes: [
      'Using a name before the line that sets it gives `NameError`.',
      'Forgetting the closing quote or bracket gives `SyntaxError`. Python 3.10 and later point at the quote or bracket that was never closed; older versions often point at the next line.',
      'Indenting a line that should not be indented gives `IndentationError`.',
      'Passing text that is not a whole number to `int()`, such as `int("ten")`, gives `ValueError`.',
    ],
    exercises: [
      { task: 'Print your name and your favourite number on two lines.', hint: 'Call print() twice.', solution: ['print("Mahi")', 'print(7)'] },
      { task: 'Ask for a city and print “You live in <city>”.', hint: 'Use input() and an f-string.', solution: ['city = input("City? ")', 'print(f"You live in {city}")'] },
    ],
    quiz: [
      { question: 'What does input() return when the user types 42?', options: ['The number 42', 'The string "42"', 'Nothing'], answer: 1, why: 'input() always returns text; convert with int() if you need a number.' },
      { question: 'Which line is a comment?', options: ['print("#")', '# total so far', '"# total"'], answer: 1, why: 'A comment starts with # outside of a string.' },
    ],
    doc: { label: 'Python tutorial: an informal introduction', url: `${PY}/tutorial/introduction.html` },
  },
  {
    slug: 'variables-and-types',
    python_version: '3.10+',
    verified: true,
    last_reviewed: '2026-12-22',
    model: {
      idea: 'A variable is a name tag tied to a value. The value has a type; the name does not.',
      boxes: [
        { label: 'Name', detail: 'age' },
        { label: 'points to', detail: '=' },
        { label: 'Value', detail: '30' },
        { label: 'Type', detail: 'int' },
      ],
    },
    sections: [
      { title: 'Assigning', text: 'The = sign ties a name to a value. Reassigning moves the tag to a new value.', code: ['age = 30', 'age = age + 1', 'print(age)'], output: ['31'] },
      { title: 'Common types', text: 'type() tells you what kind of value you have.', code: ['print(type(3), type(3.5), type("3"), type(True))'], output: ["<class 'int'> <class 'float'> <class 'str'> <class 'bool'>"] },
      { title: 'Converting', text: 'int(), float() and str() make a new value of another type. Converting text that is not a number raises ValueError.', code: ['price = float("4.75")', 'count = int("3")', 'print(price * count)'], output: ['14.25'] },
      { title: 'None', text: 'None means “no value yet”. Check it with is None.', code: ['result = None', 'if result is None:', '    print("not ready")'], output: ['not ready'] },
    ],
    mistakes: [
      '`"3" + 4` raises `TypeError`: convert one side first.',
      'Floats are approximate: `0.1 + 0.2` prints `0.30000000000000004`.',
      'Naming a variable `list` or `str` hides the built-in of the same name.',
    ],
    exercises: [
      { task: 'Ask for two numbers and print their sum.', hint: 'input() gives strings; convert with float().', solution: ['a = float(input("First? "))', 'b = float(input("Second? "))', 'print(a + b)'] },
      { task: 'Swap the values of x and y in one line.', hint: 'Python can assign two names at once.', solution: ['x, y = 1, 2', 'x, y = y, x', 'print(x, y)'] },
    ],
    quiz: [
      { question: 'What does int("7") + 3 give?', options: ['"73"', '10', 'TypeError'], answer: 1, why: 'int("7") is the number 7, so 7 + 3 is 10.' },
      { question: 'What is type(2 / 1)?', options: ['int', 'float', 'str'], answer: 1, why: 'The / operator always returns a float in Python 3; use // for whole-number division.' },
    ],
    doc: { label: 'Built-in types', url: `${PY}/library/stdtypes.html` },
  },
  {
    slug: 'making-decisions',
    python_version: '3.10+',
    verified: true,
    last_reviewed: '2026-12-22',
    model: {
      idea: 'An if statement is a fork in the road: Python checks each condition in order and takes the first branch that is true.',
      boxes: [
        { label: 'Condition 1', detail: 'if score >= 80' },
        { label: 'else check', detail: 'elif score >= 50' },
        { label: 'Fallback', detail: 'else' },
        { label: 'One branch runs', detail: 'the first true one' },
      ],
    },
    sections: [
      { title: 'if, elif, else', text: 'Only the first true branch runs; the rest are skipped.', code: ['score = 72', 'if score >= 80:', '    print("great")', 'elif score >= 50:', '    print("pass")', 'else:', '    print("try again")'], output: ['pass'] },
      { title: 'Combining conditions', text: 'and needs both sides true; or needs at least one; not flips a result.', code: ['age, member = 20, False', 'if age >= 18 and not member:', '    print("adult guest")'], output: ['adult guest'] },
      { title: 'Truthiness', text: 'Empty strings, lists and 0 count as false, so you can test them directly.', code: ['items = []', 'if not items:', '    print("cart is empty")'], output: ['cart is empty'] },
      { title: 'One-line choice', text: 'A conditional expression picks between two values.', code: ['n = 7', 'kind = "even" if n % 2 == 0 else "odd"', 'print(kind)'], output: ['odd'] },
    ],
    mistakes: [
      'Writing `=` (assignment) instead of `==` (comparison) in a condition is a `SyntaxError`.',
      'Ordering `elif` checks wrongly: check the narrowest condition first.',
      'Comparing to `None` with `==` instead of `is`.',
    ],
    exercises: [
      { task: 'Print “fizz” if n is divisible by 3, “buzz” if by 5, “fizzbuzz” if by both, else n.', hint: 'Check the “both” case first.', solution: ['n = 15', 'if n % 15 == 0:', '    print("fizzbuzz")', 'elif n % 3 == 0:', '    print("fizz")', 'elif n % 5 == 0:', '    print("buzz")', 'else:', '    print(n)'] },
      { task: 'Print “weekend” for “Sat” or “Sun”, otherwise “weekday”.', hint: 'Use in with a tuple.', solution: ['day = "Sat"', 'print("weekend" if day in ("Sat", "Sun") else "weekday")'] },
    ],
    quiz: [
      { question: 'If x = 0, what does `if x:` do?', options: ['Runs the block', 'Skips the block', 'Raises an error'], answer: 1, why: '0 is falsy, so the block is skipped.' },
      { question: 'How many branches of one if/elif/else chain can run?', options: ['Only one', 'All true ones', 'Two at most'], answer: 0, why: 'Python stops at the first true branch.' },
    ],
    doc: { label: 'Tutorial: if statements', url: `${PY}/tutorial/controlflow.html#if-statements` },
  },
  {
    slug: 'loops',
    python_version: '3.10+',
    verified: true,
    last_reviewed: '2026-12-22',
    model: {
      idea: 'A for loop hands you each item in turn; a while loop repeats until its condition becomes false.',
      boxes: [
        { label: 'Take next item', detail: 'from the sequence' },
        { label: 'Run the body', detail: 'with that item' },
        { label: 'Repeat', detail: 'until items run out' },
        { label: 'Carry on', detail: 'after the loop' },
      ],
    },
    sections: [
      { title: 'for over a sequence', text: 'range(n) gives 0 up to n − 1.', code: ['for n in range(3):', '    print(n * n)'], output: ['0', '1', '4'] },
      { title: 'while with a condition', text: 'Make sure something in the body moves the condition towards false.', code: ['count = 3', 'while count > 0:', '    print(count)', '    count -= 1'], output: ['3', '2', '1'] },
      { title: 'break and continue', text: 'break leaves the loop; continue skips to the next item.', code: ['for n in [4, -1, 9, 0, 5]:', '    if n < 0:', '        continue', '    if n == 0:', '        break', '    print(n)'], output: ['4', '9'] },
      { title: 'Position and item', text: 'enumerate gives both, so you do not keep a counter by hand.', code: ['for i, fruit in enumerate(["apple", "pear"], start=1):', '    print(i, fruit)'], output: ['1 apple', '2 pear'] },
    ],
    mistakes: [
      'A `while` loop whose condition never becomes false runs forever.',
      'Changing a list while looping over it skips items; loop over a copy instead.',
      '`range(1, 5)` stops at 4, not 5.',
    ],
    exercises: [
      { task: 'Print the sum of the numbers 1 to 100.', hint: 'range(1, 101), or sum().', solution: ['total = 0', 'for n in range(1, 101):', '    total += n', 'print(total)  # 5050'] },
      { task: 'Keep asking for a password until the user types “open”.', hint: 'A while True loop with break.', solution: ['while True:', '    if input("Password? ") == "open":', '        break', 'print("Welcome")'] },
    ],
    quiz: [
      { question: 'What does list(range(2, 8, 2)) give?', options: ['[2, 4, 6, 8]', '[2, 4, 6]', '[2, 8]'], answer: 1, why: 'The stop value 8 is excluded.' },
      { question: 'What does continue do?', options: ['Ends the loop', 'Skips to the next turn', 'Restarts from the first item'], answer: 1, why: 'continue jumps to the next iteration.' },
    ],
    doc: { label: 'Tutorial: for statements', url: `${PY}/tutorial/controlflow.html#for-statements` },
  },
  {
    slug: 'lists',
    python_version: '3.10+',
    verified: true,
    last_reviewed: '2026-12-22',
    model: {
      idea: 'A list is a numbered row of boxes. Positions start at 0, and the row can grow, shrink and change.',
      boxes: [
        { label: '[0]', detail: '"tea"' },
        { label: '[1]', detail: '"milk"' },
        { label: '[2]', detail: '"bread"' },
        { label: '[-1]', detail: 'counts from the end' },
      ],
    },
    sections: [
      { title: 'Index and slice', text: 'items[a:b] gives a new list from position a up to, not including, b.', code: ['items = ["tea", "milk", "bread", "eggs"]', 'print(items[0], items[-1])', 'print(items[1:3])'], output: ['tea eggs', "['milk', 'bread']"] },
      { title: 'Changing a list', text: 'append adds at the end, insert at a position, remove by value, pop by position.', code: ['items.append("jam")', 'items.remove("milk")', 'last = items.pop()', 'print(items, last)'], output: ["['tea', 'bread', 'eggs'] jam"] },
      { title: 'Sorting', text: 'sorted() returns a new list; .sort() changes the list and returns None.', code: ['nums = [3, 1, 2]', 'print(sorted(nums), nums)', 'nums.sort(reverse=True)', 'print(nums)'], output: ['[1, 2, 3] [3, 1, 2]', '[3, 2, 1]'] },
      { title: 'Two names, one list', text: 'Assigning a list to another name does not copy it.', code: ['a = [1, 2]', 'b = a', 'b.append(3)', 'print(a)', 'c = a.copy()'], output: ['[1, 2, 3]'] },
    ],
    mistakes: [
      '`x = x.sort()` sets `x` to `None`.',
      'Indexing past the end raises `IndexError`.',
      '`b = a` shares the list; use `a.copy()` or `a[:]` for a copy.',
    ],
    exercises: [
      { task: 'Given scores = [55, 91, 78], print the highest and the average.', hint: 'max(), sum() and len().', solution: ['scores = [55, 91, 78]', 'print(max(scores), sum(scores) / len(scores))'] },
      { task: 'Reverse a list without changing the original.', hint: 'A slice with step −1.', solution: ['names = ["a", "b", "c"]', 'print(names[::-1])'] },
    ],
    quiz: [
      { question: 'What is [10, 20, 30][1:]?', options: ['[10]', '[20, 30]', '[10, 20]'], answer: 1, why: 'Start at position 1 and go to the end.' },
      { question: 'What does nums.sort() return?', options: ['The sorted list', 'None', 'A copy'], answer: 1, why: 'It sorts in place and returns None.' },
    ],
    doc: { label: 'Tutorial: more on lists', url: `${PY}/tutorial/datastructures.html#more-on-lists` },
  },
  {
    slug: 'dictionaries',
    python_version: '3.10+',
    verified: true,
    last_reviewed: '2026-12-22',
    model: {
      idea: 'A dictionary is a set of labelled drawers: you open a drawer by its key, not by its position.',
      boxes: [
        { label: '"name"', detail: '→ "Asha"' },
        { label: '"city"', detail: '→ "Chennai"' },
        { label: '"age"', detail: '→ 30' },
        { label: 'Keys are unique', detail: 'new value replaces old' },
      ],
    },
    sections: [
      { title: 'Look up and add', text: 'd[key] reads or sets a value; get() returns a default if the key is missing.', code: ['person = {"name": "Asha", "city": "Chennai"}', 'person["age"] = 30', 'print(person["name"], person.get("email", "none"))'], output: ['Asha none'] },
      { title: 'Loop over items', text: 'items() gives each key with its value.', code: ['for key, value in person.items():', '    print(key, "=", value)'], output: ['name = Asha', 'city = Chennai', 'age = 30'] },
      { title: 'Counting', text: 'A dict is a natural counter; collections.Counter does it for you.', code: ['from collections import Counter', 'print(Counter("banana"))'], output: ["Counter({'a': 3, 'n': 2, 'b': 1})"] },
      { title: 'Nested records', text: 'Values can be lists or dicts, which is how JSON data looks in Python.', code: ['order = {"id": 7, "items": [{"sku": "A1", "qty": 2}]}', 'print(order["items"][0]["qty"])'], output: ['2'] },
    ],
    mistakes: [
      '`d["missing"]` raises `KeyError`; use `get()` when the key may be absent.',
      'Lists cannot be keys because they can change; tuples can.',
      'Since Python 3.7 dicts keep insertion order; older code may assume otherwise.',
    ],
    exercises: [
      { task: 'Count how many times each word appears in a sentence.', hint: 'split() and get(word, 0) + 1.', solution: ['counts = {}', 'for word in "to be or not to be".split():', '    counts[word] = counts.get(word, 0) + 1', 'print(counts)'] },
      { task: 'Invert {"a": 1, "b": 2} to {1: "a", 2: "b"}.', hint: 'A dict comprehension over items().', solution: ['d = {"a": 1, "b": 2}', 'print({v: k for k, v in d.items()})'] },
    ],
    quiz: [
      { question: 'What does {"a": 1}.get("b") return?', options: ['KeyError', 'None', '0'], answer: 1, why: 'get() returns None by default when the key is missing.' },
      { question: 'Which can be a dict key?', options: ['[1, 2]', '(1, 2)', '{1, 2}'], answer: 1, why: 'Keys must be hashable; tuples of hashable values are.' },
    ],
    doc: { label: 'Tutorial: dictionaries', url: `${PY}/tutorial/datastructures.html#dictionaries` },
  },
  {
    slug: 'sets-and-tuples',
    python_version: '3.10+',
    verified: true,
    last_reviewed: '2026-12-22',
    model: {
      idea: 'A tuple is a sealed envelope of values in a fixed order. A set is a bag of unique items with no order.',
      boxes: [
        { label: 'Tuple', detail: '(lat, lon), fixed' },
        { label: 'Set', detail: '{"a", "b"}, unique' },
        { label: 'Membership', detail: 'x in s is fast' },
        { label: 'Set maths', detail: '| & -' },
      ],
    },
    sections: [
      { title: 'Tuples', text: 'Use a tuple for values that belong together and should not change; unpack them by position.', code: ['point = (13.08, 80.27)', 'lat, lon = point', 'print(lat)'], output: ['13.08'] },
      { title: 'Removing duplicates', text: 'set() keeps one of each value. Order is not kept.', code: ['tags = ["py", "web", "py"]', 'print(sorted(set(tags)))'], output: ["['py', 'web']"] },
      { title: 'Comparing groups', text: 'Union, intersection and difference answer “who is in both?” questions.', code: ['a = {"asha", "ben"}', 'b = {"ben", "chen"}', 'print(a & b, a - b)'], output: ["{'ben'} {'asha'}"] },
      { title: 'One-item tuple', text: 'The comma makes a tuple, not the brackets.', code: ['t = (5,)', 'print(type(t), type((5)))'], output: ["<class 'tuple'> <class 'int'>"] },
    ],
    mistakes: [
      '`{}` is an empty dict; use `set()` for an empty set.',
      'Trying to change a tuple item raises `TypeError`.',
      'Sets print in no fixed order; sort them for stable output.',
    ],
    exercises: [
      { task: 'Find the letters that appear in both “python” and “typhoon”.', hint: 'Make two sets and use &.', solution: ['print(set("python") & set("typhoon"))'] },
      { task: 'Return the minimum and maximum of a list as a tuple.', hint: 'return min(x), max(x).', solution: ['def bounds(xs):', '    return min(xs), max(xs)', 'print(bounds([3, 9, 1]))'] },
    ],
    quiz: [
      { question: 'What is len({1, 1, 2})?', options: ['3', '2', '1'], answer: 1, why: 'Duplicates are dropped, leaving {1, 2}.' },
      { question: 'Which creates a tuple?', options: ['(5)', '5,', '[5]'], answer: 1, why: 'The trailing comma makes a one-item tuple.' },
    ],
    doc: { label: 'Tutorial: tuples and sets', url: `${PY}/tutorial/datastructures.html#tuples-and-sequences` },
  },
  {
    slug: 'comprehensions',
    python_version: '3.10+',
    verified: true,
    last_reviewed: '2026-12-22',
    model: {
      idea: 'A comprehension is a loop folded into one expression: “make a new collection from each item that passes a test”.',
      boxes: [
        { label: 'For each item', detail: 'for n in nums' },
        { label: 'Keep if', detail: 'if n % 2 == 0' },
        { label: 'Transform', detail: 'n * n' },
        { label: 'Collect', detail: '[ ... ]' },
      ],
    },
    sections: [
      { title: 'List comprehension', text: 'Read it as “n squared, for each n in nums, if n is even”.', code: ['nums = [1, 2, 3, 4]', 'print([n * n for n in nums if n % 2 == 0])'], output: ['[4, 16]'] },
      { title: 'Dict and set comprehensions', text: 'The same idea with {key: value} or {value}.', code: ['words = ["hi", "hello"]', 'print({w: len(w) for w in words})'], output: ["{'hi': 2, 'hello': 5}"] },
      { title: 'Generator expressions', text: 'Round brackets produce values one at a time, which saves memory inside sum() or any().', code: ['print(sum(n * n for n in range(4)))'], output: ['14'] },
      { title: 'When not to', text: 'If it needs several conditions or nested loops, a regular loop is easier to read.', code: ['# Hard to read:', '# [x for row in grid for x in row if x and x % 2]', 'flat = []', 'for row in [[1, 2], [3]]:', '    flat.extend(row)'] },
    ],
    mistakes: [
      'Putting the `if` before the `for` in a filter is a `SyntaxError`; an `if`/`else` before `for` is a different thing (a choice, not a filter).',
      'Using a comprehension just for side effects like `print()`; use a loop.',
    ],
    exercises: [
      { task: 'Make a list of the lengths of words longer than 3 letters.', hint: '[len(w) for w in words if ...].', solution: ['words = ["a", "tree", "is", "green"]', 'print([len(w) for w in words if len(w) > 3])'] },
      { task: 'Build {n: n**3} for n from 1 to 5.', hint: 'A dict comprehension over range(1, 6).', solution: ['print({n: n ** 3 for n in range(1, 6)})'] },
    ],
    quiz: [
      { question: 'What is [c.upper() for c in "ab"]?', options: ['"AB"', "['A', 'B']", "('A', 'B')"], answer: 1, why: 'Square brackets build a list.' },
      { question: 'Which builds values lazily?', options: ['[x for x in y]', '(x for x in y)', '{x for x in y}'], answer: 1, why: 'Round brackets make a generator expression.' },
    ],
    doc: { label: 'Tutorial: list comprehensions', url: `${PY}/tutorial/datastructures.html#list-comprehensions` },
  },
  {
    slug: 'your-first-functions',
    python_version: '3.10+',
    verified: true,
    last_reviewed: '2026-12-22',
    model: {
      idea: 'A function is a small machine: values go in as arguments, the body works on them, and return sends one result back out.',
      boxes: [
        { label: 'Inputs', detail: 'arguments' },
        { label: 'Body', detail: 'the work' },
        { label: 'return', detail: 'sends a value back' },
        { label: 'Caller', detail: 'uses the result' },
      ],
    },
    sections: [
      { title: 'Define and call', text: 'def names the machine; calling it runs the body.', code: ['def area(w, h):', '    return w * h', '', 'print(area(3, 4))'], output: ['12'] },
      { title: 'return versus print', text: 'print shows a value; return hands it back so other code can use it. A function without return gives None.', code: ['def shout(text):', '    print(text.upper())', '', 'result = shout("hi")', 'print(result)'], output: ['HI', 'None'] },
      { title: 'Local variables', text: 'Names created inside a function exist only while it runs.', code: ['def double(n):', '    result = n * 2', '    return result', '', 'print(double(5))', '# print(result) here would raise NameError'], output: ['10'] },
      { title: 'Docstrings', text: 'A string as the first line explains what the function does; help() shows it.', code: ['def area(w, h):', '    """Return the area of a w by h rectangle."""', '    return w * h'] },
    ],
    mistakes: [
      'Printing inside a function when the caller needs the value: return it instead.',
      'Forgetting the brackets: `area` instead of `area(3, 4)` refers to the function itself.',
      'Code after `return` in the same block never runs.',
    ],
    exercises: [
      { task: 'Write is_even(n) that returns True or False.', hint: 'Return the comparison itself.', solution: ['def is_even(n):', '    return n % 2 == 0', 'print(is_even(4))'] },
      { task: 'Write celsius_to_f(c) and print 100 °C in Fahrenheit.', hint: 'F = C × 9/5 + 32.', solution: ['def celsius_to_f(c):', '    return c * 9 / 5 + 32', 'print(celsius_to_f(100))  # 212.0'] },
    ],
    quiz: [
      { question: 'What does a function return if it has no return statement?', options: ['0', 'None', 'An error'], answer: 1, why: 'Python returns None by default.' },
      { question: 'Can code outside a function read its local variables?', options: ['Yes', 'No'], answer: 1, why: 'Local names disappear when the function returns.' },
    ],
    doc: { label: 'Tutorial: defining functions', url: `${PY}/tutorial/controlflow.html#defining-functions` },
  },
  {
    slug: 'arguments-in-depth',
    python_version: '3.10+',
    verified: true,
    last_reviewed: '2026-12-22',
    model: {
      idea: 'Arguments are matched to parameters: first by position, then by name, then defaults fill the gaps; *args and **kwargs catch the rest.',
      boxes: [
        { label: 'Positional', detail: 'matched in order' },
        { label: 'Keyword', detail: 'matched by name' },
        { label: 'Defaults', detail: 'fill what is missing' },
        { label: '*args / **kwargs', detail: 'collect extras' },
      ],
    },
    sections: [
      { title: 'Defaults and keywords', text: 'Keyword arguments make calls readable and let you skip defaults.', code: ['def greet(name, greeting="Hello"):', '    return f"{greeting}, {name}"', '', 'print(greet("Asha"), greet("Ben", greeting="Hi"))'], output: ['Hello, Asha Hi, Ben'] },
      { title: '*args', text: 'Collects extra positional arguments into a tuple.', code: ['def total(*nums):', '    return sum(nums)', '', 'print(total(1, 2, 3))'], output: ['6'] },
      { title: '**kwargs', text: 'Collects extra keyword arguments into a dict.', code: ['def tag(**attrs):', '    return attrs', '', 'print(tag(id="x", size=3))'], output: ["{'id': 'x', 'size': 3}"] },
      { title: 'Keyword-only', text: 'Parameters after * must be passed by name, which prevents mix-ups.', code: ['def move(x, y, *, speed=1):', '    return x * speed, y * speed', '', 'print(move(1, 2, speed=3))'], output: ['(3, 6)'] },
    ],
    mistakes: [
      'A mutable default like `[]` is shared between calls; use `None` and create it inside.',
      'Positional arguments cannot come after keyword arguments in a call.',
    ],
    exercises: [
      { task: 'Write average(*nums) that returns 0 for no numbers.', hint: 'Check if nums is empty.', solution: ['def average(*nums):', '    return sum(nums) / len(nums) if nums else 0', 'print(average(2, 4), average())'] },
      { task: 'Write describe(**info) that prints each key and value.', hint: 'Loop over info.items().', solution: ['def describe(**info):', '    for k, v in info.items():', '        print(f"{k}: {v}")', 'describe(name="Asha", role="dev")'] },
    ],
    quiz: [
      { question: 'Inside def f(*a), what type is a?', options: ['list', 'tuple', 'dict'], answer: 1, why: '*args always collects into a tuple.' },
      { question: 'In def f(x, *, y), how must y be passed?', options: ['By position', 'By name', 'Either way'], answer: 1, why: 'Parameters after a bare * are keyword-only.' },
    ],
    doc: { label: 'Tutorial: more on defining functions', url: `${PY}/tutorial/controlflow.html#more-on-defining-functions` },
  },
  {
    slug: 'decorators',
    python_version: '3.10+',
    verified: true,
    last_reviewed: '2026-12-22',
    model: {
      idea: 'A decorator is gift wrap: it takes a function, wraps extra behaviour around it, and gives back the wrapped version under the same name.',
      boxes: [
        { label: 'Original', detail: 'def work()' },
        { label: 'Wrapper', detail: 'adds timing/logging' },
        { label: '@decorator', detail: 'work = timed(work)' },
        { label: 'Call', detail: 'runs wrapper → work' },
      ],
    },
    sections: [
      { title: 'Functions are values', text: 'You can pass a function to another function and return one from it.', code: ['def twice(f):', '    def wrapper(x):', '        return f(f(x))', '    return wrapper', '', 'add3 = lambda n: n + 3', 'print(twice(add3)(1))'], output: ['7'] },
      { title: 'The @ syntax', text: '@logged above a def is the same as writing work = logged(work) after it.', code: ['import functools', '', 'def logged(func):', '    @functools.wraps(func)', '    def wrapper(*args, **kwargs):', '        print("calling", func.__name__)', '        return func(*args, **kwargs)', '    return wrapper', '', '@logged', 'def add(a, b):', '    return a + b', '', 'print(add(2, 3))'], output: ['calling add', '5'] },
      { title: 'Why functools.wraps', text: 'It copies the original name, docstring and other metadata onto the wrapper, so logging, help() and introspection see the real function. Stack tracebacks still show the wrapper frame.', code: ['print(add.__name__)'], output: ['add'] },
      { title: 'A timing decorator', text: 'A common real use: measure how long a call takes.', code: ['import time', '', 'def timed(func):', '    @functools.wraps(func)', '    def wrapper(*args, **kwargs):', '        start = time.perf_counter()', '        try:', '            return func(*args, **kwargs)', '        finally:', '            print(f"{func.__name__}: {time.perf_counter() - start:.3f}s")', '    return wrapper'] },
    ],
    mistakes: [
      'Forgetting to return the wrapper, so the decorated name becomes `None`.',
      'Calling the function instead of returning the wrapper: `return wrapper`, not `wrapper()`.',
      'Leaving out `*args, **kwargs`, so the wrapper rejects the original arguments.',
    ],
    exercises: [
      { task: 'Write a decorator that prints the result of any function it wraps.', hint: 'Store the result, print it, return it.', solution: ['import functools', '', 'def show_result(func):', '    @functools.wraps(func)', '    def wrapper(*args, **kwargs):', '        result = func(*args, **kwargs)', '        print("result:", result)', '        return result', '    return wrapper'] },
      { task: 'Use functools.lru_cache to speed up a recursive fibonacci.', hint: 'It is a decorator from the standard library.', solution: ['from functools import lru_cache', '', '@lru_cache', 'def fib(n):', '    return n if n < 2 else fib(n - 1) + fib(n - 2)', 'print(fib(80))'] },
    ],
    quiz: [
      { question: '@d above def f is equivalent to…', options: ['f = d(f)', 'd = f(d)', 'f(d)'], answer: 0, why: 'The decorator receives the function and its return value replaces it.' },
      { question: 'What does functools.wraps keep?', options: ['Speed', 'The original name and docstring', 'The arguments'], answer: 1, why: 'It copies metadata such as __name__ and __doc__.' },
    ],
    doc: { label: 'Glossary: decorator', url: `${PY}/glossary.html#term-decorator` },
  },
  {
    slug: 'reading-files',
    python_version: '3.10+',
    verified: true,
    last_reviewed: '2026-12-22',
    model: {
      idea: 'A file is a stream you open, read or write in order, and close. A with block closes it for you, even if something fails.',
      boxes: [
        { label: 'open()', detail: 'mode r, w or a' },
        { label: 'with block', detail: 'file is open' },
        { label: 'read/write', detail: 'line by line' },
        { label: 'block ends', detail: 'file closed' },
      ],
    },
    sections: [
      { title: 'Writing', text: '"w" creates or replaces a file; "a" adds to the end. Always state the encoding.', code: ['with open("notes.txt", "w", encoding="utf-8") as f:', '    f.write("first line\\n")'] },
      { title: 'Reading line by line', text: 'Looping over the file reads one line at a time, which works for large files.', code: ['with open("notes.txt", encoding="utf-8") as f:', '    for line in f:', '        print(line.strip())'], output: ['first line'] },
      { title: 'CSV files', text: 'The csv module handles commas inside quotes for you. Pass newline="" when writing.', code: ['import csv', '', 'with open("spend.csv", "w", newline="", encoding="utf-8") as f:', '    csv.writer(f).writerow(["date", "amount"])', '', 'with open("spend.csv", newline="", encoding="utf-8") as f:', '    for row in csv.DictReader(f):', '        print(row)'] },
      { title: 'Paths', text: 'pathlib builds paths that work on every operating system.', code: ['from pathlib import Path', '', 'p = Path("data") / "notes.txt"', 'print(p.suffix)'], output: ['.txt'] },
    ],
    mistakes: [
      'Opening with `"w"` by mistake wipes the existing file.',
      'Leaving out `encoding="utf-8"` can break on another computer.',
      'Reading a missing file raises `FileNotFoundError`; handle it or check first.',
    ],
    exercises: [
      { task: 'Count the lines in a text file.', hint: 'sum(1 for _ in f).', starter: ['with open("notes.txt", "w", encoding="utf-8") as f:', '    f.write("one\\ntwo\\nthree\\n")'], solution: ['with open("notes.txt", encoding="utf-8") as f:', '    print(sum(1 for _ in f))'] },
      { task: 'Append today’s date to log.txt each time the script runs.', hint: 'Mode "a" and datetime.date.today().', solution: ['import datetime', '', 'with open("log.txt", "a", encoding="utf-8") as f:', '    f.write(f"{datetime.date.today()}\\n")'] },
    ],
    quiz: [
      { question: 'Which mode adds to the end of a file?', options: ['"w"', '"a"', '"r"'], answer: 1, why: '"a" appends; "w" replaces.' },
      { question: 'When does a with block close the file?', options: ['Never', 'When the block ends, even after an error', 'When the program exits'], answer: 1, why: 'That is the point of with: the file is closed on the way out.' },
    ],
    doc: { label: 'Tutorial: reading and writing files', url: `${PY}/tutorial/inputoutput.html#reading-and-writing-files` },
  },
  {
    slug: 'handling-errors',
    python_version: '3.10+',
    verified: true,
    last_reviewed: '2026-12-22',
    model: {
      idea: 'An exception is an alarm that travels up the chain of calls until something catches it; if nothing does, the program stops and prints a traceback.',
      boxes: [
        { label: 'Something fails', detail: 'raise ValueError' },
        { label: 'Travels up', detail: 'through callers' },
        { label: 'except catches', detail: 'the matching type' },
        { label: 'Or traceback', detail: 'if nobody does' },
      ],
    },
    sections: [
      { title: 'Reading a traceback', text: 'Read from the bottom: the last line is the error type and message; the lines above show where it happened.', code: ['int("seven")'], output: ['Traceback (most recent call last):', '  ...', "ValueError: invalid literal for int() with base 10: 'seven'"] },
      { title: 'Catch the specific error', text: 'Name the exception you expect, so other bugs still surface.', code: ['try:', '    age = int(input("Age? "))', 'except ValueError:', '    print("Please type a number")'] },
      { title: 'else and finally', text: 'else runs when nothing failed; finally always runs, which suits clean-up.', code: ['try:', '    n = int("5")', 'except ValueError:', '    print("bad")', 'else:', '    print("got", n)', 'finally:', '    print("done")'], output: ['got 5', 'done'] },
      { title: 'Raising your own', text: 'Raise an exception with a clear message when input is wrong.', code: ['def withdraw(balance, amount):', '    if amount > balance:', '        raise ValueError("amount is more than the balance")', '    return balance - amount'] },
    ],
    mistakes: [
      'A bare `except:` also catches Ctrl+C and typos; catch specific exceptions.',
      'Hiding errors with `except: pass` makes bugs silent.',
      'Putting too much code in the `try` block makes it unclear what you expected to fail.',
    ],
    exercises: [
      { task: 'Keep asking for a number until the user types a valid one.', hint: 'A while True loop with try/except ValueError and break.', solution: ['while True:', '    try:', '        n = int(input("Number? "))', '        break', '    except ValueError:', '        print("Not a number, try again")'] },
      { task: 'Read config.txt, or print “using defaults” if it is missing.', hint: 'except FileNotFoundError.', solution: ['try:', '    with open("config.txt", encoding="utf-8") as f:', '        text = f.read()', 'except FileNotFoundError:', '    print("using defaults")'] },
    ],
    quiz: [
      { question: 'Where is the most useful line of a traceback?', options: ['The first', 'The last', 'The middle'], answer: 1, why: 'The last line names the exception and its message.' },
      { question: 'When does finally run?', options: ['Only on success', 'Only on error', 'Always'], answer: 2, why: 'finally runs whether or not an exception happened.' },
    ],
    doc: { label: 'Tutorial: errors and exceptions', url: `${PY}/tutorial/errors.html` },
  },
  {
    slug: 'classes',
    python_version: '3.10+',
    verified: true,
    last_reviewed: '2026-12-22',
    model: {
      idea: 'A class is a blueprint; each object built from it carries its own data (attributes) and shares the same behaviour (methods).',
      boxes: [
        { label: 'class Account', detail: 'the blueprint' },
        { label: '__init__', detail: 'sets up each object' },
        { label: 'objects', detail: 'a, b: own balances' },
        { label: 'methods', detail: 'a.deposit(10)' },
      ],
    },
    sections: [
      { title: 'Blueprint and objects', text: '__init__ runs when you create an object; self is the object being set up.', code: ['class Account:', '    def __init__(self, owner, balance=0):', '        self.owner = owner', '        self.balance = balance', '', 'a = Account("Asha")', 'print(a.owner, a.balance)'], output: ['Asha 0'] },
      { title: 'Methods', text: 'A method is a function that belongs to the class and works on self.', code: ['class Account:', '    def __init__(self, owner, balance=0):', '        self.owner, self.balance = owner, balance', '', '    def deposit(self, amount):', '        self.balance += amount', '        return self.balance', '', 'print(Account("Ben").deposit(50))'], output: ['50'] },
      { title: 'A readable printout', text: '__repr__ controls how an object looks when printed or in the console.', code: ['class Point:', '    def __init__(self, x, y):', '        self.x, self.y = x, y', '    def __repr__(self):', '        return f"Point({self.x}, {self.y})"', '', 'print(Point(1, 2))'], output: ['Point(1, 2)'] },
      { title: 'Dataclasses', text: 'For classes that mainly hold data, @dataclass writes __init__ and __repr__ for you.', code: ['from dataclasses import dataclass', '', '@dataclass', 'class Point:', '    x: float', '    y: float', '', 'print(Point(1, 2))'], output: ['Point(x=1, y=2)'] },
    ],
    mistakes: [
      'Forgetting `self` as the first method parameter.',
      'Setting a list as a class attribute shares it between every object; set it in `__init__`.',
      'Calling `Account.deposit(50)` on the class instead of an object.',
    ],
    exercises: [
      { task: 'Add a withdraw method that refuses to go below zero.', hint: 'Raise ValueError when amount > balance.', solution: ['class Account:', '    def __init__(self, balance=0):', '        self.balance = balance', '    def withdraw(self, amount):', '        if amount > self.balance:', '            raise ValueError("insufficient funds")', '        self.balance -= amount'] },
      { task: 'Write a Rectangle dataclass with an area() method.', hint: '@dataclass plus a normal method.', solution: ['from dataclasses import dataclass', '', '@dataclass', 'class Rectangle:', '    w: float', '    h: float', '    def area(self):', '        return self.w * self.h', 'print(Rectangle(3, 4).area())'] },
    ],
    quiz: [
      { question: 'When does __init__ run?', options: ['When the class is defined', 'When an object is created', 'When a method is called'], answer: 1, why: 'Account("Asha") calls __init__ on the new object.' },
      { question: 'What is self?', options: ['The class', 'The object the method was called on', 'A keyword'], answer: 1, why: 'Python passes the object as the first argument.' },
    ],
    doc: { label: 'Tutorial: classes', url: `${PY}/tutorial/classes.html` },
  },
  {
    slug: 'number-guessing-game',
    python_version: '3.10+',
    verified: true,
    last_reviewed: '2026-12-22',
    model: {
      idea: 'A game loop: pick a secret, then repeat “ask, compare, give a hint” until the guess is right.',
      boxes: [
        { label: 'Pick secret', detail: 'random.randint' },
        { label: 'Ask', detail: 'input() → int()' },
        { label: 'Compare', detail: 'higher / lower' },
        { label: 'Win', detail: 'break out' },
      ],
    },
    sections: [
      { title: 'A secret number', text: 'random.randint(a, b) includes both ends.', code: ['import random', '', 'secret = random.randint(1, 20)'] },
      { title: 'The loop', text: 'Keep asking until the guess matches, counting the tries.', code: ['tries = 0', 'while True:', '    guess = int(input("Guess 1-20: "))', '    tries += 1', '    if guess < secret:', '        print("Higher")', '    elif guess > secret:', '        print("Lower")', '    else:', '        print(f"Got it in {tries} tries!")', '        break'] },
      { title: 'Handling bad input', text: 'Wrap the conversion so typing “ten” does not crash the game.', code: ['try:', '    guess = int(input("Guess 1-20: "))', 'except ValueError:', '    print("Numbers only")', '    continue  # inside the while loop'] },
      { title: 'Making it shareable', text: 'Put the game in a main() function and run it only when the file is run directly.', code: ['def main():', '    ...', '', 'if __name__ == "__main__":', '    main()'] },
    ],
    mistakes: [
      'Comparing the string from `input()` with the number: convert with `int()` first.',
      'Picking a new secret inside the loop, so it changes every guess.',
      '`random` is fine for games, but use the `secrets` module for passwords or tokens: `random` is predictable.',
    ],
    exercises: [
      { task: 'Limit the player to 5 tries and reveal the number if they lose.', hint: 'Use for attempt in range(5) with an else clause on the loop.', starter: ['import random', '', 'secret = random.randint(1, 20)'], solution: ['for attempt in range(5):', '    guess = int(input("Guess: "))', '    if guess == secret:', '        print("You win")', '        break', 'else:', '    print("Out of tries, it was", secret)'] },
      { task: 'Let the player choose the range.', hint: 'Ask for low and high before picking the secret.', solution: ['import random', '', 'low = int(input("Low? "))', 'high = int(input("High? "))', 'secret = random.randint(low, high)'] },
    ],
    quiz: [
      { question: 'Can random.randint(1, 20) return 20?', options: ['Yes', 'No'], answer: 0, why: 'randint includes both ends.' },
      { question: 'When does a for loop’s else block run?', options: ['Always', 'Only if the loop did not break', 'Only after break'], answer: 1, why: 'The else runs when the loop finishes without break.' },
    ],
    doc: { label: 'random module', url: `${PY}/library/random.html` },
  },
  {
    slug: 'expense-tracker',
    python_version: '3.10+',
    verified: true,
    last_reviewed: '2026-12-22',
    model: {
      idea: 'Data flows in a loop: add an expense, save it to a CSV file, read the file back, and summarise it.',
      boxes: [
        { label: 'Add', detail: 'date, category, amount' },
        { label: 'Save', detail: 'append to CSV' },
        { label: 'Load', detail: 'csv.DictReader' },
        { label: 'Summarise', detail: 'totals per month' },
      ],
    },
    sections: [
      { title: 'Saving a row', text: 'Append one row per expense; write the header only when the file is new.', code: ['import csv', 'from pathlib import Path', '', 'FILE = Path("expenses.csv")', '', 'def add(date, category, amount):', '    new = not FILE.exists()', '    with FILE.open("a", newline="", encoding="utf-8") as f:', '        w = csv.writer(f)', '        if new:', '            w.writerow(["date", "category", "amount"])', '        w.writerow([date, category, amount])'] },
      { title: 'Loading rows', text: 'DictReader gives each row as a dict keyed by the header; amounts come back as strings.', code: ['def load():', '    with FILE.open(newline="", encoding="utf-8") as f:', '        return [', '            {**row, "amount": float(row["amount"])}', '            for row in csv.DictReader(f)', '        ]'] },
      { title: 'Summarising by month', text: 'Group by the first seven characters of an ISO date (YYYY-MM).', code: ['from collections import defaultdict', '', 'def monthly(rows):', '    totals = defaultdict(float)', '    for r in rows:', '        totals[r["date"][:7]] += r["amount"]', '    return dict(totals)'] },
      { title: 'Money and floats', text: 'Floats are approximate. For real money, store paise or cents as integers, or use decimal.Decimal.', code: ['from decimal import Decimal', 'print(Decimal("0.10") + Decimal("0.20"))'], output: ['0.30'] },
    ],
    mistakes: [
      'Writing the header every time a row is added.',
      'Forgetting `newline=""` on CSV files, which adds blank lines on Windows.',
      'Adding up amounts as strings: convert them to numbers first.',
    ],
    exercises: [
      { task: 'Print the total per category.', hint: 'The same defaultdict pattern, keyed by category.', starter: SAMPLE_EXPENSES, solution: ['from collections import defaultdict', '', 'totals = defaultdict(float)', 'for r in load():', '    totals[r["category"]] += r["amount"]', 'print(dict(totals))'] },
      { task: 'Print the single largest expense.', hint: 'max() with key=.', starter: SAMPLE_EXPENSES, solution: ['biggest = max(load(), key=lambda r: r["amount"])', 'print(biggest)'] },
    ],
    quiz: [
      { question: 'What type is row["amount"] from DictReader?', options: ['float', 'str', 'int'], answer: 1, why: 'The csv module reads everything as text.' },
      { question: 'Which is safest for money arithmetic?', options: ['float', 'decimal.Decimal', 'str'], answer: 1, why: 'Decimal represents values like 0.10 exactly.' },
    ],
    doc: { label: 'csv module', url: `${PY}/library/csv.html` },
  },
]

export function lessonFor(slug: string): Lesson | undefined {
  return lessons.find((l) => l.slug === slug)
}
