/**
 * PyClan's Python cheat sheet. Written for PyClan: the topic list follows
 * what the common beginner cheat sheets cover, but every explanation and
 * example here is original.
 */

export interface CheatBlock {
  /** Short label shown above the code, for example "Slicing". */
  label?: string
  code: string[]
  /** Terminal commands, not Python: shown without Python highlighting. */
  shell?: boolean
}

export interface CheatSection {
  id: string
  title: string
  group: 'Foundations' | 'Collections' | 'Structure' | 'Working with code'
  intro: string
  blocks: CheatBlock[]
  /** Optional two-column table: [syntax, meaning]. */
  table?: [string, string][]
  tip?: string
}

export const cheatSections: CheatSection[] = [
  {
    id: 'getting-started',
    title: 'Getting started',
    group: 'Foundations',
    intro: 'Run a file with python3 file.py, or type python3 for an interactive prompt.',
    blocks: [
      {
        code: [
          '# A comment starts with a hash',
          'print("Hello, PyClan!")',
          'name = input("Your name? ")',
          'print("Nice to meet you,", name)',
        ],
      },
    ],
    tip: 'Indentation is part of the syntax. Use 4 spaces per level.',
  },
  {
    id: 'variables-types',
    title: 'Variables and types',
    group: 'Foundations',
    intro: 'A variable is a name for a value. Python works out the type for you.',
    blocks: [
      {
        code: [
          'count = 3            # int',
          'price = 4.75         # float',
          'title = "Notebook"   # str',
          'in_stock = True      # bool',
          'note = None          # no value yet',
          'a, b = 1, 2          # assign two at once',
          'a, b = b, a          # swap',
        ],
      },
      {
        label: 'Check and convert',
        code: ['type(price)          # <class \'float\'>', 'int("42") + 1        # 43', 'str(7) + " days"     # \'7 days\''],
      },
    ],
  },
  {
    id: 'operators',
    title: 'Operators and math',
    group: 'Foundations',
    intro: 'Arithmetic works as you expect, with a few extras for whole numbers.',
    blocks: [
      {
        code: ['7 / 2      # 3.5   true division', '7 // 2     # 3     floor division', '7 % 2      # 1     remainder', '2 ** 10    # 1024  power', 'round(3.14159, 2)  # 3.14'],
      },
    ],
    table: [
      ['== !=', 'equal, not equal'],
      ['< <= > >=', 'comparisons, can chain: 0 < x < 10'],
      ['and or not', 'combine True and False'],
      ['in, not in', 'membership: "a" in "cat"'],
      ['is', 'same object: x is None'],
      ['+= -= *=', 'update in place: total += 5'],
    ],
  },
  {
    id: 'strings',
    title: 'Strings',
    group: 'Foundations',
    intro: 'Text in quotes. Strings are immutable: methods return a new string.',
    blocks: [
      {
        label: 'Formatting',
        code: ['city = "Kochi"', 'temp = 31.456', 'f"{city}: {temp:.1f}°C"   # \'Kochi: 31.5°C\''],
      },
      {
        label: 'Slicing',
        code: ['word = "python"', 'word[0]      # \'p\'', 'word[-1]     # \'n\'', 'word[1:4]    # \'yth\'', 'word[::-1]   # \'nohtyp\''],
      },
      {
        label: 'Useful methods',
        code: ['"  hi  ".strip()          # \'hi\'', '"a,b,c".split(",")        # [\'a\', \'b\', \'c\']', '"-".join(["x", "y"])      # \'x-y\'', '"Py".lower(), "py".upper()', '"hello".replace("l", "L")'],
      },
    ],
  },
  {
    id: 'conditionals',
    title: 'Conditionals',
    group: 'Foundations',
    intro: 'Run code only when a condition is true. Empty values count as false.',
    blocks: [
      {
        code: ['if score >= 90:', '    grade = "A"', 'elif score >= 75:', '    grade = "B"', 'else:', '    grade = "C"'],
      },
      {
        label: 'One-line choice',
        code: ['label = "even" if n % 2 == 0 else "odd"'],
      },
      {
        label: 'match (Python 3.10+)',
        code: ['match command:', '    case "start":', '        run()', '    case "stop" | "quit":', '        halt()', '    case _:', '        print("Unknown")'],
      },
    ],
    tip: 'Falsy values: 0, 0.0, "", [], {}, set(), None and False.',
  },
  {
    id: 'loops',
    title: 'Loops',
    group: 'Foundations',
    intro: 'for walks through any collection. while repeats until a condition is false.',
    blocks: [
      {
        code: ['for i in range(3):          # 0, 1, 2', '    print(i)', '', 'for i, fruit in enumerate(fruits):', '    print(i, fruit)', '', 'for name, age in zip(names, ages):', '    print(name, age)'],
      },
      {
        label: 'while, break and continue',
        code: ['attempts = 0', 'while attempts < 5:', '    attempts += 1', '    if attempts == 2:', '        continue   # skip to next round', '    if found():', '        break      # leave the loop'],
      },
    ],
  },
  {
    id: 'lists',
    title: 'Lists',
    group: 'Collections',
    intro: 'Ordered and changeable. The most used collection in Python.',
    blocks: [
      {
        code: ['nums = [4, 1, 3]', 'nums.append(5)        # [4, 1, 3, 5]', 'nums.insert(0, 9)     # [9, 4, 1, 3, 5]', 'nums.remove(1)        # removes first 1', 'last = nums.pop()     # removes and returns 5', 'nums.sort()           # sorts in place', 'sorted(nums, reverse=True)  # new list', 'len(nums), sum(nums), max(nums)'],
      },
    ],
  },
  {
    id: 'tuples-sets',
    title: 'Tuples and sets',
    group: 'Collections',
    intro: 'Tuples are fixed sequences. Sets hold unique items with no order.',
    blocks: [
      {
        label: 'Tuples',
        code: ['point = (3, 4)', 'x, y = point          # unpacking', 'single = (5,)         # note the comma'],
      },
      {
        label: 'Sets',
        code: ['tags = {"py", "web", "py"}   # {\'py\', \'web\'}', 'tags.add("data")', 'a | b   # union', 'a & b   # intersection', 'a - b   # in a but not b'],
      },
    ],
  },
  {
    id: 'dicts',
    title: 'Dictionaries',
    group: 'Collections',
    intro: 'Key to value lookups. Keys must be unique and hashable.',
    blocks: [
      {
        code: ['stock = {"pens": 12, "pads": 4}', 'stock["pens"]            # 12', 'stock.get("ink", 0)      # 0, no KeyError', 'stock["ink"] = 7         # add or update', 'del stock["pads"]', '', 'for item, qty in stock.items():', '    print(item, qty)'],
      },
    ],
    tip: 'Since Python 3.7, dictionaries keep the order you inserted keys in.',
  },
  {
    id: 'comprehensions',
    title: 'Comprehensions',
    group: 'Collections',
    intro: 'Build a new collection from another in one readable line.',
    blocks: [
      {
        code: ['squares = [n * n for n in range(5)]', 'evens = [n for n in nums if n % 2 == 0]', 'lengths = {w: len(w) for w in words}', 'unique = {c.lower() for c in "Hello"}', 'total = sum(p * q for p, q in cart)   # generator'],
      },
    ],
    tip: 'If a comprehension needs more than one condition, a normal loop is often clearer.',
  },
  {
    id: 'functions',
    title: 'Functions',
    group: 'Structure',
    intro: 'Name a piece of work, give it inputs and return a result.',
    blocks: [
      {
        code: ['def greet(name: str, greeting: str = "Hi") -> str:', '    return f"{greeting}, {name}!"', '', 'greet("Asha")                  # default used', 'greet("Asha", greeting="Hey")  # keyword argument'],
      },
      {
        label: 'Flexible arguments',
        code: ['def total(*prices, **options):', '    # prices is a tuple, options a dict', '    return sum(prices) * options.get("tax", 1)', '', 'double = lambda x: x * 2'],
      },
    ],
  },
  {
    id: 'classes',
    title: 'Classes',
    group: 'Structure',
    intro: 'Bundle data and the functions that work on it.',
    blocks: [
      {
        code: ['class Pet:', '    def __init__(self, name):', '        self.name = name', '', '    def speak(self):', '        return f"{self.name} makes a sound"', '', 'class Dog(Pet):              # inheritance', '    def speak(self):', '        return f"{self.name} says woof"', '', 'Dog("Milo").speak()'],
      },
    ],
    tip: 'For classes that mostly hold data, try @dataclass from the dataclasses module.',
  },
  {
    id: 'exceptions',
    title: 'Errors and exceptions',
    group: 'Structure',
    intro: 'Catch the specific error you expect, and let others surface.',
    blocks: [
      {
        code: ['try:', '    age = int(text)', 'except ValueError:', '    print("Please type a number")', 'else:', '    print("Thanks!")       # ran without error', 'finally:', '    print("Always runs")'],
      },
      {
        label: 'Raise your own',
        code: ['if amount < 0:', '    raise ValueError("amount must be positive")'],
      },
    ],
    tip: 'Avoid a bare except: it also hides typos and Ctrl+C.',
  },
  {
    id: 'files',
    title: 'Files',
    group: 'Working with code',
    intro: 'with opens a file and always closes it, even after an error.',
    blocks: [
      {
        code: ['with open("notes.txt", encoding="utf-8") as f:', '    for line in f:', '        print(line.strip())', '', 'with open("log.txt", "a", encoding="utf-8") as f:', '    f.write("Saved\\n")'],
      },
    ],
    table: [
      ['"r"', 'read (default)'],
      ['"w"', 'write, replaces the file'],
      ['"a"', 'append to the end'],
      ['"rb", "wb"', 'binary, for images and other bytes'],
    ],
  },
  {
    id: 'modules',
    title: 'Modules and packages',
    group: 'Working with code',
    intro: 'Reuse code from the standard library, other files or installed packages.',
    blocks: [
      {
        code: ['import math', 'from random import randint', 'from pathlib import Path', 'import datetime as dt', '', 'math.sqrt(16)    # 4.0', 'randint(1, 6)    # dice roll'],
      },
      {
        label: 'Virtual environment and packages (terminal)',
        shell: true,
        code: ['python3 -m venv .venv', 'source .venv/bin/activate   # Windows: .venv\\Scripts\\activate', 'pip install requests'],
      },
    ],
    tip: 'Guard a script\'s entry point with: if __name__ == "__main__":',
  },
  {
    id: 'builtins',
    title: 'Handy built-ins',
    group: 'Working with code',
    intro: 'Functions that are always available, no import needed.',
    blocks: [],
    table: [
      ['len(x)', 'number of items'],
      ['range(a, b, step)', 'numbers from a up to, not including, b'],
      ['sum, min, max', 'total, smallest, largest'],
      ['sorted(x, key=…)', 'new sorted list'],
      ['enumerate(x)', 'pairs of (index, item)'],
      ['zip(a, b)', 'walk two collections together'],
      ['any(x), all(x)', 'is at least one, or every item, true'],
      ['isinstance(x, T)', 'is x of type T'],
      ['help(x), dir(x)', 'read docs and attributes in the prompt'],
    ],
  },
  {
    id: 'regex',
    title: 'Regular expressions',
    group: 'Working with code',
    intro: 'Match text patterns with the re module. Use raw strings: r"...".',
    blocks: [
      {
        code: ['import re', 're.findall(r"\\d+", "3 cats, 12 dogs")   # [\'3\', \'12\']', 'm = re.search(r"(\\w+)@(\\w+)", "hi@py")', 'm.group(1)                             # \'hi\'', 're.sub(r"\\s+", " ", "too   many  spaces")'],
      },
    ],
    table: [
      ['\\d \\w \\s', 'digit, word character, whitespace'],
      ['. * + ?', 'any char, 0 or more, 1 or more, optional'],
      ['^ $', 'start and end of the string'],
    ],
  },
  {
    id: 'debugging',
    title: 'Debugging',
    group: 'Working with code',
    intro: 'Read the last line of a traceback first: it names the error and the cause.',
    blocks: [
      {
        code: ['print(f"{total=}")     # prints total=42', 'breakpoint()           # pause here and inspect', 'assert len(items) > 0, "items is empty"'],
      },
    ],
    tip: 'In the debugger: n runs the next line, s steps in, c continues, p x prints x.',
  },
]
