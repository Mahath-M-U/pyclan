import { runPython } from '../../lib/pythonRunner'

/**
 * Runs a program and writes down what happens at every line: the names and
 * their values, the functions that are open, and what has been printed. The
 * program is really run, in the same worker as every other example.
 */

export interface Name {
  name: string
  value: string
  type: string
  /** Names with the same number stand for one and the same object, which matters when it can change. */
  same?: number
  /** It has a number of its own, but it cannot change: a tuple, an enum member, a frozen dataclass. */
  fixed?: boolean
  /** What the object holds: the attributes of an object or a class of the program, or items that can change. */
  parts?: Name[]
}

export interface Moment {
  line: number
  /** The open functions, the outermost first. Each has its own names. `body` marks the body of a class. */
  frames: { name: string; names: Name[]; body?: boolean }[]
  /** How much of the output is there before this line runs. */
  out: number
  /** Set where a function gives back a value, or where an error starts. */
  returns?: string
  error?: string
  /** What the error says, and whether the value given back comes from a generator. */
  msg?: string
  gen?: boolean
}

/** A frame as a reader would name it. */
export const frameName = (f: Moment['frames'][number]) => (!f.name ? 'Program' : f.body ? `class ${f.name}` : `${f.name}()`)

/** What one line of a program does, from its syntax tree. */
export interface LineInfo {
  kind: 'assign' | 'print' | 'test' | 'loop' | 'return' | 'call' | 'def'
  reads: string[]
  targets: string[]
  op: string
  /** The last line of its block, for a test or a loop. */
  end?: number
}

/** A piece of one line, from its syntax tree, small enough to be said in words. */
export type Expr =
  | { t: 'name'; id: string }
  | { t: 'const'; src: string; k: string }
  | { t: 'bin'; op: string; a: Expr; b: Expr; src: string }
  | { t: 'un'; op: string; a: Expr; src: string }
  | { t: 'cmp'; op: string; a: Expr; b: Expr; src: string }
  | { t: 'bool'; op: string; a: Expr; src: string }
  | { t: 'call'; fn: string; on?: Expr; args: Expr[]; more: boolean; src: string }
  | { t: 'fstr'; parts: Expr[]; src: string }
  | { t: 'list' | 'tuple' | 'set' | 'dict'; items: Expr[]; n: number; fixed: boolean; src: string }
  | { t: 'attr'; obj: Expr; name: string; src: string }
  | { t: 'sub'; obj: Expr; key?: Expr; src: string }
  | { t: 'comp'; k: string; over: string; filtered: boolean; src: string }
  | { t: 'lambda' | 'other'; src: string }
  | { t: 'yield'; value?: Expr; src: string }

export type Target = { t: 'name'; id: string } | { t: 'item'; obj: string; key: string } | { t: 'attr'; obj: string; name: string } | { t: 'unpack'; ids: string[] }

/** The statement that starts on a line, in enough detail to explain it. */
export interface How {
  s: 'assign' | 'expr' | 'if' | 'while' | 'for' | 'return' | 'def' | 'class' | 'import' | 'except' | 'with' | 'raise' | 'assert' | 'del' | 'note' | 'decorator' | 'try' | 'break' | 'continue' | 'pass' | 'other'
  where: 'module' | 'function' | 'class'
  /** The last line of the statement, or of its block. */
  end: number
  /** More than one statement starts on this line. */
  many?: boolean
  value?: Expr
  targets?: Target[]
  op?: string
  name?: string
  names?: string[]
  from?: string
  defaults?: boolean
  gen?: boolean
  items?: { value: Expr; as: string }[]
}

/** CPython's instructions for one line: the name of each and its argument. */
export interface Instructions {
  ops: [string, string][]
  /** How many more there are than are written down. */
  more: number
}

export interface Traced {
  moments: Moment[]
  output: string
  /** The last names of the program itself. */
  final: Name[]
  /** Such as "NameError". */
  error?: string
  info: Record<string, LineInfo>
  how: Record<string, How>
  /** Keyed by the function and the line, such as "double:2", or ":5" outside any function. */
  code: Record<string, Instructions>
  /** It ran for longer than is written down. */
  cut: boolean
}

