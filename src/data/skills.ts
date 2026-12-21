import type { DocLink } from '../explorer/types'

/**
 * Common skills of a working Python developer, grouped by area. Each skill
 * says what being able to do it looks like, gives an exercise to do without
 * AI help, and points to pyclan pages and official documentation.
 */

export type SkillLevel = 'Foundation' | 'Working' | 'Advanced'

export interface Skill {
  id: string
  title: string
  level: SkillLevel
  /** What you can do when you have the skill. */
  canDo: string[]
  /** A short exercise to do on your own, without an AI assistant. */
  practice: string
  /** pyclan pages, as in-site links. */
  onSite: { label: string; href: string }[]
  docs: DocLink[]
}

export interface SkillArea {
  id: string
  title: string
  summary: string
  skills: Skill[]
}

const PY = 'https://docs.python.org/3'

export const SKILL_AREAS: SkillArea[] = [
  {
    id: 'language',
    title: 'The language itself',
    summary: 'Reading and writing everyday Python fluently.',
    skills: [
      {
        id: 'core-types',
        title: 'Core types and control flow',
        level: 'Foundation',
        canDo: ['Choose between list, tuple, set and dict for a job', 'Write loops and conditions without off-by-one mistakes', 'Read a traceback and find the failing line'],
        practice: 'Count how often each word appears in a paragraph and print the five most common, using only the standard library.',
        onSite: [
          { label: 'Python cheat sheet', href: '#/cheatsheet' },
          { label: 'Course: Dictionaries', href: '#/learn/dictionaries' },
        ],
        docs: [{ label: 'The Python Tutorial', url: `${PY}/tutorial/` }],
      },
      {
        id: 'functions',
        title: 'Functions, arguments and decorators',
        level: 'Working',
        canDo: ['Use default, keyword-only and *args/**kwargs parameters', 'Avoid mutable default arguments', 'Write a simple decorator and explain what it wraps'],
        practice: 'Write a @timed decorator that prints how long a function took, and keeps the function’s name and docstring.',
        onSite: [
          { label: 'Course: Arguments in depth', href: '#/learn/arguments-in-depth' },
          { label: 'Course: Decorators, gently', href: '#/learn/decorators' },
        ],
        docs: [{ label: 'Defining functions (tutorial)', url: `${PY}/tutorial/controlflow.html#defining-functions` }],
      },
      {
        id: 'idioms',
        title: 'Idiomatic, readable code',
        level: 'Working',
        canDo: ['Use comprehensions, enumerate, zip and unpacking where they read better', 'Follow PEP 8 naming and layout', 'Explain why a version is more Pythonic, not just shorter'],
        practice: 'Take a 30-line function you wrote months ago and rewrite it for readability, then explain each change in one sentence.',
        onSite: [{ label: 'Idiomatic Python', href: '#/idioms' }],
        docs: [{ label: 'PEP 8: Style Guide for Python Code', url: 'https://peps.python.org/pep-0008/' }],
      },
      {
        id: 'oop',
        title: 'Classes and data classes',
        level: 'Working',
        canDo: ['Model data with dataclasses', 'Know when a plain function or dict is simpler than a class', 'Use properties and dunder methods such as __repr__'],
        practice: 'Model an invoice with line items as dataclasses, with a total property and a readable repr.',
        onSite: [{ label: 'Course: Classes and objects', href: '#/learn/classes' }],
        docs: [{ label: 'dataclasses', url: `${PY}/library/dataclasses.html` }],
      },
      {
        id: 'typing',
        title: 'Type hints',
        level: 'Working',
        canDo: ['Annotate function signatures and return types', 'Use Optional, unions and generics in collections', 'Run a type checker and fix what it finds'],
        practice: 'Add type hints to a small module and make a type checker run clean, without using Any.',
        onSite: [],
        docs: [{ label: 'typing', url: `${PY}/library/typing.html` }],
      },
    ],
  },
  {
    id: 'reliability',
    title: 'Correctness and reliability',
    summary: 'Code that fails clearly and is proved by tests.',
    skills: [
      {
        id: 'errors',
        title: 'Errors and exceptions',
        level: 'Foundation',
        canDo: ['Catch specific exceptions, not bare except', 'Raise your own exceptions with useful messages', 'Use finally and context managers to clean up'],
        practice: 'Write a function that reads a config file and raises one clear error for each way it can be wrong.',
        onSite: [{ label: 'Course: Handling errors', href: '#/learn/handling-errors' }],
        docs: [{ label: 'Errors and exceptions (tutorial)', url: `${PY}/tutorial/errors.html` }],
      },
      {
        id: 'testing',
        title: 'Testing with pytest',
        level: 'Working',
        canDo: ['Write focused tests with clear arrange, act and assert steps', 'Use fixtures and parametrize', 'Test the error cases, not just the happy path'],
        practice: 'Write tests first for a function that splits a bill between people with rounding, then make them pass.',
        onSite: [],
        docs: [
          { label: 'pytest documentation', url: 'https://docs.pytest.org/en/stable/' },
          { label: 'unittest', url: `${PY}/library/unittest.html` },
        ],
      },
      {
        id: 'debugging',
        title: 'Debugging and logging',
        level: 'Working',
        canDo: ['Step through code with breakpoint() and pdb', 'Log with levels instead of print', 'Reproduce a bug with a minimal example before fixing it'],
        practice: 'Find a bug in an old script with breakpoint() only, no print statements, then add a test that would have caught it.',
        onSite: [{ label: 'Cheat sheet: Debugging', href: '#/cheatsheet' }],
        docs: [
          { label: 'pdb', url: `${PY}/library/pdb.html` },
          { label: 'Logging HOWTO', url: `${PY}/howto/logging.html` },
        ],
      },
    ],
  },
  {
    id: 'stdlib',
    title: 'Working with data and files',
    summary: 'The standard library jobs that come up every week.',
    skills: [
      {
        id: 'files',
        title: 'Files, paths and formats',
        level: 'Foundation',
        canDo: ['Use pathlib for paths', 'Read and write text, CSV and JSON safely with encodings', 'Process large files line by line'],
        practice: 'Merge every CSV file in a folder into one, skipping repeated header rows, using pathlib and csv.',
        onSite: [{ label: 'Course: Reading and writing files', href: '#/learn/reading-files' }],
        docs: [
          { label: 'pathlib', url: `${PY}/library/pathlib.html` },
          { label: 'json', url: `${PY}/library/json.html` },
        ],
      },
      {
        id: 'cli',
        title: 'Command-line tools',
        level: 'Working',
        canDo: ['Build a CLI with argparse, with help text and sensible defaults', 'Return proper exit codes', 'Read input from files or standard input'],
        practice: 'Turn one of your scripts into a CLI with --input, --output and --dry-run options.',
        onSite: [],
        docs: [{ label: 'argparse', url: `${PY}/library/argparse.html` }],
      },
      {
        id: 'sql',
        title: 'Databases and SQL',
        level: 'Working',
        canDo: ['Query with parameterized SQL, never string formatting', 'Use transactions', 'Know when an ORM helps and when plain SQL is clearer'],
        practice: 'Store your expense tracker’s data in SQLite with parameterized queries and a monthly total report.',
        onSite: [{ label: 'Course: Expense tracker', href: '#/learn/expense-tracker' }],
        docs: [{ label: 'sqlite3', url: `${PY}/library/sqlite3.html` }],
      },
    ],
  },
  {
    id: 'shipping',
    title: 'Projects and shipping',
    summary: 'Turning code into something others can install, run and trust.',
    skills: [
      {
        id: 'envs',
        title: 'Environments and dependencies',
        level: 'Foundation',
        canDo: ['Create and use a virtual environment for every project', 'Pin dependencies so others get the same versions', 'Explain why installing packages globally causes trouble'],
        practice: 'Set up a fresh project in a new virtual environment and write the three commands a teammate needs to run it.',
        onSite: [],
        docs: [{ label: 'venv', url: `${PY}/library/venv.html` }],
      },
      {
        id: 'packaging',
        title: 'Packaging',
        level: 'Advanced',
        canDo: ['Lay out a project with pyproject.toml', 'Build a wheel and install it in a clean environment', 'Separate the library from the scripts that use it'],
        practice: 'Package a small utility module, install it into a new environment, and import it from a separate script.',
        onSite: [],
        docs: [{ label: 'Packaging Python projects (PyPA)', url: 'https://packaging.python.org/en/latest/tutorials/packaging-projects/' }],
      },
      {
        id: 'git',
        title: 'Git and code review',
        level: 'Working',
        canDo: ['Work on branches and open small pull requests', 'Rebase or merge to catch up with main, and resolve conflicts', 'Undo safely: revert shared history, reset only your own'],
        practice: 'Do every story in Git practice without opening the hints.',
        onSite: [{ label: 'Git practice', href: '#/git' }],
        docs: [{ label: 'Pro Git book', url: 'https://git-scm.com/book/en/v2' }],
      },
    ],
  },
  {
    id: 'systems',
    title: 'Services and systems',
    summary: 'Python in production: APIs, security, concurrency and the cloud.',
    skills: [
      {
        id: 'apis',
        title: 'HTTP APIs',
        level: 'Working',
        canDo: ['Call APIs with timeouts, retries and proper error handling', 'Design endpoints with correct status codes', 'Validate input at the boundary'],
        practice: 'Write a client for a public API that retries on 429 and 503 with backoff and never waits forever.',
        onSite: [],
        docs: [{ label: 'urllib.request', url: `${PY}/library/urllib.request.html` }],
      },
      {
        id: 'auth',
        title: 'Authentication and security basics',
        level: 'Working',
        canDo: ['Choose between sessions, API keys, OAuth and JWTs for a job', 'Keep secrets out of code and logs', 'Recognise XSS, CSRF and injection risks'],
        practice: 'Solve every case in the Auth explorer, then explain each fix in your own words.',
        onSite: [{ label: 'Auth explorer', href: '#/auth' }],
        docs: [{ label: 'OWASP Cheat Sheet Series', url: 'https://cheatsheetseries.owasp.org/' }],
      },
      {
        id: 'concurrency',
        title: 'Concurrency',
        level: 'Advanced',
        canDo: ['Use asyncio for many waiting network calls', 'Use threads or processes through concurrent.futures', 'Know which one fits I/O-bound and CPU-bound work'],
        practice: 'Fetch 50 URLs one by one, then concurrently, and measure the difference; then explain why CPU-heavy work behaves differently.',
        onSite: [],
        docs: [
          { label: 'asyncio', url: `${PY}/library/asyncio.html` },
          { label: 'concurrent.futures', url: `${PY}/library/concurrent.futures.html` },
        ],
      },
      {
        id: 'performance',
        title: 'Performance',
        level: 'Advanced',
        canDo: ['Profile before optimising', 'Pick data structures by their cost', 'Cache results that are expensive and repeated'],
        practice: 'Profile a slow script with cProfile and remove its biggest hotspot, measuring before and after.',
        onSite: [],
        docs: [{ label: 'The Python profilers', url: `${PY}/library/profile.html` }],
      },
      {
        id: 'cloud',
        title: 'Cloud architecture',
        level: 'Advanced',
        canDo: ['Pick compute, storage and messaging services for a workload', 'Grant least-privilege access', 'Design for zone failures and retries'],
        practice: 'Solve the cross-integration challenges in one cloud explorer, then compare the same job on another platform.',
        onSite: [
          { label: 'Google Cloud explorer', href: '#/gcp' },
          { label: 'AWS explorer', href: '#/aws' },
          { label: 'Azure explorer', href: '#/azure' },
          { label: 'Compare platforms', href: '#/compare' },
        ],
        docs: [],
      },
    ],
  },
]
