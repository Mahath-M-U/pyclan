import { py } from './kit'
import type { CodeDef } from './kit'

const base = { kind: 'code', module: 'py-data-web' } as const satisfies Partial<CodeDef>

/** Data that comes in and goes out: files, dates, web services, databases, the command line. */
export const DATA_WEB: CodeDef[] = [
  {
    ...base,
    topics: ['python'],
    id: 'python/json',
    title: 'Read and write JSON',
    summary: 'Turn Python data into JSON text and back, and know what gets lost on the way.',
    idea: [
      'JSON is the text format that web services and settings files use. json.dumps makes text from data, and json.loads makes data from text. Without the s, dump and load work on an open file.',
      'JSON knows only text, numbers, true, false, null, lists and objects. A date or a set has to become one of those first.',
    ],
    run: { ask: 'Run it, and watch data become text and data again', code: py`
import json
order = {"id": 7, "paid": True, "note": None}
text = json.dumps(order)
print(text)
back = json.loads(text)
print(back["paid"], type(text).__name__)
`, why: 'True became true and None became null, because that is how JSON writes them. loads turned them back.' },
    guess: { code: py`
import json
print(json.loads("[1, 2]")[0] + 1)
`, expect: ['2'], why: 'The text became a real list of numbers, so you can calculate with it.' },
    write: [{
      ask: 'Read the text and print the names of the products that are in stock',
      starter: ['import json', `text = '[{"name": "pen", "stock": 3}, {"name": "ink", "stock": 0}, {"name": "pad", "stock": 9}]'`, ''],
      answer: ['for product in json.loads(text):', '    if product["stock"] > 0:', '        print(product["name"])'],
      expect: ['pen', 'pad'],
      hint: 'json.loads(text) is a list of dictionaries. Loop over it, and check product["stock"].',
      why: 'Most answers from web services look like this: a list of objects.',
    }],
    turn: { ask: 'A dictionary has a number as its key. What does the round trip give back?', code: ['import json', 'data = {1: "one"}', 'print(json.loads(json.dumps(data)))'], right: "{'1': 'one'}", wrong: ["{1: 'one'}", '{}'], why: 'Keys in JSON are always text. If the type of a key matters, turn it back yourself.' },
    qs: [
      ['json.dumps stops with “Object of type datetime is not JSON serializable”. What do you do?', 'Pass value.isoformat() instead', 'Use print', 'Put it in a set', 'A date travels as ISO text, such as 2026-12-25T09:00:00+00:00.'],
      ['The answer of a service is not valid JSON. What does json.loads do?', 'It raises json.JSONDecodeError', 'It returns None', 'It returns the text', 'It is a kind of ValueError, so you can catch it and say what came instead.'],
      ['How do you write JSON that people can read, with accents kept?', 'json.dumps(data, indent=2, ensure_ascii=False)', 'str(data)', 'json.dumps(data).upper()', 'str() gives Python’s own notation with single quotes, which other programs cannot read.'],
    ],
    terms: [['JSON', 'A text format for data that every language can read.'], ['Serialise', 'Turn data in memory into text or bytes.'], ['Parse', 'Turn text back into data.'], ['null', 'JSON’s word for no value. Python says None.']],
    deep: {
      plain: 'Programs written in different languages need a common way to pass data on. JSON is that way: plain text with names and values that both people and machines can read. Almost every web service answers in it.',
      like: ['A parcel form at the post office', [['The fixed boxes on the form', 'The few types JSON knows'], ['Filling it in', 'json.dumps'], ['Reading it at the other end', 'json.loads']], 'A form is checked at the counter. JSON is not: a wrong name inside is found only when you use it.'],
      example: ['An order travels', [
        ['In Python', 'A dictionary with a number, a truth value and a date.', [['due', 'date(2026, 12, 25)']]],
        ['Made ready', 'The date becomes text.', [['due', '"2026-12-25"']]],
        ['On the way', 'One line of text goes over the network.'],
        ['On arrival', 'json.loads gives a dictionary. due is still text until date.fromisoformat reads it.'],
      ]],
      myths: [['JSON is the same as a Python dictionary', 'It only looks alike. JSON is text, with double quotes, true, false and null.'], ['JSON may have comments', 'The standard has none. Settings files with comments use TOML or a dialect.']],
      remember: 'dumps and loads for text, dump and load for files, and dates as ISO text.',
      first: ['python/dictionaries'],
      inside: [
        ['Walk through the data', 'dumps goes through the object and writes each part. For a type it does not know it calls the function you give as default=.'],
        ['Read letter by letter', 'loads reads the text once and builds lists and dictionaries as it goes. Line and column of a mistake are in the error.'],
        ['Numbers', 'A number with a point becomes a float, so 0.1 is not exact. parse_float=Decimal keeps money exact.'],
      ],
      fails: [['KeyError on data from a service', 'A field is missing in some answers', 'Use .get() with a default, or check the shape at the border with a model.']],
      traps: [['eval(text) reads JSON too', 'It runs any code that is in the text. Never do that with data from outside.']],
      senior: [['What do you do with a file of 10 GB?', 'Write one JSON object per line (JSONL). Then you read and write line by line, and a broken line costs you one record and not the whole file.']],
      links: [['Python docs: json', 'https://docs.python.org/3/library/json.html'], ['The JSON standard, RFC 8259', 'https://www.rfc-editor.org/rfc/rfc8259']],
    },
  },
  {
    ...base,
    topics: ['python'],
    id: 'python/dates',
    title: 'Dates, times and time zones',
    summary: 'Calculate with dates, and store moments so that they mean the same everywhere.',
    idea: [
      'A datetime without a time zone is naive: nobody can say which moment it is. With tzinfo it is aware. Store moments in UTC and turn them into local time only when you show them.',
      'A time zone is not a fixed number of hours: clocks change twice a year in many places. zoneinfo knows the rules by name, such as Europe/Berlin.',
    ],
    run: { ask: 'Run it, and see one moment on two clocks', code: py`
from datetime import datetime, timedelta, timezone
utc = datetime(2026, 12, 25, 22, 30, tzinfo=timezone.utc)
india = timezone(timedelta(hours=5, minutes=30))
local = utc.astimezone(india)
print(local.isoformat())
print(local == utc, local.date() == utc.date())
`, why: 'It is the same moment, and already the next day in India. A report “per day” has to say whose day.' },
    write: [{
      ask: 'Print the due date, 30 days after the invoice date, as 2027-01-24',
      starter: ['from datetime import date, timedelta', 'invoice = date.fromisoformat("2026-12-25")', ''],
      answer: ['due = invoice + timedelta(days=30)', 'print(due.isoformat())'],
      expect: ['2027-01-24'],
      hint: 'invoice + timedelta(days=30) is a date again. print shows it as year-month-day.',
      why: 'Python knows how long each month is, and that the year changes.',
    }],
    turn: { ask: 'One time has a zone and the other has none. What happens?', code: ['from datetime import datetime, timezone', 'a = datetime(2026, 1, 1)', 'b = datetime(2026, 1, 1, tzinfo=timezone.utc)', 'print(a < b)'], right: 'It stops with a TypeError', wrong: ['It prints True', 'It prints False'], why: 'Python refuses to guess which moment a is. That error is better than a wrong order.' },
    real: { note: 'The code for a real place. The rule set comes from the system, or from the package tzdata on Windows.', lines: py`
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

now = datetime.now(timezone.utc)              # store this
print(now.astimezone(ZoneInfo("Asia/Kolkata")))   # show this

meeting = datetime(2027, 6, 1, 9, 0, tzinfo=ZoneInfo("Europe/Berlin"))
` },
    qs: [
      ['When did an order arrive? What do you store?', 'The moment in UTC, with its offset', 'The local time without a zone', 'Only the date', 'UTC has no clock changes, and everyone can turn it into their own time.'],
      ['A dentist appointment next summer at 9:00 in Berlin. What do you store?', 'The local time and the zone name', 'Only UTC', 'Only the offset +01:00', 'If the rules for clock changes are altered, 9:00 in Berlin is still 9:00 in Berlin.'],
      ['datetime.utcnow() is in old code. What do you write instead?', 'datetime.now(timezone.utc)', 'datetime.now()', 'time.sleep(0)', 'utcnow gives a naive time and is deprecated.'],
    ],
    terms: [['UTC', 'The world’s reference time, without clock changes.'], ['Naive', 'A datetime that does not know its time zone.'], ['Aware', 'A datetime that knows its zone, so it is one exact moment.'], ['timedelta', 'A length of time, such as 30 days.']],
    deep: {
      plain: '“9 o’clock” is a different moment in Delhi and in Berlin. Programs that forget this send reminders at night and put sales on the wrong day. Python has types for dates, moments and lengths of time, and they do the hard calculation for you.',
      like: ['A phone call between two countries', [['“Call me at nine”', 'A naive time'], ['“Nine, my time, Berlin”', 'An aware time'], ['The moment the phone rings', 'UTC']], 'People ask back when it is unclear. A program calculates on with the wrong hour.'],
      example: ['A sale just before midnight', [
        ['It happens', 'A customer in Mumbai pays at 01:10 on the 26th.', [['Local', '2026-12-26 01:10 +05:30']]],
        ['It is stored', 'The database keeps UTC.', [['UTC', '2026-12-25 19:40']]],
        ['It is counted', 'The report for India turns it back, and counts it on the 26th.'],
        ['It would be wrong', 'A report that cuts the UTC date counts it on the 25th.'],
      ]],
      myths: [['A time zone is an offset like +01:00', 'The offset changes with summer time. The name of the zone stands for the whole set of rules.'], ['A day has 24 hours', 'On the days when clocks change it has 23 or 25.']],
      remember: 'Store UTC, show local, and never mix naive with aware.',
      inside: [
        ['One number', 'A moment can be written as seconds since 1970-01-01 in UTC. timestamp() gives it, and fromtimestamp(x, timezone.utc) reads it.'],
        ['The offset', 'An aware time asks its tzinfo for the offset at that moment, and takes it away before two times are compared.'],
        ['The rules', 'zoneinfo reads the IANA database, which is updated several times a year when countries change their rules.'],
      ],
      fails: [['Reports differ by one day between two teams', 'Each cuts the day in another time zone', 'Name one business time zone, turn UTC into it, then take the date.']],
      traps: [['Adding timedelta(days=1) to a local time is always the same hour of the next day', 'It is on the clock, but 23 or 25 hours may have passed. Calculate in UTC when you mean hours.']],
      senior: [['Which format do you use in an API?', 'RFC 3339, such as 2026-12-25T19:40:00Z. It sorts as text, carries its offset, and every language can read it.']],
      links: [['Python docs: datetime', 'https://docs.python.org/3/library/datetime.html'], ['Python docs: zoneinfo', 'https://docs.python.org/3/library/zoneinfo.html']],
    },
  },
  {
    ...base,
    topics: ['python'],
    id: 'python/web-apis',
    title: 'Call a web API',
    summary: 'Ask a service for data over HTTP, check the answer, and try again when it makes sense.',
    idea: [
      'You send a method and an address, and get a status and a body. 200 to 299 is fine, 400 to 499 means your request is wrong, 500 to 599 means the server failed.',
      'Three habits make a call safe: always a timeout, always a look at the status, and a retry only for errors that can go away, with a longer wait each time.',
    ],
    run: { ask: 'The stand-in server is busy twice. Watch the retry', code: py`
answers = [(503, None), (429, None), (200, {"price": 20})]
def get(url):
    return answers.pop(0)

wait = 1
for attempt in range(1, 5):
    status, body = get("https://api.shop.test/items/7")
    if status in (429, 500, 502, 503, 504):
        print(attempt, status, "wait", wait)
        wait *= 2
        continue
    print(attempt, status, body)
    break
`, why: 'Waiting 1, 2, 4 seconds gives a busy server room to recover. The real code sleeps, this one only prints.' },
    write: [
      {
        ask: 'Write check(status): it returns "ok" below 400, "your mistake" below 500, and "server error" from 500',
        starter: [],
        answer: ['def check(status):', '    if status < 400:', '        return "ok"', '    if status < 500:', '        return "your mistake"', '    return "server error"', ''],
        tail: ['for s in [200, 404, 503]:', '    print(s, check(s))'],
        expect: ['200 ok', '404 your mistake', '503 server error'],
        hint: 'Three returns: if status < 400, then if status < 500, then the rest.',
        why: 'A 404 stays a 404 however often you ask. Only the last group, and 429, is worth a retry.',
      },
      {
        ask: 'Collect the items of all pages. Each page names the next one, or None',
        starter: ['pages = {1: {"items": ["a", "b"], "next": 2}, 2: {"items": ["c"], "next": None}}', 'def get(page):', '    return pages[page]', '', 'items = []', 'page = 1', ''],
        answer: ['while page:', '    answer = get(page)', '    items += answer["items"]', '    page = answer["next"]', 'print(items)'],
        expect: ["['a', 'b', 'c']"],
        hint: 'while page: get it, add its items, then set page to answer["next"]. None ends the loop.',
        why: 'Services give long lists in pages. Forgetting this is why reports stop at 100 rows.',
      },
    ],
    turn: { ask: 'The service answers 404 with an error object. What does this code do?', code: ['status, body = 404, {"error": "not found"}', 'price = body["price"]', 'print(price)'], right: 'It stops with a KeyError', wrong: ['It prints None', 'It prints 404'], why: 'The body is valid JSON, only not the one you expected. Look at the status before you read the body.' },
    real: { note: 'The same with httpx, a common library. raise_for_status turns a 4xx or 5xx into an error.', lines: py`
import os, httpx

with httpx.Client(
    base_url="https://api.shop.example",
    headers={"Authorization": f"Bearer {os.environ['SHOP_TOKEN']}"},
    timeout=10,
) as client:
    r = client.get("/items", params={"limit": 100})
    r.raise_for_status()
    items = r.json()
` },
    qs: [
      ['Why does this code use one Client for all calls?', 'It keeps the connection open between calls', 'It is needed for JSON', 'It hides the token', 'Opening a connection takes several round trips. Reusing it saves them.'],
      ['A POST that creates an order times out. May you send it again?', 'Only with an idempotency key, or after checking', 'Yes, always', 'No, never', 'The order may exist already. A key lets the server see that both calls are the same one.'],
      ['What happens without a timeout when the server hangs?', 'The program may wait forever', 'It stops after one second', 'It gets a 404', 'httpx has a default of 5 seconds. requests has none, so set it yourself.'],
      ['The answer is 401. What is wrong?', 'The token is missing or not valid', 'The item does not exist', 'The server is busy', '401 is about who you are. 403 says: I know you, and you may not.'],
    ],
    terms: [['Endpoint', 'One address of an API, such as /items.'], ['Status code', 'A number that says how the request ended.'], ['Backoff', 'Waiting longer after each failed try.'], ['Idempotent', 'Doing it twice has the same effect as once.']],
    deep: {
      plain: 'A web API is a service that programs talk to, the way people use a web page. Your program sends a request to an address and gets data back. Because the network lies in between, it can be slow, fail halfway, or give you only a part.',
      like: ['Ordering at a counter', [['“One tea, please”', 'The request'], ['“Coming”, “We have none”, “Kitchen is closed”', '200, 404, 503'], ['Asking again later', 'A retry with backoff']], 'At a counter you see the kitchen. With an API you see only the status, so read it.'],
      example: ['Exchange rates for the till', [
        ['Ask', 'GET /rates?base=EUR with a token and a timeout of 10 seconds.'],
        ['Busy', 'The answer is 429 with a header.', [['Retry-After', '2']]],
        ['Wait and ask again', 'After 2 seconds the same request gets 200.', [['Status', '200']]],
        ['Use it', 'The rate is checked to be a number above 0 before anything is sold with it.'],
      ]],
      myths: [['A call that worked will work next time', 'Networks fail every day. The code for the bad day is part of the job.'], ['200 means the data is right', 'It means the request was handled. Check the fields you need.']],
      remember: 'Timeout, status, then the body. Retry only what can get better.',
      first: ['python/json', 'python/handling-errors'],
      inside: [
        ['Find the address', 'The name is looked up in DNS, then a connection is opened and secured with TLS. That costs several round trips.'],
        ['Send', 'The request is a line with method and path, headers, and perhaps a body.'],
        ['Read the head', 'Status and headers arrive first. Content-Type says what the body is.'],
        ['Read the body', 'r.json() parses the text. With a big file, stream it to disk piece by piece.'],
      ],
      fails: [['It works on your computer and hangs on the server', 'The server’s network lets nothing out, and there is no timeout', 'Set a timeout, log the address, and ask for the way out to be opened.']],
      traps: [['Retrying every error is safe', 'It hammers a server that is down, and repeats requests that must not run twice. Limit the tries and add a random part to the wait.']],
      senior: [['How do you keep your code independent of one API?', 'Put all calls into one small module that returns your own types. The rest of the program does not know the vendor’s field names, and tests replace that one module.']],
      security: ['Tokens belong in environment variables or a secret store, never in the code and never in the address, because addresses are logged.'],
      links: [['HTTPX: quickstart', 'https://www.python-httpx.org/quickstart/'], ['HTTP status codes', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status'], ['Python docs: urllib.request', 'https://docs.python.org/3/library/urllib.request.html']],
    },
  },
  {
    ...base,
    topics: ['python'],
    id: 'python/sql-sqlite',
    title: 'SQL and databases with SQLite',
    summary: 'Create tables, ask questions in SQL, and change data safely, with the database that comes with Python.',
    idea: [
      'A database keeps rows in tables and answers questions in SQL. SQLite is a whole database in one file, and Python has it built in as sqlite3. The SQL you learn works almost unchanged in PostgreSQL and in the cloud.',
      'Values go in through a ? and never through an f-string. The database then knows what is a command and what is only data.',
    ],
    run: { ask: 'Run it, and watch rows go in and an answer come out', code: py`
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE sales (item TEXT, qty INTEGER, price REAL)")
rows = [("pen", 3, 1.2), ("pad", 2, 4.5), ("pen", 5, 1.2)]
db.executemany("INSERT INTO sales VALUES (?, ?, ?)", rows)
question = "SELECT item, SUM(qty) FROM sales GROUP BY item ORDER BY item"
for item, total in db.execute(question):
    print(item, total)
`, why: 'GROUP BY put rows with the same item together, and SUM added up each group. You said what you want, not how to loop.' },
    write: [
      {
        ask: 'Print the names of the items that cost more than limit. Use a ? for the value',
        starter: ['import sqlite3', 'db = sqlite3.connect(":memory:")', 'db.execute("CREATE TABLE items (name TEXT, price REAL)")', 'db.executemany("INSERT INTO items VALUES (?, ?)", [("pen", 1.2), ("pad", 4.5), ("lamp", 30)])', 'limit = 4', ''],
        answer: ['for row in db.execute("SELECT name FROM items WHERE price > ?", (limit,)):', '    print(row[0])'],
        expect: ['pad', 'lamp'],
        hint: 'db.execute("SELECT name FROM items WHERE price > ?", (limit,)). Mind the comma: it makes a tuple of one.',
        why: 'The value travels beside the command, so nobody can sneak SQL into it.',
      },
      {
        ask: 'Join the two tables: print customer name and total for each order',
        starter: ['import sqlite3', 'db = sqlite3.connect(":memory:")', 'db.execute("CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT)")', 'db.execute("CREATE TABLE orders (customer_id INTEGER, total REAL)")', `db.execute("INSERT INTO customers VALUES (1, 'Asha'), (2, 'Ben')")`, 'db.execute("INSERT INTO orders VALUES (2, 9.5), (1, 20.0)")', ''],
        answer: ['sql = "SELECT name, total FROM orders JOIN customers ON customers.id = customer_id ORDER BY name"', 'for name, total in db.execute(sql):', '    print(name, total)'],
        expect: ['Asha 20.0', 'Ben 9.5'],
        hint: 'SELECT name, total FROM orders JOIN customers ON customers.id = customer_id ORDER BY name',
        why: 'Each name is stored once. JOIN puts it beside every order that belongs to it.',
      },
    ],
    turn: { ask: 'Something goes wrong between two bookings. How many rows are left?', code: py`
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE book (amount INTEGER)")
try:
    with db:
        db.execute("INSERT INTO book VALUES (-50)")
        raise RuntimeError("power cut")
except RuntimeError:
    pass
print(db.execute("SELECT COUNT(*) FROM book").fetchone()[0])
`, right: '0', wrong: ['1', 'It stops with a RuntimeError'], why: 'with db: is a transaction. All of it is kept, or none of it. Money never leaves one account without reaching the other.' },
    qs: [
      ['Why is f"SELECT ... WHERE name = \'{name}\'" dangerous?', 'The name can contain SQL of its own', 'It is slower to type', 'f-strings do not work with SQL', 'That is SQL injection. A ? keeps data and commands apart.'],
      ['A search in a table with a million rows is slow. What helps first?', 'An index on the column you search', 'A second table with the same rows', 'SELECT *', 'An index is sorted, so the database finds the place without reading every row.'],
      ['What is a primary key?', 'A value that names exactly one row', 'The first column that was typed', 'The password', 'Other tables point at a row by its primary key.'],
      ['Which rows does a LEFT JOIN keep that a JOIN drops?', 'Rows of the left table without a partner', 'Rows with a zero', 'Double rows', 'Customers without orders show up with NULL in the order columns.'],
    ],
    terms: [['Table', 'Rows that all have the same columns.'], ['Primary key', 'A value that names exactly one row.'], ['JOIN', 'Puts rows of two tables together where a value matches.'], ['Transaction', 'Several changes that all happen, or none of them.'], ['Index', 'A sorted copy of a column, to find rows fast.']],
    deep: {
      plain: 'A file is fine for notes. As soon as data has many rows, is changed by several people, or must answer questions, you want a database. You tell it in SQL what you want to know, and it works out the fastest way to find it.',
      like: ['A library with a librarian', [['The shelves', 'Tables'], ['“Crime novels after 2020, please”', 'A SELECT'], ['The card catalogue', 'An index']], 'A librarian understands loose questions. SQL does exactly what it says, also when you meant something else.'],
      example: ['Who buys most?', [
        ['Two tables', 'Customers have a name, orders have a total and the number of the customer.'],
        ['Join', 'Every order gets its customer’s name.', [['Rows', '1 200']]],
        ['Group', 'Orders of the same customer become one row with a SUM.', [['Rows', '85']]],
        ['Sort and cut', 'ORDER BY total DESC LIMIT 3 leaves the three best.', [['Rows', '3']]],
      ]],
      myths: [['SQLite is only a toy', 'It runs in every phone and browser. Its limit is that one writer works at a time.'], ['pandas makes SQL unnecessary', 'pandas loads data into memory. SQL lets the database do the work where the data is.']],
      remember: 'Say what you want in SQL, pass values with ?, and put changes that belong together into one transaction.',
      first: ['python/dictionaries', 'python/loops'],
      inside: [
        ['Parse', 'The text of the query is read and checked against the tables that exist.'],
        ['Plan', 'The planner looks for the cheapest way: through an index, or through the whole table. EXPLAIN QUERY PLAN shows which.'],
        ['Run', 'Rows are read, filtered, joined and grouped, one step feeding the next.'],
        ['Commit', 'Changes go to a journal first. If the power fails, the database is put right from it at the next start.'],
      ],
      fails: [['The rows are gone after the program ends', 'The connection was closed without a commit', 'Use with db: around changes, or call db.commit().']],
      traps: [['WHERE x = NULL finds empty values', 'NULL is equal to nothing, not even itself. Write WHERE x IS NULL.']],
      senior: [['One query per order in a loop is slow. Why, and what then?', 'Each query costs a round trip, so 1 000 orders cost 1 000 trips. Ask once with a JOIN or with IN. The pattern is called N+1, and libraries such as SQLAlchemy can fall into it without showing it.']],
      security: ['Give the program a database user that may only do what it needs. A report does not need DELETE.'],
      links: [['Python docs: sqlite3', 'https://docs.python.org/3/library/sqlite3.html'], ['SQLite: SELECT', 'https://www.sqlite.org/lang_select.html'], ['PostgreSQL tutorial', 'https://www.postgresql.org/docs/current/tutorial.html']],
    },
  },
  {
    ...base,
    topics: ['python'],
    id: 'python/regex',
    title: 'Find patterns in text',
    summary: 'Describe what a text looks like with a regular expression, and pick out the parts you need.',
    idea: [
      'A regular expression describes a shape: \\d is a digit, + is one or more, {4} is exactly four, and brackets ( ) keep a part. Write patterns as r"..." so that backslashes stay as they are.',
      're.search looks anywhere, re.fullmatch wants the whole text, re.findall gives all matches, and re.sub replaces them.',
    ],
    run: { ask: 'Run it, and see the parts come out by name', code: py`
import re
line = "2026-12-25 ERROR order 4711 failed"
m = re.search(r"(?P<day>\d{4}-\d\d-\d\d) (?P<level>[A-Z]+) order (?P<id>\d+)", line)
print(m["day"], m["level"], m["id"])
`, why: 'Each (?P<name>...) kept one part. The rest of the pattern only says where those parts stand.' },
    guess: { code: ['import re', 'print(re.findall(r"\\d+", "2 pens, 15 pads"))'], expect: ["['2', '15']"], why: '+ takes as many digits as it can get. The results are texts, not numbers.' },
    write: [{
      ask: 'Hide the card number: print the text with every digit group of four, except the last, as ****',
      starter: ['import re', 'text = "card 1234 5678 9012 3456"', ''],
      answer: ['print(re.sub(r"\\d{4} ", "**** ", text))'],
      expect: ['card **** **** **** 3456'],
      hint: 'The first three groups are followed by a space. re.sub(r"\\d{4} ", "**** ", text).',
      why: 'The last group has no space after it, so the pattern leaves it alone.',
    }],
    turn: { ask: 'This pattern should check an order number of four digits. Is the text accepted?', code: ['import re', 'ok = bool(re.search(r"\\d{4}", "abc12345"))', 'print(ok)'], right: 'True', wrong: ['False', 'None'], why: 'search is happy with four digits anywhere. To check a whole text, use re.fullmatch.' },
    qs: [
      ['What does r"<.*>" match in "<b>hi</b>"?', 'All of it', 'Only <b>', 'Nothing', '* takes as much as it can. .*? takes as little as it can.'],
      ['Which text needs no regular expression?', 'Does it start with "INV-"?', 'Is it a date like 2026-12-25?', 'Where are all numbers?', 'startswith, split and in are faster and easier to read.'],
      ['How do you check that an e-mail address is real?', 'Send a mail with a link', 'With a long regular expression', 'Count the letters', 'A pattern can only say that it looks like one. Check for an @ and send the mail.'],
    ],
    terms: [['Pattern', 'A description of what a text looks like.'], ['Group', 'A part in brackets that is kept.'], ['Quantifier', 'Says how often: +, *, ? or {4}.'], ['Greedy', 'Takes as much text as possible.']],
    deep: {
      plain: 'Text from people and old systems has data hidden in it: a date in a line, a number in a subject. A regular expression is a short description of what you look for. Python then finds every place that fits.',
      like: ['A stencil on a page', [['The holes in the stencil', 'The groups'], ['Sliding it along the line', 're.search'], ['“Must fit from edge to edge”', 're.fullmatch']], 'A stencil has a fixed size. A pattern can stretch, and may take more than you wanted.'],
      example: ['Order numbers from mail subjects', [
        ['The texts', '“Re: order INV-20431 late”, “INV-88 thanks”.'],
        ['The pattern', 'INV-, then one or more digits, kept in a group.', [['Pattern', 'INV-(\\d+)']]],
        ['The result', 'findall gives the digits of both.', [['Found', '20431, 88']]],
        ['The check', 'Numbers with fewer than five digits go to a person.'],
      ]],
      myths: [['One pattern should do everything', 'Two simple steps are easier to read and to test than one long pattern.'], ['Regular expressions can read HTML', 'Nested tags need a parser. Use one.']],
      remember: 'Start with string methods, use patterns for shapes, and test them with texts that must not match.',
      first: ['python/variables-and-types'],
      inside: [
        ['Compile', 'The pattern becomes a small program. re keeps the last ones, so using one in a loop is fine.'],
        ['Try and go back', 'The engine goes from left to right. When a later part does not fit, it goes back and tries a shorter match before it.'],
        ['Give a match', 'search returns a Match with the groups and their positions, or None. So test the result before you use it.'],
      ],
      fails: [['AttributeError: NoneType has no attribute group', 'There was no match', 'if m := re.search(...): and do the work inside.']],
      traps: [['(a+)+ is only a clumsy way to write a+', 'On a long text that does not fit it can take years. Never let users send you patterns, and keep repeated groups simple.']],
      senior: [['How do you keep a long pattern readable?', 'Use re.VERBOSE, which allows spaces and comments, name the groups, and put a table of examples into the tests: what must match, and what must not.']],
      links: [['Python: regular expression how-to', 'https://docs.python.org/3/howto/regex.html'], ['Python docs: re', 'https://docs.python.org/3/library/re.html']],
    },
  },
  {
    ...base,
    topics: ['python'],
    id: 'python/command-line',
    title: 'Command-line tools and settings',
    summary: 'Give your script arguments and options, and read settings and secrets from the environment.',
    idea: [
      'argparse turns what is typed after the script’s name into values, checks them, and writes the help text for you.',
      'What differs between your computer and the server does not belong in the code. It comes from environment variables, which os.environ reads. They are always text.',
    ],
    run: { ask: 'Run it. The list stands for what someone types in the terminal', code: py`
import argparse
parser = argparse.ArgumentParser(prog="report")
parser.add_argument("month")
parser.add_argument("--limit", type=int, default=10)
parser.add_argument("--dry-run", action="store_true")

args = parser.parse_args(["2026-12", "--limit", "3"])
print(args.month, args.limit + 1, args.dry_run)
`, why: 'month has no dashes, so it must be given. --limit became a number, and --dry-run is False until someone types it.' },
    write: [{
      ask: 'Read SHOP_TIMEOUT as a number, with 10 when it is not set, and print it',
      starter: ['import os', 'os.environ.pop("SHOP_TIMEOUT", None)', ''],
      answer: ['timeout = int(os.environ.get("SHOP_TIMEOUT", "10"))', 'print(timeout)'],
      expect: ['10'],
      hint: 'os.environ.get("SHOP_TIMEOUT", "10") gives text. int(...) around it makes a number.',
      why: 'The server can set another value without a change in the code.',
    }],
    turn: { ask: 'DEBUG is set to "False" in the environment. What does this print?', code: ['import os', 'os.environ["DEBUG"] = "False"', 'if os.environ["DEBUG"]:', '    print("debug on")', 'else:', '    print("debug off")'], right: 'debug on', wrong: ['debug off', 'It stops with a KeyError'], why: 'It is the text "False", and any text that is not empty counts as true. Compare: value.lower() == "true".' },
    real: { note: 'What a user sees. The help comes from the code above.', shell: true, lines: py`
$ python report.py --help
usage: report [-h] [--limit LIMIT] [--dry-run] month

$ python report.py 2026-12 --limit abc
report: error: argument --limit: invalid int value: 'abc'
$ echo $?          # exit code: 0 is fine, anything else failed
2
` },
    qs: [
      ['Why does the exit code matter?', 'Other programs read it to see whether it worked', 'It sets the colour of the terminal', 'It is the number of lines printed', 'A scheduler or a build stops when it is not 0. sys.exit(1) sets it.'],
      ['Where does a password for a script belong?', 'In an environment variable or a secret store', 'In an argument', 'In the script', 'Arguments can be seen in the list of processes and stay in the shell’s history.'],
      ['A needed setting is missing. When should the program stop?', 'At the start, with a clear message', 'When it is first used, an hour later', 'Never', 'os.environ["NAME"] raises at once. A default hides the mistake.'],
    ],
    terms: [['Argument', 'A value after the name of a command.'], ['Option', 'An argument with a name, such as --limit.'], ['Environment variable', 'A named text that the system hands to a program.'], ['Exit code', 'A number that says how a program ended. 0 is fine.']],
    deep: {
      plain: 'A script becomes a tool when others can use it without opening the code. They give it values when they start it, ask it for help, and see whether it worked. Settings that change from place to place come from outside.',
      like: ['A coffee machine', [['The buttons', 'Options'], ['The cup you must put in', 'A required argument'], ['The settings the owner made', 'Environment variables']], 'A machine shows its buttons. A command shows them only when someone asks with --help.'],
      example: ['The monthly report', [
        ['First version', 'The month stands in the code, and is edited each time.'],
        ['As an argument', 'python report.py 2026-12 works for any month.', [['month', '2026-12']]],
        ['Settings', 'The address of the database comes from the environment.', [['DB_URL', 'set by the server']]],
        ['Scheduled', 'The scheduler runs it every month and sends a mail when the exit code is not 0.'],
      ]],
      myths: [['A .env file is safe because it is hidden', 'The dot hides it from ls, not from Git. Put it into .gitignore.'], ['Environment variables can hold numbers', 'They are text. You turn them into numbers.']],
      remember: 'Arguments for what changes each time, environment for what changes per place, code for the rest.',
      first: ['python/own-modules'],
      inside: [
        ['The shell splits', 'The line is cut at spaces, quotes keep words together, and the pieces arrive in sys.argv.'],
        ['argparse matches', 'It goes through the pieces, matches names and places, and calls type= on each value.'],
        ['The environment is copied', 'Each process gets a copy from the one that started it. A change in your program does not reach the shell.'],
      ],
      fails: [['It works in the terminal and not from the scheduler', 'The scheduler has another environment and another folder', 'Set the variables in the job, and use full paths.']],
      traps: [['print is fine for errors', 'Errors belong on stderr: print(..., file=sys.stderr). Then a pipe gets only the result.']],
      senior: [['Which libraries do people use for bigger tools?', 'Typer and Click for commands with subcommands and types, and pydantic-settings to read and check settings in one place at the start.']],
      security: ['Do not log the whole environment. It holds the secrets.'],
      links: [['Python: argparse tutorial', 'https://docs.python.org/3/howto/argparse.html'], ['Python docs: os.environ', 'https://docs.python.org/3/library/os.html#os.environ']],
    },
  },
  {
    ...base,
    topics: ['python'],
    id: 'python/web-service',
    title: 'Build a web service with FastAPI',
    summary: 'Offer your functions over HTTP, and let pydantic check everything that comes in.',
    idea: [
      'FastAPI connects an address to a function. The type hints of the function say what comes in, pydantic checks it, and a wrong request gets a 422 answer before your code runs.',
      'You also get documentation at /docs from the same hints. The server that runs it is called uvicorn.',
    ],
    run: { ask: 'Run a tiny version, and see how an address finds its function', code: py`
routes = {}
def get(path):
    def keep(func):
        routes[path] = func
        return func
    return keep

@get("/health")
def health():
    return {"ok": True}

print(routes["/health"]())
print("/orders" in routes)
`, why: 'The decorator only wrote the function into a table. A framework looks up each request in such a table.' },
    write: [{
      ask: 'Write the check that pydantic would do: parse(data) returns (422, "quantity") when quantity is not an int above 0, else (201, data)',
      starter: [],
      answer: ['def parse(data):', '    quantity = data.get("quantity")', '    if not isinstance(quantity, int) or quantity <= 0:', '        return 422, "quantity"', '    return 201, data', ''],
      tail: ['print(parse({"item": "pen", "quantity": 2})[0])', 'print(parse({"item": "pen", "quantity": "two"}))', 'print(parse({"item": "pen"}))'],
      expect: ['201', "(422, 'quantity')", "(422, 'quantity')"],
      hint: 'data.get("quantity") gives None when it is missing. isinstance(quantity, int) checks the type.',
      why: 'With pydantic you write quantity: int = Field(gt=0), and this check is done for you, with a message for the caller.',
    }],
    turn: { ask: 'The service gets text from outside and calculates with it. What does the caller see?', code: ['order = {"price": "4.5", "quantity": 2}', 'print(order["price"] * order["quantity"])'], right: '4.54.5', wrong: ['9.0', 'It stops with a TypeError'], why: 'No error, only nonsense. Checking types at the border is what keeps this out.' },
    real: { note: 'The real service. Start it with: uv run fastapi dev main.py', lines: py`
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI()
stock = {"pen": 10}

class Order(BaseModel):
    item: str
    quantity: int = Field(gt=0)

@app.post("/orders", status_code=201)
def create_order(order: Order) -> dict:
    if stock.get(order.item, 0) < order.quantity:
        raise HTTPException(409, "not enough stock")
    stock[order.item] -= order.quantity
    return {"item": order.item, "left": stock[order.item]}
` },
    qs: [
      ['Someone sends quantity = -1 to this service. What comes back?', '422, and create_order never runs', '201', '500', 'Field(gt=0) is checked before the function is called.'],
      ['Why is stock = {"pen": 10} not good enough for production?', 'Every server process has its own copy, and it is gone after a restart', 'Dictionaries are slow', 'FastAPI forbids it', 'State belongs in a database that all copies of the service share.'],
      ['Which status fits “the item does not exist”?', '404', '200 with an error text', '500', 'Callers decide by the status. 200 tells them that all is well.'],
    ],
    terms: [['Route', 'An address and method that lead to a function.'], ['pydantic model', 'A class whose fields are checked when it is made.'], ['422', 'The request is readable, and its content is not valid.'], ['OpenAPI', 'A description of an API that tools can read.']],
    deep: {
      plain: 'Your function works, and now other programs want to use it. A web service puts it behind an address. They send a request, your function runs, and the answer goes back as JSON. A framework takes care of everything around the function.',
      like: ['The counter of a bakery', [['The counter', 'The framework'], ['The order slip that must be filled in', 'The pydantic model'], ['The baker', 'Your function']], 'A baker serves one customer at a time. A web service serves many at once, so shared data needs care.'],
      example: ['One order comes in', [
        ['Request', 'POST /orders with a JSON body.', [['quantity', '"2"']]],
        ['Check', 'pydantic turns the text "2" into the number 2, and checks that it is above 0.', [['quantity', '2']]],
        ['Function', 'There are 10 pens, so 8 are left.'],
        ['Answer', '201 with a JSON object.', [['left', '8']]],
      ]],
      myths: [['async def is always faster', 'Only when the function awaits something. A slow normal call inside async def stops every other request. With plain def FastAPI uses a thread.'], ['Checking in the web page is enough', 'Anyone can call the service without the page. The service has to check again.']],
      remember: 'Types at the border, clear status codes, and state in a database.',
      first: ['python/web-apis', 'python/type-hints'],
      inside: [
        ['Accept', 'uvicorn reads the request from the network and hands it to the app through the ASGI interface.'],
        ['Match', 'FastAPI looks for a route with this method and path, and gathers path, query, headers and body.'],
        ['Validate', 'pydantic builds the model. Its core is written in Rust, so this is fast. Errors become a 422 with the place of each.'],
        ['Answer', 'What you return is checked against the return type, turned into JSON and sent with the status.'],
      ],
      fails: [['The service freezes under load', 'A blocking call inside async def', 'Use an async library, or write the function with plain def.']],
      traps: [['/docs shows it, so it is protected', 'The page is only documentation. Every route needs its own check of who is calling.']],
      senior: [['How do you change an API that others use?', 'Add fields, never rename or remove them. For a real break, offer a second version beside the first, and watch who still calls the old one.']],
      security: ['Never send the text of an exception to the caller. Log it, and answer with a short message and a request id.'],
      links: [['FastAPI: first steps', 'https://fastapi.tiangolo.com/tutorial/first-steps/'], ['Pydantic: models', 'https://docs.pydantic.dev/latest/concepts/models/'], ['FastAPI: async and def', 'https://fastapi.tiangolo.com/async/']],
    },
  },
  {
    ...base,
    topics: ['python'],
    id: 'python/pandas',
    title: 'Work with tables in pandas',
    summary: 'Load, clean, group and join tables, and see what pandas does with plain Python first.',
    idea: [
      'pandas has one main type, the DataFrame: a table with named columns. You work on whole columns and not on single rows, which is shorter and much faster.',
      'pandas 3 brought two changes that matter for old examples: text columns have their own type str, and a selection always behaves like a copy.',
    ],
    run: { ask: 'Run group and sum with plain Python, to see what groupby does', code: py`
from collections import defaultdict
rows = [("north", 10), ("south", 5), ("north", 7)]
groups = defaultdict(list)
for region, amount in rows:
    groups[region].append(amount)
for region, amounts in groups.items():
    print(region, sum(amounts))
`, why: 'Split into groups, do something to each, put the results together. df.groupby("region")["amount"].sum() is these six lines.' },
    write: [{
      ask: 'Fill each missing amount (None) with 0 and print the total',
      starter: ['amounts = [10, None, 7, None, 3]', ''],
      answer: ['clean = [a if a is not None else 0 for a in amounts]', 'print(sum(clean))'],
      expect: ['20'],
      hint: 'A comprehension: [a if a is not None else 0 for a in amounts]. Then sum.',
      why: 'In pandas: df["amount"].fillna(0).sum(). Whether 0 is right is a question for the business, not for the code.',
    }],
    turn: { ask: 'The key is twice in the right table. How many rows does a join give?', code: py`
orders = [("A", 100)]
prices = [("A", "old"), ("A", "new")]
joined = [(k, v, p) for k, v in orders for k2, p in prices if k == k2]
print(len(joined))
`, right: '2', wrong: ['1', '3'], why: 'One order became two rows, and a sum would count it twice. merge(..., validate="many_to_one") stops when that happens.' },
    real: { note: 'The same steps in pandas 3.', lines: py`
import pandas as pd

df = pd.read_csv("sales.csv", parse_dates=["day"])
df = df.dropna(subset=["region"])
df["total"] = df["price"] * df["quantity"]
big = df.loc[df["total"] > 100, ["day", "region", "total"]]
by_region = df.groupby("region", as_index=False)["total"].sum()
joined = by_region.merge(targets, on="region", how="left",
                         validate="one_to_one")
joined.to_parquet("report.parquet")
` },
    qs: [
      ['Which part keeps only rows with a total above 100?', 'df.loc[df["total"] > 100, ...]', 'dropna', 'merge', 'The comparison gives True or False for each row, and loc keeps the True ones.'],
      ['How do you change values under a condition in pandas 3?', 'df.loc[condition, "price"] = 0', 'df[condition]["price"] = 0', 'for row in df: row = 0', 'The second form changes a copy that is thrown away. One loc does both in one step.'],
      ['The file has 200 GB. What do you do?', 'Let a database or a query engine read it, and load only the result', 'Buy more memory at once', 'Open it in a text editor', 'pandas holds everything in memory. DuckDB, Polars or BigQuery read only what a query needs.'],
    ],
    terms: [['DataFrame', 'A table with named columns.'], ['groupby', 'Splits rows into groups and sums up each.'], ['merge', 'Joins two tables on a column.'], ['Vectorised', 'Working on a whole column in one step.']],
    deep: {
      plain: 'Much work with data is work with tables: read a file, throw out broken rows, add a column, sum up per region, join another table. pandas is the library that does this in Python, one line for each step.',
      like: ['A spreadsheet you talk to', [['A sheet', 'A DataFrame'], ['A pivot table', 'groupby'], ['A lookup into another sheet', 'merge']], 'In a spreadsheet you see every change. In pandas you have to look: print the first rows and the count after each step.'],
      example: ['Sales per region', [
        ['Load', 'read_csv gives 5 000 rows.', [['Rows', '5 000']]],
        ['Clean', '40 rows have no region. You look at why, and drop them.', [['Rows', '4 960']]],
        ['Group', 'One row for each region.', [['Rows', '4']]],
        ['Check', 'The sum of the four rows equals the sum of all 4 960.'],
      ]],
      myths: [['A loop over the rows is the normal way', 'It can be a hundred times slower than the same step on a column.'], ['An empty cell counts as 0', 'It is a missing value. sum leaves it out, and mean divides by fewer rows.']],
      remember: 'Think in columns, count the rows after every step, and use loc to change.',
      first: ['python/sql-sqlite', 'python/comprehensions'],
      inside: [
        ['Columns in memory', 'Each column is one block of values of the same type, so the processor can go through it quickly.'],
        ['The index', 'Every row has a label. Calculations between two tables match rows by label and not by place.'],
        ['Copy on write', 'A selection shares memory with the original until one of them is changed. Then it gets its own copy.'],
        ['Text', 'Text columns have the type str and are kept with PyArrow when it is installed, which saves a lot of memory.'],
      ],
      fails: [['Numbers come in as text', 'Some cells hold “n/a” or a comma', 'Use pd.to_numeric(col, errors="coerce"), then look at the rows that became empty.']],
      traps: [['The total did not change, so the join was right', 'Rows without a partner can disappear while others double. Use validate= and indicator=True.']],
      senior: [['When do you leave pandas?', 'When data no longer fits into memory, or a pipeline runs every hour. Polars and DuckDB use all processor cores and read Parquet lazily, and in the cloud the warehouse does the work.']],
      links: [['pandas: getting started', 'https://pandas.pydata.org/docs/getting_started/intro_tutorials/index.html'], ['pandas: copy on write', 'https://pandas.pydata.org/docs/user_guide/copy_on_write.html'], ['pandas: group by', 'https://pandas.pydata.org/docs/user_guide/groupby.html']],
    },
  },
]
