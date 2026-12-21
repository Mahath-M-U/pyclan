/**
 * PyClan's Idiomatic Python guide, generated with AI. Each idiom pairs a
 * common beginner pattern with the Pythonic version and links to the
 * official documentation or PEP that backs it.
 *
 * Content licence: CC0 1.0 (see LICENSE-CONTENT).
 */

export interface IdiomSource {
  label: string
  url: string
}

export interface Idiom {
  id: string
  title: string
  group: 'Loops and iteration' | 'Working with data' | 'Strings and files' | 'Functions and errors' | 'Style'
  why: string
  before: string[]
  after: string[]
  source: IdiomSource
}

const PY = 'https://docs.python.org/3'
const PEP8 = { label: 'PEP 8: Programming recommendations', url: 'https://peps.python.org/pep-0008/#programming-recommendations' }

export const idioms: Idiom[] = [
  {
    id: 'enumerate',
    title: 'Use enumerate for a counter',
    group: 'Loops and iteration',
    why: 'enumerate gives you the position and the item together, so there is no index to keep in step by hand.',
    before: ['i = 0', 'for name in names:', '    print(i, name)', '    i += 1'],
    after: ['for i, name in enumerate(names):', '    print(i, name)', '', '# Start counting at 1', 'for n, name in enumerate(names, start=1):', '    print(n, name)'],
    source: { label: 'Built-in functions: enumerate', url: `${PY}/library/functions.html#enumerate` },
  },
  {
    id: 'iterate-directly',
    title: 'Loop over items, not indexes',
    group: 'Loops and iteration',
    why: 'A for loop already walks through a list. Indexing with range(len(...)) is longer and easier to get wrong.',
    before: ['for i in range(len(prices)):', '    print(prices[i])'],
    after: ['for price in prices:', '    print(price)'],
    source: { label: 'Tutorial: for statements', url: `${PY}/tutorial/controlflow.html#for-statements` },
  },
  {
    id: 'zip',
    title: 'Use zip to walk lists side by side',
    group: 'Loops and iteration',
    why: 'zip pairs items from several iterables. With strict=True (Python 3.10+) it raises an error if their lengths differ.',
    before: ['for i in range(len(names)):', '    print(names[i], scores[i])'],
    after: ['for name, score in zip(names, scores, strict=True):', '    print(name, score)'],
    source: { label: 'Built-in functions: zip', url: `${PY}/library/functions.html#zip` },
  },
  {
    id: 'dict-items',
    title: 'Use .items() to loop over a dict',
    group: 'Loops and iteration',
    why: 'items() gives each key with its value, so you do not look the value up again inside the loop.',
    before: ['for key in stock:', '    print(key, stock[key])'],
    after: ['for item, count in stock.items():', '    print(item, count)'],
    source: { label: 'Tutorial: looping techniques', url: `${PY}/tutorial/datastructures.html#looping-techniques` },
  },
  {
    id: 'comprehensions',
    title: 'Build lists with a comprehension',
    group: 'Loops and iteration',
    why: 'A comprehension says what the new list contains in one line. Keep it simple; if it needs several conditions, a loop reads better.',
    before: ['squares = []', 'for n in numbers:', '    if n % 2 == 0:', '        squares.append(n * n)'],
    after: ['squares = [n * n for n in numbers if n % 2 == 0]', '', '# The same idea for dicts and sets', 'lengths = {word: len(word) for word in words}'],
    source: { label: 'Tutorial: list comprehensions', url: `${PY}/tutorial/datastructures.html#list-comprehensions` },
  },
  {
    id: 'any-all',
    title: 'Use any() and all() for checks',
    group: 'Loops and iteration',
    why: 'They answer “is any of these true?” and “are all of these true?” and stop as soon as the answer is known.',
    before: ['has_error = False', 'for line in lines:', '    if line.startswith("ERROR"):', '        has_error = True', '        break'],
    after: ['has_error = any(line.startswith("ERROR") for line in lines)', 'all_paid = all(order.paid for order in orders)'],
    source: { label: 'Built-in functions: any', url: `${PY}/library/functions.html#any` },
  },
  {
    id: 'generator-sum',
    title: 'Feed a generator straight into sum, min or max',
    group: 'Loops and iteration',
    why: 'A generator expression produces values one at a time, so no temporary list is built.',
    before: ['total = 0', 'for item in cart:', '    total += item.price * item.qty'],
    after: ['total = sum(item.price * item.qty for item in cart)'],
    source: { label: 'Tutorial: generator expressions', url: `${PY}/tutorial/classes.html#generator-expressions` },
  },
  {
    id: 'truthiness',
    title: 'Test empty collections directly',
    group: 'Working with data',
    why: 'Empty lists, strings, dicts and sets count as false, so you can test them without len(). PEP 8 recommends this.',
    before: ['if len(items) > 0:', '    process(items)', 'if name == "":', '    name = "Guest"'],
    after: ['if items:', '    process(items)', 'if not name:', '    name = "Guest"'],
    source: PEP8,
  },
  {
    id: 'is-none',
    title: 'Compare with None using is',
    group: 'Working with data',
    why: 'None is a single object, so check identity with is or is not. PEP 8 says comparisons to None should use is, not ==.',
    before: ['if result == None:', '    retry()'],
    after: ['if result is None:', '    retry()'],
    source: PEP8,
  },
  {
    id: 'unpacking',
    title: 'Unpack instead of indexing',
    group: 'Working with data',
    why: 'Unpacking names each part of a tuple or list at once, and swapping needs no temporary variable.',
    before: ['point = (3, 4)', 'x = point[0]', 'y = point[1]', 'tmp = a', 'a = b', 'b = tmp'],
    after: ['x, y = point', 'a, b = b, a', 'first, *rest = scores'],
    source: { label: 'Tutorial: tuples and sequences', url: `${PY}/tutorial/datastructures.html#tuples-and-sequences` },
  },
  {
    id: 'dict-get',
    title: 'Use dict.get for a default',
    group: 'Working with data',
    why: 'get returns a default when the key is missing, instead of checking first and then looking it up.',
    before: ['if "theme" in settings:', '    theme = settings["theme"]', 'else:', '    theme = "dark"'],
    after: ['theme = settings.get("theme", "dark")'],
    source: { label: 'Built-in types: dict.get', url: `${PY}/library/stdtypes.html#dict.get` },
  },
  {
    id: 'counter',
    title: 'Count with collections.Counter',
    group: 'Working with data',
    why: 'Counter counts hashable items for you and can list the most common ones.',
    before: ['counts = {}', 'for word in words:', '    if word in counts:', '        counts[word] += 1', '    else:', '        counts[word] = 1'],
    after: ['from collections import Counter', '', 'counts = Counter(words)', 'counts.most_common(3)'],
    source: { label: 'collections.Counter', url: `${PY}/library/collections.html#collections.Counter` },
  },
  {
    id: 'defaultdict',
    title: 'Group with collections.defaultdict',
    group: 'Working with data',
    why: 'A defaultdict creates the starting value the first time a key is used, so grouping needs no “is the key there yet?” check.',
    before: ['groups = {}', 'for person in people:', '    if person.city not in groups:', '        groups[person.city] = []', '    groups[person.city].append(person)'],
    after: ['from collections import defaultdict', '', 'groups = defaultdict(list)', 'for person in people:', '    groups[person.city].append(person)'],
    source: { label: 'collections.defaultdict', url: `${PY}/library/collections.html#collections.defaultdict` },
  },
  {
    id: 'sorted-key',
    title: 'Sort with a key function',
    group: 'Working with data',
    why: 'sorted and list.sort take a key that says what to sort by, which avoids building helper lists.',
    before: ['pairs = [(p.age, p) for p in people]', 'pairs.sort()', 'by_age = [p for _, p in pairs]'],
    after: ['by_age = sorted(people, key=lambda p: p.age)', 'newest = sorted(posts, key=lambda p: p.date, reverse=True)'],
    source: { label: 'Sorting techniques', url: `${PY}/howto/sorting.html` },
  },
  {
    id: 'chained-comparison',
    title: 'Chain comparisons',
    group: 'Working with data',
    why: 'Python reads a < b < c the way maths does, so a range check needs no and.',
    before: ['if age >= 13 and age <= 19:', '    print("teen")'],
    after: ['if 13 <= age <= 19:', '    print("teen")'],
    source: { label: 'Language reference: comparisons', url: `${PY}/reference/expressions.html#comparisons` },
  },
  {
    id: 'with-files',
    title: 'Open files with a with block',
    group: 'Strings and files',
    why: 'The with statement closes the file when the block ends, even if an error happens inside it.',
    before: ['f = open("notes.txt", encoding="utf-8")', 'text = f.read()', 'f.close()'],
    after: ['with open("notes.txt", encoding="utf-8") as f:', '    text = f.read()'],
    source: { label: 'Tutorial: reading and writing files', url: `${PY}/tutorial/inputoutput.html#reading-and-writing-files` },
  },
  {
    id: 'pathlib',
    title: 'Use pathlib for paths',
    group: 'Strings and files',
    why: 'Path objects join paths with / and have methods for common jobs, instead of gluing strings together.',
    before: ['import os', '', 'path = os.path.join("data", "report.csv")', 'if os.path.exists(path):', '    ...'],
    after: ['from pathlib import Path', '', 'path = Path("data") / "report.csv"', 'if path.exists():', '    text = path.read_text(encoding="utf-8")'],
    source: { label: 'pathlib', url: `${PY}/library/pathlib.html` },
  },
  {
    id: 'f-strings',
    title: 'Format text with f-strings',
    group: 'Strings and files',
    why: 'f-strings put values straight into the text and can format numbers, which is easier to read than adding strings together.',
    before: ['msg = "Hi " + name + ", you have " + str(count) + " messages"'],
    after: ['msg = f"Hi {name}, you have {count} messages"', 'price_text = f"{price:.2f}"', 'print(f"{total=}")  # debug: prints total=42'],
    source: { label: 'Tutorial: formatted string literals', url: `${PY}/tutorial/inputoutput.html#formatted-string-literals` },
  },
  {
    id: 'join',
    title: 'Join strings with str.join',
    group: 'Strings and files',
    why: 'join builds the result in one go. Adding strings in a loop creates a new string each time, and PEP 8 recommends join where performance matters.',
    before: ['line = ""', 'for tag in tags:', '    line += tag + ", "', 'line = line[:-2]'],
    after: ['line = ", ".join(tags)'],
    source: { label: 'Built-in types: str.join', url: `${PY}/library/stdtypes.html#str.join` },
  },
  {
    id: 'eafp',
    title: 'Try it and handle the error (EAFP)',
    group: 'Functions and errors',
    why: '“Easier to ask for forgiveness than permission” is a common Python style: attempt the action and catch the specific exception, rather than checking every condition first.',
    before: ['if "age" in data and data["age"].isdigit():', '    age = int(data["age"])', 'else:', '    age = 0'],
    after: ['try:', '    age = int(data["age"])', 'except (KeyError, ValueError):', '    age = 0'],
    source: { label: 'Glossary: EAFP', url: `${PY}/glossary.html#term-EAFP` },
  },
  {
    id: 'specific-except',
    title: 'Catch specific exceptions',
    group: 'Functions and errors',
    why: 'A bare except also catches mistakes you did not expect, such as typos and Ctrl+C. PEP 8 recommends naming the exceptions you mean.',
    before: ['try:', '    value = int(text)', 'except:', '    value = 0'],
    after: ['try:', '    value = int(text)', 'except ValueError:', '    value = 0'],
    source: PEP8,
  },
  {
    id: 'mutable-default',
    title: 'Do not use a list as a default argument',
    group: 'Functions and errors',
    why: 'Default values are created once, when the function is defined, so a list default is shared by every call. Use None and create the list inside.',
    before: ['def add_tag(tag, tags=[]):', '    tags.append(tag)', '    return tags'],
    after: ['def add_tag(tag, tags=None):', '    if tags is None:', '        tags = []', '    tags.append(tag)', '    return tags'],
    source: { label: 'Tutorial: default argument values', url: `${PY}/tutorial/controlflow.html#default-argument-values` },
  },
  {
    id: 'isinstance',
    title: 'Check types with isinstance',
    group: 'Functions and errors',
    why: 'isinstance also accepts subclasses, and PEP 8 recommends it over comparing type() results.',
    before: ['if type(value) == int:', '    ...'],
    after: ['if isinstance(value, int):', '    ...', 'if isinstance(value, (int, float)):', '    ...'],
    source: PEP8,
  },
  {
    id: 'dataclass',
    title: 'Use a dataclass for simple records',
    group: 'Style',
    why: 'A dataclass writes __init__, __repr__ and __eq__ for you, so a class that only holds data stays short.',
    before: ['class Point:', '    def __init__(self, x, y):', '        self.x = x', '        self.y = y', '', '    def __repr__(self):', '        return f"Point({self.x}, {self.y})"'],
    after: ['from dataclasses import dataclass', '', '@dataclass', 'class Point:', '    x: float', '    y: float'],
    source: { label: 'dataclasses', url: `${PY}/library/dataclasses.html` },
  },
  {
    id: 'main-guard',
    title: 'Guard script code with __main__',
    group: 'Style',
    why: 'Code under this check runs when you run the file, but not when another file imports it.',
    before: ['def main():', '    ...', '', 'main()  # also runs on import'],
    after: ['def main():', '    ...', '', 'if __name__ == "__main__":', '    main()'],
    source: { label: '__main__: top-level code', url: `${PY}/library/__main__.html` },
  },
  {
    id: 'zen',
    title: 'Read the Zen of Python',
    group: 'Style',
    why: 'PEP 20 lists the guiding ideas behind idiomatic Python, such as “Readability counts” and “Simple is better than complex”. Run this to read it.',
    before: ['# Writing clever one-liners', '# that only you can read'],
    after: ['import this'],
    source: { label: 'PEP 20: The Zen of Python', url: 'https://peps.python.org/pep-0020/' },
  },
]
