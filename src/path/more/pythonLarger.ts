import { py } from './kit'
import type { CodeDef } from './kit'

const base = { kind: 'code', module: 'py-larger-programs' } as const satisfies Partial<CodeDef>
const classes = { kind: 'code', module: 'py-classes-project' } as const satisfies Partial<CodeDef>
const functions = { kind: 'code', module: 'py-functions-errors' } as const satisfies Partial<CodeDef>

/** Bigger programs: types, streams of data, doing several things at once, and speed. */
export const LARGER: CodeDef[] = [
  {
    ...base,
    topics: ['python'],
    id: 'python/type-hints',
    title: 'Say what goes in and out: type hints',
    summary: 'Write types on functions, so that editors, tools and colleagues know what to expect.',
    idea: [
      'def total(prices: list[float]) -> float: says what goes in and what comes out. Python does not check it when the program runs. A type checker and your editor do.',
      'int | None means a number or nothing. A Protocol describes what an object can do, whatever its class is.',
    ],
    run: { ask: 'Run it. The hints are there, and Python only remembers them', code: py`
def find(name: str, prices: dict[str, float]) -> float | None:
    return prices.get(name)

print(find("pen", {"pen": 1.2}))
print(find("ink", {"pen": 1.2}))
print(find.__annotations__["name"])
`, why: 'The hint float | None tells every caller: there may be no price, so deal with that.' },
    write: [{
      ask: 'Write first_word(text) with hints: text is a str, and it returns a str, or None for an empty text',
      starter: [],
      answer: ['def first_word(text: str) -> str | None:', '    words = text.split()', '    return words[0] if words else None', ''],
      tail: ['print(first_word("red pen"))', 'print(first_word(""))', 'print(first_word.__annotations__["return"])'],
      expect: ['red', 'None', 'str | None'],
      hint: 'def first_word(text: str) -> str | None: then split, and return words[0] if there are words.',
      why: 'The reader sees None in the first line, without reading the body.',
    }],
    turn: { ask: 'The hint says int, and a text is passed. What happens when it runs?', code: ['def double(n: int) -> int:', '    return n * 2', '', 'print(double("ab"))'], right: 'abab', wrong: ['It stops with a TypeError', '4'], why: 'Python does not look at hints at run time. mypy would have shown this line in red before you ran it.' },
    real: { note: 'A Protocol: anything with a send method fits, also a stand-in in a test.', lines: py`
from typing import Protocol

class Sender(Protocol):
    def send(self, to: str, text: str) -> None: ...

def confirm(order_id: int, sender: Sender) -> None:
    sender.send("a@shop.test", f"Order {order_id} is on its way")

def biggest[T: (int, float)](values: list[T]) -> T:   # any number type
    return max(values)
` },
    qs: [
      ['Does a class have to inherit from Sender to be passed to confirm?', 'No, it only needs a fitting send method', 'Yes, always', 'Only in tests', 'That is the point of a Protocol: it describes behaviour, not family.'],
      ['price: float | None. What does mypy say about price * 2?', 'price may be None, so check first', 'Nothing', 'float is wrong', 'After if price is None: return, mypy knows that price is a float.'],
      ['Which data should you check while the program runs, and not only with hints?', 'Data that comes from outside', 'All local variables', 'Nothing', 'Hints cannot see what a user or a service sends. pydantic checks it at the border.'],
    ],
    terms: [['Type hint', 'A note that says which type is expected.'], ['Union', 'One of several types, written with |.'], ['Protocol', 'A description of what an object can do.'], ['Type checker', 'A tool that compares hints with the code.']],
    deep: {
      plain: 'When you call a function somebody else wrote, you want to know what to give it and what comes back. Type hints write that into the first line. Your editor can then complete names and mark mistakes while you type.',
      like: ['Plugs and sockets', [['The shape of the socket', 'The type of an argument'], ['The plug', 'The value you pass'], ['Trying it in the shop', 'mypy before you run it']], 'A wrong plug does not go in. Python lets a wrong value in, because hints are only notes.'],
      example: ['The missing price', [
        ['Before', 'find returns None for an unknown product, and nobody knows.'],
        ['The hint', '-> float | None is written on the function.', [['find', 'float | None']]],
        ['The warning', 'mypy marks the line total += find(name).', [['error', 'Unsupported operand types']]],
        ['The repair', 'The caller decides: skip the product, or stop with a message.'],
      ]],
      myths: [['Hints make a program faster', 'CPython ignores them when it runs. They save your time, not the machine’s.'], ['Everything needs a hint', 'Functions do. Most local variables explain themselves, and the checker works them out.']],
      remember: 'Hint every function, treat None openly, and check data from outside for real.',
      first: ['python/your-first-functions', 'python/code-quality'],
      inside: [
        ['Read later', 'Annotations are worked out only when someone asks for them, so a class can name another one that is defined further down.'],
        ['Work out types', 'The checker gives every expression a type, starting from hints and literals.'],
        ['Narrow', 'After a test such as isinstance or is None, it knows more about the value in that branch.'],
        ['Compare', 'At every call and return it asks whether the type fits, and reports file and line when it does not.'],
      ],
      fails: [['mypy says a library has no types', 'The library ships none', 'Look for a types- package on PyPI, or ignore that one import in the settings.']],
      traps: [['list[float] accepts a list[int]', 'It does not, because a float could be added to it. Ask for Sequence[float] when you only read.']],
      senior: [['When is TypedDict better than a dataclass?', 'When the data really is a dictionary, such as JSON that you pass on unchanged. For your own objects a dataclass gives attributes, defaults and methods.']],
      links: [['Python docs: typing', 'https://docs.python.org/3/library/typing.html'], ['mypy cheat sheet', 'https://mypy.readthedocs.io/en/stable/cheat_sheet_py3.html']],
    },
  },
  {
    ...base,
    topics: ['python'],
    id: 'python/generators',
    title: 'Work through data piece by piece',
    summary: 'Use yield to hand out values one at a time, and itertools to combine such streams.',
    idea: [
      'A function with yield is a generator. Calling it runs nothing yet. Each time someone asks for the next value it runs on to the next yield, and waits there.',
      'So a file of any size fits: only one line is in memory at a time. itertools has ready parts for such streams, such as islice, chain and batched.',
    ],
    run: { ask: 'Run it, and watch the two functions take turns', code: py`
def count_up(limit):
    n = 1
    while n <= limit:
        print("making", n)
        yield n
        n += 1

for value in count_up(3):
    if value == 2:
        break
    print("using", value)
`, why: 'The 3 was never made, because nobody asked for it. Generators do only the work that is needed.' },
    write: [
      {
        ask: 'Write a generator big(rows, limit) that yields only values above limit',
        starter: [],
        answer: ['def big(rows, limit):', '    for row in rows:', '        if row > limit:', '            yield row', ''],
        tail: ['print(list(big([5, 20, 8, 30], 10)))'],
        expect: ['[20, 30]'],
        hint: 'Loop over rows, and write yield row where you would append.',
        why: 'It works the same for four rows and for four billion.',
      },
      {
        ask: 'Print the values in groups of two, with batched from itertools',
        starter: ['from itertools import batched', 'ids = [1, 2, 3, 4, 5]', ''],
        answer: ['for group in batched(ids, 2):', '    print(group)'],
        expect: ['(1, 2)', '(3, 4)', '(5,)'],
        hint: 'for group in batched(ids, 2): print(group)',
        why: 'Many services accept at most 100 items in one call. batched cuts any stream to size.',
      },
    ],
    turn: { ask: 'The same generator is used twice. What does the second line print?', code: ['squares = (n * n for n in range(3))', 'print(sum(squares), sum(squares))'], right: '5 0', wrong: ['5 5', 'It stops with a TypeError'], why: 'A generator can be gone through once. Afterwards it is empty, and it gives no error.' },
    qs: [
      ['You need the values twice. What do you do?', 'Make a list, or make a new generator', 'Call it again with next', 'Use yield twice', 'A list keeps the values. A new call starts from the beginning.'],
      ['What is the difference between [x for x in xs] and (x for x in xs)?', 'The first builds a list now, the second makes values on demand', 'None', 'The second is a tuple', 'Round brackets make a generator expression.'],
      ['How do you read a file of 50 GB line by line?', 'for line in f:', 'f.read().split()', 'f.readlines()', 'An open file is an iterator over its lines. The other two load everything.'],
    ],
    terms: [['yield', 'Hands out one value and waits.'], ['Iterator', 'Something that gives its next value when asked.'], ['Lazy', 'Doing work only when the result is needed.'], ['itertools', 'Ready parts for working with iterators.']],
    deep: {
      plain: 'Sometimes there is more data than fits into memory, or you do not know yet how much you need. A generator makes the values one after the other, only when somebody asks. In between it stands still and remembers where it was.',
      like: ['A tap instead of a tank', [['Opening the tap', 'next()'], ['The glass in your hand', 'One value'], ['The tank you did not have to buy', 'Memory saved']], 'A tap runs again and again. A generator runs through once.'],
      example: ['Errors in a huge log', [
        ['The file', 'It has 80 million lines.', [['Size', '12 GB']]],
        ['Stream 1', 'lines(f) yields a line at a time.'],
        ['Stream 2', 'errors(lines) yields only those with ERROR.'],
        ['The end', 'islice(errors, 10) takes ten and stops. The rest is never read.', [['In memory', 'one line']]],
      ]],
      myths: [['Generators are faster than lists', 'They save memory and start sooner. For small data a list is often quicker.'], ['yield is a kind of return', 'return ends the function. yield pauses it.']],
      remember: 'yield pauses, next goes on, and once through is enough.',
      first: ['python/loops', 'python/comprehensions'],
      inside: [
        ['The call', 'Calling the function gives a generator object. None of its lines has run.'],
        ['The first next', 'The body runs to the first yield. The value goes out, and the frame with all local names is kept.'],
        ['The next ones', 'The frame wakes up just behind the yield and goes on.'],
        ['The end', 'When the body ends, StopIteration is raised. A for loop catches it and stops quietly.'],
      ],
      fails: [['The report is empty the second time', 'The generator was used up by a print or a count', 'Turn it into a list if it is small, or make it again.']],
      traps: [['len(generator) tells how many there are', 'It has no length, because nobody knows yet. sum(1 for _ in g) counts, and uses it up.']],
      senior: [['What does yield from do?', 'It hands through all values of another iterator, which keeps a generator that calls generators short. return inside then becomes the value of the yield from expression.']],
      links: [['Python: generators', 'https://docs.python.org/3/howto/functional.html#generators'], ['Python docs: itertools', 'https://docs.python.org/3/library/itertools.html']],
    },
  },
  {
    ...base,
    topics: ['python'],
    id: 'python/async',
    title: 'Wait for many things at once: async',
    summary: 'Let one program wait for a hundred answers at the same time with async and await.',
    idea: [
      'Most programs that talk to services spend their time waiting. async def marks a function that can pause, and await is where it pauses. While one waits, the event loop lets another one go on.',
      'It is still one thread. It helps when you wait, not when you calculate.',
    ],
    run: { ask: 'This small event loop shows the idea. Watch the tasks take turns', code: py`
def fetch(name, steps):
    for i in range(steps):
        yield f"{name} waits"
    yield f"{name} done"

tasks = [fetch("A", 1), fetch("B", 0)]
while tasks:
    task = tasks.pop(0)
    said = next(task)
    print(said)
    if not said.endswith("done"):
        tasks.append(task)
`, why: 'A paused, B could work, then A went on. asyncio does this with real network calls instead of a list.' },
    write: [{
      ask: 'Three calls of 2, 3 and 1 seconds. Print how long they take one after the other, and at the same time',
      starter: ['seconds = [2, 3, 1]', ''],
      answer: ['print("one by one:", sum(seconds))', 'print("at once:", max(seconds))'],
      expect: ['one by one: 6', 'at once: 3'],
      hint: 'One by one is the sum. At once you wait only for the slowest: max.',
      why: 'With a hundred calls of one second it is 100 seconds against about one.',
    }],
    turn: { ask: 'An async function is called without await. What is printed?', code: ['async def price():', '    return 20', '', 'p = price()', 'print(type(p).__name__)', 'p.close()'], right: 'coroutine', wrong: ['20', 'int'], why: 'The call only made a coroutine. Nothing ran. Python warns: coroutine was never awaited.' },
    real: { note: 'A hundred requests, ten at a time. TaskGroup waits for all, and stops the others when one fails.', lines: py`
import asyncio, httpx

async def fetch(client, limit, url):
    async with limit:
        r = await client.get(url)
        r.raise_for_status()
        return r.json()

async def main(urls):
    limit = asyncio.Semaphore(10)
    async with httpx.AsyncClient(timeout=10) as client:
        async with asyncio.TaskGroup() as group:
            tasks = [group.create_task(fetch(client, limit, u)) for u in urls]
    return [t.result() for t in tasks]

asyncio.run(main(urls))
` },
    qs: [
      ['What is the Semaphore for?', 'At most ten requests run at the same time', 'It makes requests faster', 'It repeats failed requests', 'Without a limit you may be blocked, or bring the other side down.'],
      ['Someone writes time.sleep(5) in an async function. What happens?', 'Everything stands still for 5 seconds', 'Only this task waits', 'It is an error', 'It blocks the one thread. await asyncio.sleep(5) lets the others go on.'],
      ['For which job does async help?', 'Asking 200 web addresses', 'Resizing 200 pictures', 'Sorting a big list', 'The other two keep the processor busy. Use processes for them.'],
    ],
    terms: [['Coroutine', 'A function that can pause and go on later.'], ['await', 'Pause here until the result is there.'], ['Event loop', 'Decides which coroutine goes on next.'], ['Semaphore', 'Lets only so many in at the same time.']],
    deep: {
      plain: 'A program that asks ten services one after the other spends nearly all its time doing nothing. With async it asks all ten, and takes each answer as it arrives. You mark the places where it may pause, and Python uses those pauses for other work.',
      like: ['One cook, four pots', [['The cook', 'The one thread'], ['A pot on the stove', 'A request on its way'], ['Looking where it boils', 'The event loop']], 'Four pots do not chop onions faster. Work that needs the cook’s hands is still done one thing at a time.'],
      example: ['Prices from three shops', [
        ['Ask all', 'Three requests go out within a millisecond.', [['Waiting', 'A, B, C']]],
        ['B answers', 'After 80 ms its task goes on and stores the price.', [['Waiting', 'A, C']]],
        ['A and C answer', 'At 120 and 200 ms.'],
        ['Together', 'It took 200 ms and not 400.', [['Total', '200 ms']]],
      ]],
      myths: [['async runs on all processor cores', 'It is one thread on one core. It uses waiting time.'], ['Everything must be async now', 'It spreads through the code. Use it where you wait for many things at once.']],
      remember: 'await where you wait, never block the loop, and limit how many run at once.',
      first: ['python/generators', 'python/web-apis'],
      inside: [
        ['asyncio.run', 'It makes the loop, runs your main coroutine in it, and cleans up at the end.'],
        ['await', 'The coroutine gives control back to the loop, together with what it waits for, such as a socket.'],
        ['Ask the system', 'The loop asks the operating system which of thousands of sockets is ready. That is one cheap call.'],
        ['Go on', 'The coroutine whose data is there continues just behind its await.'],
      ],
      fails: [['One failed request loses the results of all others', 'TaskGroup cancels the rest when one raises', 'Catch the error inside each task and return it, if you want the others anyway.']],
      traps: [['Writing await in a for loop makes it parallel', 'for u in urls: await get(u) still goes one by one. Create the tasks first, then wait for them.']],
      senior: [['How do you call blocking code from async code?', 'await asyncio.to_thread(func, ...) runs it in a thread, so the loop stays free. For heavy calculation use a process pool.']],
      links: [['Python: a conceptual overview of asyncio', 'https://docs.python.org/3/howto/a-conceptual-overview-of-asyncio.html'], ['Python docs: tasks', 'https://docs.python.org/3/library/asyncio-task.html']],
    },
  },
  {
    ...base,
    topics: ['python'],
    id: 'python/threads-processes',
    title: 'Threads and processes',
    summary: 'Choose the right way to do several things at once, and keep shared data right.',
    idea: [
      'Threads share the memory of one program. In the usual Python only one of them runs Python code at a moment, because of the GIL. They help while waiting for files and networks.',
      'Processes have their own memory and their own Python, so they use all cores. There is also an officially supported Python without the GIL, as a separate build.',
    ],
    run: { ask: 'Two workers read, add and write the same number. Follow what goes wrong', code: py`
stock = 0
a_reads = stock
b_reads = stock
stock = a_reads + 1
stock = b_reads + 1
print("two added, stock is", stock)
`, why: 'Both read 0 before either wrote. This is a race condition, here in slow motion. A Lock lets only one do all three steps at a time.' },
    write: [{
      ask: 'Cut the work for processes: print how many of the 10 items each of 3 workers gets, as evenly as possible',
      starter: ['items = list(range(10))', 'workers = 3', ''],
      answer: ['for w in range(workers):', '    print(len(items[w::workers]))'],
      expect: ['4', '3', '3'],
      hint: 'items[w::workers] takes every third item, starting at w. Print its length for each w.',
      why: 'Each worker gets its own part and shares nothing. Then there is no race.',
    }],
    turn: { ask: 'B used an old value. Make B read after A has written: change b_reads to stock', code: ['stock = 0', 'a_reads = stock', 'stock = a_reads + 1', 'b_reads = 0', 'stock = b_reads + 1', 'print(stock)'], sets: 'b_reads', to: 'stock', watch: 'stock', why: 'B sees what A wrote, and the result is 2. A lock forces exactly this order.' },
    real: { note: 'The same line of code works with threads and with processes. The browser has neither, so this one is to read.', lines: py`
from concurrent.futures import ThreadPoolExecutor, ProcessPoolExecutor

with ThreadPoolExecutor(max_workers=20) as pool:    # waiting
    pages = list(pool.map(download, urls))

if __name__ == "__main__":                          # calculating
    with ProcessPoolExecutor() as pool:
        thumbs = list(pool.map(resize, files))

from threading import Lock
lock = Lock()
with lock:
    stock += 1
` },
    qs: [
      ['You resize 5 000 photos. What do you use?', 'ProcessPoolExecutor', 'ThreadPoolExecutor', 'asyncio', 'Calculating keeps a core busy. Processes use all of them.'],
      ['You download 500 files with a library that has no async version. What do you use?', 'ThreadPoolExecutor', 'ProcessPoolExecutor', 'A plain loop', 'Threads give up the GIL while they wait for the network.'],
      ['stock += 1 looks like one step. Why does it need a lock?', 'It is a read, an add and a write', 'Numbers are slow', 'It does not need one', 'Another thread can come in between the steps.'],
    ],
    terms: [['Thread', 'A line of work that shares memory with others in one program.'], ['Process', 'A running program with memory of its own.'], ['GIL', 'A lock that lets one thread at a time run Python code.'], ['Race condition', 'The result depends on who is faster.']],
    deep: {
      plain: 'Computers have many cores, and programs often wait. Threads and processes are two ways to use that. Threads are light and share everything, which is handy and dangerous. Processes are heavier and share nothing, which is safe.',
      like: ['One kitchen or two', [['Two cooks in one kitchen', 'Two threads'], ['Two kitchens', 'Two processes'], ['Both reach for the same salt', 'A race condition']], 'Cooks see each other. Threads do not, unless you use a lock.'],
      example: ['Thumbnails for a shop', [
        ['One core', '5 000 pictures, one after the other.', [['Time', '10 min']]],
        ['With 8 threads', 'Nothing gets better in the usual Python, because it is pure calculation.', [['Time', '10 min']]],
        ['With 8 processes', 'Each has its own Python and works on its part.', [['Time', 'about 1.5 min']]],
        ['The price', 'Pictures have to be passed to the other process, which costs time as well.'],
      ]],
      myths: [['The GIL makes my code safe', 'It protects Python itself. Your read, add and write can still be mixed up.'], ['More workers are always faster', 'Above the number of cores, or the limit of the server, they only stand in line.']],
      remember: 'Waiting: threads or async. Calculating: processes. Sharing: a lock, or better a queue.',
      first: ['python/async'],
      inside: [
        ['Start', 'A thread costs little. A process has to start a new Python and import your modules again.'],
        ['Switch', 'Python passes the GIL on every few milliseconds, and whenever a thread starts to wait.'],
        ['Hand over', 'Data for another process is pickled into bytes, sent, and built again. So send file names, not files.'],
        ['Free-threaded', 'A build without the GIL runs threads on all cores. It is officially supported, is a separate download, and not every library is ready for it.'],
      ],
      fails: [['The program hangs for ever', 'Two threads each hold a lock that the other one wants', 'Always take locks in the same order, and hold them as short as you can.']],
      traps: [['It works when I test it, so there is no race', 'Races show up once in a thousand runs, and most often under load.']],
      senior: [['How do you avoid locks altogether?', 'Let one worker own the data, and let the others send it messages through a queue.Queue. What only one touches cannot be raced for.']],
      links: [['Python docs: concurrent.futures', 'https://docs.python.org/3/library/concurrent.futures.html'], ['Python and free threading', 'https://docs.python.org/3/howto/free-threading-python.html']],
    },
  },
  {
    ...base,
    topics: ['python'],
    id: 'python/speed',
    title: 'Make it fast enough',
    summary: 'Measure first, understand Big-O, and choose the data structure that fits.',
    idea: [
      'Big-O says how work grows with the data. O(1): the same for any size. O(n): twice the data, twice the work. O(n²): twice the data, four times the work.',
      'Never guess what is slow. timeit measures a small piece, and a profiler shows where a whole program spends its time.',
    ],
    run: { ask: 'Count the steps of a search in a list and with halving', code: py`
def halving(n):
    steps = 0
    while n > 1:
        n //= 2
        steps += 1
    return steps

for size in [1000, 1_000_000]:
    print(size, "one by one:", size, "halving:", halving(size))
`, why: 'A thousand times more data needs only about ten more steps. That is O(log n), and it is how an index in a database works.' },
    write: [{
      ask: 'This check looks through a list again and again. Print how many orders are from known customers, using a set',
      starter: ['known = ["a", "b", "c"]', 'orders = ["a", "x", "c", "a"]', ''],
      answer: ['known_set = set(known)', 'print(sum(1 for c in orders if c in known_set))'],
      expect: ['3'],
      hint: 'Make set(known) once, before the loop. Then count the orders with in.',
      why: '“in” on a list looks at every item. On a set it goes straight to the place, whatever the size.',
    }],
    turn: { ask: 'n doubles. Change n to 200 and watch the number of pairs', code: ['n = 100', 'pairs = sum(1 for a in range(n) for b in range(n))', 'print(pairs)'], sets: 'n', to: '200', watch: 'pairs', why: '10 000 became 40 000. A loop in a loop over the same data is O(n²): fine for 100 rows, hopeless for a million.' },
    real: { note: 'Measure, then change one thing, then measure again.', shell: true, lines: py`
$ python -m timeit -s "xs = list(range(10000))" "9999 in xs"
$ python -m timeit -s "xs = set(range(10000))" "9999 in xs"

$ python -m profiling.tracing -s cumtime report.py | head
# look for the line with the most cumtime
` },
    qs: [
      ['A report takes 60 seconds, and 55 of them are database calls. What do you improve?', 'The database calls', 'The loops', 'The names of variables', 'Even perfect Python could save only the other five.'],
      ['Which is slow for a long list?', 'xs.insert(0, item)', 'xs.append(item)', 'xs[-1]', 'All items have to move one place. collections.deque adds at the front in O(1).'],
      ['The same function is called with the same values many times. What helps?', '@functools.cache', 'A longer name', 'threading', 'The result is kept and given back. Use it only when the same input always gives the same result.'],
    ],
    terms: [['Big-O', 'How the work grows when the data grows.'], ['Profiler', 'Shows where a program spends its time.'], ['Hash', 'A number worked out from a value, to find it at once.'], ['Cache', 'Results that are kept to be used again.']],
    deep: {
      plain: 'A program that is quick with ten rows can take hours with a million. What matters is how the work grows. If you know that, you can choose a way that stays fast, and you do not waste days on parts that do not matter.',
      like: ['Finding a name in a phone book', [['Reading every page', 'O(n)'], ['Opening in the middle and halving', 'O(log n)'], ['Knowing the page number', 'O(1), like a dictionary']], 'A phone book has to be sorted first. That costs time too, once.'],
      example: ['Matching two lists of customers', [
        ['The data', 'Two lists with 10 000 names each.'],
        ['List in list', 'For each name the whole other list is read.', [['Steps', '100 000 000']]],
        ['With a set', 'One pass to build it, one pass to ask.', [['Steps', '20 000']]],
        ['The result', 'From minutes to a few milliseconds, with one more line.'],
      ]],
      myths: [['Python is slow, so it is not my fault', 'Most slow programs do too much work, in any language.'], ['Shorter code is faster', 'Measure it. Often it only looks faster.']],
      remember: 'Measure, find the one slow place, and look at how it grows.',
      first: ['python/sets-and-tuples', 'python/dictionaries'],
      inside: [
        ['A list', 'It is one block of references. Getting item 5 000 is one step, finding a value means looking at each.'],
        ['A dictionary or set', 'The hash of a key gives its place in a table. The table grows when it gets full, so a step stays cheap on average.'],
        ['Sorting', 'sorted() needs about n · log n steps, and is quicker when parts are in order already.'],
        ['The interpreter', 'Each line becomes small instructions. Work inside built-in functions and NumPy runs in C, so one big call beats many small ones.'],
      ],
      fails: [['It is fast on your computer and slow for customers', 'You tested with 100 rows, and they have 100 000', 'Test with as much data as the biggest customer has.']],
      traps: [['text += piece in a loop is fine', 'It may copy the text each time. Collect the pieces in a list and use "".join(pieces).']],
      senior: [['What do you do when the algorithm is right and it is still too slow?', 'Move the hot part into code that runs in C or Rust: NumPy for numbers, a database for tables, or a small extension. Then think of more cores.']],
      links: [['Time complexity of Python types', 'https://wiki.python.org/moin/TimeComplexity'], ['Python docs: profilers', 'https://docs.python.org/3/library/profile.html'], ['Python docs: timeit', 'https://docs.python.org/3/library/timeit.html']],
    },
  },
  {
    ...classes,
    topics: ['python'],
    id: 'python/inheritance',
    title: 'Inheritance, properties and class methods',
    summary: 'Build one class on another, check values when they are set, and offer other ways to make an object.',
    idea: [
      'class Member(Customer): gets everything Customer has and can change or add. super() calls the version of the parent.',
      '@property makes a method look like a value, so you can check or calculate. @classmethod gets the class instead of an object, which is handy for a second way to make one.',
    ],
    run: { ask: 'Run it, and see which method each object uses', code: py`
class Customer:
    def __init__(self, name):
        self.name = name
    def price(self, amount):
        return amount

class Member(Customer):
    def price(self, amount):
        return super().price(amount) * 0.9

for c in [Customer("Asha"), Member("Ben")]:
    print(c.name, c.price(100))
`, why: 'Member has no __init__, so it uses the one of Customer. Its own price calls the parent and changes the result.' },
    write: [
      {
        ask: 'Make price a property of Product that refuses values below 0 with a ValueError',
        starter: ['class Product:', '    def __init__(self, price):', '        self.price = price', ''],
        answer: ['    @property', '    def price(self):', '        return self._price', '', '    @price.setter', '    def price(self, value):', '        if value < 0:', '            raise ValueError("price below 0")', '        self._price = value', ''],
        tail: ['p = Product(5)', 'print(p.price)', 'try:', '    p.price = -1', 'except ValueError as e:', '    print(e)'],
        expect: ['5', 'price below 0'],
        hint: 'Write @property def price(self): return self._price. Then @price.setter def price(self, value): check it, and set self._price.',
        why: 'Everyone still writes p.price. The check runs each time, also in __init__.',
      },
      {
        ask: 'Add a classmethod from_text, so that Item.from_text("pen;1.5") makes an Item',
        starter: ['class Item:', '    def __init__(self, name, price):', '        self.name = name', '        self.price = price', ''],
        answer: ['    @classmethod', '    def from_text(cls, text):', '        name, price = text.split(";")', '        return cls(name, float(price))', ''],
        tail: ['item = Item.from_text("pen;1.5")', 'print(item.name, item.price * 2)'],
        expect: ['pen 3.0'],
        hint: '@classmethod, then def from_text(cls, text): split it, and return cls(name, float(price)).',
        why: 'cls is the class it was called on, so it also works for classes that inherit from Item.',
      },
    ],
    turn: { ask: 'Is a Member also a Customer?', code: ['class Customer: pass', 'class Member(Customer): pass', 'm = Member()', 'print(isinstance(m, Customer), type(m) is Customer)'], right: 'True False', wrong: ['True True', 'False False'], why: 'isinstance follows the family line. type gives the exact class.' },
    qs: [
      ['An order has a customer. Should Order inherit from Customer?', 'No, it should hold one', 'Yes', 'Only if both have a name', 'Inherit when something is a kind of the other. “Has a” is an attribute.'],
      ['A subclass writes its own __init__ and self.name is missing. Why?', 'super().__init__(...) was not called', 'name is a reserved word', 'Subclasses have no attributes', 'Your __init__ replaces the parent’s, so you have to call it.'],
      ['When do you use @staticmethod?', 'When a function belongs to the class and needs neither object nor class', 'For every method', 'To make it faster', 'Often a plain function in the module is just as good.'],
    ],
    terms: [['Subclass', 'A class that builds on another one.'], ['super()', 'Gives access to the methods of the parent.'], ['Property', 'A method that is read like a value.'], ['Class method', 'A method that gets the class and not an object.'], ['Override', 'Give a method of the parent a new version.']],
    deep: {
      plain: 'Some things are special kinds of other things: a member is a customer with a discount. Inheritance lets you write only what is different. Properties and class methods are two small tools that keep a class pleasant to use.',
      like: ['A house plan with variants', [['The standard plan', 'The parent class'], ['The variant with a garage', 'The subclass'], ['“As in the standard plan, plus …”', 'super()']], 'A plan is fixed once the house stands. A change in a parent class changes all its subclasses at once.'],
      example: ['Discounts for members', [
        ['Start', 'Customer.price gives the amount back unchanged.', [['100', '100']]],
        ['Variant', 'Member overrides price and calls the parent first.', [['100', '90.0']]],
        ['Use', 'The till calls c.price(100) and does not ask which kind c is.'],
        ['Later', 'Customer.price adds tax. Members get it as well, without a change.'],
      ]],
      myths: [['Good programs have deep family trees', 'More than two or three levels are hard to follow. Holding other objects is often simpler.'], ['Python needs get_price() and set_price()', 'Start with a plain attribute. Turn it into a property when you need a check. Callers notice nothing.']],
      remember: 'Inherit for “is a”, hold for “has a”, and start with plain attributes.',
      first: ['python/classes'],
      inside: [
        ['Look up', 'obj.price is searched in the object, then in its class, then in the parents in order.'],
        ['The order', 'That order is the MRO. Class.__mro__ shows it, also with several parents.'],
        ['super()', 'It goes to the next class in the MRO, which is not always the direct parent.'],
        ['Descriptors', 'property is an object with __get__ and __set__. Python calls them when the attribute is read or set.'],
      ],
      fails: [['RecursionError in a property', 'The setter sets self.price, which calls the setter again', 'Keep the value under another name, such as self._price.']],
      traps: [['A list as a class attribute belongs to each object', 'All objects share it. Make it in __init__, or use field(default_factory=list) in a dataclass.']],
      senior: [['When do you use an abstract base class?', 'When several classes must have the same methods and you want an error if one forgets. ABC with @abstractmethod checks it when an object is made. A Protocol does it in the type checker, without inheritance.']],
      links: [['Python tutorial: inheritance', 'https://docs.python.org/3/tutorial/classes.html#inheritance'], ['Python docs: property', 'https://docs.python.org/3/library/functions.html#property'], ['Descriptor guide', 'https://docs.python.org/3/howto/descriptor.html']],
    },
  },
  {
    ...classes,
    topics: ['python'],
    id: 'python/enums-match',
    title: 'Fixed choices and match',
    summary: 'Name the few values something can have with an Enum, and take data apart with match.',
    idea: [
      'An order is new, paid or sent, and nothing else. As text, a typing mistake goes unnoticed. An Enum lists the allowed values, and a wrong one is an error at once.',
      'match compares a value with patterns, from top to bottom. A pattern can also look inside lists and dictionaries, and keep parts of them.',
    ],
    run: { ask: 'Run it, and see which pattern takes each message', code: py`
def handle(message):
    match message:
        case {"type": "order", "id": number}:
            return f"order {number}"
        case ["ping"]:
            return "pong"
        case _:
            return "unknown"

for m in [{"type": "order", "id": 7, "x": 1}, ["ping"], 42]:
    print(handle(m))
`, why: 'The dictionary pattern asks only for what it names, so the extra x did not matter. case _ takes the rest.' },
    write: [{
      ask: 'Write the Enum Status with NEW = "new" and PAID = "paid"',
      starter: ['from enum import Enum', ''],
      answer: ['class Status(Enum):', '    NEW = "new"', '    PAID = "paid"', ''],
      tail: ['print(Status("paid").name)', 'print([s.value for s in Status])'],
      expect: ['PAID', "['new', 'paid']"],
      hint: 'class Status(Enum): and below it one line for each value: NEW = "new".',
      why: 'Status("paid") turns text from a file into the member. Status("payd") would stop with a ValueError.',
    }],
    turn: { ask: 'A status is compared with a plain text. What is printed?', code: ['from enum import Enum', 'class Status(Enum):', '    PAID = "paid"', '', 'print(Status.PAID == "paid", Status.PAID.value == "paid")'], right: 'False True', wrong: ['True True', 'False False'], why: 'A member is not its text. Use StrEnum if members should also be texts.' },
    qs: [
      ['What does case Status.PAID | Status.SENT: mean?', 'Either of the two', 'Both at once', 'An error', '| joins patterns.'],
      ['case name: (a plain name) matches what?', 'Everything, and it gives the value that name', 'Only the text "name"', 'Nothing', 'A plain name catches the value. To compare with a constant, write it with a dot.'],
      ['When is if better than match?', 'When you compare one number with limits', 'For messages with different shapes', 'For commands with arguments', 'match is strong with shapes. total > 100 is a plain if.'],
    ],
    terms: [['Enum', 'A class that lists all allowed values.'], ['Member', 'One of the values of an Enum.'], ['Pattern', 'A shape that match compares a value with.'], ['Wildcard', 'The pattern _, which takes anything.']],
    deep: {
      plain: 'Many values have only a few allowed forms: a weekday, a status, a payment type. Writing them down in one place stops spelling mistakes from becoming silent errors. match then lets you say clearly what happens in each case.',
      like: ['Sorting letters into boxes', [['The labelled boxes', 'The members of an Enum'], ['Looking at the envelope', 'The pattern'], ['The box “others”', 'case _']], 'A letter falls into one box. In match the first pattern that fits wins, so the order counts.'],
      example: ['The status of an order', [
        ['As text', 'One place writes “sent”, another “Sent”. The report counts them apart.'],
        ['As an Enum', 'Status has three members.', [['Members', 'NEW, PAID, SENT']]],
        ['At the border', 'Status(text) refuses “Sent” when the file is read.'],
        ['In the code', 'match status: has one case for each, and the type checker warns when one is missing.'],
      ]],
      myths: [['match is the switch of other languages', 'It also takes data apart, and does not fall through to the next case.'], ['Constants in capitals are as good as an Enum', 'Nothing stops you from passing another text. An Enum has a type.']],
      remember: 'Few allowed values: an Enum. Different shapes: match.',
      first: ['python/classes', 'python/making-decisions'],
      inside: [
        ['Members are made once', 'Status.PAID is the same object everywhere, so “is” works for comparing.'],
        ['Top to bottom', 'match tries one pattern after the other, and stops at the first that fits and whose guard is true.'],
        ['Guards', 'case {"total": t} if t > 100: adds a condition to a shape.'],
      ],
      fails: [['json.dumps cannot write a status', 'An Enum is not a type JSON knows', 'Use StrEnum, or write status.value.']],
      traps: [['A new member is handled by itself', 'It goes into case _ without a word. Use typing.assert_never there, so the type checker tells you.']],
      senior: [['Where do you change text into an Enum?', 'At the border, when data comes in. Inside the program only members are passed around, so no function has to check texts again.']],
      links: [['Python: enum how-to', 'https://docs.python.org/3/howto/enum.html'], ['Python tutorial: match', 'https://docs.python.org/3/tutorial/controlflow.html#match-statements']],
    },
  },
  {
    ...functions,
    topics: ['python'],
    id: 'python/recursion',
    title: 'Functions that call themselves',
    summary: 'Go through folders, menus and other things that contain more of themselves.',
    idea: [
      'A recursive function solves a small part and calls itself for the rest. It needs a base case: the point where it answers without calling itself again.',
      'It fits data that is nested to any depth, such as folders in folders or parts lists. For a plain list a loop is simpler.',
    ],
    run: { ask: 'Run it, and watch the calls go down and come back', code: py`
def size(folder):
    total = 0
    for name, content in folder.items():
        if isinstance(content, dict):
            total += size(content)
        else:
            total += content
    return total

print(size({"a.txt": 10, "photos": {"b.png": 50, "old": {"c.png": 5}}}))
`, why: 'For a folder it asked itself, for a file it added the number. It did not need to know how deep the folders go.' },
    write: [{
      ask: 'Write count_parts(part): 1 for the part itself, plus all parts in part["parts"], at any depth',
      starter: [],
      answer: ['def count_parts(part):', '    return 1 + sum(count_parts(p) for p in part["parts"])', ''],
      tail: ['wheel = {"parts": [{"parts": []}, {"parts": []}]}', 'bike = {"parts": [wheel, wheel]}', 'print(count_parts(wheel), count_parts(bike))'],
      expect: ['3 7'],
      hint: 'return 1 + sum(count_parts(p) for p in part["parts"]). The sum of an empty list is 0.',
      why: 'A part without parts gives 1. That is the base case, and it comes by itself here.',
    }],
    turn: { ask: 'This function has no base case. How does it end?', code: ['def down(n):', '    return down(n - 1)', '', 'down(3)'], right: 'It stops with a RecursionError', wrong: ['It returns 0', 'It stops with a ValueError'], why: 'Python allows about 1 000 calls inside each other, then it stops the program before memory runs out.' },
    qs: [
      ['What must every recursive function have?', 'A case that ends without another call', 'A global counter', 'Two arguments', 'And each call has to come closer to that case.'],
      ['The tree may be 100 000 levels deep. What do you do?', 'Use a loop with a list as a stack', 'Raise the limit as high as you can', 'Nothing', 'Raising the limit too far can crash Python itself.'],
      ['fib(40) with two calls in each step is very slow. Why?', 'The same values are worked out again and again', 'Recursion is always slow', 'The numbers are too big', '@functools.cache keeps each result, and it is done at once.'],
    ],
    terms: [['Recursion', 'A function that calls itself.'], ['Base case', 'The case that is answered without another call.'], ['Call stack', 'The calls that are waiting for their result.'], ['Tree', 'Data in which each part can hold more parts.']],
    deep: {
      plain: 'Some things contain smaller things of the same kind: a folder holds folders, a machine has parts that have parts. A function for one level can use itself for the levels below. So a few lines handle any depth.',
      like: ['Boxes inside boxes', [['Opening one box', 'One call'], ['Finding another box in it', 'Calling yourself'], ['A box with only a letter', 'The base case']], 'Your table can hold many open boxes. Python allows about a thousand.'],
      example: ['How big is this folder?', [
        ['Call 1', 'The top folder has a file of 10 and the folder photos.', [['So far', '10']]],
        ['Call 2', 'photos has a file of 50 and the folder old.', [['So far', '50']]],
        ['Call 3', 'old has only a file of 5. It returns 5.', [['Returns', '5']]],
        ['Back up', 'photos returns 55, and the top returns 65.', [['Returns', '65']]],
      ]],
      myths: [['Recursion is only for mathematicians', 'Every file manager and every web page is a tree.'], ['A loop can never do it', 'It can, with a list of what is still to do. That is what the call stack is.']],
      remember: 'Solve one level, call yourself for the rest, and know where it ends.',
      first: ['python/your-first-functions'],
      inside: [
        ['A frame for each call', 'Each call gets its own local names, so total in one call is not total in the other.'],
        ['The stack grows', 'A call that waits for another one stays on the stack until it has the answer.'],
        ['The limit', 'sys.getrecursionlimit() is 1 000 by default. It protects the memory of the process.'],
      ],
      fails: [['It never ends on some data', 'The data has a circle: A contains B, and B contains A', 'Keep a set of what you have seen, and stop when something comes again.']],
      traps: [['A default list collects the results over the calls', 'It is shared between all calls, also tomorrow’s. Pass a new list in, or return values.']],
      senior: [['Which one would you use for a parts list in a database?', 'The database can do it: WITH RECURSIVE goes through all levels in one query. Asking once per part from Python would cost a trip for each.']],
      links: [['Python docs: recursion limit', 'https://docs.python.org/3/library/sys.html#sys.setrecursionlimit'], ['Python docs: functools.cache', 'https://docs.python.org/3/library/functools.html#functools.cache']],
    },
  },
  {
    ...functions,
    topics: ['python'],
    id: 'python/own-errors',
    title: 'Your own errors, and cleaning up with “with”',
    summary: 'Name what can go wrong in your program, and make sure that things are closed again.',
    idea: [
      'class OutOfStock(Exception): pass is a complete error of your own. Callers can catch just that one, and it can carry data. raise ... from e keeps the first cause.',
      'with makes sure that something is put back, also after an error. @contextmanager turns a function with one yield into something you can use with with.',
    ],
    run: { ask: 'Run it, and see that “closed” comes also after the error', code: py`
from contextlib import contextmanager

class OutOfStock(Exception):
    pass

@contextmanager
def till():
    print("open")
    try:
        yield
    finally:
        print("closed")

try:
    with till():
        raise OutOfStock("no pens left")
except OutOfStock as e:
    print("sorry:", e)
`, why: 'finally ran on the way out, before the except below saw the error. The till is never left open.' },
    write: [{
      ask: 'Write take(stock, n): it raises OutOfStock with the text “only 2 left” when n is above stock, else it returns stock - n',
      starter: ['class OutOfStock(Exception):', '    pass', ''],
      answer: ['def take(stock, n):', '    if n > stock:', '        raise OutOfStock(f"only {stock} left")', '    return stock - n', ''],
      tail: ['print(take(5, 2))', 'try:', '    take(2, 3)', 'except OutOfStock as e:', '    print(e)'],
      expect: ['3', 'only 2 left'],
      hint: 'if n > stock: raise OutOfStock(f"only {stock} left"). After it, return stock - n.',
      why: 'The caller decides what to do: show it, order more, or stop. The function only says what happened.',
    }],
    turn: { ask: 'The caller catches ValueError. StockError is an Exception. How does it end?', code: ['class StockError(Exception):', '    pass', '', 'try:', '    raise StockError("no pens")', 'except ValueError:', '    print("caught")'], right: 'It stops with a StockError', wrong: ['It prints caught', 'It prints nothing'], why: 'except catches the class it names and its subclasses. StockError is not a kind of ValueError.' },
    qs: [
      ['Why have one base class such as ShopError for all your errors?', 'Callers can catch everything from your code with one name', 'Python needs it', 'It is faster', 'Special ones inherit from it, and can still be caught alone.'],
      ['What does raise PriceError("no price") from e do?', 'It keeps the first error visible as the cause', 'It hides the first error', 'It raises both', 'The traceback shows both, with “The above exception was the direct cause”.'],
      ['Where should you catch an error?', 'Where you can do something about it', 'As early as possible, always', 'Nowhere', 'If you can only print it, let it go up to someone who knows more.'],
    ],
    terms: [['Exception class', 'A kind of error, which can be your own.'], ['Context manager', 'Something that opens and closes with “with”.'], ['finally', 'Runs in any case, with or without an error.'], ['Cause', 'The error that led to another one.']],
    deep: {
      plain: 'Things go wrong in ways that belong to your business: no stock, card refused, month closed. Give each a name, and the code that calls you can react to it. And whatever happens, files, connections and locks have to be let go.',
      like: ['Borrowing a key', [['Signing the key out', 'Entering the with block'], ['Bringing it back, also when the visit went badly', 'Leaving the with block'], ['“Door stuck” in the book', 'An error with a name']], 'A person may forget the key. with does not.'],
      example: ['A payment that fails', [
        ['The bank says no', 'The library raises HTTPError 402.'],
        ['Your name for it', 'raise PaymentRefused(order_id) from e.', [['PaymentRefused', 'order 7']]],
        ['Clean up', 'The with block rolls back the database on the way out.'],
        ['The page', 'The web layer catches PaymentRefused and shows “Please try another card”.'],
      ]],
      myths: [['Errors should be avoided by returning False', 'False can be ignored without anyone noticing. An error cannot.'], ['except Exception is careful programming', 'It also hides your typing mistakes. Catch what you expect.']],
      remember: 'Name your errors, keep the cause, and let “with” clean up.',
      first: ['python/handling-errors', 'python/classes'],
      inside: [
        ['raise', 'Python makes the object, notes the current line in its traceback, and leaves the function.'],
        ['On the way up', 'Each caller is checked for a fitting except. finally and with blocks run as they are passed.'],
        ['__enter__ and __exit__', 'with calls __enter__ at the start and __exit__ at the end. __exit__ is told about the error.'],
        ['The generator form', '@contextmanager runs your function to the yield, then the block, then the rest of your function.'],
      ],
      fails: [['The close step is skipped after an error', 'There is no try and finally around the yield', 'Always write yield inside try: with the clean-up in finally:.']],
      traps: [['return inside finally is harmless', 'It swallows the error. The compiler warns about it.']],
      senior: [['What should an error of a library carry?', 'A clear text for people, and fields for programs, such as order_id and retryable. Then nobody has to read the text with a pattern.']],
      links: [['Python tutorial: errors and exceptions', 'https://docs.python.org/3/tutorial/errors.html'], ['Python docs: contextlib', 'https://docs.python.org/3/library/contextlib.html']],
    },
  },
]
