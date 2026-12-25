"""Run the learning path's Python tasks and compare what they print.

Usage: npx tsx scripts/check-tasks.ts /tmp/tasks.json && python3 -I scripts/check-tasks.py /tmp/tasks.json
Each program runs in its own process and folder, with a time limit.
"""
import json, os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

# The page's terminal shows what is typed after each prompt, so this does too.
ECHO = '''import builtins, sys
sys.path.insert(0, "")
def _input(prompt=""):
    line = sys.stdin.readline()
    if not line: raise EOFError
    print(f"{prompt}{line.rstrip()}")
    return line.rstrip("\\n")
builtins.input = _input
'''

# What the program leaves behind, so that two runs can be compared.
NAMES = """
import re as _re
print("left", sorted((k, _re.sub("0x[0-9a-f]+", "", repr(v))) for k, v in globals().items() if k[0] != "_" and type(v).__name__ != "module" and k not in ("builtins", "sys")))
"""

def once(code, given, names=False):
    with tempfile.TemporaryDirectory() as d:
        with open(os.path.join(d, 'notes.txt'), 'w', encoding='utf-8') as f:
            f.write('one\ntwo\nthree\n')
        return subprocess.run([sys.executable, '-I', '-c', ECHO + code + (NAMES if names else '')], cwd=d, input=given or '', capture_output=True, text=True, timeout=20)

def run(p):
    done = once(p['code'], p.get('input'), 'unlike' in p)
    out = done.stdout.rstrip('\n').split('\n')
    if 'error' in p:
        # The name without its module, as in sqlite3.OperationalError.
        ok = done.stderr.strip().split('\n')[-1].split(':')[0].split('.')[-1] == p['error']
    elif 'unlike' in p:
        # Leaving out the right line, or making the change, has to show.
        other = once(p['unlike'], p.get('input'), True)
        end = lambda r: (r.stdout, r.stderr.strip().split('\n')[-1].split(':')[0])
        ok = end(done) != end(other)
        if not ok:
            return ok, p['id'], 'ends the same as:\n' + p['unlike']
    else:
        ok = 'expect' not in p or (done.returncode == 0 and out == p['expect'])
    return ok, p['id'], done.stderr.strip()[-200:] or out

programs = json.load(open(sys.argv[1], encoding='utf-8'))
with ThreadPoolExecutor(8) as pool:
    results = list(pool.map(run, programs))
for ok, name, got in results:
    if not ok:
        print('FAIL', name, got)
bad = sum(not ok for ok, *_ in results)
print(len(programs), 'programs,', bad, 'failures')
sys.exit(1 if bad else 0)
