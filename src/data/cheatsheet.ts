/**
 * PyClan's Python cheat sheet, generated with AI. The topic list follows
 * what common cheat sheets and the official tutorial cover; no text or code
 * was copied from them. scripts/verify_python_snippets.py runs the Python
 * examples and checks values shown in comments against what the code returns.
 */
import type { ContentMeta } from './contentMeta'

export interface CheatBlock {
  /** Short label shown above the code, for example "Slicing". */
  label?: string
  code: string[]
  /** Terminal commands, not Python: shown without Python highlighting. */
  shell?: boolean
  /** A file that is not Python: shown as plain text and skipped by the snippet check. */
  lang?: 'toml'
  /** Why scripts/verify_python_snippets.py may parse this block but not run it. */
  noRun?: string
}

export type CheatGroup = 'Foundations' | 'Collections' | 'Structure' | 'Advanced Python' | 'Working with code' | 'Tooling and practice'

export interface CheatSection extends ContentMeta {
  id: string
  title: string
  group: CheatGroup
  intro: string
  blocks: CheatBlock[]
  /** Optional two-column table: [syntax, meaning]. */
  table?: [string, string][]
  /** Terms a newcomer may not know, each with a plain explanation. */
  terms?: [string, string][]
  /** Mistakes people often make with this topic. */
  mistakes?: string[]
  /** How teams use this in production code, for senior developers and leads. */
  inPractice?: string
  tip?: string
  /** The official Python page to read next. */
  docs?: { label: string; url: string }
}

