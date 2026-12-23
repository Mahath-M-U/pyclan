"""Run the learning path's Python examples and compare what they print.

Usage: npx tsx scripts/dump-path.ts > /tmp/path.json && python3 -I scripts/check-path.py /tmp/path.json
Each example runs in its own process with a time limit.
"""
import json, subprocess, sys

def main(path):
    modules = json.load(open(path))
    bad = 0
    for m in modules:
        ex = m.get('example')
        if not ex or ex['kind'] != 'python':
            continue
        run = subprocess.run([sys.executable, '-I', '-c', '\n'.join(ex['code'])], capture_output=True, text=True, timeout=20)
        got = run.stdout.rstrip('\n').split('\n') if run.stdout else []
        if run.returncode or got != ex['output']:
            bad += 1
            print('FAIL', m['id'], run.stderr.strip()[-300:] or got)
        q = m['check']
        if not 0 <= q['answer'] < len(q['options']):
            bad += 1
            print('FAIL', m['id'], 'answer out of range')
    print(len(modules), 'modules,', bad, 'failures')
    sys.exit(1 if bad else 0)

main(sys.argv[1])
