export type Level = 'Beginner' | 'Intermediate' | 'Advanced'

export type CategoryId =
  | 'basics'
  | 'data-structures'
  | 'functions'
  | 'files-errors'
  | 'oop'
  | 'projects'

export interface Category {
  id: CategoryId
  label: string
}

export interface Course {
  slug: string
  title: string
  summary: string
  category: CategoryId
  level: Level
  lessons: number
  minutes: number
  /** Two or three short lines of real Python, shown as the card's cover. */
  snippet: string[]
  isNew?: boolean
}

export const categories: Category[] = [
  { id: 'basics', label: 'Basics' },
  { id: 'data-structures', label: 'Data structures' },
  { id: 'functions', label: 'Functions' },
  { id: 'files-errors', label: 'Files & errors' },
  { id: 'oop', label: 'Classes & objects' },
  { id: 'projects', label: 'Projects' },
]

export const courses: Course[] = [
  {
    slug: 'hello-python',
    title: 'Hello, Python',
    summary: 'Run your first program and learn how Python reads your code, line by line.',
    category: 'basics',
    level: 'Beginner',
    lessons: 4,
    minutes: 15,
    snippet: ['name = "friend"', 'print(f"Hello, {name}!")'],
  },
  {
    slug: 'variables-and-types',
    title: 'Variables and types',
    summary: 'Store values, tell numbers from strings, and convert between them safely.',
    category: 'basics',
    level: 'Beginner',
    lessons: 4,
    minutes: 15,
    snippet: ['age = int("30")', 'print(type(age))'],
  },
  {
    slug: 'making-decisions',
    title: 'Making decisions',
    summary: 'Use if, elif and else to make your programs respond to what happens.',
    category: 'basics',
    level: 'Beginner',
    lessons: 4,
    minutes: 15,
    snippet: ['if score >= 50:', '    print("pass")'],
  },
  {
    slug: 'loops',
    title: 'Loops that make sense',
    summary: 'Repeat work with for and while, and know when to stop with break.',
    category: 'basics',
    level: 'Beginner',
    lessons: 4,
    minutes: 15,
    snippet: ['for n in range(3):', '    print(n * n)'],
  },
  {
    slug: 'lists',
    title: 'Working with lists',
    summary: 'Add, slice, sort and loop over lists, the workhorse of everyday Python.',
    category: 'data-structures',
    level: 'Beginner',
    lessons: 4,
    minutes: 15,
    snippet: ['fruits = ["fig", "kiwi"]', 'fruits.append("mango")'],
  },
  {
    slug: 'dictionaries',
    title: 'Dictionaries',
    summary: 'Look things up by key, count items and model real records with dicts.',
    category: 'data-structures',
    level: 'Intermediate',
    lessons: 4,
    minutes: 20,
    snippet: ['stock = {"pens": 12}', 'stock["pens"] -= 1'],
  },
  {
    slug: 'sets-and-tuples',
    title: 'Sets and tuples',
    summary: 'Remove duplicates, compare groups and keep values that should never change.',
    category: 'data-structures',
    level: 'Intermediate',
    lessons: 4,
    minutes: 20,
    snippet: ['seen = {1, 2, 2, 3}', 'point = (4, 7)'],
    isNew: true,
  },
  {
    slug: 'comprehensions',
    title: 'Comprehensions',
    summary: 'Build lists and dicts in one readable line, and learn when not to.',
    category: 'data-structures',
    level: 'Advanced',
    lessons: 4,
    minutes: 25,
    snippet: ['squares = [n * n', '           for n in range(5)]'],
  },
  {
    slug: 'your-first-functions',
    title: 'Your first functions',
    summary: 'Name a piece of work, pass it inputs and get a result back with return.',
    category: 'functions',
    level: 'Beginner',
    lessons: 4,
    minutes: 15,
    snippet: ['def greet(name):', '    return f"Hi {name}"'],
  },
  {
    slug: 'arguments-in-depth',
    title: 'Arguments in depth',
    summary: 'Default values, keyword arguments, *args and **kwargs without the confusion.',
    category: 'functions',
    level: 'Intermediate',
    lessons: 4,
    minutes: 20,
    snippet: ['def order(item, qty=1):', '    ...'],
  },
  {
    slug: 'decorators',
    title: 'Decorators, gently',
    summary: 'Wrap functions to add timing, logging or checks, step by step.',
    category: 'functions',
    level: 'Advanced',
    lessons: 4,
    minutes: 25,
    snippet: ['@timed', 'def build_report():'],
    isNew: true,
  },
  {
    slug: 'reading-files',
    title: 'Reading and writing files',
    summary: 'Open text and CSV files safely with with, and save your results.',
    category: 'files-errors',
    level: 'Intermediate',
    lessons: 4,
    minutes: 20,
    snippet: ['with open("notes.txt") as f:', '    lines = f.readlines()'],
  },
  {
    slug: 'handling-errors',
    title: 'Handling errors',
    summary: 'Read a traceback, catch the right exception and fail with a clear message.',
    category: 'files-errors',
    level: 'Intermediate',
    lessons: 4,
    minutes: 20,
    snippet: ['try:', '    total = int(text)', 'except ValueError:'],
  },
  {
    slug: 'classes',
    title: 'Classes and objects',
    summary: 'Bundle data and behaviour together, and see why __init__ matters.',
    category: 'oop',
    level: 'Intermediate',
    lessons: 4,
    minutes: 20,
    snippet: ['class Pet:', '    def __init__(self, name):'],
  },
  {
    slug: 'number-guessing-game',
    title: 'Number guessing game',
    summary: 'Put loops, input and conditions together in a small game you can share.',
    category: 'projects',
    level: 'Beginner',
    lessons: 4,
    minutes: 15,
    snippet: ['secret = randint(1, 20)', 'guess = int(input("? "))'],
  },
  {
    slug: 'expense-tracker',
    title: 'Expense tracker',
    summary: 'Save spending to a CSV file and print a monthly summary from it.',
    category: 'projects',
    level: 'Intermediate',
    lessons: 4,
    minutes: 20,
    snippet: ['rows = csv.DictReader(f)', 'total = sum(...)'],
  },
]

/** The address of a course page. */
export const courseHref = (slug: string) => `/learn/${slug}`