export const cheatSections: CheatSection[] = [
  {
    "id": "getting-started",
    "title": "Getting started",
    "group": "Foundations",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "Python runs a file from top to bottom, one statement at a time. Run a file with python3 app.py, or type python3 alone for an interactive prompt (the REPL) where each line runs as you press Enter.",
    "blocks": [
      {
        "label": "Your first program",
        "code": [
          "# A comment starts with a hash and is ignored",
          "print(\"Hello, PyClan!\")",
          "name = \"Asha\"",
          "print(\"Nice to meet you,\", name)"
        ]
      },
      {
        "label": "Control what print shows",
        "code": [
          "print(\"Kochi\", \"Delhi\", sep=\" | \")   # Kochi | Delhi",
          "print(\"Saving\", end=\"... \")          # stay on the same line",
          "print(\"done\")",
          "print()                              # an empty line"
        ]
      },
      {
        "label": "Run it (terminal)",
        "code": [
          "python3 --version        # check which Python you have; these pages use 3.15",
          "python3 hello.py         # run a file",
          "python3                  # open the interactive prompt; exit() to leave",
          "python3 -c \"print(2 + 2)\"  # run one line",
          "py hello.py              # Windows: use py or python instead of python3"
        ],
        "shell": true
      },
      {
        "label": "Read input",
        "code": [
          "age = input(\"Your age? \")   # always returns a string",
          "age = int(age)              # convert before doing maths; ValueError for 'ten'"
        ]
      }
    ],
    "terms": [
      [
        "REPL",
        "Read, Evaluate, Print, Loop: the interactive prompt (>>>) that runs each line as you type it."
      ],
      [
        "Interpreter",
        "The program (python3) that reads your code and runs it."
      ],
      [
        "Statement",
        "One instruction, usually one line, such as an assignment or a print call."
      ]
    ],
    "mistakes": [
      "Mixing tabs and spaces for indentation. Configure your editor to insert 4 spaces.",
      "Running python instead of python3 on systems where python still points to Python 2 or is missing. On Windows it is the other way round: use py or python, because python3 is often not set up.",
      "Passing text that is not a whole number to int(): int(\"ten\") and int(\"4.5\") both raise ValueError. Catch it with try/except when the text comes from a user."
    ],
    "inPractice": "Teams pin one Python version per project (for example in pyproject.toml or a .python-version file) so everyone, and CI, runs the same interpreter.",
    "tip": "Indentation is part of the syntax. Use 4 spaces per level.",
    "docs": {
      "label": "Python tutorial: an informal introduction",
      "url": "https://docs.python.org/3/tutorial/introduction.html"
    }
  },
  {
    "id": "variables-types",
    "title": "Variables and types",
    "group": "Foundations",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "A variable is a name that points to a value. Python is dynamically typed: the value has a type, the name does not, so the same name can later point to a value of another type.",
    "blocks": [
      {
        "label": "Core types",
        "code": [
          "count = 3            # int: whole number, any size",
          "price = 4.75         # float: decimal, about 15 significant digits",
          "title = \"Notebook\"   # str: text",
          "in_stock = True      # bool: True or False",
          "note = None          # NoneType: \"no value yet\"",
          "a, b = 1, 2          # assign two at once",
          "a, b = b, a          # swap without a temporary variable"
        ]
      },
      {
        "label": "Check and convert",
        "code": [
          "type(price)            # <class 'float'>",
          "isinstance(count, int) # True: prefer this to comparing types",
          "int(\"42\") + 1          # 43",
          "float(\"3.5\")           # 3.5",
          "str(7) + \" days\"       # '7 days'",
          "bool(\"\")               # False: empty values are falsy"
        ]
      },
      {
        "label": "Conversions that surprise people",
        "code": [
          "bool(\"False\")          # True: any text that is not empty counts as true",
          "bool(0), bool([])      # (False, False)",
          "int(7.9)               # 7: drops the decimals, does not round",
          "int(\"1f\", 16)          # 31: read text in another base",
          "bin(10), hex(255)      # ('0b1010', '0xff')",
          "(2 + 3j).imag          # 3.0: complex numbers are built in"
        ]
      },
      {
        "label": "Numbers to know",
        "code": [
          "0.1 + 0.2              # 0.30000000000000004 (binary floating point)",
          "from decimal import Decimal",
          "Decimal(\"0.1\") + Decimal(\"0.2\")   # Decimal('0.3'): use for money",
          "1_000_000              # underscores make big numbers readable"
        ]
      }
    ],
    "terms": [
      [
        "Dynamic typing",
        "Types are checked while the program runs, not before. Type hints add optional checking with a tool such as mypy."
      ],
      [
        "Mutable / immutable",
        "A mutable value (list, dict, set) can change in place. An immutable one (int, str, tuple) cannot; operations make a new value."
      ]
    ],
    "mistakes": [
      "Using float for money: rounding errors add up. Use Decimal or whole numbers of the smallest unit (cents, paise).",
      "Comparing with == None instead of is None."
    ],
    "inPractice": "Constants are written in UPPER_CASE by convention (MAX_RETRIES = 3). Python does not enforce it; linters and reviewers do.",
    "docs": {
      "label": "Built-in types",
      "url": "https://docs.python.org/3/library/stdtypes.html"
    }
  },
  {
    "id": "operators",
    "title": "Operators and maths",
    "group": "Foundations",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "Arithmetic works as you expect, with separate operators for true division and whole-number (floor) division.",
    "blocks": [
      {
        "label": "Arithmetic",
        "code": [
          "7 / 2       # 3.5   true division always gives a float",
          "7 // 2      # 3     floor division",
          "-7 // 2     # -4    floors towards minus infinity",
          "7 % 2       # 1     remainder",
          "2 ** 10     # 1024  power",
          "divmod(17, 5)        # (3, 2): quotient and remainder",
          "round(2.675, 2)      # 2.67, not 2.68: floats are binary",
          "abs(-3), min(4, 9), max(4, 9)"
        ]
      },
      {
        "label": "Bits, and why ^ is not a power",
        "code": [
          "2 ^ 3       # 1     compares bits (XOR)",
          "2 ** 3      # 8     this is the power operator",
          "6 & 3       # 2     bits set in both",
          "6 | 3       # 7     bits set in either",
          "1 << 4      # 16    shift left: doubles four times"
        ]
      },
      {
        "label": "The math module",
        "code": [
          "import math",
          "math.sqrt(16)        # 4.0",
          "math.floor(2.7), math.ceil(2.1)   # (2, 3)",
          "math.isclose(0.1 + 0.2, 0.3)      # True: compare floats this way",
          "math.pi"
        ]
      },
      {
        "label": "or gives back a value",
        "code": [
          "port = 0",
          "port or 8080                           # 8080: 0 counts as empty",
          "port if port is not None else 8080     # 0: keeps a real zero",
          "0 <= port < 1024                       # True: both sides are checked"
        ]
      }
    ],
    "table": [
      [
        "== !=",
        "equal, not equal (compares values)"
      ],
      [
        "< <= > >=",
        "comparisons; they chain: 0 < x < 10"
      ],
      [
        "and or not",
        "combine conditions; and/or stop early (short-circuit)"
      ],
      [
        "in, not in",
        "membership: \"a\" in \"cat\", 3 in [1, 2, 3]"
      ],
      [
        "is, is not",
        "same object, mainly for None: x is None"
      ],
      [
        "+= -= *= /=",
        "update in place: total += 5"
      ],
      [
        ":=",
        "assign inside an expression (the walrus operator)"
      ],
      [
        "& | ^ ~ << >>",
        "work on the bits of whole numbers; sets use & | ^ too"
      ]
    ],
    "terms": [
      [
        "Short-circuit",
        "and stops at the first false value and or at the first true one, so the right side may never run."
      ],
      [
        "Operator precedence",
        "The order operators apply in: ** before * and /, before + and -. Use brackets when unsure."
      ]
    ],
    "mistakes": [
      "Expecting round() to round half up: Python rounds halves to the even neighbour (round(2.5) is 2).",
      "Comparing floats with ==. Use math.isclose."
    ],
    "docs": {
      "label": "Numeric types",
      "url": "https://docs.python.org/3/library/stdtypes.html#numeric-types-int-float-complex"
    }
  },
  {
    "id": "strings",
    "title": "Strings",
    "group": "Foundations",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "Text in quotes. Strings are immutable: every method returns a new string and leaves the original unchanged.",
    "blocks": [
      {
        "label": "f-strings and formatting",
        "code": [
          "city, temp = \"Kochi\", 31.456",
          "f\"{city}: {temp:.1f}°C\"     # 'Kochi: 31.5°C'",
          "f\"{42:05d}\"                 # '00042' zero-padded",
          "f\"{1234567:,}\"              # '1,234,567'",
          "f\"{0.256:.0%}\"              # '26%'",
          "f\"{city!r}\"                 # \"'Kochi'\" shows the repr",
          "f\"{temp=}\"                  # 'temp=31.456' handy for debugging"
        ]
      },
      {
        "label": "Slicing",
        "code": [
          "word = \"python\"",
          "word[0], word[-1]    # ('p', 'n')",
          "word[1:4]            # 'yth' start included, end excluded",
          "word[:2], word[2:]   # ('py', 'thon')",
          "word[::-1]           # 'nohtyp' reversed",
          "word[2:99]           # 'thon' stops at the end; word[99] is an error"
        ]
      },
      {
        "label": "Useful methods",
        "code": [
          "\"  hi  \".strip()              # 'hi'",
          "\"a,b,c\".split(\",\")            # ['a', 'b', 'c']",
          "\"-\".join([\"x\", \"y\", \"z\"])     # 'x-y-z'",
          "\"Py\".lower(), \"py\".upper()    # ('py', 'PY')",
          "\"hello\".replace(\"l\", \"L\")     # 'heLLo'",
          "\"report.pdf\".endswith(\".pdf\") # True",
          "\"42\".isdigit()                # True",
          "\"invoice-7\".removeprefix(\"invoice-\")  # '7'"
        ]
      },
      {
        "label": "Search inside text",
        "code": [
          "line = \"disk full, retry; disk slow\"",
          "\"retry\" in line               # True",
          "line.count(\"disk\")            # 2",
          "line.find(\"full\")             # 5: position of the first match",
          "line.find(\"network\")          # -1: not there; line.index() raises ValueError",
          "line.startswith((\"disk\", \"cpu\"))   # True: a tuple means any of these"
        ]
      },
      {
        "label": "Split and trim precisely",
        "code": [
          "\"red   green\".split()          # ['red', 'green']: any run of spaces",
          "\"red   green\".split(\" \")       # ['red', '', '', 'green']: every single space",
          "\"mode=a=b\".split(\"=\", 1)       # ['mode', 'a=b']: split once",
          "\"host:8080\".partition(\":\")     # ('host', ':', '8080')",
          "\"00042\".lstrip(\"0\")            # '42'",
          "\"backup.tar.gz\".removesuffix(\".gz\")   # 'backup.tar'",
          "\"Straße\".casefold() == \"STRASSE\".casefold()   # True: safest caseless match"
        ]
      },
      {
        "label": "Multi-line and raw strings",
        "code": [
          "text = \"\"\"First line",
          "Second line\"\"\"",
          "path = r\"C:\\new\\table\"   # raw: backslashes stay as typed",
          "len(text.splitlines())   # 2"
        ]
      },
      {
        "label": "Template strings: keep text and values apart (3.14+)",
        "code": [
          "city = \"Kochi\"",
          "page = t\"Hello {city}!\"        # a Template, not finished text",
          "page.strings                   # ('Hello ', '!')",
          "page.values                    # ('Kochi',): escape these before you build HTML or SQL"
        ]
      },
      {
        "label": "Escape sequences",
        "code": [
          "print(\"Item\\tQty\\nPens\\t12\")   # \\t is a tab, \\n starts a new line",
          "len(\"\\n\"), len(r\"\\n\")          # (1, 2): raw text keeps the backslash",
          "\"C:\\\\temp\"                     # two backslashes make one",
          "\"\\u20b9 499\"                   # '₹ 499': a character by its code"
        ]
      }
    ],
    "table": [
      [
        "\\n  \\t  \\r",
        "new line, tab, return to the start of the line"
      ],
      [
        "\\\\  \\'  \\\"",
        "a backslash or a quote as ordinary text"
      ],
      [
        "strip, lstrip, rstrip",
        "trim both ends, the left or the right"
      ],
      [
        "lower, upper, title, capitalize",
        "change the case; casefold is for comparing"
      ],
      [
        "isdigit, isalpha, isalnum, isspace",
        "only digits, letters, either, or white space? False for \"\""
      ],
      [
        "islower, isupper",
        "are all its letters in that case?"
      ],
      [
        "find, index, count",
        "first position, the same but raising an error, how many"
      ],
      [
        "ljust, rjust, center, zfill",
        "pad to a width: \"7\".zfill(3) is \"007\""
      ]
    ],
    "terms": [
      [
        "Immutable",
        "Cannot be changed in place. s.upper() returns a new string; s is unchanged."
      ],
      [
        "Unicode",
        "Python 3 strings hold Unicode text, so any language and emoji work. Bytes (b\"...\") are raw data instead."
      ]
    ],
    "mistakes": [
      "Building a long string with += in a loop: collect parts in a list and \"\".join(parts) once.",
      "Forgetting that s.replace(...) returns a new string and does not change s."
    ],
    "inPractice": "For logs and messages to users, f-strings are the norm. For SQL, never build queries with f-strings: use the driver's parameters to avoid SQL injection.",
    "docs": {
      "label": "Text sequence type: str",
      "url": "https://docs.python.org/3/library/stdtypes.html#text-sequence-type-str"
    }
  },
  {
    "id": "conditionals",
    "title": "Conditionals",
    "group": "Foundations",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "Run code only when a condition is true. Any value can be tested: empty and zero values count as false.",
    "blocks": [
      {
        "label": "if, elif, else",
        "code": [
          "score = 82",
          "if score >= 90:",
          "    grade = \"A\"",
          "elif score >= 75:",
          "    grade = \"B\"",
          "else:",
          "    grade = \"C\""
        ]
      },
      {
        "label": "One-line choice and guards",
        "code": [
          "n = 7",
          "label = \"even\" if n % 2 == 0 else \"odd\"",
          "items = []",
          "if not items:            # empty list is falsy",
          "    print(\"Nothing to do\")",
          "name = \"\" or \"guest\"     # first truthy value: 'guest'"
        ]
      },
      {
        "label": "Leave a branch empty",
        "code": [
          "stage = \"draft\"",
          "if stage == \"draft\":",
          "    pass                 # does nothing: Python needs a line here",
          "elif stage == \"live\":",
          "    print(\"Published\")"
        ]
      },
      {
        "label": "match",
        "code": [
          "command = \"quit\"",
          "match command:",
          "    case \"start\":",
          "        result = \"running\"",
          "    case \"stop\" | \"quit\":",
          "        result = \"stopped\"",
          "    case _:",
          "        result = \"unknown\""
        ]
      },
      {
        "label": "match on structure",
        "code": [
          "event = {\"type\": \"click\", \"x\": 3, \"y\": 4}",
          "match event:",
          "    case {\"type\": \"click\", \"x\": x, \"y\": y}:",
          "        where = (x, y)",
          "    case {\"type\": \"key\", \"key\": k}:",
          "        where = k"
        ]
      }
    ],
    "terms": [
      [
        "Truthy / falsy",
        "Values that act as True or False in a condition. Falsy: 0, 0.0, \"\", [], {}, set(), None, False."
      ],
      [
        "Pattern matching",
        "match compares a value against shapes (literals, sequences, dicts, classes) and can pull parts out into names."
      ]
    ],
    "mistakes": [
      "Writing if x == True: or if len(items) > 0:. Write if x: and if items:.",
      "Using match like a C switch without case _: so unknown values silently do nothing."
    ],
    "tip": "Return early from a function for the unusual cases; it keeps the main path flat and readable.",
    "docs": {
      "label": "Tutorial: control flow",
      "url": "https://docs.python.org/3/tutorial/controlflow.html"
    }
  },
  {
    "id": "loops",
    "title": "Loops",
    "group": "Foundations",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "for walks through any iterable (list, string, file, range, dict). while repeats until a condition becomes false.",
    "blocks": [
      {
        "label": "for with range, enumerate and zip",
        "code": [
          "fruits = [\"apple\", \"fig\"]",
          "prices = [30, 45]",
          "for i in range(3):              # 0, 1, 2",
          "    print(i)",
          "for i, fruit in enumerate(fruits, start=1):",
          "    print(i, fruit)",
          "for fruit, price in zip(fruits, prices):",
          "    print(fruit, price)"
        ]
      },
      {
        "label": "range in steps",
        "code": [
          "list(range(0, 20, 5))        # [0, 5, 10, 15]",
          "list(range(10, 0, -3))       # [10, 7, 4, 1]: count down",
          "len(range(1_000_000))        # 1000000: it stores no list",
          "range(5, 50, 5)[2]           # 15: index it like a list",
          "for _ in range(2):           # _ says the number is not used",
          "    print(\"ping\")"
        ]
      },
      {
        "label": "while, break and continue",
        "code": [
          "attempts = 0",
          "while attempts < 5:",
          "    attempts += 1",
          "    if attempts == 2:",
          "        continue   # skip the rest of this round",
          "    if attempts == 4:",
          "        break      # leave the loop"
        ]
      },
      {
        "label": "else on a loop",
        "code": [
          "for n in [3, 5, 7]:",
          "    if n % 2 == 0:",
          "        print(\"found an even number\")",
          "        break",
          "else:",
          "    print(\"no even numbers\")   # runs only if the loop did not break"
        ]
      },
      {
        "label": "Loop over a dict",
        "code": [
          "stock = {\"pens\": 12, \"pads\": 4}",
          "for item, qty in stock.items():",
          "    print(item, qty)",
          "for item in sorted(stock):       # keys in sorted order",
          "    print(item)"
        ]
      },
      {
        "label": "Spot lists that do not match",
        "code": [
          "students, marks = [\"Asha\", \"Ben\"], [88]",
          "list(zip(students, marks))   # [('Asha', 88)]: Ben is lost without a warning",
          "try:",
          "    list(zip(students, marks, strict=True))   # stops with an error",
          "except ValueError:",
          "    print(\"One list is shorter\")"
        ]
      }
    ],
    "terms": [
      [
        "Iterable",
        "Anything a for loop can walk through. It hands out one item at a time."
      ],
      [
        "Infinite loop",
        "A while loop whose condition never becomes false. Press Ctrl+C to stop it."
      ]
    ],
    "mistakes": [
      "Changing a list while looping over it. Loop over a copy (for x in items[:]) or build a new list.",
      "Writing for i in range(len(items)) when you need the items: use for item in items or enumerate."
    ],
    "docs": {
      "label": "Tutorial: for statements",
      "url": "https://docs.python.org/3/tutorial/controlflow.html#for-statements"
    }
  },
  {
    "id": "lists",
    "title": "Lists",
    "group": "Collections",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "An ordered, changeable sequence. The most used collection in Python; it can hold values of any type.",
    "blocks": [
      {
        "label": "Add, remove, sort",
        "code": [
          "nums = [4, 1, 3]",
          "nums.append(5)          # nums is now [4, 1, 3, 5]",
          "nums.insert(0, 9)       # nums is now [9, 4, 1, 3, 5]",
          "nums.extend([7, 8])     # add several",
          "nums.remove(1)          # removes the first 1",
          "last = nums.pop()       # removes and returns 8",
          "nums.sort()             # sorts in place, returns None",
          "ranked = sorted(nums, reverse=True)   # new list",
          "len(nums), sum(nums), max(nums)"
        ]
      },
      {
        "label": "Reorder, replace and empty",
        "code": [
          "queue = [\"mia\", \"raj\", \"lee\"]",
          "queue.reverse()         # changes the list itself, returns None",
          "queue[0] = \"zoe\"        # replace by position",
          "queue                   # ['zoe', 'raj', 'mia']",
          "queue.pop(1)            # 'raj': remove by position",
          "queue.clear()           # now empty, still the same list"
        ]
      },
      {
        "label": "Search and slice",
        "code": [
          "letters = [\"a\", \"b\", \"c\", \"b\"]",
          "letters.index(\"b\")      # 1: first position",
          "letters.count(\"b\")      # 2",
          "\"c\" in letters          # True",
          "letters[1:3]            # ['b', 'c']",
          "letters[-2:]            # last two"
        ]
      },
      {
        "label": "Sort numbers stored as text",
        "code": [
          "sizes = [\"10\", \"9\", \"100\"]",
          "sorted(sizes)            # ['10', '100', '9']: compared letter by letter",
          "sorted(sizes, key=int)   # ['9', '10', '100']"
        ]
      },
      {
        "label": "Copies",
        "code": [
          "a = [1, 2, 3]",
          "b = a              # same list, two names",
          "c = a.copy()       # new list (shallow copy)",
          "b.append(4)",
          "a, c               # ([1, 2, 3, 4], [1, 2, 3])",
          "import copy",
          "nested = [[1], [2]]",
          "deep = copy.deepcopy(nested)   # copies the inner lists too"
        ]
      },
      {
        "label": "Build a grid",
        "code": [
          "shared = [[0] * 2] * 2                 # the same row, twice",
          "shared[0][0] = 5",
          "shared                                 # [[5, 0], [5, 0]]",
          "grid = [[0] * 2 for _ in range(2)]     # a new row each time",
          "grid[0][0] = 5",
          "grid                                   # [[5, 0], [0, 0]]"
        ]
      }
    ],
    "terms": [
      [
        "Shallow copy",
        "A new outer list whose items are the same objects as the original. Inner lists are shared."
      ],
      [
        "In place",
        "Changes the object itself (list.sort()) instead of returning a new one (sorted(list))."
      ]
    ],
    "mistakes": [
      "x = x.sort(): sort returns None, so x becomes None.",
      "Using a list as a queue with pop(0): it is slow for big lists. Use collections.deque."
    ],
    "inPractice": "Checking membership in a big list is slow (it scans every item). Convert to a set first when you test membership many times.",
    "docs": {
      "label": "Tutorial: more on lists",
      "url": "https://docs.python.org/3/tutorial/datastructures.html#more-on-lists"
    }
  },
  {
    "id": "tuples-sets",
    "title": "Tuples and sets",
    "group": "Collections",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "Tuples are fixed sequences, often a small record. Sets hold unique items with no order and make membership tests fast.",
    "blocks": [
      {
        "label": "Tuples",
        "code": [
          "point = (3, 4)",
          "x, y = point            # unpacking",
          "single = (5,)           # the comma makes it a tuple",
          "first, *rest = (1, 2, 3)   # first=1, rest=[2, 3]",
          "from typing import NamedTuple",
          "class Point(NamedTuple):",
          "    x: int",
          "    y: int",
          "Point(3, 4).x           # 3: named fields"
        ]
      },
      {
        "label": "Look inside a tuple",
        "code": [
          "rolls = (4, 6, 4, 2)",
          "rolls.count(4)               # 2",
          "rolls.index(6)               # 1",
          "head, *middle, tail = rolls",
          "middle                       # [6, 4]: the starred name gets a list"
        ]
      },
      {
        "label": "Sets",
        "code": [
          "tags = {\"py\", \"web\", \"py\"}   # {'py', 'web'}",
          "tags.add(\"data\")",
          "tags.discard(\"missing\")      # no error if absent",
          "a, b = {1, 2, 3}, {2, 3, 4}",
          "a | b    # {1, 2, 3, 4} union",
          "a & b    # {2, 3} intersection",
          "a - b    # {1} in a but not b",
          "a ^ b    # {1, 4} in one but not both",
          "empty = set()                # {} is an empty dict"
        ]
      },
      {
        "label": "Change and compare sets",
        "code": [
          "team = {\"asha\", \"ben\"}",
          "team.update([\"chen\", \"ben\"])     # add several; repeats are ignored",
          "len(team)                        # 3",
          "team.remove(\"ben\")               # KeyError if absent; discard() never fails",
          "{\"asha\"} <= team                 # True: is it a subset?",
          "team.isdisjoint({\"dev\"})         # True: nothing in common",
          "locked = frozenset(team)         # cannot change, so it can be a dict key"
        ]
      }
    ],
    "terms": [
      [
        "Hashable",
        "Has a fixed hash value, so it can be a set item or dict key. Numbers, strings and tuples of hashables are; lists and dicts are not."
      ],
      [
        "Unpacking",
        "Assigning the items of a sequence to several names in one line."
      ]
    ],
    "mistakes": [
      "Writing {} for an empty set: that is an empty dict.",
      "Expecting a set to keep insertion order. It does not; sort it when order matters."
    ],
    "docs": {
      "label": "Tutorial: tuples and sets",
      "url": "https://docs.python.org/3/tutorial/datastructures.html#tuples-and-sequences"
    }
  },
  {
    "id": "dicts",
    "title": "Dictionaries",
    "group": "Collections",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "Maps keys to values with fast lookup by key. Keys must be unique and hashable. A dict keeps the order in which keys were added.",
    "blocks": [
      {
        "label": "Read and write",
        "code": [
          "stock = {\"pens\": 12, \"pads\": 4}",
          "stock[\"pens\"]             # 12; KeyError if missing",
          "stock.get(\"ink\", 0)       # 0: default instead of an error",
          "stock[\"ink\"] = 7          # add or update",
          "stock.setdefault(\"tape\", 0)   # add only if missing",
          "del stock[\"pads\"]",
          "stock.pop(\"ink\")          # remove and return 7"
        ]
      },
      {
        "label": "Check, build and empty",
        "code": [
          "seats = dict.fromkeys([\"A1\", \"A2\"], \"free\")",
          "seats                           # {'A1': 'free', 'A2': 'free'}",
          "\"A1\" in seats                   # True: in looks at the keys",
          "\"free\" in seats.values()        # True",
          "seats.popitem()                 # ('A2', 'free'): the last one added",
          "seats.clear()",
          "list(dict.fromkeys([3, 1, 3]))  # [3, 1]: drop repeats, keep the order"
        ]
      },
      {
        "label": "Loop and combine",
        "code": [
          "prices = {\"pens\": 10, \"tape\": 25}",
          "for item, price in prices.items():",
          "    print(item, price)",
          "list(prices.keys()), list(prices.values())",
          "merged = {\"a\": 1} | {\"b\": 2}       # a new dict",
          "prices.update(pads=40)",
          "by_price = dict(sorted(prices.items(), key=lambda kv: kv[1]))"
        ]
      },
      {
        "label": "A dict nobody can change (3.15)",
        "code": [
          "limits = frozendict(daily=500, weekly=2000)   # built in, no import",
          "limits[\"daily\"]                  # 500",
          "raised = limits | {\"daily\": 800}   # a new frozendict; limits stays as it was",
          "raised[\"daily\"], limits[\"daily\"]   # (800, 500)",
          "plans = {limits: \"basic\"}        # hashable, so it can be a key",
          "try:",
          "    limits[\"daily\"] = 800",
          "except TypeError:",
          "    print(\"Read only\")"
        ]
      },
      {
        "label": "Counting and grouping",
        "code": [
          "from collections import Counter, defaultdict",
          "Counter(\"banana\").most_common(1)   # [('a', 3)]",
          "groups = defaultdict(list)",
          "for word in [\"apple\", \"avocado\", \"fig\"]:",
          "    groups[word[0]].append(word)",
          "dict(groups)   # {'a': ['apple', 'avocado'], 'f': ['fig']}"
        ]
      },
      {
        "label": "Dicts inside dicts",
        "code": [
          "order = {\"id\": 7, \"buyer\": {\"city\": \"Kochi\"}}",
          "order[\"buyer\"][\"city\"]                       # 'Kochi'",
          "order.get(\"courier\", {}).get(\"name\", \"none\") # 'none': no error on the way down"
        ]
      }
    ],
    "terms": [
      [
        "Key",
        "The name you look up by. It must be hashable (string, number, tuple)."
      ],
      [
        "KeyError",
        "The error raised when you read a key that does not exist with d[key]."
      ]
    ],
    "mistakes": [
      "Using d[key] for optional keys and crashing with KeyError; use d.get(key).",
      "Using a mutable default like {} as a function parameter default; it is shared between calls."
    ],
    "inPractice": "JSON objects map directly to dicts. For data with a fixed set of fields, a dataclass or a Pydantic model gives you names, types and validation instead of string keys.",
    "docs": {
      "label": "Mapping type: dict",
      "url": "https://docs.python.org/3/library/stdtypes.html#mapping-types-dict"
    }
  },
  {
    "id": "comprehensions",
    "title": "Comprehensions",
    "group": "Collections",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "Build a new list, set or dict from another iterable in one readable expression. A generator expression does the same lazily, one item at a time.",
    "blocks": [
      {
        "label": "List, set and dict",
        "code": [
          "nums = [1, 2, 3, 4, 5, 6]",
          "squares = [n * n for n in nums]",
          "evens = [n for n in nums if n % 2 == 0]",
          "words = [\"py\", \"clan\"]",
          "lengths = {w: len(w) for w in words}   # {'py': 2, 'clan': 4}",
          "unique = {c.lower() for c in \"Hello\"}",
          "labels = [\"big\" if n > 3 else \"small\" for n in nums]"
        ]
      },
      {
        "label": "Nested and generator",
        "code": [
          "grid = [[1, 2], [3, 4]]",
          "flat = [x for row in grid for x in row]   # [1, 2, 3, 4]",
          "cart = [(2, 10.0), (1, 4.5)]",
          "total = sum(qty * price for qty, price in cart)   # no list built"
        ]
      },
      {
        "label": "Unpack while you build (3.15)",
        "code": [
          "rows = [[1, 2], [3], []]",
          "[*row for row in rows]              # [1, 2, 3]",
          "layers = [{\"theme\": \"light\", \"size\": 12}, {\"theme\": \"dark\"}]",
          "{**layer for layer in layers}       # {'theme': 'dark', 'size': 12}: the last one wins"
        ]
      }
    ],
    "terms": [
      [
        "Generator expression",
        "Like a list comprehension in round brackets. It yields items on demand, so it uses little memory."
      ]
    ],
    "mistakes": [
      "Packing side effects (print, writes) into a comprehension: use a normal loop.",
      "Nesting more than two levels: readers lose track. Use loops or helper functions."
    ],
    "tip": "If a comprehension needs more than one condition, a normal loop is often clearer.",
    "docs": {
      "label": "Tutorial: list comprehensions",
      "url": "https://docs.python.org/3/tutorial/datastructures.html#list-comprehensions"
    }
  },
  {
    "id": "functions",
    "title": "Functions",
    "group": "Structure",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "Name a piece of work, give it inputs (parameters) and return a result. Functions are values too: you can pass them to other functions.",
    "blocks": [
      {
        "label": "Define and call",
        "code": [
          "def greet(name: str, greeting: str = \"Hi\") -> str:",
          "    \"\"\"Return a greeting for name.\"\"\"   # docstring",
          "    return f\"{greeting}, {name}!\"",
          "",
          "greet(\"Asha\")                   # 'Hi, Asha!'",
          "greet(\"Asha\", greeting=\"Hey\")   # keyword argument"
        ]
      },
      {
        "label": "Flexible arguments",
        "code": [
          "def total(*prices, tax=1.0, **options):",
          "    # prices is a tuple, options a dict of extra keywords",
          "    return round(sum(prices) * tax, 2)",
          "",
          "total(10, 20, tax=1.18)      # 35.4",
          "def move(x, y, /, *, speed=1):   # x, y positional only; speed keyword only",
          "    return (x * speed, y * speed)",
          "move(1, 2, speed=3)"
        ]
      },
      {
        "label": "Spread values into a call",
        "code": [
          "def label(item, price, currency=\"INR\"):",
          "    return f\"{item}: {price} {currency}\"",
          "",
          "row, options = (\"pen\", 10), {\"currency\": \"USD\"}",
          "label(*row, **options)       # 'pen: 10 USD'"
        ]
      },
      {
        "label": "Functions as values",
        "code": [
          "def apply(f, values):",
          "    return [f(v) for v in values]",
          "apply(str.upper, [\"a\", \"b\"])   # ['A', 'B']",
          "double = lambda x: x * 2",
          "sorted([\"pear\", \"fig\"], key=len)   # ['fig', 'pear']"
        ]
      },
      {
        "label": "Tell “not given” from None (3.15)",
        "code": [
          "MISSING = sentinel(\"MISSING\")   # built in; shows its own name",
          "",
          "def find(stock, item, default=MISSING):",
          "    if item in stock:",
          "        return stock[item]",
          "    if default is MISSING:",
          "        raise KeyError(item)",
          "    return default",
          "",
          "find({\"pens\": 12}, \"pens\")      # 12",
          "find({\"pens\": 12}, \"ink\", 0)    # 0"
        ]
      },
      {
        "label": "Scope",
        "code": [
          "count = 0",
          "def bump():",
          "    global count        # rarely needed; prefer returning a value",
          "    count += 1",
          "def counter():",
          "    n = 0",
          "    def step():",
          "        nonlocal n      # the n of the enclosing function",
          "        n += 1",
          "        return n",
          "    return step",
          "step = counter()",
          "step(), step()          # (1, 2): n is remembered"
        ]
      },
      {
        "label": "Docstrings you can read back",
        "code": [
          "def area(width, height):",
          "    \"\"\"Return the area of a rectangle.\"\"\"",
          "    return width * height",
          "",
          "area.__doc__                 # 'Return the area of a rectangle.'",
          "help(area)                   # the same text, with the signature"
        ]
      },
      {
        "label": "A function that calls itself",
        "code": [
          "def count_files(folder):",
          "    if not isinstance(folder, list):",
          "        return 1             # a file: stop here",
          "    return sum(count_files(item) for item in folder)",
          "",
          "count_files([\"a.py\", [\"b.py\", [\"c.py\"]]])   # 3"
        ]
      }
    ],
    "terms": [
      [
        "Parameter / argument",
        "A parameter is the name in the definition; an argument is the value you pass in the call."
      ],
      [
        "Docstring",
        "The string right under def. Tools and help() show it."
      ],
      [
        "Closure",
        "An inner function that remembers names from the function it was created in."
      ]
    ],
    "mistakes": [
      "def add(item, items=[]): the default list is created once and shared by every call. Use items=None, then if items is None: items = [] inside.",
      "Forgetting return: the function then returns None."
    ],
    "inPractice": "Small functions with one job, type hints and a docstring are easier to test and review. Most teams cap function length informally and flag deep nesting in review.",
    "docs": {
      "label": "Tutorial: defining functions",
      "url": "https://docs.python.org/3/tutorial/controlflow.html#defining-functions"
    }
  },
  {
    "id": "classes",
    "title": "Classes",
    "group": "Structure",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "A class bundles data (attributes) and behaviour (methods). Each object made from it is an instance with its own data.",
    "blocks": [
      {
        "label": "Class, instance, inheritance",
        "code": [
          "class Pet:",
          "    species = \"unknown\"           # class attribute, shared",
          "",
          "    def __init__(self, name):",
          "        self.name = name          # instance attribute",
          "",
          "    def speak(self):",
          "        return f\"{self.name} makes a sound\"",
          "",
          "class Dog(Pet):",
          "    species = \"dog\"",
          "    def speak(self):",
          "        return f\"{self.name} says woof\"",
          "",
          "Dog(\"Milo\").speak()            # 'Milo says woof'",
          "isinstance(Dog(\"Milo\"), Pet)   # True"
        ]
      },
      {
        "label": "Extend a parent with super()",
        "code": [
          "class Ticket:",
          "    def __init__(self, title):",
          "        self.title = title",
          "",
          "    def summary(self):",
          "        return self.title",
          "",
          "class Bug(Ticket):",
          "    def __init__(self, title, severity):",
          "        super().__init__(title)       # let the parent set its part",
          "        self.severity = severity",
          "",
          "    def summary(self):",
          "        return f\"[{self.severity}] {super().summary()}\"",
          "",
          "board = [Ticket(\"Add search\"), Bug(\"Crash on save\", \"high\")]",
          "[t.summary() for t in board]   # ['Add search', '[high] Crash on save']"
        ]
      },
      {
        "label": "Properties and special methods",
        "code": [
          "class Account:",
          "    def __init__(self, owner, balance=0):",
          "        self.owner = owner",
          "        self._balance = balance      # leading _ means internal",
          "",
          "    @property",
          "    def balance(self):",
          "        return self._balance",
          "",
          "    def __repr__(self):",
          "        return f\"Account({self.owner!r}, {self._balance})\"",
          "",
          "    def __eq__(self, other):",
          "        return isinstance(other, Account) and self.owner == other.owner",
          "",
          "Account(\"Ben\", 50)             # Account('Ben', 50)"
        ]
      },
      {
        "label": "classmethod and staticmethod",
        "code": [
          "class Temperature:",
          "    def __init__(self, celsius):",
          "        self.celsius = celsius",
          "    @classmethod",
          "    def from_fahrenheit(cls, f):     # alternative constructor",
          "        return cls((f - 32) * 5 / 9)",
          "    @staticmethod",
          "    def is_valid(c):",
          "        return c > -273.15",
          "Temperature.from_fahrenheit(212).celsius   # 100.0"
        ]
      }
    ],
    "terms": [
      [
        "self",
        "The instance the method was called on. Python passes it automatically."
      ],
      [
        "Dunder method",
        "A \"double underscore\" method like __init__ or __repr__ that Python calls for you."
      ],
      [
        "Composition",
        "Building a class out of other objects it holds, instead of inheriting from them."
      ],
      [
        "Polymorphism",
        "Different classes answer the same method call in their own way, so the caller does not need to know which class it has."
      ]
    ],
    "mistakes": [
      "Deep inheritance trees. Prefer composition and small classes.",
      "Forgetting self as the first parameter of a method."
    ],
    "inPractice": "For classes that mostly hold data, use @dataclass (or Pydantic at system boundaries). Keep business rules in plain methods that are easy to unit-test.",
    "docs": {
      "label": "Tutorial: classes",
      "url": "https://docs.python.org/3/tutorial/classes.html"
    }
  },
  {
    "id": "exceptions",
    "title": "Errors and exceptions",
    "group": "Structure",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "An exception stops normal flow and travels up the call stack until something handles it. Catch only the errors you expect and can do something about.",
    "blocks": [
      {
        "label": "try, except, else, finally",
        "code": [
          "text = \"4x\"",
          "try:",
          "    age = int(text)",
          "except ValueError as err:",
          "    print(\"Please type a number:\", err)",
          "else:",
          "    print(\"Thanks!\")           # only when no error",
          "finally:",
          "    print(\"Always runs\")      # clean-up"
        ]
      },
      {
        "label": "One handler for several errors",
        "code": [
          "def share(total, people):",
          "    try:",
          "        return int(total) / int(people)",
          "    except (ValueError, ZeroDivisionError) as err:",
          "        return f\"Cannot split: {type(err).__name__}\"",
          "",
          "share(\"90\", \"3\")     # 30.0",
          "share(\"90\", \"0\")     # 'Cannot split: ZeroDivisionError'",
          "share(\"90\", \"two\")   # 'Cannot split: ValueError'"
        ]
      },
      {
        "label": "Without brackets (3.14+)",
        "code": [
          "def to_int(text):",
          "    try:",
          "        return int(text)",
          "    except ValueError, TypeError:   # with “as err” the brackets must stay",
          "        return None",
          "",
          "to_int(\"7\"), to_int(\"ten\"), to_int(None)   # (7, None, None)"
        ]
      },
      {
        "label": "Raise and chain",
        "code": [
          "class PaymentError(Exception):",
          "    \"\"\"Raised when a payment cannot be made.\"\"\"",
          "",
          "def charge(amount):",
          "    if amount <= 0:",
          "        raise ValueError(\"amount must be positive\")",
          "    try:",
          "        1 / 0",
          "    except ZeroDivisionError as err:",
          "        raise PaymentError(\"gateway failed\") from err   # keeps the cause"
        ]
      },
      {
        "label": "Several at once",
        "code": [
          "try:",
          "    raise ExceptionGroup(\"batch\", [ValueError(\"a\"), TypeError(\"b\")])",
          "except* ValueError:",
          "    print(\"one value error\")",
          "except* TypeError:",
          "    print(\"one type error\")"
        ]
      }
    ],
    "table": [
      [
        "ValueError",
        "right type, wrong value: int(\"abc\")"
      ],
      [
        "TypeError",
        "wrong type: \"a\" + 1"
      ],
      [
        "KeyError / IndexError",
        "missing dict key / list position"
      ],
      [
        "AttributeError",
        "object has no such attribute"
      ],
      [
        "FileNotFoundError",
        "path does not exist"
      ],
      [
        "ZeroDivisionError",
        "dividing by zero"
      ]
    ],
    "terms": [
      [
        "Traceback",
        "The report Python prints for an unhandled error. Read the last line first, then the lines above it from the bottom up."
      ],
      [
        "Exception chaining",
        "raise ... from err keeps the original error so the traceback shows both."
      ]
    ],
    "mistakes": [
      "except Exception: pass hides bugs and typos. A bare except: is worse, because it also catches Ctrl+C.",
      "Catching an error only to print it and carry on with bad data."
    ],
    "inPractice": "Define a few domain exceptions (PaymentError, NotFound) and convert them at the edge of the system, for example into HTTP status codes in a FastAPI handler.",
    "tip": "Avoid a bare except: it also hides typos and Ctrl+C.",
    "docs": {
      "label": "Tutorial: errors and exceptions",
      "url": "https://docs.python.org/3/tutorial/errors.html"
    }
  },
  {
    "id": "type-hints",
    "title": "Type hints",
    "group": "Advanced Python",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "Type hints describe what a function takes and returns. Python does not enforce them at run time; a type checker (mypy, pyright) and your editor use them to catch mistakes before the code runs.",
    "blocks": [
      {
        "label": "Basics",
        "code": [
          "def area(width: float, height: float) -> float:",
          "    return width * height",
          "",
          "names: list[str] = []",
          "scores: dict[str, int] = {\"asha\": 90}",
          "point: tuple[int, int] = (3, 4)",
          "maybe: int | None = None        # older code writes Optional[int]"
        ]
      },
      {
        "label": "Useful typing tools",
        "code": [
          "from collections.abc import Callable",
          "from typing import Literal, Protocol, TypedDict",
          "",
          "Mode = Literal[\"read\", \"write\"]",
          "",
          "class User(TypedDict):",
          "    name: str",
          "    age: int",
          "",
          "class Greeter(Protocol):          # structural: any object with greet()",
          "    def greet(self) -> str: ...",
          "",
          "Handler = Callable[[str], None]   # a function taking str, returning None"
        ]
      },
      {
        "label": "Generics",
        "code": [
          "def first[T](items: list[T]) -> T:",
          "    return items[0]",
          "",
          "first([1, 2, 3])        # checker knows this is int"
        ]
      },
      {
        "label": "Check types (terminal)",
        "code": [
          "pip install mypy",
          "mypy src/"
        ],
        "shell": true
      }
    ],
    "terms": [
      [
        "Type checker",
        "A tool that reads your hints and reports mismatches without running the code."
      ],
      [
        "Protocol",
        "Describes the methods an object must have, without requiring it to inherit from anything (\"duck typing\" made checkable)."
      ],
      [
        "Generic",
        "A function or class that works for any type T while keeping track of which one."
      ]
    ],
    "mistakes": [
      "Believing hints validate data at run time: they do not. Validate input from users and APIs with Pydantic or explicit checks.",
      "Annotating everything as Any, which switches the checker off."
    ],
    "inPractice": "Most production codebases run a type checker in CI. FastAPI and Pydantic read the same hints to validate requests and generate API docs.",
    "docs": {
      "label": "typing module",
      "url": "https://docs.python.org/3/library/typing.html"
    }
  },
  {
    "id": "dataclasses",
    "title": "Dataclasses",
    "group": "Advanced Python",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "@dataclass writes __init__, __repr__ and __eq__ for classes that mainly hold data, from their annotated fields.",
    "blocks": [
      {
        "label": "Define and use",
        "code": [
          "from dataclasses import dataclass, field, asdict",
          "",
          "@dataclass",
          "class Item:",
          "    name: str",
          "    price: float",
          "    tags: list[str] = field(default_factory=list)   # safe mutable default",
          "",
          "pen = Item(\"pen\", 10.0)",
          "pen                      # Item(name='pen', price=10.0, tags=[])",
          "pen == Item(\"pen\", 10.0) # True",
          "asdict(pen)              # plain dict, e.g. for JSON"
        ]
      },
      {
        "label": "Frozen, ordered, validated",
        "code": [
          "@dataclass(frozen=True, order=True)",
          "class Version:",
          "    major: int",
          "    minor: int = 0",
          "",
          "    def __post_init__(self):",
          "        if self.major < 0:",
          "            raise ValueError(\"major must be >= 0\")",
          "",
          "sorted([Version(2), Version(1, 5)])   # compares field by field",
          "from dataclasses import replace",
          "replace(Version(1), minor=2)          # copy with a change"
        ]
      }
    ],
    "terms": [
      [
        "frozen",
        "Instances cannot be changed after creation, and they become hashable."
      ],
      [
        "default_factory",
        "A function called to make a fresh default for each instance, needed for lists and dicts."
      ]
    ],
    "mistakes": [
      "tags: list = [] in a dataclass: Python raises an error because mutable defaults would be shared. Use field(default_factory=list)."
    ],
    "inPractice": "Use dataclasses for internal data. At system boundaries (API requests, config files) teams usually choose Pydantic, which also validates and converts types.",
    "docs": {
      "label": "dataclasses module",
      "url": "https://docs.python.org/3/library/dataclasses.html"
    }
  },
  {
    "id": "enums",
    "title": "Enums",
    "group": "Advanced Python",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "An Enum is a fixed set of named values, such as order states. It replaces magic strings, so a typo becomes an error instead of a silent bug.",
    "blocks": [
      {
        "label": "Enum and StrEnum",
        "code": [
          "from enum import Enum, StrEnum, auto",
          "",
          "class Status(StrEnum):         # members are also strings",
          "    PENDING = auto()            # value 'pending'",
          "    PAID = auto()",
          "    SHIPPED = auto()",
          "",
          "Status.PAID                    # <Status.PAID: 'paid'>",
          "Status(\"paid\") is Status.PAID  # True: look up by value",
          "[s.value for s in Status]      # ['pending', 'paid', 'shipped']",
          "",
          "class Color(Enum):",
          "    RED = 1",
          "    GREEN = 2",
          "Color.RED.name, Color.RED.value   # ('RED', 1)"
        ]
      }
    ],
    "mistakes": [
      "Comparing an Enum to a raw value (Color.RED == 1 is False). Compare members, or use StrEnum/IntEnum when you need raw comparisons."
    ],
    "docs": {
      "label": "enum module",
      "url": "https://docs.python.org/3/library/enum.html"
    }
  },
  {
    "id": "iterators-generators",
    "title": "Iterators and generators",
    "group": "Advanced Python",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "A generator function uses yield to produce values one at a time, pausing between them. It handles large or endless data without loading everything into memory.",
    "blocks": [
      {
        "label": "yield",
        "code": [
          "def countdown(n):",
          "    while n > 0:",
          "        yield n          # hand back a value, pause here",
          "        n -= 1",
          "",
          "list(countdown(3))       # [3, 2, 1]",
          "gen = countdown(2)",
          "next(gen), next(gen)     # (2, 1); next(gen) again raises StopIteration"
        ]
      },
      {
        "label": "Pipelines",
        "code": [
          "def read_lines(lines):",
          "    for line in lines:",
          "        yield line.strip()",
          "",
          "def non_empty(lines):",
          "    return (l for l in lines if l)",
          "",
          "raw = [\"a\\n\", \"\\n\", \"b\\n\"]",
          "list(non_empty(read_lines(raw)))   # ['a', 'b']",
          "",
          "def chain(*parts):",
          "    for part in parts:",
          "        yield from part       # delegate to another iterable",
          "list(chain([1], (2, 3)))   # [1, 2, 3]"
        ]
      }
    ],
    "terms": [
      [
        "Iterator",
        "An object that returns the next item with next() and raises StopIteration when done."
      ],
      [
        "Lazy evaluation",
        "Work happens only when the next value is asked for."
      ]
    ],
    "mistakes": [
      "Iterating a generator twice: it is used up after the first pass. Make a new one or store a list.",
      "Calling len() on a generator: it has no length."
    ],
    "inPractice": "Generators are the usual way to stream large files, database rows or API pages in data pipelines without running out of memory.",
    "docs": {
      "label": "Tutorial: generators",
      "url": "https://docs.python.org/3/tutorial/classes.html#generators"
    }
  },
  {
    "id": "decorators",
    "title": "Decorators",
    "group": "Advanced Python",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "A decorator wraps a function to add behaviour (timing, retries, caching, access checks) without changing the function's code. @name above def is shorthand for func = name(func).",
    "blocks": [
      {
        "label": "Write one",
        "code": [
          "import functools, time",
          "",
          "def timed(func):",
          "    @functools.wraps(func)            # keep the name, docstring etc.",
          "    def wrapper(*args, **kwargs):",
          "        start = time.perf_counter()",
          "        try:",
          "            return func(*args, **kwargs)",
          "        finally:",
          "            print(f\"{func.__name__} took {time.perf_counter() - start:.3f}s\")",
          "    return wrapper",
          "",
          "@timed",
          "def slow_add(a, b):",
          "    return a + b",
          "",
          "slow_add(2, 3)"
        ]
      },
      {
        "label": "With arguments",
        "code": [
          "def retry(times):",
          "    if times < 1:             # zero tries would return None",
          "        raise ValueError(\"times must be >= 1\")",
          "",
          "    def decorate(func):",
          "        @functools.wraps(func)",
          "        def wrapper(*args, **kwargs):",
          "            for attempt in range(times):",
          "                try:",
          "                    return func(*args, **kwargs)",
          "                except ConnectionError:",
          "                    if attempt == times - 1:",
          "                        raise",
          "        return wrapper",
          "    return decorate",
          "",
          "@retry(times=3)",
          "def fetch():",
          "    return \"ok\""
        ]
      },
      {
        "label": "Built-in decorators",
        "code": [
          "from functools import cache",
          "",
          "@cache                      # remember results per argument",
          "def fib(n):",
          "    return n if n < 2 else fib(n - 1) + fib(n - 2)",
          "",
          "fib(80)                     # instant"
        ]
      }
    ],
    "terms": [
      [
        "Higher-order function",
        "A function that takes or returns another function. Decorators are one."
      ],
      [
        "Memoisation",
        "Caching a function's results by its arguments, as @cache does."
      ]
    ],
    "mistakes": [
      "Forgetting @functools.wraps, which copies the function's metadata (__name__, __doc__, __qualname__) onto the wrapper and sets __wrapped__. Without it, logging, help() and introspection see \"wrapper\" instead of the real function. It does not change stack tracebacks: they show the wrapper frame either way.",
      "Using @cache on functions with side effects or on methods of long-lived objects (it keeps them in memory)."
    ],
    "inPractice": "Frameworks use decorators heavily: @app.get in FastAPI registers a route, @pytest.fixture registers a test fixture.",
    "docs": {
      "label": "Glossary: decorator",
      "url": "https://docs.python.org/3/glossary.html#term-decorator"
    }
  },
  {
    "id": "context-managers",
    "title": "Context managers",
    "group": "Advanced Python",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "with runs set-up code, your block, then clean-up code, even if the block raises an error. Files, locks, database transactions and timers all use it.",
    "blocks": [
      {
        "label": "Write one with contextlib",
        "code": [
          "from contextlib import contextmanager, suppress",
          "import time",
          "",
          "@contextmanager",
          "def timer(label):",
          "    start = time.perf_counter()",
          "    try:",
          "        yield                     # your with-block runs here",
          "    finally:",
          "        print(f\"{label}: {time.perf_counter() - start:.3f}s\")",
          "",
          "with timer(\"report\"):",
          "    total = sum(range(100_000))",
          "",
          "with suppress(FileNotFoundError):   # ignore one expected error",
          "    open(\"missing.txt\")"
        ]
      },
      {
        "label": "As a class",
        "code": [
          "class Transaction:",
          "    def __enter__(self):",
          "        print(\"begin\")",
          "        return self",
          "    def __exit__(self, exc_type, exc, tb):",
          "        print(\"rollback\" if exc_type else \"commit\")",
          "        return False              # do not swallow the error",
          "",
          "with Transaction():",
          "    pass"
        ]
      }
    ],
    "terms": [
      [
        "Clean-up guarantee",
        "__exit__ (or the code after yield in a finally) always runs, so resources are released."
      ]
    ],
    "mistakes": [
      "Opening files or connections without with and forgetting to close them, which leaks resources under load."
    ],
    "docs": {
      "label": "contextlib module",
      "url": "https://docs.python.org/3/library/contextlib.html"
    }
  },
  {
    "id": "functional-tools",
    "title": "Sorting, lambda and functools",
    "group": "Advanced Python",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "Small tools for working with functions: sort by any key, transform and filter, and build new functions from old ones.",
    "blocks": [
      {
        "label": "Sort by a key",
        "code": [
          "people = [{\"name\": \"Ben\", \"age\": 31}, {\"name\": \"Asha\", \"age\": 25}]",
          "sorted(people, key=lambda p: p[\"age\"])",
          "from operator import itemgetter",
          "sorted(people, key=itemgetter(\"name\"))",
          "sorted([\"b\", \"A\", \"c\"], key=str.lower)   # case-insensitive",
          "max(people, key=lambda p: p[\"age\"])[\"name\"]   # 'Ben'"
        ]
      },
      {
        "label": "map, filter, functools",
        "code": [
          "list(map(int, [\"1\", \"2\"]))          # [1, 2]",
          "list(filter(None, [0, 1, \"\", \"a\"]))  # [1, 'a']: drops falsy",
          "from functools import partial, reduce",
          "parse_hex = partial(int, base=16)",
          "parse_hex(\"ff\")                      # 255",
          "reduce(lambda a, b: a * b, [1, 2, 3, 4])   # 24"
        ]
      }
    ],
    "mistakes": [
      "Long lambdas: if it needs more than one expression, write a def with a name.",
      "Using map/filter where a comprehension reads more clearly."
    ],
    "docs": {
      "label": "Sorting how-to",
      "url": "https://docs.python.org/3/howto/sorting.html"
    }
  },
  {
    "id": "collections-itertools",
    "title": "collections and itertools",
    "group": "Advanced Python",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "Standard-library containers and iterator tools that save you from writing common loops by hand.",
    "blocks": [
      {
        "label": "collections",
        "code": [
          "from collections import Counter, defaultdict, deque, OrderedDict",
          "",
          "Counter([\"a\", \"b\", \"a\"])          # Counter({'a': 2, 'b': 1})",
          "d = defaultdict(int); d[\"x\"] += 1   # no KeyError",
          "q = deque(maxlen=3)                # fast at both ends",
          "for n in range(5):",
          "    q.append(n)",
          "list(q)                            # [2, 3, 4]: keeps the last 3"
        ]
      },
      {
        "label": "itertools",
        "code": [
          "from itertools import chain, groupby, islice, product, batched",
          "",
          "list(chain([1, 2], [3]))           # [1, 2, 3]",
          "list(islice(range(100), 3))        # [0, 1, 2]",
          "list(product(\"ab\", [1, 2]))        # [('a', 1), ('a', 2), ('b', 1), ('b', 2)]",
          "list(batched(range(5), 2))         # [(0, 1), (2, 3), (4,)]",
          "words = sorted([\"apple\", \"avocado\", \"fig\"])",
          "{k: list(g) for k, g in groupby(words, key=lambda w: w[0])}"
        ]
      }
    ],
    "mistakes": [
      "Using groupby on unsorted data: it groups only neighbouring items. Sort by the same key first."
    ],
    "docs": {
      "label": "itertools module",
      "url": "https://docs.python.org/3/library/itertools.html"
    }
  },
  {
    "id": "async",
    "title": "Async and await",
    "group": "Advanced Python",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "asyncio runs many waiting tasks (network calls, database queries) on one thread. While one task waits, another runs. It speeds up I/O-bound work, not heavy calculations.",
    "blocks": [
      {
        "label": "Run tasks concurrently",
        "code": [
          "import asyncio",
          "",
          "async def fetch(name, delay):",
          "    await asyncio.sleep(delay)        # stands in for a network call",
          "    return f\"{name} done\"",
          "",
          "async def main():",
          "    results = await asyncio.gather(fetch(\"a\", 0.2), fetch(\"b\", 0.1))",
          "    return results                    # both finish in about 0.2s, not 0.3s",
          "",
          "asyncio.run(main())"
        ]
      },
      {
        "label": "Timeouts and task groups",
        "code": [
          "async def main2():",
          "    async with asyncio.timeout(1):",
          "        async with asyncio.TaskGroup() as tg:",
          "            t1 = tg.create_task(fetch(\"x\", 0.1))",
          "            t2 = tg.create_task(fetch(\"y\", 0.1))",
          "    return t1.result(), t2.result()",
          "",
          "asyncio.run(main2())"
        ]
      },
      {
        "label": "Take the first answer, stop the rest (3.15)",
        "code": [
          "async def first_answer():",
          "    answers = []",
          "    async with asyncio.TaskGroup() as tg:",
          "        async def ask(name, delay):",
          "            answers.append(await fetch(name, delay))",
          "            tg.cancel()                  # ends the group quietly, no error",
          "        tg.create_task(ask(\"near\", 0.1))",
          "        tg.create_task(ask(\"far\", 5))",
          "    return answers",
          "",
          "asyncio.run(first_answer())   # ['near done']"
        ]
      }
    ],
    "terms": [
      [
        "Coroutine",
        "What an async def function returns. It runs only when awaited or scheduled."
      ],
      [
        "Event loop",
        "The scheduler that switches between tasks whenever one awaits."
      ],
      [
        "I/O-bound / CPU-bound",
        "I/O-bound work waits on networks or disks; CPU-bound work keeps the processor busy."
      ]
    ],
    "mistakes": [
      "Calling a blocking function (time.sleep, requests.get) inside async code: it freezes every task. Use async libraries (httpx) or asyncio.to_thread.",
      "Forgetting await, which gives you a coroutine object instead of a result."
    ],
    "inPractice": "FastAPI endpoints can be async def. Use async when the endpoint calls other services or databases with async drivers; use plain def when it calls blocking libraries, because FastAPI runs plain def endpoints in a thread pool.",
    "docs": {
      "label": "asyncio module",
      "url": "https://docs.python.org/3/library/asyncio.html"
    }
  },
  {
    "id": "concurrency",
    "title": "Threads and processes",
    "group": "Advanced Python",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "concurrent.futures runs work in parallel with a thread pool (for I/O) or a process pool (for CPU-heavy work that must use several cores).",
    "blocks": [
      {
        "label": "Thread and process pools",
        "code": [
          "from concurrent.futures import ThreadPoolExecutor, ProcessPoolExecutor",
          "",
          "def square(n):",
          "    return n * n",
          "",
          "with ThreadPoolExecutor(max_workers=4) as pool:",
          "    results = list(pool.map(square, range(5)))   # [0, 1, 4, 9, 16]",
          "",
          "if __name__ == \"__main__\":                 # required for processes",
          "    with ProcessPoolExecutor() as pool:",
          "        print(sum(pool.map(square, range(1000))))"
        ]
      }
    ],
    "terms": [
      [
        "GIL",
        "The Global Interpreter Lock lets only one thread run Python code at a time in standard CPython, so threads speed up waiting, not calculating. A separate free-threaded build without it arrived as an experiment in Python 3.13 and is officially supported since 3.14."
      ],
      [
        "Race condition",
        "A bug where the result depends on which thread runs first. Protect shared data with a Lock or avoid sharing."
      ]
    ],
    "mistakes": [
      "Using threads to speed up pure-Python calculations on the standard build; use processes or a library written in C (NumPy)."
    ],
    "docs": {
      "label": "concurrent.futures module",
      "url": "https://docs.python.org/3/library/concurrent.futures.html"
    }
  },
  {
    "id": "files",
    "title": "Files and paths",
    "group": "Working with code",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "with open(...) reads or writes a file and always closes it. pathlib.Path handles file paths the same way on Windows, macOS and Linux.",
    "blocks": [
      {
        "label": "Read and write text",
        "code": [
          "with open(\"notes.txt\", encoding=\"utf-8\") as f:",
          "    for line in f:                  # one line at a time, low memory",
          "        print(line.rstrip())",
          "",
          "with open(\"log.txt\", \"a\", encoding=\"utf-8\") as f:",
          "    f.write(\"Saved\\n\")"
        ]
      },
      {
        "label": "Read a line, the rest, or a list",
        "code": [
          "with open(\"notes.txt\", encoding=\"utf-8\") as f:",
          "    title = f.readline().rstrip()    # the first line only",
          "    rest = f.read()                  # everything after it",
          "",
          "with open(\"notes.txt\", encoding=\"utf-8\") as f:",
          "    rows = f.read().splitlines()     # a list without the \\n endings",
          "",
          "try:",
          "    open(\"notes.txt\", \"x\", encoding=\"utf-8\")   # \"x\" never overwrites",
          "except FileExistsError:",
          "    print(\"Already there, left alone\")"
        ]
      },
      {
        "label": "pathlib",
        "code": [
          "from pathlib import Path",
          "",
          "base = Path(\"data\")",
          "report = base / \"2026\" / \"report.csv\"   # join with /",
          "report.name, report.stem, report.suffix  # ('report.csv', 'report', '.csv')",
          "report.parent                            # data/2026",
          "Path(\"tmp_demo\").mkdir(exist_ok=True)",
          "p = Path(\"tmp_demo\") / \"hello.txt\"",
          "p.write_text(\"hi\", encoding=\"utf-8\")",
          "p.read_text(encoding=\"utf-8\")            # 'hi'",
          "sorted(Path(\"tmp_demo\").glob(\"*.txt\"))   # find files",
          "p.unlink(); Path(\"tmp_demo\").rmdir()"
        ]
      },
      {
        "label": "Where am I?",
        "code": [
          "Path.cwd()                      # the folder you started Python from",
          "Path(\"notes.txt\").resolve()     # the full path",
          "Path(\"notes.txt\").exists()      # True",
          "# In a script, Path(__file__).parent is the folder the script is in."
        ]
      }
    ],
    "table": [
      [
        "\"r\"",
        "read (default)"
      ],
      [
        "\"w\"",
        "write; replaces the file"
      ],
      [
        "\"a\"",
        "append to the end"
      ],
      [
        "\"x\"",
        "create; fails if the file exists"
      ],
      [
        "\"rb\", \"wb\"",
        "binary, for images and other bytes"
      ],
      [
        "\"r+\", \"w+\", \"a+\"",
        "read and write: keep the file, empty it first, or add to the end"
      ]
    ],
    "mistakes": [
      "Relying on the default encoding in code that others run. It is UTF-8 since Python 3.15, but older versions use the one of the operating system, which can break non-English text. encoding=\"utf-8\" is right on all of them.",
      "Building paths with string + \"/\": use Path and /."
    ],
    "docs": {
      "label": "pathlib module",
      "url": "https://docs.python.org/3/library/pathlib.html"
    }
  },
  {
    "id": "json-csv",
    "title": "JSON and CSV",
    "group": "Working with code",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "json turns Python dicts and lists into text and back; csv reads and writes spreadsheet-style rows.",
    "blocks": [
      {
        "label": "JSON",
        "code": [
          "import json",
          "",
          "order = {\"id\": 7, \"items\": [\"pen\"], \"paid\": True}",
          "text = json.dumps(order, indent=2)      # dict to JSON text",
          "json.loads(text)[\"items\"]               # ['pen']",
          "json.dumps({\"price\": 4.5}, sort_keys=True)"
        ]
      },
      {
        "label": "CSV with DictReader",
        "code": [
          "import csv, io",
          "",
          "data = io.StringIO(\"name,qty\\npen,3\\npad,2\\n\")   # stands in for a file",
          "rows = list(csv.DictReader(data))",
          "rows[0]                                 # {'name': 'pen', 'qty': '3'}",
          "sum(int(r[\"qty\"]) for r in rows)        # 5: CSV values are strings",
          "",
          "out = io.StringIO()",
          "writer = csv.DictWriter(out, fieldnames=[\"name\", \"qty\"])",
          "writer.writeheader()",
          "writer.writerows(rows)"
        ]
      }
    ],
    "terms": [
      [
        "Serialise",
        "Turn an object into text or bytes so it can be stored or sent; deserialise is the reverse."
      ]
    ],
    "mistakes": [
      "Opening a CSV file without newline=\"\" when writing on Windows, which adds blank lines.",
      "Forgetting that every CSV value is a string until you convert it."
    ],
    "inPractice": "For large tabular data, teams usually move to pandas or Polars, and to Parquet files instead of CSV.",
    "docs": {
      "label": "json module",
      "url": "https://docs.python.org/3/library/json.html"
    }
  },
  {
    "id": "sqlite",
    "title": "SQLite databases",
    "group": "Working with code",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "SQLite is a whole database in one file, and Python brings it along. Use it when a CSV file is no longer enough: you can ask questions, change single rows, and save several changes together or not at all.",
    "blocks": [
      {
        "label": "Create, insert, ask",
        "code": [
          "import sqlite3",
          "",
          "db = sqlite3.connect(\":memory:\")   # or a file such as \"shop.db\"",
          "db.execute(\"CREATE TABLE products (name TEXT PRIMARY KEY, price REAL NOT NULL)\")",
          "db.executemany(\"INSERT INTO products VALUES (?, ?)\", [(\"kettle\", 32.5), (\"mug\", 8.0)])",
          "db.commit()                        # without it, the changes are lost",
          "",
          "db.execute(\"SELECT name FROM products WHERE price < ?\", (10,)).fetchall()   # [('mug',)]",
          "db.execute(\"SELECT COUNT(*) FROM products\").fetchone()[0]                    # 2"
        ]
      },
      {
        "label": "Read columns by name",
        "code": [
          "db.row_factory = sqlite3.Row",
          "",
          "for row in db.execute(\"SELECT name, price FROM products ORDER BY price\"):",
          "    print(row[\"name\"], row[\"price\"])"
        ]
      },
      {
        "label": "All or nothing",
        "code": [
          "try:",
          "    with db:                       # commits at the end, or undoes everything after an error",
          "        db.execute(\"UPDATE products SET price = 9.0 WHERE name = 'mug'\")",
          "        db.execute(\"INSERT INTO products VALUES ('mug', 7.0)\")   # the name exists already",
          "except sqlite3.IntegrityError:",
          "    print(\"nothing was changed\")",
          "",
          "db.execute(\"SELECT price FROM products WHERE name = 'mug'\").fetchone()[0]    # 8.0",
          "db.close()                         # with db: does not close it"
        ]
      }
    ],
    "table": [
      [
        "?",
        "A place for a value. Pass the values as a tuple or list"
      ],
      [
        ":name",
        "A named place. Pass a dict"
      ],
      [
        "fetchone()",
        "The next row, or None"
      ],
      [
        "fetchall()",
        "All rows that are left, as a list"
      ],
      [
        "lastrowid",
        "The number of the row just inserted, on the cursor that execute returns"
      ]
    ],
    "terms": [
      [
        "SQL injection",
        "Text from a user that becomes part of the command. Placeholders prevent it, because values never mix with the SQL."
      ],
      [
        "Transaction",
        "Changes that are saved together, or not at all."
      ],
      [
        "Primary key",
        "The column that identifies a row. No value may appear twice."
      ]
    ],
    "mistakes": [
      "Building SQL with an f-string. Always use ? and pass the values separately.",
      "Forgetting the comma in (10,): without it, that is a number and not a tuple.",
      "Forgetting commit(), so the data is gone the next time the program runs."
    ],
    "inPractice": "SQLite suits one program on one machine: tools, tests, desktop and phone apps. When several servers write at the same time, use PostgreSQL. The SQL stays nearly the same, and most of its drivers write %s where sqlite3 writes ?.",
    "docs": {
      "label": "sqlite3: databases in one file",
      "url": "https://docs.python.org/3/library/sqlite3.html"
    }
  },
  {
    "id": "dates",
    "title": "Dates and times",
    "group": "Working with code",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "datetime handles dates, times and durations. Store and compare times in UTC with a time zone attached; convert to local time only for display.",
    "blocks": [
      {
        "label": "Now, parse, format",
        "code": [
          "from datetime import datetime, date, timedelta, timezone",
          "from zoneinfo import ZoneInfo",
          "",
          "now = datetime.now(timezone.utc)              # aware: has a time zone",
          "local = now.astimezone(ZoneInfo(\"Asia/Kolkata\"))",
          "due = date(2026, 12, 31)",
          "due - date(2026, 12, 1)                       # timedelta(days=30)",
          "now + timedelta(hours=2)",
          "datetime.fromisoformat(\"2026-12-21T10:30:00+05:30\")",
          "f\"{due:%d %b %Y}\"                             # '31 Dec 2026'"
        ]
      }
    ],
    "terms": [
      [
        "Naive / aware",
        "A naive datetime has no time zone; an aware one does. Mixing them raises TypeError."
      ],
      [
        "ISO 8601",
        "The standard text format for dates and times, such as 2026-12-21T10:30:00+05:30."
      ]
    ],
    "mistakes": [
      "datetime.now() without a time zone in servers that run in different regions.",
      "Adding months with timedelta: it only knows days, seconds and smaller units."
    ],
    "docs": {
      "label": "datetime module",
      "url": "https://docs.python.org/3/library/datetime.html"
    }
  },
  {
    "id": "command-line",
    "title": "Command-line programs",
    "group": "Working with code",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "argparse turns the words after your program's name into values. It checks them, writes the --help text for you, and stops with a clear message when something is wrong.",
    "blocks": [
      {
        "label": "Arguments and options",
        "code": [
          "import argparse",
          "from pathlib import Path",
          "",
          "parser = argparse.ArgumentParser(description=\"Add up the sales in a file.\")",
          "parser.add_argument(\"file\", type=Path, help=\"the CSV file to read\")",
          "parser.add_argument(\"-c\", \"--currency\", default=\"EUR\", choices=[\"EUR\", \"INR\", \"USD\"])",
          "parser.add_argument(\"-n\", \"--limit\", type=int, default=10, help=\"rows to show\")",
          "parser.add_argument(\"-v\", \"--verbose\", action=\"store_true\")",
          "",
          "args = parser.parse_args([\"sales.csv\", \"-n\", \"3\", \"-v\"])   # parse_args() reads the real command line",
          "args.limit      # 3",
          "args.verbose    # True",
          "args.currency   # 'EUR'"
        ]
      },
      {
        "label": "One program, several commands",
        "code": [
          "parser = argparse.ArgumentParser(prog=\"shop\")",
          "commands = parser.add_subparsers(dest=\"command\", required=True)",
          "add = commands.add_parser(\"add\", help=\"add a product\")",
          "add.add_argument(\"name\")",
          "commands.add_parser(\"list\", help=\"show all products\")",
          "",
          "args = parser.parse_args([\"add\", \"kettle\"])",
          "args.command, args.name   # ('add', 'kettle')"
        ]
      },
      {
        "label": "The shape of a program",
        "code": [
          "import sys",
          "",
          "def main(argv: list[str] | None = None) -> int:",
          "    parser = argparse.ArgumentParser()",
          "    parser.add_argument(\"number\", type=int)",
          "    args = parser.parse_args(argv)   # None means the real command line",
          "    if args.number < 0:",
          "        print(\"the number must not be negative\", file=sys.stderr)",
          "        return 1                     # anything but 0 tells the shell that it failed",
          "    print(args.number * 2)",
          "    return 0",
          "",
          "main([\"21\"])     # 0",
          "# At the end of a real file:  if __name__ == \"__main__\": raise SystemExit(main())"
        ]
      },
      {
        "label": "Use it (terminal)",
        "shell": true,
        "code": [
          "python3 sales.py --help                 # written for you",
          "python3 sales.py sales.csv --limit 3",
          "python3 sales.py sales.csv > out.txt    # errors still show, because they go to stderr",
          "echo $?                                 # the exit code of the last command: 0 means fine"
        ]
      }
    ],
    "table": [
      [
        "\"file\"",
        "Must be given, found by its place"
      ],
      [
        "\"--limit\"",
        "May be given, found by its name"
      ],
      [
        "type=int",
        "Converts the text, and refuses what does not fit"
      ],
      [
        "action=\"store_true\"",
        "False, or True when the option is there"
      ],
      [
        "nargs=\"*\"",
        "Any number of values, as a list"
      ],
      [
        "required=True",
        "An option that must be given"
      ]
    ],
    "terms": [
      [
        "Exit code",
        "The number a program leaves behind. 0 means it went well, and scripts and pipelines rely on it."
      ],
      [
        "stderr",
        "A second way out for messages, so that they do not end up in the result."
      ],
      [
        "Subcommand",
        "A word that chooses what to do, as in git commit."
      ]
    ],
    "mistakes": [
      "type=bool: every text is true, even \"False\". Use action=\"store_true\".",
      "Reading a password from an option. It shows up in the history of the shell and in the list of running programs. Use an environment variable or getpass.",
      "Printing errors with a plain print, so they land in the output file."
    ],
    "inPractice": "Give main() its arguments as a parameter, and a test can call it without a terminal. For bigger tools many teams use Typer or Click, which read the options from function parameters.",
    "docs": {
      "label": "argparse tutorial",
      "url": "https://docs.python.org/3/howto/argparse.html"
    }
  },
  {
    "id": "modules",
    "title": "Modules and packages",
    "group": "Working with code",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "A module is one .py file; a package is a folder of modules. import runs a module once and gives you its names.",
    "blocks": [
      {
        "label": "Import styles",
        "code": [
          "import math",
          "from random import randint",
          "import datetime as dt          # alias",
          "",
          "math.sqrt(16)                  # 4.0",
          "randint(1, 6)                  # a dice roll"
        ]
      },
      {
        "label": "Load a module only when it is used (3.15)",
        "code": [
          "lazy import json                 # quick: nothing is loaded yet",
          "lazy from decimal import Decimal",
          "",
          "json.dumps([1, 2])               # '[1, 2]': json is loaded here",
          "Decimal(\"0.10\") * 3              # Decimal('0.30')",
          "# Only at the top level of a file, not inside a function or a try."
        ]
      },
      {
        "label": "Project layout",
        "code": [
          "# src/shop/__init__.py   marks a package",
          "# src/shop/pricing.py",
          "# src/shop/cli.py:",
          "from shop.pricing import total   # absolute import (preferred)",
          "from .pricing import total       # relative import; run with python -m shop.cli",
          "",
          "def main():",
          "    print(total([1, 2]))",
          "",
          "if __name__ == \"__main__\":       # run only when executed directly",
          "    main()"
        ],
        "noRun": "needs the shop package it describes"
      }
    ],
    "table": [
      [
        "math, statistics",
        "square roots and rounding; mean and median"
      ],
      [
        "random, secrets",
        "random picks for games and tests; safe tokens and passwords"
      ],
      [
        "datetime, zoneinfo",
        "dates, times and time zones"
      ],
      [
        "pathlib, shutil",
        "file paths; copy and move files"
      ],
      [
        "json, csv, tomllib",
        "read common data formats"
      ],
      [
        "re, textwrap",
        "search with patterns; wrap long text"
      ],
      [
        "collections, itertools",
        "counters and queues; looping tools"
      ],
      [
        "os, sys, subprocess",
        "environment variables, the interpreter, other programs"
      ]
    ],
    "terms": [
      [
        "__name__",
        "Set to \"__main__\" when a file is run directly, and to the module name when it is imported."
      ],
      [
        "Circular import",
        "Two modules importing each other at the top, which can leave names undefined. Move shared code into a third module."
      ]
    ],
    "mistakes": [
      "Naming your file after a standard module (random.py, json.py): your file then hides the real one.",
      "from module import *: it hides where names come from.",
      "Running a file inside a package by its path (python src/shop/cli.py) when it uses relative imports: that raises ImportError. Run it as a module instead."
    ],
    "docs": {
      "label": "Tutorial: modules",
      "url": "https://docs.python.org/3/tutorial/modules.html"
    }
  },
  {
    "id": "logging",
    "title": "Logging",
    "group": "Working with code",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "The logging module records what a program does, with levels, timestamps and destinations, so you can switch detail on or off without editing code.",
    "blocks": [
      {
        "label": "Set up once, log everywhere",
        "code": [
          "import logging",
          "",
          "logging.basicConfig(",
          "    level=logging.INFO,",
          "    format=\"%(asctime)s %(levelname)s %(name)s: %(message)s\",",
          ")",
          "log = logging.getLogger(__name__)   # one logger per module",
          "",
          "log.info(\"order %s paid\", 7)       # %s args: formatted only if logged",
          "log.warning(\"stock low for %s\", \"pens\")",
          "try:",
          "    1 / 0",
          "except ZeroDivisionError:",
          "    log.exception(\"could not split the bill\")   # includes the traceback"
        ]
      }
    ],
    "table": [
      [
        "DEBUG",
        "detail for developers"
      ],
      [
        "INFO",
        "normal events: started, paid, sent"
      ],
      [
        "WARNING",
        "something unexpected, still working"
      ],
      [
        "ERROR",
        "an operation failed"
      ],
      [
        "CRITICAL",
        "the program may not continue"
      ]
    ],
    "mistakes": [
      "Using print in applications: it has no levels and is hard to switch off.",
      "Logging secrets or personal data (passwords, tokens, card numbers)."
    ],
    "inPractice": "Services usually log as JSON to standard output and let the platform (Cloud Logging, CloudWatch, Azure Monitor) collect and search it.",
    "docs": {
      "label": "Logging how-to",
      "url": "https://docs.python.org/3/howto/logging.html"
    }
  },
  {
    "id": "regex",
    "title": "Regular expressions",
    "group": "Working with code",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "The re module matches text patterns. Write patterns as raw strings (r\"...\") so backslashes reach the regex engine unchanged.",
    "blocks": [
      {
        "label": "Find, search, replace",
        "code": [
          "import re",
          "",
          "re.findall(r\"\\d+\", \"3 cats, 12 dogs\")      # ['3', '12']",
          "m = re.search(r\"(\\w+)@(\\w+)\\.com\", \"mail hi@py.com\")",
          "m.group(1), m.group(2)                     # ('hi', 'py')",
          "re.sub(r\"\\s+\", \" \", \"too   many  spaces\")",
          "re.fullmatch(r\"[A-Z]{3}-\\d{4}\", \"INV-2026\") is not None   # True"
        ]
      },
      {
        "label": "Named groups and compile",
        "code": [
          "DATE = re.compile(r\"(?P<year>\\d{4})-(?P<month>\\d{2})\")",
          "DATE.search(\"due 2026-12\").group(\"year\")   # '2026'"
        ]
      },
      {
        "label": "Match only at the start (3.15)",
        "code": [
          "re.prefixmatch(r\"\\d+\", \"42 apples\").group()     # '42'",
          "re.prefixmatch(r\"\\d+\", \"apples 42\") is None     # True",
          "# The older name re.match does the same and still works."
        ]
      }
    ],
    "table": [
      [
        "\\d \\w \\s",
        "digit, word character, whitespace"
      ],
      [
        ". * + ?",
        "any char, 0 or more, 1 or more, optional"
      ],
      [
        "{2,4}",
        "between 2 and 4 times"
      ],
      [
        "^ $",
        "start and end of the string"
      ],
      [
        "[abc] [^abc]",
        "one of, none of"
      ],
      [
        "(...) (?P<name>...)",
        "capture group, named group"
      ]
    ],
    "mistakes": [
      "Using regex to parse HTML, JSON or email addresses fully: use a parser or a validation library.",
      "Forgetting the r prefix, so \\b becomes a backspace character."
    ],
    "docs": {
      "label": "Regular expression how-to",
      "url": "https://docs.python.org/3/howto/regex.html"
    }
  },
  {
    "id": "builtins",
    "title": "Handy built-ins",
    "group": "Working with code",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "Functions that are always available, no import needed. They count, add up, sort, test and convert values, such as len, sum, sorted, any, zip and isinstance. Most of them take any iterable, so one call often replaces a loop of your own.",
    "blocks": [
      {
        "label": "In action",
        "code": [
          "nums = [3, 1, 2]",
          "len(nums), sum(nums), min(nums), max(nums)",
          "sorted(nums), list(reversed(nums))",
          "any(n > 2 for n in nums), all(n > 0 for n in nums)",
          "list(zip(\"ab\", [1, 2]))       # [('a', 1), ('b', 2)]",
          "dict(enumerate(\"xy\"))         # {0: 'x', 1: 'y'}",
          "isinstance(3, (int, float))   # True",
          "max([], default=0)            # 0: no error when there is nothing",
          "ord(\"A\"), chr(66)             # (65, 'B'): character to code and back",
          "callable(print)               # True: can it be called?"
        ]
      }
    ],
    "table": [
      [
        "len(x)",
        "number of items"
      ],
      [
        "range(a, b, step)",
        "numbers from a up to, not including, b"
      ],
      [
        "sum, min, max",
        "total, smallest, largest"
      ],
      [
        "sorted(x, key=…)",
        "new sorted list"
      ],
      [
        "enumerate(x)",
        "pairs of (index, item)"
      ],
      [
        "zip(a, b, strict=True)",
        "walk collections together; strict fails on unequal lengths"
      ],
      [
        "any(x), all(x)",
        "is at least one, or every item, true"
      ],
      [
        "isinstance(x, T)",
        "is x of type T"
      ],
      [
        "help(x), dir(x)",
        "read docs and attributes in the prompt"
      ],
      [
        "abs, round, divmod, pow",
        "everyday maths"
      ],
      [
        "map(f, x), filter(f, x)",
        "apply f to each item; keep the items f accepts"
      ],
      [
        "next(it, default)",
        "the next value of an iterator, or the default at its end"
      ],
      [
        "type(x), id(x)",
        "its type; which object it is"
      ],
      [
        "repr(x)",
        "text for developers, with quotes and escapes visible"
      ]
    ],
    "docs": {
      "label": "Built-in functions",
      "url": "https://docs.python.org/3/library/functions.html"
    }
  },
  {
    "id": "debugging",
    "title": "Debugging",
    "group": "Working with code",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "Read the last line of a traceback first: it names the error. The lines above it show the path through your code, newest call at the bottom.",
    "blocks": [
      {
        "label": "Quick checks",
        "code": [
          "total = 42",
          "print(f\"{total=}\")          # total=42",
          "assert total > 0, \"total must be positive\"   # stops with a message if false",
          "import pprint",
          "pprint.pprint({\"a\": [1, 2, 3], \"b\": {\"c\": 4}})   # readable nested data"
        ]
      },
      {
        "label": "The debugger",
        "code": [
          "breakpoint()                # pause here and open pdb",
          "# n  next line      s  step into a call",
          "# c  continue       p x  print x",
          "# l  show code      q  quit"
        ]
      },
      {
        "label": "Python often names the fix",
        "code": [
          "# [1, 2].push(3)",
          "# AttributeError: 'list' object has no attribute 'push'. Did you mean '.append'?",
          "# {}.put(\"a\", 1)",
          "# AttributeError: 'dict' object has no attribute 'put'. Use d[k] = v."
        ]
      },
      {
        "label": "Look into a running program (terminal, 3.14+)",
        "code": [
          "python -m pdb -p 1234      # 1234 is its process id; may need administrator rights"
        ],
        "shell": true
      }
    ],
    "terms": [
      [
        "pdb",
        "Python's built-in debugger. breakpoint() starts it; editors such as VS Code give it a visual interface."
      ],
      [
        "Stack trace",
        "Another name for a traceback: the chain of calls that led to the error."
      ]
    ],
    "mistakes": [
      "Leaving breakpoint() or debug prints in committed code. A linter rule (Ruff T100, T201) can catch them.",
      "Relying on assert for input checks: python -O switches asserts off."
    ],
    "docs": {
      "label": "pdb module",
      "url": "https://docs.python.org/3/library/pdb.html"
    }
  },
  {
    "id": "environments",
    "title": "Virtual environments and packages",
    "group": "Tooling and practice",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "A virtual environment is a private folder of installed packages for one project, so projects with different versions do not clash.",
    "blocks": [
      {
        "label": "venv and pip (built in)",
        "code": [
          "python3 -m venv .venv            # uses the Python you call it with",
          "source .venv/bin/activate        # Windows: .venv\\Scripts\\activate",
          "python -c \"import sys; print(sys.executable)\"   # should be inside .venv",
          "python -m pip install requests",
          "python -m pip freeze > requirements.txt",
          "deactivate"
        ],
        "shell": true
      },
      {
        "label": "uv (fast, one tool)",
        "code": [
          "uv init --python 3.15 shop       # creates the folder and pyproject.toml",
          "cd shop",
          "uv add fastapi                   # installs and records the dependency",
          "uv add --dev pytest ruff",
          "uv run pytest                    # runs inside the project environment",
          "uv lock                          # exact versions for every machine"
        ],
        "shell": true
      }
    ],
    "terms": [
      [
        "Dependency",
        "A package your project needs. Direct ones you add yourself; transitive ones come with them."
      ],
      [
        "Lock file",
        "A file with the exact version of every dependency, so every install is identical (uv.lock, poetry.lock)."
      ],
      [
        "pyproject.toml",
        "The standard file that describes a Python project: name, version, dependencies and tool settings."
      ]
    ],
    "mistakes": [
      "Installing packages into the system Python with sudo pip.",
      "Committing the .venv folder: add it to .gitignore and commit the lock file instead."
    ],
    "inPractice": "Pick one tool per team (pip with pip-tools, Poetry or uv) and make CI install from the lock file. Scan dependencies for known vulnerabilities (pip-audit or your platform's scanner).",
    "docs": {
      "label": "Tutorial: virtual environments",
      "url": "https://docs.python.org/3/tutorial/venv.html"
    }
  },
  {
    "id": "publishing",
    "title": "Build and publish a package",
    "group": "Tooling and practice",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "A package lets others install your code with one command. You describe it in pyproject.toml, build two files from it, and upload them to PyPI or to your company's own index.",
    "blocks": [
      {
        "label": "pyproject.toml",
        "lang": "toml",
        "code": [
          "[project]",
          "name = \"pocket-till\"            # must be free on PyPI",
          "version = \"0.1.0\"",
          "description = \"Add up a till roll\"",
          "readme = \"README.md\"",
          "requires-python = \">=3.12\"       # the oldest version you test",
          "dependencies = [\"rich>=14\"]",
          "",
          "[project.scripts]",
          "till = \"pocket_till.main:main\"  # installs a command named till",
          "",
          "[build-system]",
          "requires = [\"uv_build>=0.14,<0.15\"]",
          "build-backend = \"uv_build\""
        ]
      },
      {
        "label": "Build and try it (terminal)",
        "shell": true,
        "code": [
          "uv init --package pocket-till   # makes the folders src/pocket_till and the file above",
          "uv build                        # writes a wheel and an sdist into dist/",
          "uv run --isolated --no-project --with dist/*.whl python -c \"import pocket_till\"",
          "uv version --bump minor         # 0.1.0 => 0.2.0"
        ]
      },
      {
        "label": "Upload (terminal)",
        "shell": true,
        "code": [
          "uv publish --index testpypi     # a rehearsal; set the index up in pyproject.toml first",
          "uv publish                      # the real thing. A version can never be uploaded twice"
        ]
      }
    ],
    "table": [
      [
        "1.4.2 to 1.4.3",
        "A repair. Nothing changes for users"
      ],
      [
        "1.4.2 to 1.5.0",
        "Something new. Old code still works"
      ],
      [
        "1.4.2 to 2.0.0",
        "Old code may break. Say how to change it"
      ]
    ],
    "terms": [
      [
        "Wheel",
        "The built package (.whl). It is only unpacked, so it installs fast."
      ],
      [
        "sdist",
        "The source as an archive (.tar.gz), from which a wheel can be built."
      ],
      [
        "PyPI",
        "The Python Package Index, where pip and uv look for packages."
      ],
      [
        "Trusted publishing",
        "PyPI accepts uploads from one GitHub workflow that you name, so there is no password to steal."
      ]
    ],
    "mistakes": [
      "Uploading before installing the wheel in an empty environment. A forgotten file shows up only there.",
      "Pinning exact versions in dependencies. An application does that in its lock file; a library gives a range.",
      "Uploading internal code to PyPI by mistake. Add the classifier \"Private :: Do Not Upload\", and PyPI refuses it."
    ],
    "inPractice": "Let CI publish when a version tag is pushed, with trusted publishing and an approval step. A bad release is not deleted but yanked: new installs skip it, and those who pinned it can still get it.",
    "docs": {
      "label": "Packaging Python projects",
      "url": "https://packaging.python.org/en/latest/tutorials/packaging-projects/"
    }
  },
  {
    "id": "testing",
    "title": "Testing with pytest",
    "group": "Tooling and practice",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "A test is code that checks other code. pytest finds files named test_*.py, runs functions named test_*, and shows exactly what differed when an assert fails.",
    "blocks": [
      {
        "label": "A test file",
        "code": [
          "# test_pricing.py",
          "import pytest",
          "",
          "def total(prices, discount=0):",
          "    if not 0 <= discount < 1:",
          "        raise ValueError(\"discount must be between 0 and 1\")",
          "    return round(sum(prices) * (1 - discount), 2)",
          "",
          "def test_total_adds_prices():",
          "    assert total([10, 5]) == 15",
          "",
          "@pytest.mark.parametrize(\"discount, expected\", [(0, 100), (0.1, 90)])",
          "def test_total_applies_discount(discount, expected):",
          "    assert total([100], discount) == expected",
          "",
          "def test_total_rejects_bad_discount():",
          "    with pytest.raises(ValueError):",
          "        total([1], discount=2)"
        ],
        "noRun": "needs pytest"
      },
      {
        "label": "Fixtures and fakes",
        "code": [
          "@pytest.fixture",
          "def cart():",
          "    return [10, 20]                 # fresh for every test that asks",
          "",
          "def test_cart_total(cart):",
          "    assert total(cart) == 30",
          "",
          "def test_uses_env(monkeypatch):",
          "    monkeypatch.setenv(\"TAX\", \"0.18\")   # undone after the test",
          "    import os",
          "    assert os.environ[\"TAX\"] == \"0.18\""
        ],
        "noRun": "needs pytest"
      },
      {
        "label": "Run (terminal)",
        "code": [
          "pytest                     # all tests",
          "pytest -k discount -x      # matching names, stop at first failure",
          "pytest --cov=shop          # coverage, with the pytest-cov plugin"
        ],
        "shell": true
      }
    ],
    "terms": [
      [
        "Unit test",
        "Checks one small piece (a function) on its own, fast and without network or database."
      ],
      [
        "Fixture",
        "Reusable set-up that pytest passes into tests by parameter name."
      ],
      [
        "Mock / fake",
        "A stand-in for something slow or external, such as an API, so tests stay fast and repeatable."
      ],
      [
        "Coverage",
        "The share of lines your tests run. A guide, not a goal: 100% coverage can still miss wrong logic."
      ]
    ],
    "mistakes": [
      "Tests that depend on each other's order or on shared state.",
      "Mocking so much that the test only checks the mocks."
    ],
    "inPractice": "Run tests on every pull request in CI and block merging when they fail. Test behaviour through public functions, not private details, so refactoring does not break tests.",
    "docs": {
      "label": "unittest.mock (used with pytest too)",
      "url": "https://docs.python.org/3/library/unittest.mock.html"
    }
  },
  {
    "id": "code-quality",
    "title": "Style, linting and formatting",
    "group": "Tooling and practice",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "PEP 8 is Python's style guide. A formatter applies layout automatically; a linter flags likely bugs and bad patterns. Together they end style arguments in code review.",
    "blocks": [
      {
        "label": "Ruff, mypy and pre-commit",
        "code": [
          "pip install ruff mypy pre-commit",
          "ruff format .          # format code",
          "ruff check . --fix     # lint and auto-fix what it safely can",
          "mypy src/              # type-check",
          "pre-commit install     # run the checks before every commit"
        ],
        "shell": true
      },
      {
        "label": "Settings in pyproject.toml",
        "code": [
          "[tool.ruff]",
          "line-length = 100",
          "target-version = \"py315\"   # suggest syntax up to this version",
          "",
          "[tool.ruff.lint]",
          "select = [\"E\", \"F\", \"I\", \"B\", \"UP\"]   # errors, pyflakes, imports, bugbear, upgrades"
        ],
        "lang": "toml"
      }
    ],
    "table": [
      [
        "snake_case",
        "functions, variables, modules"
      ],
      [
        "PascalCase",
        "classes"
      ],
      [
        "UPPER_CASE",
        "constants"
      ],
      [
        "_name",
        "internal, not part of the public API"
      ],
      [
        "4 spaces",
        "one level of indentation"
      ]
    ],
    "terms": [
      [
        "Linter",
        "A tool that reads code and reports likely bugs or style problems without running it."
      ],
      [
        "PEP",
        "Python Enhancement Proposal: a design document. PEP 8 covers style."
      ]
    ],
    "mistakes": [
      "Turning off a lint rule everywhere to silence one line: disable it on that line with a comment and a reason."
    ],
    "inPractice": "Run the same formatter, linter and type checker in the editor, in pre-commit and in CI, with one shared configuration in pyproject.toml.",
    "docs": {
      "label": "PEP 8: style guide",
      "url": "https://peps.python.org/pep-0008/"
    }
  },
  {
    "id": "performance",
    "title": "Performance and profiling",
    "group": "Tooling and practice",
    "python_version": "3.15",
    "verified": true,
    "last_reviewed": "2026-12-25",
    "intro": "Measure before you optimise. Most speed-ups come from a better data structure or algorithm, or from not doing work twice, not from clever tricks.",
    "blocks": [
      {
        "label": "Measure",
        "code": [
          "import timeit",
          "timeit.timeit(\"sum(range(1000))\", number=1000)   # seconds for 1000 runs",
          "",
          "items = list(range(10_000))",
          "lookup = set(items)",
          "9_999 in items      # scans the whole list: O(n)",
          "9_999 in lookup     # hash lookup: O(1) on average"
        ]
      },
      {
        "label": "Profile (terminal)",
        "code": [
          "python -m profiling.tracing -s cumtime app.py   # every call counted; cProfile is its older name",
          "python -m profiling.sampling run --flamegraph -o profile.html app.py   # looks in from outside, hardly slows it",
          "python -X importtime app.py                      # slow imports at start-up: try lazy import"
        ],
        "shell": true
      }
    ],
    "terms": [
      [
        "Big-O",
        "How the work grows with input size. O(n) doubles when the input doubles; O(1) stays flat."
      ],
      [
        "Profiler",
        "A tool that measures where a program spends its time."
      ]
    ],
    "mistakes": [
      "Optimising code that is not the bottleneck.",
      "Expecting the sampling profiler to run as a normal user everywhere: macOS wants sudo, because it reads the memory of another process.",
      "Repeating the same database or API call inside a loop instead of fetching once."
    ],
    "inPractice": "For numeric work, vectorised libraries (NumPy, pandas, Polars) are often 10 to 100 times faster than Python loops because the loop runs in compiled code.",
    "docs": {
      "label": "The Python profilers",
      "url": "https://docs.python.org/3/library/profiling.html"
    }
  }
]
