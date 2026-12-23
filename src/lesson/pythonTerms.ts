import type { Term } from './kit'

/** The words each Python course uses, in plain English. */
export const PYTHON_TERMS: Record<string, Term[]> = {
  'hello-python': [
    ['Interpreter', 'The program that reads your Python code and runs it, one line after another.'],
    ['Statement', 'One instruction, such as a call to print() or an assignment.'],
    ['String', 'Text between quotes, such as "hello".'],
    ['Comment', 'A note for people, after a #. Python skips it.'],
  ],
  'variables-and-types': [
    ['Variable', 'A name that refers to a value.'],
    ['Type', 'The kind of a value, such as int, float, str or bool. It decides what you can do with the value.'],
    ['Assignment', 'Giving a name to a value with =.'],
    ['Conversion', 'Making a value of another type from one you have, such as int("42").'],
  ],
  'making-decisions': [
    ['Condition', 'An expression that Python treats as true or false.'],
    ['Boolean', 'A value that is either True or False.'],
    ['Block', 'The indented lines that belong to an if, a loop or a function.'],
    ['Truthy and falsy', 'How a value counts in a condition. Empty text, empty collections, 0 and None count as false.'],
  ],
  loops: [
    ['Iteration', 'One pass through the body of a loop.'],
    ['Iterable', 'Anything a for loop can go through, such as a list, text or a range.'],
    ['range()', 'A series of whole numbers that stops before its end value.'],
    ['break and continue', 'break leaves the loop at once. continue skips to the next iteration.'],
  ],
  lists: [
    ['List', 'A collection that keeps its order and can be changed.'],
    ['Index', 'The position of an item. The first is 0, and -1 is the last.'],
    ['Slice', 'A new list with part of another, such as items[1:3]. The end position is left out.'],
    ['Mutable', 'Can be changed after it is made. Lists are mutable.'],
  ],
  dictionaries: [
    ['Dictionary', 'A collection that finds each value by its key.'],
    ['Key', 'What you look a value up by. Each key appears once.'],
    ['KeyError', 'What Python raises when you ask with [ ] for a key that is not there.'],
    ['get()', 'Looks up a key and gives None, or a default you choose, when it is missing.'],
  ],
  'sets-and-tuples': [
    ['Set', 'A collection with no order in which each item appears once.'],
    ['Tuple', 'A collection that keeps its order and cannot be changed.'],
    ['Unpacking', 'Giving several names to the items of a collection in one line, such as x, y = point.'],
    ['Immutable', 'Cannot be changed after it is made. Tuples and strings are immutable.'],
  ],
  comprehensions: [
    ['Comprehension', 'A list, set or dictionary built from a loop written in one expression.'],
    ['Filter', 'The if at the end of a comprehension, which decides which items are kept.'],
    ['Generator expression', 'Like a list comprehension in round brackets. It makes items one at a time instead of all at once.'],
  ],
  'your-first-functions': [
    ['Function', 'A named block of code that you can call many times.'],
    ['Parameter and argument', 'The parameter is the name in the function’s definition. The argument is the value you pass in.'],
    ['Return value', 'What a function gives back to the code that called it. Without return, that is None.'],
    ['Scope', 'Where a name can be used. A name made inside a function is known only there.'],
  ],
  'arguments-in-depth': [
    ['Positional argument', 'An argument matched to a parameter by its place.'],
    ['Keyword argument', 'An argument matched by name, such as end="".'],
    ['Default value', 'What a parameter gets when the caller leaves it out. It is made once, when the function is defined.'],
    ['*args and **kwargs', 'Collect extra positional arguments in a tuple, and extra keyword arguments in a dictionary.'],
  ],
  decorators: [
    ['Decorator', 'A function that takes a function and gives back another to use in its place.'],
    ['Wrapper', 'The inner function that adds something before or after calling the original.'],
    ['Closure', 'A function that remembers names from the function it was made in.'],
    ['functools.wraps', 'Keeps the original function’s name and docstring on the wrapper.'],
  ],
  'reading-files': [
    ['Context manager', 'What you use with the with statement. For a file, it closes the file even after an error.'],
    ['Mode', 'How a file is opened: "r" reads, "w" replaces the content and "a" adds to the end.'],
    ['Encoding', 'How text is stored as bytes. UTF-8 is the usual choice.'],
    ['Path', 'Where a file is. pathlib.Path holds one and works on every system.'],
  ],
  'handling-errors': [
    ['Exception', 'An object that says what went wrong. It stops the program unless something catches it.'],
    ['Traceback', 'The report of an uncaught exception. Read it from the bottom: the last line says what went wrong.'],
    ['try and except', 'Runs code that may fail, and says what to do for each kind of error.'],
    ['raise', 'Reports an error from your own code.'],
  ],
  classes: [
    ['Class', 'A description of a kind of object: the data it holds and what it can do.'],
    ['Instance', 'One object made from a class.'],
    ['self', 'The instance a method was called on. Python passes it in for you.'],
    ['__init__', 'The method that sets up a new instance.'],
  ],
  'number-guessing-game': [
    ['Module', 'A file of Python code that you use with import, such as random.'],
    ['input()', 'Waits for the user to type, and always gives back text.'],
    ['Validation', 'Checking what a user typed before you use it.'],
  ],
  'expense-tracker': [
    ['CSV', 'A plain text table: one row on each line, with commas between the values.'],
    ['Persistence', 'Keeping data after the program ends, for example in a file.'],
    ['Decomposition', 'Splitting a program into small functions that each do one job.'],
  ],
}
