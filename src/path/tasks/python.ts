import { courses } from '../../data/courses'
import { idioms } from '../../data/idioms'
import { lessonFor } from '../../data/lessons'
import type { LessonSection } from '../../data/lessons'
import { PYTHON_TERMS } from '../../lesson/pythonTerms'
import { matchTask, question3, quizTask, seed } from './kit'
import { AROUND, IDIOMS, SURPRISES, WHOLE, WORK } from './pythonWork'
import type { PathLesson, Task } from './types'

/** A comment such as "# prints 5" would give the answer away. */
const quiet = (code: string[]) => code.map((l) => (/^\s*#/.test(l) ? l : l.replace(/\s{2,}#.*$/, '')))

/** Short, plain output is typed by the reader. Anything longer would test their typing. */
const typeable = (out: string[]) => out.length <= 3 && out.join('').length <= 44 && !out.some((l) => l.startsWith('Traceback') || l === '')

/** The line that says most: long, and not an import, a comment or a bracket. */
function telling(code: string[]): number {
  let best = -1
  code.forEach((l, i) => {
    const t = l.trim()
    if (t.length < 8 || /^(#|import |from |print\(|class |else|try|return$|""")/.test(t)) return
    if (best < 0 || t.length > code[best].trim().length) best = i
  })
  return best
}

/** One part of a lesson as a program that runs. `from` is where the part itself starts. */
export function program(slug: string, s: LessonSection, i: number): { code: string[]; from: number; input?: string } {
  const whole = WHOLE[slug]?.[i + 1]
  if (whole) return { ...whole, from: 0 }
  const around = AROUND[slug]?.[i + 1] ?? {}
  return { code: [...(around.before ?? []), ...quiet(s.code), ...(around.after ?? [])], from: around.before?.length ?? 0, input: around.input }
}

/** Each part of the lesson on the bench: say what it prints and run it, or put its main line back and run it. */
function sectionTask(slug: string, s: LessonSection, i: number, all: LessonSection[]): Task {
  const { code, from, input } = program(slug, s, i)
  const id = `part${i + 1}`
  const teach = { text: [s.text] }
  if (s.output && typeable(s.output)) {
    return {
      kind: 'type', id, phase: 'observe', name: s.title, ask: 'What will it print?', target: 'predict', teach, code, input, expect: s.output, why: `Exactly what Python prints. ${s.title} works as you expected.`,
      hints: ['Go through it from the top, one line at a time, and keep the values in your head.', `It prints ${s.output.length === 1 ? 'one line' : `${s.output.length} lines`}. The first one starts with “${s.output[0].slice(0, Math.max(1, Math.floor(s.output[0].length / 3)))}”.`],
    }
  }
  // A single line that stops with an error has nothing around it to fill in, so the reader says which error it is.
  const stops = s.code.length === 1 && /^(\w+Error)/.exec(s.output?.at(-1) ?? '')?.[1]
  if (stops) {
    const options = question3(id + slug, `It stops with a ${stops}`, ['It goes on without a value', 'It stops with a NameError'])
    return { kind: 'outcome', id, phase: 'observe', name: s.title, ask: 'How does it end?', target: 'code', teach, code, options, answer: options.indexOf(`It stops with a ${stops}`), why: 'The last line in the terminal says so: first the kind of error, then what went wrong.', hints: ['int() can read "7". Can it read a word?'] }
  }
  const own = quiet(WHOLE[slug]?.[i + 1]?.code ?? s.code)
  const at = telling(own)
  const others = [...new Set(all.filter((x) => x !== s).flatMap((x) => { const n = telling(quiet(x.code)); return n < 0 ? [] : [quiet(x.code)[n].trim()] }))]
  const turn = others.length ? seed(s.title) % others.length : 0
  const right = at < 0 ? '' : own[at].trim()
  const wrong = [...others.slice(turn), ...others.slice(0, turn)].filter((x) => x !== right).slice(0, 2)
  if (at < 0 || wrong.length < 2) return { kind: 'watch', id, phase: 'observe', name: s.title, ask: 'Run it and watch each line', target: 'run', teach, code, input, why: `${s.title}: you have seen what every line does.` }
  const options = question3(id + slug, right, wrong)
  return {
    kind: 'gap', id, phase: 'build', name: s.title, ask: 'One line is missing. Put it in, then run it', target: 'gap', teach, code, gap: from + at, options, input,
    why: `It runs as it should. ${s.title}: done.`,
    hints: ['Read the lines around the gap. Which names do they use, and which of those does nothing set yet?', `The line starts with “${right.slice(0, Math.max(3, Math.ceil(right.length / 4)))}”.`],
  }
}

/** Something to change in a program, and the name to watch while it changes. scripts/check-tasks.py makes each change and checks that the name follows. */
const CHANGES: Record<string, { code: string[]; line: number; sets: string; to: string; watch: string; ask: string; why: string }> = {
  'hello-python': { code: ['name = "Asha"', 'cups = 3', 'line = f"{name} drank {cups} cups"', 'print(line)'], line: 1, sets: 'cups', to: '5', watch: 'line', ask: 'Change cups to 5', why: 'The f-string reads cups when its line runs, so the new value goes straight into the text.' },
  'variables-and-types': { code: ['price = 120', 'quantity = 2', 'total = price * quantity', 'print(total)'], line: 1, sets: 'quantity', to: '"2"', watch: 'total', ask: 'Change quantity to "2", in quotes', why: 'With quotes it is text, and text times a number repeats the text: no error, only a wrong total. That is why types matter.' },
  'making-decisions': { code: ['total = 80', 'if total >= 100:', '    shipping = 0', 'else:', '    shipping = 15', 'print(total + shipping)'], line: 0, sets: 'total', to: '100', watch: 'shipping', ask: 'Change total to 100', why: '>= includes 100 itself, so the other branch runs. Values on the edge are the ones to test.' },
  loops: { code: ['total = 0', 'for n in range(4):', '    total += n', 'print(total)'], line: 1, sets: 'range', to: 'for n in range(6):', watch: 'total', ask: 'Change range(4) to range(6)', why: 'The body runs once for each number: 0 to 5 now. The timeline has grown with it.' },
  lists: { code: ['cart = ["tea", "milk"]', 'copy = cart', 'cart.append("eggs")', 'print(len(copy))'], line: 1, sets: 'copy', to: 'cart.copy()', watch: 'copy', ask: 'Change copy = cart to copy = cart.copy()', why: 'Now there are two lists, and adding to one leaves the other alone. Before, both names stood for the same list.' },
  dictionaries: { code: ['prices = {"tea": 20, "milk": 30}', 'order = "tea"', 'cost = prices.get(order, 0)', 'print(cost)'], line: 1, sets: 'order', to: '"eggs"', watch: 'cost', ask: 'Change order to "eggs"', why: 'The key is not there, so get() gives the 0 you chose. Square brackets would have stopped the program.' },
  'sets-and-tuples': { code: ['visits = ["asha", "ben", "asha"]', 'people = set(visits)', 'count = len(people)', 'print(count)'], line: 0, sets: 'visits', to: '["asha", "ben", "asha", "chen"]', watch: 'count', ask: 'Add "chen" at the end of visits', why: 'A set keeps each value once, so only someone new makes the count go up.' },
  comprehensions: { code: ['prices = [40, 120, 90, 300]', 'limit = 100', 'big = [p for p in prices if p > limit]', 'print(big)'], line: 1, sets: 'limit', to: '50', watch: 'big', ask: 'Change limit to 50', why: 'The if at the end decides for each item whether it gets into the new list.' },
  'your-first-functions': { code: ['def total(price, quantity):', '    return price * quantity', '', 'bill = total(120, 2)', 'print(bill)'], line: 3, sets: 'bill', to: 'total(120, 3)', watch: 'bill', ask: 'Call total with 3 instead of 2', why: 'The function stayed the same. Only what goes in is different, and so is what comes back.' },
  'arguments-in-depth': { code: ['def price(net, tax=0.18):', '    return round(net * (1 + tax), 2)', '', 'bill = price(100)', 'print(bill)'], line: 3, sets: 'bill', to: 'price(100, tax=0.05)', watch: 'bill', ask: 'Change the call to price(100, tax=0.05)', why: 'A default is only used when the caller says nothing. Naming the argument also shows what 0.05 means.' },
  decorators: { code: ['def loud(func):', '    def wrapper():', '        return func().upper()', '    return wrapper', '', '@loud', 'def hello():', '    return "hello"', '', 'said = hello()', 'print(said)'], line: 5, sets: '@loud', to: '# no decorator', watch: 'said', ask: 'Turn the line @loud into a comment', why: 'Without the @ line, hello is the plain function again. The decorator was only ever a wrapper around it.' },
  'reading-files': { code: ['with open("notes.txt") as f:', '    lines = f.readlines()', '', 'count = len(lines)', 'print(count)'], line: 1, sets: 'lines', to: '[line for line in f if "t" in line]', watch: 'count', ask: 'Keep only the lines with a t: [line for line in f if "t" in line]', why: 'A file gives its lines one by one, so you can filter them as they come in, without holding the whole file.' },
  'handling-errors': { code: ['text = "12"', 'try:', '    amount = int(text)', 'except ValueError:', '    amount = 0', 'print(amount)'], line: 0, sets: 'text', to: '"twelve"', watch: 'amount', ask: 'Change text to "twelve"', why: 'int() stops with a ValueError, Python jumps to the matching except, and the program goes on.' },
  classes: { code: ['class Cart:', '    def __init__(self):', '        self.items = []', '', '    def add(self, item):', '        self.items.append(item)', '', 'mine = Cart()', 'yours = Cart()', 'mine.add("tea")', 'count = len(yours.items)', 'print(count)'], line: 9, sets: 'mine.add', to: 'yours.add("tea")', watch: 'count', ask: 'Add the tea to yours instead of mine', why: 'Each object has its own items. self is the one before the dot, so the list that grows depends on who you call.' },
  'number-guessing-game': { code: ['secret = 7', 'tries = 0', 'for guess in [3, 9, 7]:', '    tries += 1', '    if guess == secret:', '        break', 'print(tries)'], line: 0, sets: 'secret', to: '9', watch: 'tries', ask: 'Change secret to 9', why: 'break leaves the loop at once, so the guesses after it are never made.' },
  'expense-tracker': { code: ['rows = [("food", 120.0), ("travel", 450.0), ("food", 80.0)]', 'totals = {}', 'for category, amount in rows:', '    totals[category] = totals.get(category, 0) + amount', 'food = totals["food"]', 'print(food)'], line: 0, sets: 'rows', to: '[("food", 120.0), ("food", 450.0), ("food", 80.0)]', watch: 'food', ask: 'Make the travel row a "food" row', why: 'The loop groups by the key, so moving one row to another key moves its amount as well.' },
}
export const changed = (c: { code: string[]; line: number; sets: string; to: string }) => {
  const old = c.code[c.line]
  const at = old.indexOf(' = ')
  return c.code.map((l, i) => (i !== c.line ? l : /^(for|@|yours|mine)/.test(old) && !/^mine = |^yours = /.test(old) ? c.to : `${old.slice(0, at)} = ${c.to}`))
}
export { CHANGES }

export const all = (): PathLesson[] =>
  courses.map((c, n) => {
    const l = lessonFor(c.slug)!
    const change = CHANGES[c.slug]
    const surprises = (SURPRISES[c.slug] ?? []).map((s, i): Task => {
      const options = [...s.wrong]
      const at = seed(c.slug + i) % 3
      options.splice(at, 0, s.right)
      return { kind: 'outcome', id: `surprise${i + 1}`, phase: 'experiment', name: i ? 'Another surprise' : 'A surprise', ask: 'This one catches people out. How does it end?', target: 'code', code: s.code, options, answer: at, why: s.why, hints: ['Do not trust the names. Say aloud what each line does, and what it gives back.'] }
    })
    // One review question on style is enough to make the point; the others are on the page about idioms.
    const better = (IDIOMS[c.slug] ?? []).slice(0, 1).map((id): Task => {
      const x = idioms.find((d) => d.id === id)!
      const first = seed(id) % 2
      const pair = [x.after.join('\n'), x.before.join('\n')]
      return { kind: 'pick', id: `idiom-${id}`, phase: 'verify', name: 'Code review', ask: 'Both versions work. Which one would pass a code review?', options: first ? pair.reverse() : pair, answer: first ? 1 : 0, why: x.why, code: true }
    })
    const work = l.exercises.map((e, i): Task => {
      const w = WORK[c.slug][i]
      return { kind: 'write', id: `write${i + 1}`, phase: 'build', name: i ? 'Write another one' : 'Write it yourself', weight: 3, ask: (w.ask ?? e.task).replace(/\.$/, ''), target: 'code', starter: w.starter ?? e.starter ?? [], tail: w.tail, input: w.input, expect: w.expect, hint: e.hint, why: 'Your program prints exactly that.' }
    })
    const quiz = l.quiz.map((q, i) => ({ ...quizTask(`quiz${i + 1}`, q), phase: 'verify', name: 'Check yourself' }) as Task)
    return {
      id: `python/${c.slug}`,
      title: c.title,
      summary: c.summary,
      module: MODULE_OF[c.slug],
      needs: [['python']],
      page: `/learn/${c.slug}`,
      bench: 'python',
      tasks: [
        {
          kind: 'watch', id: 'idea', phase: 'understand', name: n ? 'Watch the idea run' : 'Meet the workspace', ask: 'Run it and watch each line', target: 'run', code: change.code,
          teach: { text: [l.model.idea], picture: { type: 'boxes', boxes: l.model.boxes, chain: true } },
          why: 'Python went through it one line at a time. The names it made, and what it printed, stay on the right.',
          hints: ['Press Run. The first time, your browser downloads Python (up to 14 MB). After that it is quick.'],
        },
        ...l.sections.map((s, i, all) => sectionTask(c.slug, s, i, all)),
        ...work,
        { kind: 'change', id: 'change', phase: 'experiment', target: 'line', ...change, name: 'Change one value', hints: [`It is on line ${change.line + 1}. Click into the code and type.`, `The line becomes: \`${changed(change)[change.line].trim()}\``] },
        ...surprises,
        ...quiz.slice(0, 2),
        ...better,
        ...matchTask('terms', 'Match each word with its meaning', PYTHON_TERMS[c.slug] ?? [], { phase: 'verify', name: 'The words' }),
      ],
    }
  })

const MODULE_OF: Record<string, string> = {
  'hello-python': 'py-first-program',
  'variables-and-types': 'py-first-program',
  'making-decisions': 'py-decisions-loops',
  loops: 'py-decisions-loops',
  lists: 'py-data',
  dictionaries: 'py-data',
  'sets-and-tuples': 'py-data',
  comprehensions: 'py-data',
  'your-first-functions': 'py-functions-errors',
  'arguments-in-depth': 'py-functions-errors',
  'reading-files': 'py-functions-errors',
  'handling-errors': 'py-functions-errors',
  classes: 'py-classes-project',
  decorators: 'py-classes-project',
  'number-guessing-game': 'py-classes-project',
  'expense-tracker': 'py-classes-project',
}