export const TRACER = String.raw`
def _trace(src, typed, limit=240):
    import ast, builtins, dis, io, json, sys, traceback
    # Every run starts with the same file to read, whatever the last one did to it.
    with open('notes.txt', 'w', encoding='utf-8') as f: f.write('one\ntwo\nthree\n')
    # Nor does it see modules an earlier run wrote and loaded, or the log settings it made.
    import importlib, os
    for name, m in list(sys.modules.items()):
        if (getattr(m, '__file__', None) or '').startswith(os.getcwd() + '/'): del sys.modules[name]
    importlib.invalidate_caches()
    if 'logging' in sys.modules: sys.modules['logging'].root.handlers.clear()
    # Not the worker's own file name: the tracer runs under that one, and would trace itself.
    FILE = 'hello.py'
    moments, out, info, how, code_of = [], [], {}, {}, {}
    state = {'quiet': False, 'cut': False, 'len': 0}
    ids = {}
    OPS = {ast.Mult: '×', ast.Add: '+', ast.Sub: '−', ast.Div: '÷', ast.FloorDiv: '//', ast.Mod: '%', ast.Pow: '**'}

    class Out(io.TextIOBase):
        def writable(self): return True
        def write(self, s):
            if state['len'] < 20000:
                out.append(s)
                state['len'] += len(s)
            return len(s)

    lines = typed.split('\n') if typed else []
    def fake_input(prompt=''):
        sys.stdout.write(str(prompt))
        if not lines:
            raise EOFError('EOF when reading a line')
        line = lines.pop(0)
        sys.stdout.write(line + '\n')
        return line

    def show(v):
        try:
            if isinstance(v, type): text = 'class ' + v.__name__
            elif callable(v) and hasattr(v, '__name__'): text = v.__name__ + '()'
            else:
                text = repr(v)
                if text.startswith('<') and ' at 0x' in text:
                    text = text.split(' at 0x')[0].replace('<__main__.', '').replace('<', '')
                    if not text.endswith(' object'): text += ' object'
        except Exception as e:
            text = '(' + type(e).__name__ + ')'
        return text if len(text) <= 72 else text[:70] + '…'

    def mutable(v): return isinstance(v, (list, dict, set)) or (type(v).__module__ == '__main__' and not isinstance(v, type))

    def one(k, v):
        n = {'name': k, 'value': show(v), 'type': type(v).__name__}
        if mutable(v):
            n['same'] = ids.setdefault(id(v), len(ids) + 1)
            t = type(v)
            if isinstance(v, (tuple, frozenset, str, bytes, int, float)) or getattr(getattr(t, '__dataclass_params__', None), 'frozen', False) or any(c.__module__ == 'enum' for c in t.__mro__): n['fixed'] = True
        return n

    # What one object holds, read without running any of the program: no property and no __getattr__.
    def inside(v):
        t = type(v)
        pairs = []
        if isinstance(v, type):
            if v.__module__ == '__main__':
                pairs = [(k, x) for k, x in type.__getattribute__(v, '__dict__').items() if not k.startswith('__') and not callable(x) and not isinstance(x, (property, classmethod, staticmethod))]
        elif t.__module__ == '__main__':
            d = object.__getattribute__(v, '__dict__')
            if isinstance(d, dict): pairs = list(d.items())
        elif t in (list, tuple):
            if any(mutable(x) for x in v[:6]): pairs = [('[' + str(i) + ']', x) for i, x in enumerate(v[:6])]
        elif t is dict:
            first = [pair for _, pair in zip(range(6), v.items())]
            if any(mutable(x) for _, x in first): pairs = [('[' + show(k) + ']', x) for k, x in first]
        return [one(str(k)[:24], x) for k, x in pairs[:6]]

    def names(d):
        found = []
        for k, v in list(d.items()):
            if k.startswith('__') or type(v).__name__ == 'module' or k == 'annotations': continue
            n = one(k, v)
            try: parts = inside(v)
            except Exception: parts = []
            if parts: n['parts'] = parts
            found.append(n)
        return found[:24]

    def frames(f):
        stack = []
        while f:
            if f.f_code.co_filename == FILE and not f.f_code.co_name.startswith('<') or f.f_code.co_filename == FILE and f.f_code.co_name == '<module>':
                # A class body is a frame too, but not one of a function: its flag for fast locals is off.
                body = {'body': True} if f.f_code.co_name != '<module>' and not f.f_code.co_flags & 1 else {}
                stack.append({'name': '' if f.f_code.co_name == '<module>' else f.f_code.co_name, 'names': names(f.f_locals), **body})
            f = f.f_back
        return stack[::-1]

    def note(f, **more):
        if len(moments) >= limit:
            state['cut'] = True
            return
        state['quiet'] = True
        try: moments.append({'line': f.f_lineno, 'frames': frames(f), 'out': sum(map(len, out)), **more})
        finally: state['quiet'] = False

    def tracer(f, event, arg):
        if state['quiet'] or f.f_code.co_filename != FILE: return None
        if state['cut']: return None
        inner = f.f_code.co_name.startswith('<') and f.f_code.co_name != '<module>'
        if inner: return tracer
        if event == 'line': note(f)
        elif event == 'return' and f.f_code.co_name != '<module>' and arg is not None:
            note(f, returns=show(arg), **({'gen': True} if f.f_code.co_flags & 0x20 else {}))
        elif event == 'exception' and not isinstance(arg[1], (StopIteration, GeneratorExit)):
            state['quiet'] = True
            try: msg = str(arg[1])[:120]
            except Exception: msg = ''
            state['quiet'] = False
            note(f, error=type(arg[1]).__name__, msg=msg)
        return tracer

    def brief(node, size=40):
        try: text = ast.unparse(node)
        except Exception: return '…'
        text = ' '.join(text.split())
        return text if len(text) <= size else text[:size - 1] + '…'

    BIN = {ast.Add: '+', ast.Sub: '-', ast.Mult: '*', ast.Div: '/', ast.FloorDiv: '//', ast.Mod: '%', ast.Pow: '**', ast.BitOr: '|', ast.BitAnd: '&', ast.BitXor: '^'}
    CMP = {ast.Eq: '==', ast.NotEq: '!=', ast.Lt: '<', ast.Gt: '>', ast.LtE: '<=', ast.GtE: '>=', ast.In: 'in', ast.NotIn: 'not in', ast.Is: 'is', ast.IsNot: 'is not'}

    def expr(v, depth=0):
        src = brief(v)
        other = {'t': 'other', 'src': src}
        if depth > 4: return other
        d = depth + 1
        if isinstance(v, ast.Name): return {'t': 'name', 'id': v.id}
        if isinstance(v, ast.Constant): return {'t': 'const', 'src': src, 'k': type(v.value).__name__}
        if isinstance(v, ast.BinOp) and type(v.op) in BIN: return {'t': 'bin', 'op': BIN[type(v.op)], 'a': expr(v.left, d), 'b': expr(v.right, d), 'src': src}
        if isinstance(v, ast.UnaryOp):
            if isinstance(v.operand, ast.Constant) and isinstance(v.op, ast.USub): return {'t': 'const', 'src': src, 'k': type(v.operand.value).__name__}
            return {'t': 'un', 'op': 'not' if isinstance(v.op, ast.Not) else '-' if isinstance(v.op, ast.USub) else '', 'a': expr(v.operand, d), 'src': src}
        if isinstance(v, ast.Compare) and len(v.ops) == 1: return {'t': 'cmp', 'op': CMP[type(v.ops[0])], 'a': expr(v.left, d), 'b': expr(v.comparators[0], d), 'src': src}
        if isinstance(v, ast.BoolOp): return {'t': 'bool', 'op': 'and' if isinstance(v.op, ast.And) else 'or', 'a': expr(v.values[0], d), 'src': src}
        if isinstance(v, ast.Call):
            fn = v.func
            args = list(v.args) + [k.value for k in v.keywords]
            found = {'t': 'call', 'fn': '', 'args': [expr(a, d) for a in args[:5]], 'more': len(args) > 5, 'src': src}
            if isinstance(fn, ast.Name): found['fn'] = fn.id
            elif isinstance(fn, ast.Attribute): found.update(fn=fn.attr, on=expr(fn.value, d))
            else: return other
            return found
        if isinstance(v, ast.JoinedStr):
            return {'t': 'fstr', 'parts': [expr(x.value, d) for x in v.values if isinstance(x, ast.FormattedValue)][:5], 'src': src}
        if isinstance(v, (ast.List, ast.Tuple, ast.Set)):
            kind = 'list' if isinstance(v, ast.List) else 'tuple' if isinstance(v, ast.Tuple) else 'set'
            fixed = all(isinstance(x, ast.Constant) for x in v.elts)
            return {'t': kind, 'items': [] if fixed else [expr(x, d) for x in v.elts[:5]], 'n': len(v.elts), 'fixed': fixed, 'src': src}
        if isinstance(v, ast.Dict):
            fixed = all(isinstance(x, ast.Constant) for x in v.values)
            return {'t': 'dict', 'items': [] if fixed else [expr(x, d) for x in v.values[:5]], 'n': len(v.values), 'fixed': fixed, 'src': src}
        if isinstance(v, ast.Attribute): return {'t': 'attr', 'obj': expr(v.value, d), 'name': v.attr, 'src': src}
        if isinstance(v, ast.Subscript):
            found = {'t': 'sub', 'obj': expr(v.value, d), 'src': src}
            if not isinstance(v.slice, ast.Slice): found['key'] = expr(v.slice, d)
            return found
        if isinstance(v, (ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp)):
            k = {ast.ListComp: 'list', ast.SetComp: 'set', ast.DictComp: 'dict'}.get(type(v), 'gen')
            return {'t': 'comp', 'k': k, 'over': brief(v.generators[0].iter, 28), 'filtered': any(x.ifs for x in v.generators), 'src': src}
        if isinstance(v, ast.Lambda): return {'t': 'lambda', 'src': src}
        if isinstance(v, ast.Yield): return {'t': 'yield', 'src': src, **({'value': expr(v.value, d)} if v.value else {})}
        return other

    def target(t):
        if isinstance(t, ast.Name): return {'t': 'name', 'id': t.id}
        if isinstance(t, ast.Attribute): return {'t': 'attr', 'obj': brief(t.value, 24), 'name': t.attr}
        if isinstance(t, ast.Subscript): return {'t': 'item', 'obj': brief(t.value, 24), 'key': brief(t.slice, 24)}
        return {'t': 'unpack', 'ids': [brief(x, 16) for x in getattr(t, 'elts', [t])][:6]}

    def statement(n, where):
        def of(kind, **more): return {'s': kind, 'where': where, 'end': n.end_lineno, **more}
        if isinstance(n, ast.Assign): return of('assign', value=expr(n.value), targets=[target(t) for t in n.targets])
        if isinstance(n, ast.AugAssign): return of('assign', value=expr(n.value), targets=[target(n.target)], op=BIN.get(type(n.op), ''))
        if isinstance(n, ast.AnnAssign): return of('assign', value=expr(n.value), targets=[target(n.target)]) if n.value else of('note', name=brief(n.target, 24), op=brief(n.annotation, 24))
        if isinstance(n, ast.Expr): return of('expr', value=expr(n.value))
        if isinstance(n, ast.If): return of('if', value=expr(n.test), end=n.body[-1].end_lineno)
        if isinstance(n, ast.While): return of('while', value=expr(n.test), end=n.body[-1].end_lineno)
        if isinstance(n, ast.For): return of('for', value=expr(n.iter), names=[x.id for x in ast.walk(n.target) if isinstance(x, ast.Name)], end=n.body[-1].end_lineno)
        if isinstance(n, ast.Return): return of('return', **({'value': expr(n.value)} if n.value else {}))
        if isinstance(n, ast.FunctionDef):
            gen = any(isinstance(x, (ast.Yield, ast.YieldFrom)) for x in ast.walk(n))
            return of('def', name=n.name, names=[a.arg for a in n.args.args][:6], defaults=bool(n.args.defaults or n.args.kw_defaults), gen=gen)
        if isinstance(n, ast.ClassDef): return of('class', name=n.name)
        if isinstance(n, ast.Import): return of('import', names=[a.name + ':' + (a.asname or a.name.split('.')[0]) for a in n.names])
        if isinstance(n, ast.ImportFrom): return of('import', names=[a.name + ':' + (a.asname or a.name) for a in n.names], **{'from': n.module or '.'})
        if isinstance(n, ast.With): return of('with', items=[{'value': expr(i.context_expr), 'as': brief(i.optional_vars, 16) if i.optional_vars else ''} for i in n.items])
        if isinstance(n, ast.Raise): return of('raise', **({'value': expr(n.exc)} if n.exc else {}))
        if isinstance(n, ast.Assert): return of('assert', value=expr(n.test))
        if isinstance(n, ast.Delete): return of('del', names=[brief(t, 16) for t in n.targets])
        simple = {ast.Try: 'try', ast.Break: 'break', ast.Continue: 'continue', ast.Pass: 'pass'}
        return of(simple.get(type(n), 'other'))

    def explain(tree):
        def put(line, found):
            if str(line) in how: how[str(line)]['many'] = True
            elif len(how) < 300: how[str(line)] = found
        def visit(node, where):
            for n in ast.iter_child_nodes(node):
                if isinstance(n, ast.stmt):
                    for dec in getattr(n, 'decorator_list', []):
                        put(dec.lineno, {'s': 'decorator', 'where': where, 'end': dec.end_lineno, 'name': brief(dec)})
                    put(n.lineno, statement(n, where))
                elif isinstance(n, ast.ExceptHandler):
                    put(n.lineno, {'s': 'except', 'where': where, 'end': n.body[-1].end_lineno, 'name': n.name or '', **({'value': expr(n.type)} if n.type else {})})
                visit(n, 'function' if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef)) else 'class' if isinstance(n, ast.ClassDef) else where)
        visit(tree, 'module')

    # Bookkeeping of CPython that would only be noise to a beginner.
    NOISE = {'RESUME', 'CACHE', 'NOP', 'PUSH_NULL', 'NOT_TAKEN', 'EXTENDED_ARG', 'COPY_FREE_VARS', 'MAKE_CELL', 'PRECALL'}

    def compiled(c):
        name = '' if c.co_name == '<module>' else c.co_name
        if not name.startswith('<'):
            for i in dis.get_instructions(c):
                at = getattr(i, 'positions', None)
                line = at.lineno if at else None
                if line is None or i.opname in NOISE: continue
                key = name + ':' + str(line)
                if key not in code_of and len(code_of) >= 300: continue
                found = code_of.setdefault(key, {'ops': [], 'more': 0})
                if len(found['ops']) >= 14:
                    found['more'] += 1
                    continue
                if hasattr(i.argval, 'co_name'): arg = 'code of ' + i.argval.co_name
                elif i.opname.startswith(('CALL', 'BUILD_', 'UNPACK_', 'COPY', 'SWAP', 'RAISE_')) and i.arg is not None: arg = str(i.arg)
                elif 'JUMP' in i.opname or i.opname in ('FOR_ITER', 'SEND'): arg = ''
                else: arg = i.argrepr.replace(' + NULL|self', '').replace(' + NULL', '').replace('NULL|self + ', '').replace('NULL + ', '')
                found['ops'].append([i.opname, arg if len(arg) <= 24 else arg[:23] + '…'])
        for k in c.co_consts:
            if hasattr(k, 'co_code'): compiled(k)

    g = {'__name__': '__main__', '__builtins__': builtins}
    old = sys.stdout, sys.stderr, builtins.input
    error = None
    try:
        tree = ast.parse(src, FILE)
        def loads(node):
            seen = []
            for n in ast.walk(node):
                if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Load) and not hasattr(builtins, n.id) and n.id not in seen: seen.append(n.id)
            return seen
        def label(v):
            if isinstance(v, ast.BinOp): return OPS.get(type(v.op), '?')
            if isinstance(v, ast.BoolOp): return 'and' if isinstance(v.op, ast.And) else 'or'
            if isinstance(v, ast.Call):
                fn = v.func
                return (fn.id if isinstance(fn, ast.Name) else fn.attr if isinstance(fn, ast.Attribute) else 'call') + '()'
            if isinstance(v, ast.JoinedStr): return 'f"…"'
            if isinstance(v, (ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp)): return 'for each'
            if isinstance(v, ast.Subscript): return '[ ]'
            if isinstance(v, ast.Attribute): return '.' + v.attr
            if isinstance(v, ast.Compare): return 'compare'
            if isinstance(v, ast.IfExp): return 'if else'
            return ''
        for n in ast.walk(tree):
            if not isinstance(n, ast.stmt): continue
            e = None
            if isinstance(n, (ast.Assign, ast.AnnAssign, ast.AugAssign)):
                targets = n.targets if isinstance(n, ast.Assign) else [n.target]
                put = []
                for t in targets:
                    for x in ast.walk(t):
                        if isinstance(x, ast.Name) and x.id not in put: put.append(x.id)
                if n.value is None: continue
                reads = loads(n.value) + ([put[0]] if isinstance(n, ast.AugAssign) and put else [])
                e = {'kind': 'assign', 'reads': reads, 'targets': put, 'op': OPS.get(type(n.op), '?') if isinstance(n, ast.AugAssign) else label(n.value)}
            elif isinstance(n, ast.Expr) and isinstance(n.value, ast.Call):
                p = isinstance(n.value.func, ast.Name) and n.value.func.id == 'print'
                e = {'kind': 'print' if p else 'call', 'reads': loads(n.value), 'targets': [], 'op': label(n.value)}
            elif isinstance(n, (ast.If, ast.While)): e = {'kind': 'test', 'reads': loads(n.test), 'targets': [], 'op': ast.unparse(n.test)[:40], 'end': n.body[-1].end_lineno}
            elif isinstance(n, ast.For): e = {'kind': 'loop', 'reads': loads(n.iter), 'targets': [x.id for x in ast.walk(n.target) if isinstance(x, ast.Name)], 'op': 'next', 'end': n.body[-1].end_lineno}
            elif isinstance(n, ast.Return) and n.value is not None: e = {'kind': 'return', 'reads': loads(n.value), 'targets': [], 'op': label(n.value)}
            elif isinstance(n, (ast.FunctionDef, ast.ClassDef)): e = {'kind': 'def', 'reads': [], 'targets': [n.name], 'op': 'def' if isinstance(n, ast.FunctionDef) else 'class'}
            if e: info[str(n.lineno)] = e
        code = compile(tree, FILE, 'exec')
        # Only for the explanation beside the run, so it never stops a program.
        try:
            explain(tree)
            compiled(code)
        except Exception: pass
        sys.stdout = sys.stderr = Out()
        builtins.input = fake_input
        sys.settrace(tracer)
        try: exec(code, g)
        finally: sys.settrace(None)
    except SystemExit: pass
    except BaseException as e:
        sys.settrace(None)
        error = type(e).__name__
        rows = src.split('\n')
        text = []
        if isinstance(e, SyntaxError):
            text.append('  File "' + FILE + '", line ' + str(e.lineno) + '\n')
            if e.lineno and e.lineno <= len(rows): text.append('    ' + rows[e.lineno - 1].strip() + '\n')
            text.append(error + ': ' + str(e.msg) + '\n')
            moments.append({'line': e.lineno or 1, 'frames': [], 'out': 0, 'error': error})
        else:
            text.append('Traceback (most recent call last):\n')
            for fr in traceback.extract_tb(e.__traceback__):
                if fr.filename != FILE: continue
                text.append('  File "' + FILE + '", line ' + str(fr.lineno) + ', in ' + fr.name + '\n    ' + rows[fr.lineno - 1].strip() + '\n')
            text.append(''.join(traceback.format_exception_only(type(e), e)))
        out.append(''.join(text))
    finally:
        sys.settrace(None)
        sys.stdout, sys.stderr, builtins.input = old
    final = names(g)
    for v in list(g.values()):
        if isinstance(v, io.IOBase) and v not in old:
            try: v.close()
            except Exception: pass
    return json.dumps({'moments': moments, 'output': ''.join(out), 'final': final, 'error': error, 'info': info, 'how': how, 'code': code_of, 'cut': state['cut']})
`

