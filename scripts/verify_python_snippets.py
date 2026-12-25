#!/usr/bin/env python3
"""Check every Python example in the lessons, cheat sheet and idioms guide.

    python3 scripts/verify_python_snippets.py             # check everything
    python3 scripts/verify_python_snippets.py -v          # also list what was not run
    python3 scripts/verify_python_snippets.py decorators  # only pages whose id contains this

Every block must parse with ast.parse. Blocks that can run do, page by page, in
a separate Python process with its own empty folder, a time limit and no network
access. Blocks on one page share names, as they do for a reader typing them in.
Three things are compared with what the page says:

  - a lesson's `output` with what the code prints
  - a value in a comment, such as `len(x)  # 3`, with the value of that line
  - `verified: true` with whether the page's examples pass

Blocks that call input() or breakpoint() are parsed but not run. So are blocks
with a `noRun` reason in the content file, for example one that needs pytest.

Needs Python 3.15+ and Node 22.18+ (which reads the TypeScript content files).
"""

from __future__ import annotations

import argparse
import ast
import io
import json
import subprocess
import sys
import tempfile
import tokenize
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TIMEOUT = 60
INTERACTIVE = {"input", "breakpoint"}

# Files or names a page takes for granted, created before its first block.
CHEATSHEET_SETUP = {
    "files": 'with open("notes.txt", "w", encoding="utf-8") as f:\n    f.write("first\\nsecond\\n")',
}
IDIOM_SETUP = """
from datetime import date
from types import SimpleNamespace as NS
names, scores, prices = ["Asha", "Ben"], [90, 80], [10, 20]
stock, numbers, words = {"pens": 12}, [1, 2, 3, 4], ["py", "clan", "py"]
lines, orders = ["ok", "ERROR: disk"], [NS(paid=True)]
cart, items, tags = [NS(price=2.5, qty=2)], [1], ["a", "b"]
people = [NS(age=31, city="Kochi"), NS(age=25, city="Chennai")]
posts = [NS(date=date(2026, 1, 1)), NS(date=date(2026, 2, 1))]
name, result, a, b, point = "Asha", None, 1, 2, (3, 4)
settings, age, count, price, total = {"theme": "light"}, 15, 3, 4.756, 42
data, text, value = {"age": "30"}, "12", 3
def process(items): pass
def retry(): pass
with open("notes.txt", "w", encoding="utf-8") as f:
    f.write("hello")
"""

# Runs inside the separate process, ahead of the page's own code. Process pools
# start by importing this file again, so the hooks do nothing in those children.
HARNESS = '''
import io as _io, json as _json, sys as _sys, traceback as _tb
_MAIN, _LOG, _OUT = __name__ == "__main__", [], _sys.stdout
def _no_network(event, args):
    if event == "socket.getaddrinfo" or (event == "socket.connect" and isinstance(args[1], tuple)):
        raise RuntimeError("needs the network: give the block a noRun reason")
_sys.addaudithook(_no_network)
def _begin():
    if _MAIN:
        _LOG.append({"values": {}, "error": None, "printed": ""})
        _sys.stdout = _io.StringIO()
def _value(key, value):
    if _MAIN:
        _LOG[-1]["values"][key] = repr(value)
class _Printed(str):
    __repr__ = str.__str__
def _print(*args, **options):
    text = _io.StringIO()
    print(*args, **{**options, "file": text})
    print(text.getvalue(), end="")
    return _Printed(text.getvalue().rstrip())
def _fail(err):
    if not _MAIN:
        raise err
    _LOG[-1]["error"] = "".join(_tb.format_exception_only(err)).strip()
def _end():
    if _MAIN:
        _LOG[-1]["printed"] = _sys.stdout.getvalue()
        _sys.stdout = _OUT
def _save():
    if _MAIN:
        with open("_result.json", "w", encoding="utf-8") as f:
            _json.dump(_LOG, f)
'''


@dataclass
class Block:
    label: str
    code: str
    output: list[str] | None = None
    no_run: str | None = None
    check_output: bool = False


