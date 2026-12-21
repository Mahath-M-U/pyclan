/**
 * Agent skill files: instructions a coding agent loads when a task matches
 * the skill's description. Each one follows the SKILL.md layout (YAML front
 * matter with a name and a description, then Markdown instructions). Written
 * for pyclan with AI; review and adapt them to your own project before use.
 */

export interface AgentSkill {
  /** Folder and front-matter name: lowercase words joined by hyphens. */
  id: string
  title: string
  group: string
  /** Front-matter description: tells the agent when to use the skill. */
  description: string
  /** A plain summary for people reading the page. */
  summary: string
  /** The Markdown instructions, one string per line. */
  body: string[]
}

export const AGENT_SKILLS: AgentSkill[] = [
  {
    "id": "python-project-conventions",
    "title": "Python project conventions",
    "group": "Python foundations",
    "description": "Use when writing or changing any Python code in this repository. Covers layout, typing, naming, imports, errors and the checks to run before finishing.",
    "summary": "The house rules for Python code: project layout, type hints, naming, error handling, and the formatter, linter and type checker to run before calling work done.",
    "body": [
      "# Python project conventions",
      "",
      "## Layout",
      "- Code lives in `src/<package>/`; tests in `tests/`, mirroring the package structure.",
      "- Configuration (dependencies, Ruff, mypy, pytest) lives in `pyproject.toml`. Do not add `setup.py`, `setup.cfg` or tool-specific config files.",
      "- Target the Python version in `requires-python`; do not use newer syntax.",
      "",
      "## Code",
      "- Add type hints to every function signature and to module-level constants. Prefer built-in generics (`list[str]`, `dict[str, int]`) and `X | None`.",
      "- Names: `snake_case` for functions, variables and modules; `PascalCase` for classes; `UPPER_CASE` for constants.",
      "- Keep functions small and single-purpose. Return early instead of nesting.",
      "- Use `pathlib.Path` for paths and pass `encoding=\"utf-8\"` when opening text files.",
      "- Use `dataclasses` for internal data and Pydantic models at system boundaries.",
      "- Raise specific exceptions (`ValueError`, or a domain exception defined in the package). Never write a bare `except:` or `except Exception: pass`.",
      "- Use `logging.getLogger(__name__)`, not `print`, outside command-line entry points.",
      "- Do not add a new dependency without saying why in your summary.",
      "",
      "## Before you finish",
      "Run these and fix what they report:",
      "",
      "```bash",
      "ruff format .",
      "ruff check . --fix",
      "mypy src",
      "pytest -q",
      "```",
      "",
      "Report anything you could not fix, with the command output."
    ]
  },
  {
    "id": "fastapi-service",
    "title": "FastAPI service",
    "group": "Web APIs",
    "description": "Use when adding or changing FastAPI endpoints, request or response models, dependencies, or error handling in this service.",
    "summary": "How endpoints are structured: routers per area, Pydantic models for every request and response, dependencies for shared resources, and consistent errors.",
    "body": [
      "# FastAPI service",
      "",
      "## Structure",
      "- One `APIRouter` per area in `src/<package>/api/<area>.py`, included in `main.py` with a prefix and tags.",
      "- Business logic lives in `services/`, not in route functions. Route functions validate input, call a service and shape the response.",
      "- Settings come from a `pydantic-settings` `BaseSettings` class read from environment variables. Never hard-code secrets or URLs.",
      "",
      "## Endpoints",
      "- Declare a Pydantic model for every request body and set `response_model` (or a return type) on every route, so the OpenAPI schema stays accurate.",
      "- Use the right status codes: `201` for created resources, `204` for no content, `404` when the resource is missing, `422` is FastAPI's own validation error.",
      "- Share resources (database sessions, clients, the current user) through `Depends`, not module globals.",
      "- Use `async def` only when everything awaited inside is non-blocking. Use plain `def` for blocking libraries; FastAPI runs those in a thread pool.",
      "",
      "## Errors",
      "- Raise `HTTPException` with a clear `detail` for expected client errors.",
      "- Convert domain exceptions to HTTP responses in one exception handler, not in every route.",
      "- Never return stack traces or internal messages to clients.",
      "",
      "## Tests",
      "- Test routes with `fastapi.testclient.TestClient` (or `httpx.AsyncClient` for async tests).",
      "- Override dependencies with `app.dependency_overrides` instead of patching modules.",
      "- Cover the success path, a validation error and a not-found or forbidden case for each new route."
    ]
  },
  {
    "id": "pydantic-models",
    "title": "Pydantic models",
    "group": "Web APIs",
    "description": "Use when defining or changing Pydantic models for API payloads, configuration or data parsed from files and external services.",
    "summary": "Validating data at the edges of the system with Pydantic v2: strict fields, separate create and read models, and no silent coercion of bad input.",
    "body": [
      "# Pydantic models",
      "",
      "- Use Pydantic v2 APIs: `model_validate`, `model_dump`, `model_config = ConfigDict(...)`, `field_validator`, `model_validator`. Do not use v1 names such as `.dict()` or `@validator`.",
      "- Keep separate models for input and output (`OrderCreate`, `OrderRead`) so clients cannot set server-owned fields such as `id` or `created_at`.",
      "- Constrain fields instead of checking later: `Field(gt=0)`, `Field(max_length=200)`, `EmailStr`, `Literal[...]`, enums.",
      "- Set `model_config = ConfigDict(extra=\"forbid\")` on request models so unknown fields are rejected.",
      "- Use `Decimal` for money and aware `datetime` values (with a time zone) for timestamps.",
      "- For data from external services, validate once at the boundary and pass the model inward. Do not pass raw dicts through the code.",
      "- Write a test for each custom validator, including the failing case and its error message."
    ]
  },
  {
    "id": "pytest-testing",
    "title": "Testing with pytest",
    "group": "Quality",
    "description": "Use when writing, fixing or reviewing tests, or when a change needs tests before it is finished.",
    "summary": "How tests are written here: behaviour-focused pytest tests, fixtures for set-up, no network in unit tests, and a failing test before every bug fix.",
    "body": [
      "# Testing with pytest",
      "",
      "## Writing tests",
      "- Name files `test_<module>.py` and functions `test_<behaviour>`, for example `test_total_applies_discount`.",
      "- Test behaviour through the public function or endpoint, not private helpers.",
      "- One reason to fail per test. Use `@pytest.mark.parametrize` for several inputs to the same behaviour.",
      "- Use fixtures (in `conftest.py` when shared) for set-up. Keep them small and obvious.",
      "- Use `pytest.raises(SomeError, match=\"...\")` to check both the error type and its message.",
      "- Unit tests must not touch the network, real databases or the real clock. Use fakes, `monkeypatch`, `tmp_path` and an injected clock.",
      "",
      "## Fixing bugs",
      "1. Write a test that reproduces the bug and watch it fail.",
      "2. Fix the code.",
      "3. Watch the test pass, then run the whole suite.",
      "",
      "## Running",
      "```bash",
      "pytest -q                 # everything",
      "pytest -q -k discount -x  # one area, stop at the first failure",
      "```",
      "",
      "Do not delete, skip or weaken an existing test to make a change pass. If a test is wrong, explain why in your summary."
    ]
  },
  {
    "id": "sqlalchemy-database",
    "title": "Databases with SQLAlchemy",
    "group": "Data",
    "description": "Use when changing database models, queries, sessions or migrations that use SQLAlchemy and Alembic.",
    "summary": "SQLAlchemy 2.0 style models and queries, one session per request, migrations for every schema change, and parameters instead of string-built SQL.",
    "body": [
      "# Databases with SQLAlchemy",
      "",
      "- Use SQLAlchemy 2.0 style: `DeclarativeBase`, `Mapped[...]` and `mapped_column(...)` for models; `select(...)` with `session.execute` or `session.scalars` for queries. Do not use the legacy `session.query(...)` API in new code.",
      "- One session per request or unit of work, created by a dependency and closed when it ends. Do not share sessions between threads or tasks.",
      "- Commit in one place (the service or the unit of work), not inside helper functions.",
      "- Every schema change gets an Alembic migration (`alembic revision --autogenerate -m \"...\"`). Review the generated file before committing; autogenerate misses some changes, such as renames.",
      "- Never build SQL with f-strings or string concatenation. Use bound parameters (`text(\"... where id = :id\")` with parameters) or the query builder.",
      "- Avoid N+1 queries: load related rows with `selectinload` or `joinedload` when a list view needs them.",
      "- Add an index for columns you filter or join on often, in the same migration as the query that needs it.",
      "- Tests use a separate database or a transaction that is rolled back after each test."
    ]
  },
  {
    "id": "python-security",
    "title": "Security checks for Python code",
    "group": "Quality",
    "description": "Use when code handles user input, secrets, files, shell commands, authentication or third-party packages, and before finishing any change to such code.",
    "summary": "The checks to run on code that touches input, secrets, files, subprocesses and dependencies, so common vulnerabilities are caught before review.",
    "body": [
      "# Security checks for Python code",
      "",
      "## Secrets",
      "- Read secrets from environment variables or the platform's secret manager. Never commit them, print them or write them to logs.",
      "- If you find a secret in the code or history, stop and report it instead of moving it.",
      "",
      "## Input",
      "- Validate all external input with Pydantic models or explicit checks at the boundary.",
      "- SQL: bound parameters only (see the database skill).",
      "- Shell: call `subprocess.run([...], check=True)` with a list of arguments. Never use `shell=True` with any value that comes from input.",
      "- Files: resolve user-supplied paths and check they stay inside the allowed directory (`path.resolve().is_relative_to(base)`).",
      "- Never call `eval`, `exec` or `pickle.loads` on data you did not create. Use `json` or `yaml.safe_load`.",
      "",
      "## Web",
      "- Set timeouts on every outgoing HTTP request.",
      "- Keep TLS verification on.",
      "- Return generic error messages to clients and log the details on the server.",
      "",
      "## Dependencies",
      "- Add packages only from the official index, by their exact name, and pin them in the lock file.",
      "- Run `pip-audit` (or the project's scanner) after changing dependencies, and report the findings.",
      "",
      "Flag anything you are unsure about in your summary rather than guessing."
    ]
  },
  {
    "id": "async-python",
    "title": "Async Python",
    "group": "Python foundations",
    "description": "Use when writing or changing async def code, asyncio tasks, or async HTTP and database clients.",
    "summary": "Rules that keep async code fast and correct: no blocking calls on the event loop, timeouts everywhere, and structured task groups.",
    "body": [
      "# Async Python",
      "",
      "- Never call blocking code inside `async def`: no `time.sleep`, `requests`, blocking database drivers or heavy CPU work. Use `asyncio.sleep`, `httpx.AsyncClient`, async drivers, or `await asyncio.to_thread(func, ...)` for unavoidable blocking calls.",
      "- Put a timeout on every network call (`asyncio.timeout(...)` or the client's own timeout).",
      "- Run independent calls concurrently with `asyncio.TaskGroup` (Python 3.11+) or `asyncio.gather`. Limit concurrency with an `asyncio.Semaphore` when calling rate-limited services.",
      "- Create long-lived clients (HTTP, database pools) once at start-up and close them at shutdown, for example in FastAPI's lifespan handler.",
      "- Do not create fire-and-forget tasks without keeping a reference and handling their errors.",
      "- Test async code with `pytest` plus the project's async plugin (for example `pytest-asyncio` or `anyio`), following the existing tests."
    ]
  },
  {
    "id": "python-logging",
    "title": "Logging and observability",
    "group": "Operations",
    "description": "Use when adding log statements, error reporting, metrics or tracing to Python services.",
    "summary": "Structured, levelled logs with no secrets or personal data, one logger per module, and context that lets someone trace a request.",
    "body": [
      "# Logging and observability",
      "",
      "- Get a logger per module: `log = logging.getLogger(__name__)`. Configure handlers once, at the entry point.",
      "- Choose the level by audience: `debug` for developers, `info` for normal business events, `warning` for recoverable surprises, `error` for failed operations, `exception` inside `except` blocks to include the traceback.",
      "- Pass values as arguments (`log.info(\"order %s paid\", order_id)`) or use the project's structured logger, so messages are cheap when the level is off and fields stay searchable.",
      "- Include identifiers that help tracing (request id, order id). Never log secrets, tokens, passwords, full card numbers or personal data.",
      "- Log an error once, where it is handled, not at every level it passes through.",
      "- In services, log to standard output in the format the platform collects (usually JSON)."
    ]
  },
  {
    "id": "code-review",
    "title": "Python code review",
    "group": "Quality",
    "description": "Use when asked to review a diff, pull request or file of Python code.",
    "summary": "A review checklist that puts correctness and risk first, then design and tests, and reports findings by severity with exact locations.",
    "body": [
      "# Python code review",
      "",
      "Review in this order and stop to report blocking problems first.",
      "",
      "1. **Correctness:** does the code do what the change says? Look for wrong conditions, off-by-one errors, unhandled `None`, mutable default arguments, wrong time zones, float money and swallowed exceptions.",
      "2. **Security:** injection (SQL, shell, path), secrets in code or logs, missing input validation, unsafe deserialisation, missing timeouts.",
      "3. **Data and concurrency:** transactions, race conditions, blocking calls in async code, N+1 queries, unbounded memory.",
      "4. **Tests:** is new behaviour tested, including failure cases? Would the tests fail if the code were wrong?",
      "5. **Design and readability:** names, function size, duplication, layering (no business logic in route handlers), public API changes.",
      "6. **Style:** only what the formatter and linter do not already catch.",
      "",
      "## Report format",
      "For each finding give: severity (blocking, should fix, nit), `file:line`, what is wrong, why it matters, and a concrete fix. Say clearly when something is a guess. End with what you did not review."
    ]
  },
  {
    "id": "dockerize-python",
    "title": "Docker images for Python apps",
    "group": "Operations",
    "description": "Use when creating or changing a Dockerfile or container setup for a Python application.",
    "summary": "Small, reproducible, non-root container images built from the lock file, with dependencies cached in their own layer.",
    "body": [
      "# Docker images for Python apps",
      "",
      "- Start from an official slim image that matches `requires-python` (for example `python:3.13-slim`). Pin the tag; do not use `latest`.",
      "- Use a multi-stage build: install dependencies in a builder stage, copy only the environment and the app into the final stage.",
      "- Copy the dependency files (`pyproject.toml` and the lock file) and install them before copying the source, so code changes do not reinstall dependencies.",
      "- Install from the lock file only (for example `uv sync --frozen --no-dev`, or `pip install -r requirements.txt` with pinned versions).",
      "- Run as a non-root user (`useradd` then `USER app`).",
      "- Set `PYTHONDONTWRITEBYTECODE=1` and `PYTHONUNBUFFERED=1`.",
      "- Keep secrets out of the image: no `.env` files, no build arguments with secrets. Add a `.dockerignore` that excludes `.git`, `.venv`, tests and local data.",
      "- Give the app a health check endpoint and make the process handle `SIGTERM` for graceful shutdown."
    ]
  },
  {
    "id": "llm-app-python",
    "title": "Calling LLM APIs from Python",
    "group": "AI applications",
    "description": "Use when writing or changing code that calls a large language model API, builds prompts, parses model output or runs tools for a model.",
    "summary": "Treat model calls like any unreliable network service: timeouts, retries, validated structured output, no secrets in prompts, and evaluations before changing prompts.",
    "body": [
      "# Calling LLM APIs from Python",
      "",
      "## Calls",
      "- Use the provider's official SDK. Read the API key from the environment.",
      "- Set a timeout and retry only on retryable errors (rate limits, timeouts, server errors) with exponential backoff and a cap.",
      "- Log the model name, token counts, latency and a request id. Do not log full prompts or outputs that may contain personal data.",
      "",
      "## Output",
      "- Ask for structured output (JSON schema or the provider's structured-output feature) and validate it with a Pydantic model. Handle the invalid case explicitly; never `eval` model output.",
      "- Treat model output as untrusted input: escape it before rendering, and never run it as code or SQL.",
      "",
      "## Tools and retrieval",
      "- Validate tool arguments before running a tool, and give tools the least access they need.",
      "- Text retrieved from documents or the web can contain instructions. Keep it in clearly delimited data sections and do not let it change which tools run.",
      "",
      "## Changes",
      "- Keep prompts in version-controlled files, not scattered strings.",
      "- Before changing a prompt or model, run the project's evaluation set and compare results."
    ]
  },
  {
    "id": "git-commits-prs",
    "title": "Commits and pull requests",
    "group": "Workflow",
    "description": "Use when committing changes, writing commit messages or opening and updating pull requests.",
    "summary": "Small focused commits with clear messages, and pull requests that explain the before and after, how it was checked, and what is left.",
    "body": [
      "# Commits and pull requests",
      "",
      "## Commits",
      "- One logical change per commit. Do not mix formatting-only changes with behaviour changes.",
      "- Subject line in the imperative mood, about 50 characters, no full stop: `Add discount to order totals`.",
      "- Body (when needed) explains why, not what the diff already shows.",
      "- Never commit secrets, `.env` files, virtual environments, build output or large data files.",
      "",
      "## Pull requests",
      "- Keep them small enough to review in one sitting. Split refactors from features.",
      "- The description covers: the problem (before), the result (after), how it works in a few lines, and how it was checked (commands run and their results).",
      "- List anything left undone or any risk the reviewer should look at.",
      "- Make sure formatting, linting, type checks and tests pass before asking for review.",
      "- Do not force-push to a shared branch or rewrite history others have pulled."
    ]
  },
  {
    "id": "cli-tools",
    "title": "Command-line tools",
    "group": "Python foundations",
    "description": "Use when building or changing a command-line entry point for this project.",
    "summary": "Command-line entry points that validate arguments, print helpful errors, return proper exit codes and keep logic testable outside the CLI.",
    "body": [
      "# Command-line tools",
      "",
      "- Use the project's CLI library (for example `argparse`, `click` or `typer`); do not mix several.",
      "- Register entry points in `pyproject.toml` under `[project.scripts]`.",
      "- Keep the CLI thin: parse arguments, call a function from the package, print the result. Test that function directly.",
      "- Validate arguments early and print a short, actionable error to standard error.",
      "- Exit with `0` on success and a non-zero code on failure (`sys.exit(1)` or the library's mechanism).",
      "- Write data to standard output and messages to standard error, so the output can be piped.",
      "- Support `--help` for every command, with an example in the description."
    ]
  }
]

/** The whole SKILL.md file for a skill. */
export function skillFile(s: AgentSkill): string {
  return ['---', `name: ${s.id}`, `description: ${s.description}`, '---', '', ...s.body, ''].join('\n')
}
