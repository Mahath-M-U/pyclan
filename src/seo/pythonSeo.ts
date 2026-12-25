/** Titles and descriptions for the topics of the cheat sheet and the idioms. They load with those pages. */
import type { CheatSection } from '../data/cheatsheet'
import type { Idiom } from '../data/idioms'
import { clip, withBrand } from './text'
import type { PageSeo } from './text'

/** Each topic's heading in full ("Python strings"), and what else its title mentions. */
const CHEAT: Record<string, [heading: string, covers?: string]> = {
  'getting-started': ['Python basics', 'run code, print, input'],
  'variables-types': ['Python variables and data types'],
  operators: ['Python operators and maths'],
  strings: ['Python strings', 'methods, slicing, f-strings'],
  conditionals: ['Python if, elif and match'],
  loops: ['Python loops', 'for, while, range, zip'],
  lists: ['Python lists', 'add, sort, slice, copy'],
  'tuples-sets': ['Python tuples and sets'],
  dicts: ['Python dictionaries', 'read, loop, count'],
  comprehensions: ['Python comprehensions', 'list, set, dict'],
  functions: ['Python functions', 'arguments, scope'],
  classes: ['Python classes', 'inheritance, properties'],
  exceptions: ['Python exceptions', 'try, except, raise'],
  'type-hints': ['Python type hints', 'typing, generics'],
  dataclasses: ['Python dataclasses'],
  enums: ['Python enums', 'Enum and StrEnum'],
  'iterators-generators': ['Python generators and iterators'],
  decorators: ['Python decorators'],
  'context-managers': ['Python context managers'],
  'functional-tools': ['Python sorting, lambda and functools'],
  'collections-itertools': ['Python collections and itertools'],
  async: ['Python async and await', 'asyncio'],
  concurrency: ['Python threads and processes'],
  files: ['Python files and paths', 'open, pathlib'],
  'json-csv': ['Python JSON and CSV'],
  sqlite: ['Python SQLite', 'sqlite3 queries, transactions'],
  dates: ['Python dates and times', 'datetime'],
  'command-line': ['Python command-line programs', 'argparse'],
  modules: ['Python modules and packages'],
  logging: ['Python logging'],
  regex: ['Python regular expressions', 're module'],
  builtins: ['Python built-in functions'],
  debugging: ['Python debugging'],
  environments: ['Python virtual environments', 'venv, pip, uv'],
  publishing: ['Python packaging', 'build, publish, PyPI'],
  testing: ['Python testing with pytest'],
  'code-quality': ['Python linting and formatting', 'Ruff, mypy'],
  performance: ['Python performance and profiling'],
}

/** "Python strings cheat sheet", for a topic's page heading and links to it. */
export const cheatHeading = (s: CheatSection): string => `${CHEAT[s.id]?.[0] ?? `Python: ${s.title}`} cheat sheet`

export function cheatSeo(s: CheatSection): PageSeo {
  const covers = CHEAT[s.id]?.[1]
  return { title: withBrand(cheatHeading(s) + (covers ? `: ${covers}` : '')), description: clip(`${cheatHeading(s)}. ${s.intro}`) }
}

export const idiomSeo = (i: Idiom): PageSeo => ({ title: withBrand(`Python: ${i.title}`), description: clip(`${i.why} See the Pythonic version beside the one to avoid.`) })
