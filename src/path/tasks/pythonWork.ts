/**
 * What the learning path adds to the Python lessons: programs that surprise
 * people, and what each practice task has to print. scripts/check-tasks.ts and
 * check-tasks.py run all of it and compare.
 */

export interface Surprise {
  code: string[]
  /** What it prints, lines joined with " / ", or the name of the error it stops with. */
  right: string
  wrong: [string, string]
  why: string
}

export const SURPRISES: Record<string, Surprise[]> = {
  'hello-python': [
    { code: ['print(name)', 'name = "Asha"'], right: 'NameError', wrong: ['Asha', 'None'], why: 'Python runs from top to bottom, so on line 1 the name does not exist yet.' },
    { code: ['answer = int("ten")', 'print(answer)'], right: 'ValueError', wrong: ['10', 'ten'], why: 'int() reads digits, not number words. The type is right, the value is not, so it is a ValueError.' },
  ],
  'variables-and-types': [
    { code: ['print("3" + 4)'], right: 'TypeError', wrong: ['7', '34'], why: 'Python does not guess whether you mean text or a number. Convert one side first.' },
    { code: ['print(0.1 + 0.2 == 0.3)'], right: 'False', wrong: ['True', 'TypeError'], why: 'Floats are stored in binary, so 0.1 + 0.2 is 0.30000000000000004. Compare with math.isclose().' },
  ],
  'making-decisions': [
    { code: ['score = 95', 'if score >= 50:', '    print("pass")', 'elif score >= 90:', '    print("top")'], right: 'pass', wrong: ['top', 'pass / top'], why: 'Only the first true branch runs, so the narrow check has to come first.' },
    { code: ['stock = 0', 'if stock:', '    print("known")', 'else:', '    print("unknown")'], right: 'unknown', wrong: ['known', 'TypeError'], why: '0 counts as false. When 0 is a real value, test for None instead: if stock is not None.' },
  ],
  loops: [
    { code: ['for n in range(1, 4):', '    print(n)'], right: '1 / 2 / 3', wrong: ['1 / 2 / 3 / 4', '0 / 1 / 2 / 3'], why: 'range() includes the start and leaves out the end.' },
    { code: ['nums = [2, 4, 6]', 'for n in nums:', '    if n % 2 == 0:', '        nums.remove(n)', 'print(nums)'], right: '[4]', wrong: ['[]', '[2, 4, 6]'], why: 'Removing an item moves the next one into its place, and the loop skips it. Loop over a copy, or build a new list.' },
  ],
  lists: [
    { code: ['nums = [3, 1, 2]', 'nums = nums.sort()', 'print(nums)'], right: 'None', wrong: ['[1, 2, 3]', '[3, 1, 2]'], why: 'sort() changes the list and returns None. Use sorted() when you want a new list back.' },
    { code: ['a = [1, 2]', 'b = a', 'b.append(3)', 'print(a)'], right: '[1, 2, 3]', wrong: ['[1, 2]', '[3]'], why: 'b = a gives the same list a second name. Use a.copy() for a list of its own.' },
  ],
  dictionaries: [
    { code: ['ages = {"Asha": 31}', 'print(ages["Ben"])'], right: 'KeyError', wrong: ['None', '0'], why: 'Square brackets insist that the key exists. ages.get("Ben") gives None instead.' },
    { code: ['seats = {[1, 2]: "Asha"}', 'print(seats)'], right: 'TypeError', wrong: ["{[1, 2]: 'Asha'}", 'KeyError'], why: 'A key must never change, and a list can. A tuple works: (1, 2).' },
  ],
  'sets-and-tuples': [
    { code: ['empty = {}', 'print(type(empty).__name__)'], right: 'dict', wrong: ['set', 'tuple'], why: 'Curly brackets with nothing in them make a dictionary. An empty set is set().' },
    { code: ['point = (3, 4)', 'point[0] = 5', 'print(point)'], right: 'TypeError', wrong: ['(5, 4)', '(3, 4)'], why: 'A tuple cannot be changed. Make a new one: (5, point[1]).' },
  ],
  comprehensions: [
    { code: ['words = ["a", "bb"]', 'made = [print(w) for w in words]', 'print(made)'], right: 'a / bb / [None, None]', wrong: ["a / bb / ['a', 'bb']", "['a', 'bb']"], why: 'The list collects what print() returns, which is None. For side effects, write a plain loop.' },
    { code: ['print([n if n > 1 else 0 for n in [1, 2, 3]])'], right: '[0, 2, 3]', wrong: ['[2, 3]', 'SyntaxError'], why: 'An if with else before the for chooses a value for every item. An if after the for filters items out.' },
  ],
  'your-first-functions': [
    { code: ['def area(w, h):', '    print(w * h)', '', 'total = area(2, 3)', 'print(total)'], right: '6 / None', wrong: ['6 / 6', '6'], why: 'Printing is not returning. Without return, the caller gets None.' },
    { code: ['def ready():', '    return True', '    print("done")', '', 'print(ready())'], right: 'True', wrong: ['done / True', 'True / done'], why: 'return ends the function, so the line after it never runs.' },
  ],
  'arguments-in-depth': [
    { code: ['def add(item, basket=[]):', '    basket.append(item)', '    return basket', '', 'add("tea")', 'print(add("milk"))'], right: "['tea', 'milk']", wrong: ["['milk']", 'TypeError'], why: 'The default list is made once and shared by every call. Use basket=None and make the list inside.' },
    { code: ['def greet(name, word="Hi"):', '    print(word, name)', '', 'greet(word="Hello")'], right: 'TypeError', wrong: ['Hello', 'Hello None'], why: 'name has no default, so every call has to give it.' },
  ],
  decorators: [
    { code: ['def loud(func):', '    def wrapper():', '        return func().upper()', '', '@loud', 'def hi():', '    return "hi"', '', 'print(hi)'], right: 'None', wrong: ['HI', 'hi'], why: 'loud() never returns the wrapper, so the name hi now stands for None.' },
    { code: ['def log(func):', '    def wrapper():', '        return func()', '    return wrapper', '', '@log', 'def double(n):', '    return n * 2', '', 'print(double(4))'], right: 'TypeError', wrong: ['8', 'None'], why: 'The wrapper takes no arguments. Give it *args and **kwargs, and pass them on.' },
  ],
  'reading-files': [
    { code: ['with open("log.txt", "w") as f:', '    f.write("one\\n")', 'with open("log.txt", "w") as f:', '    f.write("two\\n")', 'print(open("log.txt").read().split())'], right: "['two']", wrong: ["['one', 'two']", "['one']"], why: 'Mode "w" empties the file first. Mode "a" adds to the end.' },
    { code: ['with open("missing.txt") as f:', '    print(f.read())'], right: 'FileNotFoundError', wrong: ['None', 'ValueError'], why: 'Reading needs a file that is there. Catch FileNotFoundError when it may be missing.' },
  ],
  'handling-errors': [
    { code: ['try:', '    n = int("7")', 'except ValueError:', '    print("bad")', 'else:', '    print("good")', 'finally:', '    print("end")'], right: 'good / end', wrong: ['end', 'bad / end'], why: 'else runs when nothing went wrong. finally runs in every case.' },
    { code: ['try:', '    total = 10 / 0', 'except ValueError:', '    print("caught")'], right: 'ZeroDivisionError', wrong: ['caught', 'ValueError'], why: 'An except only catches the kind it names. This error passes straight through.' },
  ],
  classes: [
    { code: ['class Cart:', '    items = []', '    def add(self, item):', '        self.items.append(item)', '', 'a, b = Cart(), Cart()', 'a.add("tea")', 'print(b.items)'], right: "['tea']", wrong: ['[]', 'AttributeError'], why: 'A list on the class is shared by every object. Set it in __init__ to give each its own.' },
    { code: ['class Dog:', '    def bark():', '        print("Woof")', '', 'Dog().bark()'], right: 'TypeError', wrong: ['Woof', 'NameError'], why: 'Python passes the object as the first argument, so a method needs self.' },
  ],
  'number-guessing-game': [
    { code: ['secret = 7', 'guess = "7"', 'print(guess == secret)'], right: 'False', wrong: ['True', 'TypeError'], why: 'input() gives text, and "7" is never equal to 7. Convert it with int() first.' },
    { code: ['for n in range(2):', '    print("try")', 'else:', '    print("out of tries")'], right: 'try / try / out of tries', wrong: ['try / try', 'out of tries'], why: 'The else of a loop runs when the loop ends without break.' },
  ],
  'expense-tracker': [
    { code: ['rows = [{"amount": "10"}, {"amount": "5"}]', 'print(sum(float(r["amount"]) for r in rows))'], right: '15.0', wrong: ['105', 'TypeError'], why: 'A CSV file holds text, so each amount is converted before it is added.' },
    { code: ['from collections import defaultdict', 'totals = defaultdict(float)', 'totals["food"] += 5', 'print(dict(totals))'], right: "{'food': 5.0}", wrong: ['KeyError', "{'food': 5}"], why: 'defaultdict(float) starts a missing key at 0.0, so the first += works and gives a float.' },
  ],
}