@dataclass
class Page:
    kind: str
    id: str
    blocks: list[Block]
    setup: str = ""
    verified: bool = False
    problems: list[str] = field(default_factory=list)
    skipped: list[str] = field(default_factory=list)
    ran: int = 0
    values: int = 0

    @property
    def name(self) -> str:
        return f"{self.kind}/{self.id}"


def load_content() -> dict:
    """Let Node import the content files, so there is no TypeScript parsing here."""
    script = """
      const load = (f) => import(new URL(f, process.argv[1]).href)
      const [{ cheatSections }, { lessons }, { idioms }] = await Promise.all(
        ['cheatsheet.ts', 'lessons.ts', 'idioms.ts'].map(load))
      process.stdout.write(JSON.stringify({ cheatSections, lessons, idioms }))
    """
    base = (ROOT / "src" / "data").as_uri() + "/"
    command = ["node", "--no-warnings", "--input-type=module", "-e", script, base]
    done = subprocess.run(command, capture_output=True, text=True, encoding="utf-8")
    if done.returncode:
        sys.exit(f"Could not read the content files with Node:\n{done.stderr}")
    return json.loads(done.stdout)


def collect(content: dict) -> list[Page]:
    pages = []
    for s in content["cheatSections"]:
        blocks = [
            Block(b.get("label") or "code", "\n".join(b["code"]), no_run=b.get("noRun"))
            for b in s["blocks"]
            if not b.get("shell") and not b.get("lang")
        ]
        pages.append(Page("cheatsheet", s["id"], blocks, CHEATSHEET_SETUP.get(s["id"], ""), s.get("verified", False)))
    for lesson in content["lessons"]:
        verified = lesson.get("verified", False)
        blocks = [
            Block(s["title"], "\n".join(s["code"]), s.get("output"), s.get("noRun"), check_output=True)
            for s in lesson["sections"]
        ]
        pages.append(Page("learn", lesson["slug"], blocks, verified=verified))
        # Each solution runs by itself, as it does with the page's Run button.
        for n, e in enumerate(lesson["exercises"], 1):
            solution = Block(f"practice {n}", "\n".join([*e.get("starter", []), *e["solution"]]), no_run=e.get("noRun"))
            pages.append(Page("learn", f"{lesson['slug']}#practice-{n}", [solution], verified=verified))
    for i in content["idioms"]:
        # Before and after are alternatives, so they do not share names.
        for side in ("before", "after"):
            block = Block(side, "\n".join(i[side]), no_run=i.get("noRun"))
            pages.append(Page("idioms", f"{i['id']}#{side}", [block], IDIOM_SETUP, i.get("verified", False)))
    return pages


def is_interactive(tree: ast.AST) -> bool:
    return any(
        isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id in INTERACTIVE for n in ast.walk(tree)
    )


def comments_by_line(code: str) -> dict[int, str]:
    tokens = tokenize.generate_tokens(io.StringIO(code).readline)
    return {t.start[0]: t.string.lstrip("# ") for t in tokens if t.type == tokenize.COMMENT}


def claimed_literal(comment: str) -> tuple[bool, object]:
    """The longest Python literal a comment starts with: "3.5   true division" claims 3.5."""
    for end in range(len(comment), 0, -1):
        # A literal ends at a space, ":", ";" or "," or at the end of the comment.
        if end < len(comment) and comment[end] not in " :;,":
            continue
        try:
            return True, ast.literal_eval(comment[:end].strip())
        except (ValueError, SyntaxError):
            continue
    return False, None


def instrument(tree: ast.Module) -> list[ast.stmt]:
    """Wrap a block so an error ends only that block, and record its bare expressions."""
    body, lazy = [], []
    for node in tree.body:
        if getattr(node, "is_lazy", 0):
            lazy.append(node)  # Python does not allow a lazy import inside try; it loads nothing yet, so it can go first
            continue
        if isinstance(node, ast.Expr):
            value = node.value
            if isinstance(value, ast.Call) and isinstance(value.func, ast.Name) and value.func.id == "print":
                value.func.id = "_print"  # prints as usual, and returns the text to compare
            call = ast.Call(ast.Name("_value", ast.Load()), [ast.Constant(str(node.end_lineno)), value], [])
            node = ast.Expr(call)
        body.append(node)
    guarded = ast.parse("_begin()\ntry:\n    pass\nexcept BaseException as _err:\n    _fail(_err)\n_end()").body
    guarded[1].body = body or [ast.Pass()]
    return [*lazy, *guarded]