export type RunState = 'idle' | 'loading' | 'running' | 'failed' | 'timeout'

interface TraceOptions {
  code: string
  input?: string
  /** `reason` says what went wrong, when the state is 'failed'. */
  onState: (s: RunState, reason?: string) => void
  /** How much of Python has been downloaded, from 0 to 1. */
  onProgress?: (share: number) => void
  onDone: (t: Traced) => void
}

/** Runs and traces a program. Returns a function that stops it. */
export function trace({ code, input = '', onState, onProgress, onDone }: TraceOptions): () => void {
  onState('loading')
  let traced: Traced | undefined
  return runPython({
    code: `${TRACER}\n_trace(${JSON.stringify(code)}, ${JSON.stringify(input)})`,
    input: '',
    onProgress,
    onRunning: () => onState('running'),
    onOutput: () => {},
    onValue: (text) => {
      traced = JSON.parse(text) as Traced
    },
    onEnd: (result, reason) => {
      if (traced) {
        onState('idle')
        onDone(traced)
      } else if (result === 'timeout') onState('timeout')
      else if (result !== 'stopped') onState('failed', reason ?? 'This program could not be followed line by line. Press Reset and run it again.')
    },
  })
}

const clean = (text: string) =>
  text
    .trimEnd()
    .split('\n')
    .map((l) => l.trimEnd())
    .join('\n')

export const printed = (t: Traced, expect: string[]) => !t.error && clean(t.output) === clean(expect.join('\n'))

/** Whether two runs come to the same end: the same output, the same error and the same names. */
export const sameEnd = (a: Traced, b: Traced) =>
  a.error === b.error && clean(a.output) === clean(b.output) && JSON.stringify(a.final.map((n) => [n.name, n.value])) === JSON.stringify(b.final.map((n) => [n.name, n.value]))
