"""Check the SDK guides against the installed Python libraries.

Usage: npx tsx scripts/dump-sdk.ts > /tmp/sdk.json && python -I scripts/check-sdk.py /tmp/sdk.json

For every guide it compiles each Python step and resolves each check:
  "pkg.module.Class.method(kw1,kw2)"  the attribute exists and accepts those keywords
  "boto3:service.operation(Param1,Param2)"  the operation exists and takes those parameters
Run it in a virtual environment with the guides' packages installed.
"""
import importlib, inspect, json, re, sys

def resolve(path):
    parts = path.split('.')
    for i in range(len(parts), 0, -1):
        try:
            obj = importlib.import_module('.'.join(parts[:i]))
        except Exception:
            continue
        for p in parts[i:]:
            obj = getattr(obj, p)
        return obj
    raise ImportError(path)

def accepts(obj, kws):
    target = obj.__init__ if inspect.isclass(obj) else obj
    try:
        sig = inspect.signature(target)
    except (TypeError, ValueError):
        return []
    params = sig.parameters
    if any(p.kind == p.VAR_KEYWORD for p in params.values()):
        # Protobuf messages and **kwargs functions: check proto fields if we can.
        fields = getattr(getattr(obj, 'meta', None), 'fields', None)
        if fields is not None:
            return [k for k in kws if k not in fields]
        return []
    return [k for k in kws if k not in params]

def check_boto(spec):
    import boto3
    m = re.fullmatch(r'([\w-]+)\.(\w+)(?:\(([^)]*)\))?', spec)
    service, op, args = m.group(1), m.group(2), m.group(3)
    client = boto3.client(service, region_name='us-east-1')
    if not hasattr(client, op):
        return f'no operation {op}'
    if op not in client.meta.method_to_api_mapping:
        # Helpers boto3 adds to a client, such as upload_file.
        missing = accepts(getattr(client, op), [a for a in (args or '').split(',') if a])
        return f'unknown params {missing}' if missing else None
    name = client.meta.method_to_api_mapping[op]
    shape = client.meta.service_model.operation_model(name).input_shape
    members = list(shape.members) if shape else []
    missing = [a for a in (args or '').split(',') if a and a not in members]
    return f'unknown params {missing}' if missing else None

def main(path):
    data = json.load(open(path))
    errors, count = [], 0
    for platform, sdk in data.items():
        steps = [(g['kind'], s) for g in sdk['guides'] for s in g['steps']] + [('setup', s) for s in sdk['setup']]
        for kind, s in steps:
            if not s.get('shell'):
                try:
                    compile(s['code'], f'{platform}/{kind}', 'exec')
                except SyntaxError as e:
                    errors.append(f'{platform}/{kind} "{s["title"]}": {e}')
        for g in sdk['guides']:
            for c in g['checks']:
                count += 1
                try:
                    if c.startswith('boto3:'):
                        err = check_boto(c[6:])
                    else:
                        m = re.fullmatch(r'([\w.]+)(?:\(([^)]*)\))?', c)
                        obj = resolve(m.group(1))
                        missing = accepts(obj, [k for k in (m.group(2) or '').split(',') if k])
                        err = f'unknown keywords {missing}' if missing else None
                except Exception as e:
                    err = f'{type(e).__name__}: {e}'
                if err:
                    errors.append(f'{platform}/{g["kind"]} {c}: {err}')
    print(f'{count} checks')
    for e in errors:
        print('FAIL', e)
    sys.exit(1 if errors else 0)

main(sys.argv[1])