export interface Work {
  /** Replaces the task's own words, when it left the answer open. */
  ask?: string
  /** Replaces the code the editor starts with. */
  starter?: string[]
  /** Runs after the reader's code, to use what they wrote. */
  tail?: string[]
  /** What is typed at the prompts, one line each. */
  input?: string
  expect: string[]
}

/** One entry for each practice task of a lesson, in order. */
export const WORK: Record<string, [Work, Work]> = {
  'hello-python': [
    { ask: 'Print Mahi and then 7, on two lines', expect: ['Mahi', '7'] },
    { ask: 'Ask for a city with the prompt “City? ”, then print “You live in” and the city', input: 'Kochi', expect: ['City? Kochi', 'You live in Kochi'] },
  ],
  'variables-and-types': [
    { ask: 'Ask for two numbers with the prompts “First? ” and “Second? ”, then print their sum', input: '2.5\n4', expect: ['First? 2.5', 'Second? 4', '6.5'] },
    { ask: 'Swap the values of x and y in one line', starter: ['x, y = 1, 2'], tail: ['print(x, y)'], expect: ['2 1'] },
  ],
  'making-decisions': [
    { starter: ['n = 15'], expect: ['fizzbuzz'] },
    { starter: ['day = "Sat"'], expect: ['weekend'] },
  ],
  loops: [
    { expect: ['5050'] },
    { ask: 'Keep asking “Password? ” until the user types open, then print Welcome', input: 'hello\n1234\nopen', expect: ['Password? hello', 'Password? 1234', 'Password? open', 'Welcome'] },
  ],
  lists: [
    { ask: 'Print the highest score and the average, on one line', starter: ['scores = [55, 91, 78]'], expect: ['91 74.66666666666667'] },
    { ask: 'Print the list in reverse without changing it', starter: ['names = ["a", "b", "c"]'], tail: ['print(names)'], expect: ["['c', 'b', 'a']", "['a', 'b', 'c']"] },
  ],
  dictionaries: [
    { ask: 'Count how many times each word appears, in a dictionary called counts', starter: ['text = "to be or not to be"'], tail: ['print(counts)'], expect: ["{'to': 2, 'be': 2, 'or': 1, 'not': 1}"] },
    { ask: 'Swap keys and values, and print the new dictionary', starter: ['d = {"a": 1, "b": 2}'], expect: ["{1: 'a', 2: 'b'}"] },
  ],
  'sets-and-tuples': [
    { ask: 'Make a set called shared with the letters that are in both words', starter: ['a, b = "python", "typhoon"'], tail: ['print(sorted(shared))'], expect: ["['h', 'n', 'o', 'p', 't', 'y']"] },
    { ask: 'Write bounds(xs) that returns the smallest and the largest value as a tuple', tail: ['print(bounds([3, 9, 1]))'], expect: ['(1, 9)'] },
  ],
  comprehensions: [
    { ask: 'Print a list of the lengths of the words longer than 3 letters', starter: ['words = ["a", "tree", "is", "green"]'], expect: ['[4, 5]'] },
    { ask: 'Print a dictionary of n and its cube, for n from 1 to 5', expect: ['{1: 1, 2: 8, 3: 27, 4: 64, 5: 125}'] },
  ],
  'your-first-functions': [
    { tail: ['print(is_even(4), is_even(7))'], expect: ['True False'] },
    { ask: 'Write celsius_to_f(c) that returns the temperature in Fahrenheit', tail: ['print(celsius_to_f(100), celsius_to_f(0))'], expect: ['212.0 32.0'] },
  ],
  'arguments-in-depth': [
    { tail: ['print(average(2, 4), average())'], expect: ['3.0 0'] },
    { ask: 'Write describe(**info) that prints each key and value as “key: value”', tail: ['describe(name="Asha", role="dev")'], expect: ['name: Asha', 'role: dev'] },
  ],
  decorators: [
    { ask: 'Write a decorator show_result that prints “result:” and what the function returned', tail: ['@show_result', 'def add(a, b):', '    return a + b', '', 'add(2, 3)'], expect: ['result: 5'] },
    { ask: 'Write fib(n) with functools.lru_cache, so that fib(80) is fast', tail: ['print(fib(80))'], expect: ['23416728348467685'] },
  ],
  'reading-files': [
    { ask: 'Print how many lines notes.txt has', expect: ['3'] },
    { ask: 'Write log(text) that adds one line to the end of log.txt', tail: ['open("log.txt", "w").close()', 'log("start")', 'log("stop")', 'print(open("log.txt").read().split())'], expect: ["['start', 'stop']"] },
  ],
  'handling-errors': [
    { ask: 'Ask “Number? ” until the user types a whole number. After a wrong one, print “Not a number, try again”', input: 'ten\n10', expect: ['Number? ten', 'Not a number, try again', 'Number? 10'] },
    { ask: 'Read config.txt, or print “using defaults” if it is missing', expect: ['using defaults'] },
  ],
  classes: [
    { ask: 'Write an Account class with a balance and a withdraw method. It raises ValueError when there is not enough money', tail: ['account = Account(100)', 'account.withdraw(30)', 'print(account.balance)', 'try:', '    account.withdraw(500)', 'except ValueError:', '    print("refused")'], expect: ['70', 'refused'] },
    { ask: 'Write a Rectangle dataclass with a width, a height and an area() method', tail: ['print(Rectangle(3, 4).area())'], expect: ['12'] },
  ],
  'number-guessing-game': [
    { ask: 'Give the player 5 tries with the prompt “Guess: ”. Print “You win”, or “Out of tries, it was” and the number', starter: ['secret = 7'], input: '1\n2\n3\n4\n5', expect: ['Guess: 1', 'Guess: 2', 'Guess: 3', 'Guess: 4', 'Guess: 5', 'Out of tries, it was 7'] },
    { ask: 'Ask “Low? ” and “High? ”, and pick a secret between them, both included', starter: ['import random'], tail: ['print(low <= secret <= high)'], input: '10\n12', expect: ['Low? 10', 'High? 12', 'True'] },
  ],
  'expense-tracker': [
    { ask: 'Print a dictionary with the total of each category', expect: ["{'food': 200.0, 'travel': 450.0}"] },
    { ask: 'Print the amount of the largest expense', expect: ['450.0'] },
  ],
}