def check(page: Page) -> Page:
    module = ast.parse(HARNESS)
    module.body += ast.parse(page.setup).body
    runnable: list[Block] = []
    for block in page.blocks:
        try:
            tree = ast.parse(block.code)
        except SyntaxError as err:
            page.problems.append(f"[{block.label}] does not parse: line {err.lineno}: {err.msg}")
            continue
        reason = block.no_run or ("asks for input" if is_interactive(tree) else None)
        if reason:
            page.skipped.append(f"[{block.label}] {reason}")
            continue
        runnable.append(block)
        module.body += instrument(tree)
    if not runnable:
        return page
    module.body += ast.parse("_save()").body

    with tempfile.TemporaryDirectory(prefix="pyclan-snippet-") as folder:
        script = Path(folder, "snippet.py")
        script.write_text(ast.unparse(ast.fix_missing_locations(module)), encoding="utf-8")
        try:
            # -I ignores PYTHON* variables, user packages and the current folder.
            command = [sys.executable, "-I", "-X", "utf8", script.name]
            done = subprocess.run(
                command, cwd=folder, capture_output=True, text=True, encoding="utf-8",
                timeout=TIMEOUT, stdin=subprocess.DEVNULL,
            )
        except subprocess.TimeoutExpired:
            page.problems.append(f"did not finish within {TIMEOUT}s")
            return page
        result = Path(folder, "_result.json")
        if not result.exists():
            page.problems.append(f"stopped early: {(done.stderr.strip().splitlines() or ['no message'])[-1]}")
            return page
        logs = json.loads(result.read_text(encoding="utf-8"))

    for block, log in zip(runnable, logs, strict=True):
        page.ran += 1
        compare(page, block, log)
    return page


def compare(page: Page, block: Block, log: dict) -> None:
    expected = block.output or []
    if expected and expected[0].startswith("Traceback"):
        if log["error"] != expected[-1]:
            page.problems.append(f"[{block.label}] should fail with {expected[-1]!r}, got {log['error']!r}")
        return
    if log["error"]:
        page.problems.append(f"[{block.label}] fails: {log['error']}")
        return
    if block.check_output and log["printed"].splitlines() != expected:
        page.problems.append(f"[{block.label}] prints {log['printed'].splitlines()}, the page shows {expected}")

    comments = comments_by_line(block.code)
    for line, actual in log["values"].items():
        comment = comments.get(int(line), "").removeprefix("prints ")
        if not comment:
            continue
        if comment.startswith(actual):
            page.values += 1
            continue
        found, claimed = claimed_literal(comment)
        if not found:
            continue
        page.values += 1
        try:
            same = ast.literal_eval(actual) == claimed
        except (ValueError, SyntaxError):
            same = False
        if not same:
            page.problems.append(f"[{block.label}] line {line} gives {actual}, the comment says {comment!r}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("filter", nargs="?", default="", help="only pages whose id contains this text")
    parser.add_argument("-v", "--verbose", action="store_true", help="list the blocks that were not run")
    args = parser.parse_args()

    pages = [p for p in collect(load_content()) if args.filter in p.name]
    if not pages:
        print(f"No page id contains {args.filter!r}.")
        return 1
    with ThreadPoolExecutor() as pool:
        pages = list(pool.map(check, pages))

    for page in pages:
        for problem in page.problems:
            print(f"FAIL {page.name} {problem}")
        if page.problems and page.verified:
            print(f"FAIL {page.name} is marked verified: true but has problems")
        if args.verbose:
            for reason in page.skipped:
                print(f"skip {page.name} {reason}")

    failed = sum(bool(p.problems) for p in pages)
    print(
        f"Python {sys.version.split()[0]}: {sum(len(p.blocks) for p in pages)} blocks parsed, "
        f"{sum(p.ran for p in pages)} run, {sum(p.values for p in pages)} values in comments checked, "
        f"{sum(len(p.skipped) for p in pages)} not run, {failed} page(s) with problems."
    )
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