/** Which idioms belong to which lesson. Each becomes a choice between two versions of the same code. */
export const IDIOMS: Record<string, string[]> = {
  'variables-and-types': ['f-strings', 'is-none'],
  'making-decisions': ['truthiness', 'chained-comparison'],
  loops: ['iterate-directly', 'enumerate', 'zip'],
  lists: ['join', 'sorted-key'],
  dictionaries: ['dict-items', 'dict-get', 'defaultdict', 'counter'],
  'sets-and-tuples': ['unpacking'],
  comprehensions: ['comprehensions', 'any-all', 'generator-sum'],
  'your-first-functions': ['main-guard'],
  'arguments-in-depth': ['mutable-default'],
  'reading-files': ['with-files', 'pathlib'],
  'handling-errors': ['specific-except', 'eafp'],
  classes: ['dataclass', 'isinstance'],
}

export interface Around {
  /** Lines the part takes for granted, from an earlier part. */
  before?: string[]
  /** Lines that use what the part defines, so there is something to watch. */
  after?: string[]
  /** What is typed at the prompts. */
  input?: string
  /** What the whole program prints, when the lesson does not say. */
  output?: string[]
}

/** What a part of a lesson needs around it to run as a program of its own. scripts/check-tasks.py runs them all. */
export const AROUND: Record<string, Record<number, Around>> = {
  'hello-python': { 4: { input: 'Mahi' } },
  lists: { 2: { before: ['items = ["tea", "milk", "bread", "eggs"]'] } },
  dictionaries: { 2: { before: ['person = {"name": "Asha", "city": "Chennai", "age": 30}'] } },
  comprehensions: { 4: { after: ['print(flat)'] } },
  'your-first-functions': { 4: { after: ['', 'print(area(3, 4))'] } },
  decorators: {
    3: { before: ['import functools', '', 'def logged(func):', '    @functools.wraps(func)', '    def wrapper(*args):', '        return func(*args)', '    return wrapper', '', '@logged', 'def add(a, b):', '    return a + b', ''] },
    4: { before: ['import functools'], after: ['', '@timed', 'def add(a, b):', '    return a + b', '', 'result = add(2, 3)'] },
  },
  'reading-files': {
    1: { after: ['', 'with open("notes.txt", encoding="utf-8") as f:', '    print(f.read())'] },
    2: { before: ['with open("notes.txt", "w", encoding="utf-8") as f:', '    f.write("first line\\n")', ''] },
  },
  'handling-errors': {
    2: { input: 'seven' },
    4: { after: ['', 'print(withdraw(100, 30))', 'try:', '    withdraw(100, 500)', 'except ValueError as problem:', '    print("refused:", problem)'] },
  },
  'number-guessing-game': {
    2: { before: ['secret = 12'], input: '10\n15\n12' },
  },
  'expense-tracker': {
    1: { after: ['', 'FILE.unlink(missing_ok=True)', 'add("2026-12-05", "food", 80)', 'print(FILE.read_text())'] },
    2: { before: ['import csv', 'from pathlib import Path', '', 'FILE = Path("expenses.csv")', 'FILE.write_text("category,amount\\nfood,80\\ntravel,450\\n")', ''], after: ['', 'rows = load()'] },
    3: { after: ['', 'spent = monthly([', '    {"date": "2026-11-28", "amount": 120.0},', '    {"date": "2026-12-02", "amount": 450.0},', '    {"date": "2026-12-05", "amount": 80.0},', '])'] },
  },
}

/** Parts shown as a whole program, because their lines only make sense inside one. */
export const WHOLE: Record<string, Record<number, { code: string[]; input?: string }>> = {
  'number-guessing-game': {
    3: { code: ['secret = 12', 'while True:', '    try:', '        guess = int(input("Guess 1-20: "))', '    except ValueError:', '        print("Numbers only")', '        continue', '    if guess == secret:', '        print("Got it")', '        break'], input: 'twelve\n12' },
    4: { code: ['def main():', '    secret = 12', '    guess = 12', '    print("Got it" if guess == secret else "Try again")', '', 'if __name__ == "__main__":', '    main()'] },
  },
}
