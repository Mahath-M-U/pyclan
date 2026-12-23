import { useEffect, useId, useRef, useState } from 'react'
import { ArrowRight, ChevronRight } from 'lucide-react'
import { useGuide } from '../guide/guide'
import type { Expr, How, Moment, Name, Traced } from './tracer'
import { Algorithm, Flowchart } from './AlgorithmView'
import './hood.css'

/**
 * What Python does for one line, for a beginner. Everything is read from the
 * run: the line's syntax tree, the names before and after it, and where the run
 * went next. What cannot be known from those is left unsaid.
 */

type Frames = Moment['frames']

/** Marks a piece of code inside a sentence. Control characters, so no value of a program can look like one. */
const code = (text: string) => `\u0001${text}\u0002`
const short = (text: string, size = 32) => (text.length > size ? `${text.slice(0, size - 1)}…` : text)
const words = (parts: string[]) => (parts.length < 2 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`)

const NUMBER = ['int', 'float']
const SEQUENCE = ['str', 'list', 'tuple']
const COMPARE: Record<string, string> = { '==': 'equals', '!=': 'differs from', '<': 'is less than', '>': 'is greater than', '<=': 'is at most', '>=': 'is at least', in: 'is in', 'not in': 'is not in', is: 'is the very same object as', 'is not': 'is a different object from' }
const KIND: Record<string, string> = { int: 'the int', float: 'the float', str: 'the text', bool: 'the value', NoneType: 'the value' }

/** What an expression is called in the next sentence, and its type when that is certain. */
interface Ref {
  as: string
  type?: string
}

function arithmetic(op: string, a: Ref, b: Ref, src: string): { say: string; type?: string } {
  const numbers = NUMBER.includes(a.type ?? '') && NUMBER.includes(b.type ?? '')
  const type = !numbers ? undefined : op === '/' || a.type === 'float' || b.type === 'float' ? 'float' : 'int'
  const both = (t: string) => a.type === t && b.type === t
  if (numbers) {
    const say: Record<string, string> = {
      '+': `Adds ${a.as} and ${b.as}.`,
      '-': `Takes ${b.as} away from ${a.as}.`,
      '*': `Multiplies ${a.as} by ${b.as}.`,
      '/': `Divides ${a.as} by ${b.as}.`,
      '//': `Divides ${a.as} by ${b.as} and rounds down.`,
      '%': `Takes the remainder of ${a.as} divided by ${b.as}.`,
      '**': `Raises ${a.as} to the power ${b.as}.`,
    }
    if (say[op]) return { say: say[op], type }
  }
  if (op === '+' && both('str')) return { say: `Joins the texts ${a.as} and ${b.as}.`, type: 'str' }
  if (op === '+' && both('list')) return { say: `Joins ${a.as} and ${b.as} into a new list.`, type: 'list' }
  if (op === '*' && SEQUENCE.includes(a.type ?? '') && b.type === 'int') return { say: `Repeats ${a.as} ${b.as} times.`, type: a.type }
  return { say: `Works out ${code(src)}.` }
}

/** The steps of one moment of the run. */
function explain(t: Traced, at: number, now: Frames, output: string): string[] {
  const m = t.moments[at]
  const how: How | undefined = t.how[m.line]
  const next: Moment | undefined = t.moments[at + 1]
  const depth = m.frames.length
  const here = m.frames.at(-1)
  const steps: string[] = []

  const named = (frames: Frames, id: string): Name | undefined => frames[depth - 1]?.names.find((n) => n.name === id) ?? (frames[0]?.name === '' ? frames[0].names.find((n) => n.name === id) : undefined)
  const before = (id: string) => named(m.frames, id)
  const later = (id: string) => named(now, id)
  const func = (name: string) => code(`${name}()`)
  const isGenerator = (name: string) => Object.values(t.how).some((h) => h.s === 'def' && h.name === name && h.gen)
  /** The next line runs in this same frame, inside the block of this one. */
  const inBlock = () => !!how && !!next && next.frames.length === depth && next.line > m.line && next.line <= how.end

  // Errors: what could not be done, and where the run goes from there.
  if (m.error) {
    if (!here) return [`Python reads the whole program before it runs any of it.`, `It could not make sense of line ${m.line} (${code(m.error)}), so nothing ran.`]
    const last = t.moments[at - 1]
    if (last?.error && last.frames.length > depth) steps.push(`The ${code(m.error)} comes up to line ${m.line}, which stops here too.`)
    else steps.push(`Python raises ${code(m.error)}${m.msg ? `: ${short(m.msg, 90)}` : ''}.`)
    if (!next) {
      if (!t.cut) steps.push(t.error === m.error ? `No ${code('except')} catches it, so the program stops. The terminal shows the traceback.` : `Python looks for an ${code('except')} that catches it.`)
    } else if (next.error && next.frames.length < depth) steps.push(`No ${code('except')} here catches it, so ${func(here.name)} is left and the error goes to the caller.`)
    else if (t.how[next.line]?.s === 'except') steps.push(`Goes to the ${code('except')} on line ${next.line} to see whether it matches.`)
    else steps.push(`Python looks for an ${code('except')}. The run goes on at line ${next.line}.`)
    return steps
  }

  // A function hands back its value.
  if (m.returns !== undefined) {
    const value = code(short(m.returns))
    if (m.gen) return how?.value?.t === 'yield' ? [`Hands ${value} out to whoever asked for it.`, `Pauses here. The names of ${func(here!.name)} are kept for next time.`] : [`${func(here!.name)} has finished, so it has no more items to give.`]
    steps.push(`Closes the frame of ${func(here!.name)}.`, `Hands ${value} back to the caller.`)
    const caller = t.moments.slice(0, at).findLast((x) => x.frames.length === depth - 1)
    if (caller) steps.push(`Line ${caller.line} goes on with that value.`)
    return steps
  }

  if (!how) {
    const around = Object.entries(t.how).some(([line, h]) => Number(line) < m.line && h.end >= m.line && ['assign', 'expr', 'return'].includes(h.s))
    return [around ? 'This line is part of a statement that runs over several lines.' : 'This line only holds the program together.']
  }
  if (how.many) return ['This line holds more than one statement, so it is not broken down here.']
  // A statement over several lines that Python is still in the middle of.
  if (how.end > m.line && ['assign', 'expr', 'return'].includes(how.s) && inBlock()) return ['Starts a statement that runs over several lines.', 'Python works through all of it before anything is stored.']
  const failed = next?.error && next.line === m.line && next.frames.length === depth
  // A raise or an assert makes its own error. Any other one here means the line never got that far.
  const meant = (how.s === 'raise' && (how.value?.t !== 'call' || how.value.fn === next?.error)) || (how.s === 'assert' && next?.error === 'AssertionError')
  // A comprehension makes Python report its line once for every item.
  if (next && next.line === m.line && next.frames.length === depth && !next.error && next.returns === undefined && ['assign', 'expr', 'return'].includes(how.s) && JSON.stringify(how.value ?? '').includes('"t":"comp"'))
    return [`Goes through the items one at a time to build the new collection.`, 'Python is still working on this line.']
  if (failed && !meant) return [`Starts line ${m.line}.`, `It cannot finish it: Python raises ${code(next!.error!)}.`, 'The next step shows what happens then.']

  const opened = next && next.frames.length > depth ? next.frames.at(-1) : undefined
  /** The line is waiting for a function of the program, so the rest of it has not happened. */
  let waiting = false
  const changedNames = new Set<string>()
  let looked: { id: string; value?: string }[] = []
  const flush = () => {
    if (looked.length === 1) steps.push(`Looks up the name ${code(looked[0].id)}${looked[0].value === undefined ? '.' : ` and finds ${code(looked[0].value)}.`}`)
    else if (looked.length) steps.push(`Looks up ${words(looked.map((x) => `${code(x.id)}${x.value === undefined ? '' : ` (${code(x.value)})`}`))}.`)
    looked = []
  }
  const say = (text: string) => {
    if (waiting) return
    flush()
    steps.push(text)
  }
  /** Something of the program ran that is not written as a call here, such as a method that print() asks for. */
  const elsewhere = () => {
    if (!opened || waiting) return
    say(`While working on this line, Python runs ${func(opened.name)} in a new frame${given(opened)}.`)
    waiting = true
  }
  const given = (frame: Frames[number]) => {
    const list = frame.names.filter((n) => n.name !== 'self').slice(0, 3)
    return list.length ? `, where ${words(list.map((n) => `${code(n.name)} is ${code(short(n.value, 24))}`))}` : ''
  }

  function call(e: Extract<Expr, { t: 'call' }>): Ref {
    const out: Ref = { as: code(short(e.src)) }
    const owner = e.on?.t === 'name' ? e.on.id : undefined
    // An owner that is no name of the program is a module, such as random.
    if (e.on && !(owner && !before(owner))) walk(e.on)
    const args = e.args.map(walk)
    if (waiting) return out
    const own = !e.on && before(e.fn)
    const isClass = own && own.type === 'type'
    if (opened && (opened.name === e.fn || (isClass && opened.name === '__init__'))) {
      if (isGenerator(e.fn)) say(`${func(e.fn)} runs in its own frame until it gives the next item.`)
      else if (isClass) say(`Makes a new ${code(e.fn)} object and runs its ${code('__init__')} in a new frame${given(opened)}.`)
      else say(`Calls ${func(e.fn)}. It gets a new frame, its own set of names${given(opened)}.`)
      waiting = true
      return out
    }
    const list = words(args.map((a) => a.as)) + (e.more ? ' and more' : '')
    const with_ = list ? ` with ${list}` : ''
    if (e.on) {
      say(owner && !before(owner) ? `Calls ${code(`${owner}.${e.fn}()`)}${with_}.` : `Calls the method ${func(e.fn)} of ${code(short(e.on.t === 'name' ? e.on.id : 'src' in e.on ? e.on.src : e.src))}${with_}.`)
      if (owner) changedNames.add(owner)
      return out
    }
    if (isClass) {
      say(`Makes a new ${code(e.fn)} object${with_}.`)
      return out
    }
    if (own) {
      say(isGenerator(e.fn) ? `${func(e.fn)} makes a generator. Its body runs only when an item is asked for.` : `Calls ${func(e.fn)}${with_}.`)
      return out
    }
    const one = args.length === 1 && !e.more ? args[0].as : undefined
    const builtin: Record<string, [string, string]> = {
      len: [`Calls ${func('len')} to count the items in ${one}.`, 'int'],
      int: [`Calls ${func('int')} to make a whole number from ${one}.`, 'int'],
      float: [`Calls ${func('float')} to make a decimal number from ${one}.`, 'float'],
      str: [`Calls ${func('str')} to make text from ${one}.`, 'str'],
      list: [`Calls ${func('list')} to make a new list from ${one}.`, 'list'],
      sum: [`Calls ${func('sum')} to add up ${one}.`, ''],
      sorted: [`Calls ${func('sorted')} to make a new, sorted list from ${one}.`, 'list'],
      type: [`Calls ${func('type')} to ask what kind of value ${one} is.`, ''],
      open: [`Calls ${func('open')} on ${args[0]?.as}, which gives a file object.`, ''],
    }
    // A function of the program that runs for an argument comes before print does.
    if (e.fn === 'print' && opened && e.args.some((a) => a.t !== 'name' && a.t !== 'const')) return out
    if (e.fn === 'print') say(args.length ? `Calls ${func('print')} with ${args.length > 1 || e.more ? 'them' : 'it'}.` : `Calls ${func('print')}.`)
    else if (e.fn === 'input') say(`Calls ${func('input')}. It shows the prompt, reads the line typed and gives it back as text (a ${code('str')}).`)
    else if (e.fn === 'range') say(`Calls ${func('range')}${with_}: numbers that are handed out one at a time.`)
    else if (builtin[e.fn] && (one || (e.fn === 'open' && args.length))) {
      say(builtin[e.fn][0])
      out.type = builtin[e.fn][1] || undefined
    } else say(`Calls ${func(e.fn)}${with_}.`)
    return out
  }

  function walk(e: Expr): Ref {
    if (waiting) return { as: '' }
    switch (e.t) {
      case 'name': {
        const found = changedNames.has(e.id) ? undefined : before(e.id)
        const value = found && !found.value.startsWith('<') ? short(found.value) : undefined
        if (!looked.some((x) => x.id === e.id)) looked.push({ id: e.id, value })
        return { as: code(value ?? e.id), type: found?.type }
      }
      case 'const':
        return { as: code(short(e.src)), type: e.k }
      case 'bin': {
        const a = walk(e.a)
        const b = walk(e.b)
        const done = arithmetic(e.op, a, b, e.src)
        // Numbers written in the program are worked out once, when Python reads it.
        if (e.a.t === 'const' && e.b.t === 'const' && NUMBER.includes(e.a.k) && NUMBER.includes(e.b.k)) say(`Takes ${code(e.src)}, which Python worked out already when it read the program.`)
        else say(done.say)
        return { as: code(short(e.src)), type: done.type }
      }
      case 'un': {
        const a = walk(e.a)
        say(e.op === 'not' ? `Turns ${a.as} round with ${code('not')}.` : e.op === '-' ? `Takes the negative of ${a.as}.` : `Works out ${code(e.src)}.`)
        return { as: code(short(e.src)), type: e.op === 'not' ? 'bool' : undefined }
      }
      case 'cmp': {
        const a = walk(e.a)
        const b = walk(e.b)
        say(`Checks whether ${a.as} ${COMPARE[e.op]} ${b.as}.`)
        return { as: code(short(e.src)), type: 'bool' }
      }
      case 'bool':
        walk(e.a)
        say(`${code(e.op)} looks at the right side only if the left side has not settled it.`)
        return { as: code(short(e.src)) }
      case 'call':
        return call(e)
      case 'fstr': {
        const parts = e.parts.filter((p) => p.t !== 'const')
        parts.forEach(walk)
        if (e.parts.length) say('Puts the values into the f-string and makes one text.')
        return { as: code(short(e.src)), type: 'str' }
      }
      case 'list':
      case 'set':
      case 'dict':
        e.items.forEach(walk)
        say(e.n ? `Makes a new ${e.t} of ${e.n} ${e.t === 'dict' ? (e.n === 1 ? 'pair' : 'pairs') : e.n === 1 ? 'item' : 'items'}.` : `Makes a new, empty ${e.t === 'set' ? 'set' : e.t}.`)
        return { as: code(short(e.src)), type: e.t }
      case 'tuple':
        e.items.forEach(walk)
        if (!e.fixed) say('Puts the values together in a tuple.')
        return { as: code(short(e.src)), type: 'tuple' }
      case 'attr': {
        const module = e.obj.t === 'name' && !before(e.obj.id)
        if (!module) walk(e.obj)
        say(module ? `Reads ${code(short(e.src))}.` : `Reads ${code(`.${e.name}`)} from it.`)
        return { as: code(short(e.src)) }
      }
      case 'sub': {
        const obj = walk(e.obj)
        const key = e.key && walk(e.key)
        const of = code(short('src' in e.obj ? e.obj.src : e.obj.t === 'name' ? e.obj.id : e.src))
        if (!key) say(`Takes the slice ${code(short(e.src))}.`)
        else if (obj.type === 'dict') say(`Looks up the key ${key.as} in ${of}.`)
        else if (SEQUENCE.includes(obj.type ?? '') && key.type === 'int') say(`Takes the item at position ${key.as} of ${of}.`)
        else say(`Reads ${code(short(e.src))}.`)
        return { as: code(short(e.src)), type: obj.type === 'str' ? 'str' : undefined }
      }
      case 'comp':
        say(e.k === 'gen' ? `Makes a generator over ${code(e.over)}: it works out an item only when asked for one.` : `Goes through ${code(e.over)} one item at a time and builds a new ${e.k}${e.filtered ? ', keeping only the items that pass the test' : ''}.`)
        return { as: code(short(e.src)), type: e.k === 'gen' ? 'generator' : e.k }
      case 'lambda':
        say('Makes a small function (lambda). Making it does not run it.')
        return { as: code(short(e.src)), type: 'function' }
      default:
        // Part of it may run a function of the program first, so nothing is promised then.
        if (!opened) say(`Works out ${code(short(e.src))}.`)
        return { as: code(short(e.src)) }
    }
  }

  /** Other names for the same list or object, which see a change to it too. */
  const twins = (id: string) => {
    const mine = later(id)
    if (!mine?.same) return
    const others = [...new Set(now.flatMap((f) => f.names).filter((n) => n.same === mine.same && n.name !== id).map((n) => n.name))]
    if (others.length) steps.push(`${words(others.map(code))} ${others.length > 1 ? 'stand' : 'stands'} for the same ${mine.type}, so the change shows there too.`)
  }
  /** A name made inside a function belongs to that call only. */
  const local = (id: string) => (how.where === 'function' && now[depth - 1]?.names.some((n) => n.name === id) ? 'local ' : '')

  function assign() {
    const targets = how!.targets!
    const first = targets[0]
    if (how!.op) {
      // total += 5 reads, works out, and then either changes the object or moves the name.
      const old: Ref = first.t === 'name' ? walk({ t: 'name', id: first.id }) : { as: code(first.t === 'item' ? `${first.obj}[${first.key}]` : first.t === 'attr' ? `${first.obj}.${first.name}` : '') }
      if (first.t !== 'name') say(`Reads ${old.as}.`)
      const value = walk(how!.value!)
      elsewhere()
      if (waiting) return
      const inPlace = (old.type === 'list' && (how!.op === '+' || how!.op === '*')) || (old.type === 'set' && '|&-^'.includes(how!.op)) || (old.type === 'dict' && how!.op === '|')
      if (first.t === 'name' && inPlace) {
        say(`Changes the ${old.type} itself with ${value.as}. ${code(first.id)} still points to it, now ${code(short(later(first.id)?.value ?? '…'))}.`)
        return twins(first.id)
      }
      say(arithmetic(how!.op, old, value, `${first.t === 'name' ? first.id : old.as.slice(1, -1)} ${how!.op} ${'src' in how!.value! ? how!.value.src : 'id' in how!.value! ? how!.value.id : ''}`).say)
      if (first.t === 'name') say(`Makes the name ${code(first.id)} point to the result, ${code(short(later(first.id)?.value ?? '…'))}.`)
      else say(`Puts the result back into ${old.as}.`)
      return
    }
    const source = how!.value!
    // With several names at once CPython may only swap the values over, so no tuple is promised.
    const unpacked = source.t === 'tuple' && first.t === 'unpack'
    if (unpacked) source.items.forEach(walk)
    const value: Ref = unpacked ? { as: '' } : walk(source)
    elsewhere()
    const names = targets.flatMap((x) => (x.t === 'name' ? [x.id] : []))
    if (waiting) {
      flush()
      steps.push(names.length ? `Only when that hands back does ${words(names.map(code))} get the result.` : 'The rest of this line waits until that hands back.')
      return
    }
    if (names.length === targets.length) {
      const list = words(names.map(code))
      const stored = later(names[0])
      if (source.t === 'name' && names.length === 1) say(`Makes ${list} point to the same object as ${code(source.id)}. Nothing is copied.`)
      else if (source.t === 'const') say(`Makes the ${local(names[0])}name ${list} point to ${KIND[source.k] ?? 'the value'} ${code(short(source.src))}.`)
      else if (['list', 'dict', 'set'].includes(source.t) || (source.t === 'comp' && source.k !== 'gen')) say(`Makes the ${local(names[0])}name ${list} point to that ${value.type}.`)
      else say(`Makes the ${local(names[0])}name ${list} point to the result${stored && !stored.value.startsWith('<') ? `, ${code(short(stored.value))}` : ''}.`)
      return
    }
    for (const x of targets) {
      if (x.t === 'name') say(`Makes the ${local(x.id)}name ${code(x.id)} point to it.`)
      else if (x.t === 'unpack') say(`Unpacks the values: ${words(x.ids.map((id) => `${code(id)} gets ${later(id) ? code(short(later(id)!.value, 20)) : 'one'}`))}.`)
      else if (x.t === 'attr') say(`Stores it on ${code(x.obj)} as ${code(`.${x.name}`)}.`)
      else {
        const list = before(x.obj)?.type === 'list'
        say(`Puts it into ${code(x.obj)} ${list ? 'at position' : 'under'} ${code(x.key)}.`)
        twins(x.obj)
      }
    }
  }

  switch (how.s) {
    case 'assign':
      assign()
      break
    case 'expr': {
      const e = how.value!
      if (e.t === 'const') return ['A value on a line of its own. Nothing is done with it.']
      if (e.t === 'yield') {
        if (e.value) walk(e.value)
        say(`Gets ready to hand the value out with ${code('yield')}.`)
        break
      }
      const value = walk(e)
      elsewhere()
      if (waiting) break
      const printed = output.slice(m.out).replace(/\n+$/, '')
      if (e.t === 'call' && e.fn === 'print' && !e.on) {
        const lines = printed.split('\n')
        if (printed) say(`${code(short(lines[0], 48))}${lines.length > 1 ? ' and more' : ''} goes to the terminal.`)
        else say('A new line goes to the terminal.')
        break
      }
      const moved = m.frames.flatMap((f, i) => f.names.filter((n) => now[i]?.name === f.name && (now[i].names.find((x) => x.name === n.name)?.value ?? n.value) !== n.value))
      // The name the line calls on goes first, and an object with two names is told about once.
      const owner = e.t === 'call' && e.on?.t === 'name' ? e.on.id : undefined
      moved.sort((a, b) => Number(b.name === owner) - Number(a.name === owner))
      const changed = moved.filter((n, i) => moved.findIndex((x) => (x.same ?? x.name) === (n.same ?? n.name)) === i).slice(0, 2).map((n) => n.name)
      for (const id of changed) {
        say(`${code(id)} now holds ${code(short(later(id)?.value ?? '…'))}.`)
        twins(id)
      }
      // Worth saying where the call looks as if it changes something: text never changes.
      const fixed = !!owner && ['str', 'int', 'float', 'tuple'].includes(before(owner)?.type ?? '')
      if (!changed.length && fixed) say('The line stores nothing, so what the call gives back is dropped.')
      else if (e.t !== 'call') say(`Nothing stores ${value.as}.`)
      break
    }
    case 'if':
    case 'while': {
      walk(how.value!)
      elsewhere()
      if (waiting) break
      if (inBlock()) say(`The test comes out ${code('True')}, so line ${next!.line} runs next.`)
      else if (next ? !next.error : !t.cut) {
        const gone = how.s === 'while' ? 'so the loop is over' : 'so Python skips the block'
        say(`The test comes out ${code('False')}, ${gone}.`)
        if (next && next.frames.length === depth) say(`Line ${next.line} runs next.`)
      }
      break
    }
    case 'for': {
      // Entered from above the loop, or back from the end of a turn?
      let first = true
      for (let i = at - 1; i >= 0; i--) {
        const x = t.moments[i]
        if (x.frames.length < depth || x.returns !== undefined) {
          if (x.frames.length <= depth) break
          continue
        }
        if (x.frames.length > depth) continue
        first = !(x.line >= m.line && x.line <= how.end)
        break
      }
      const from = how.value!
      // A list of plain values written after `in` is not built as a list, so no new one is promised.
      if (first && (from.t === 'list' || from.t === 'tuple') && from.fixed) say(`Takes the items written on the line, ${code(short(from.src))}.`)
      else if (first) walk(from)
      if (waiting) break
      if (opened) {
        say(isGenerator(opened.name) ? `Asks for the next item: ${func(opened.name)} runs on until it gives one.` : `Asking for the next item runs ${func(opened.name)} in a new frame.`)
        waiting = true
        break
      }
      const nth = first ? 'first' : 'next'
      if (inBlock()) {
        const items = how.names!.map((id) => [id, named(next!.frames, id)?.value] as const).filter(([, v]) => v !== undefined)
        say(items.length ? `Gets the ${nth} item, so ${words(items.map(([id, v]) => `${code(id)} now points to ${code(short(v!))}`))}.` : `Gets the ${nth} item.`)
        say(`Line ${next!.line} runs next.`)
      } else if (next ? !next.error : !t.cut) {
        say(`Asks for the ${nth} item.`)
        say('There are none left, so the loop is over.')
        if (next && next.frames.length === depth) say(`Line ${next.line} runs next.`)
      }
      break
    }
    case 'return': {
      const where = here?.name ? func(here.name) : 'the function'
      if (!how.value) say(`Leaves ${where} and hands back ${code('None')}.`)
      else {
        walk(how.value)
        elsewhere()
        if (waiting) break
        if (next?.returns !== undefined) say(`${code(short(next.returns))} is the value to hand back.`)
        else say(`Leaves ${where} and hands back ${code('None')}.`)
      }
      break
    }
    case 'def':
      say('Makes a function object from the indented lines.')
      if (how.defaults) say('Works out the default values now, once.')
      say(how.where === 'class' ? `Keeps it in the class under the name ${code(how.name!)}, as a method.` : `Makes the name ${code(how.name!)} point to it.`)
      say(`The body does not run yet. It runs when ${func(how.name!)} is called.`)
      return steps
    case 'class':
      if (here?.name === how.name) return [`Starts the body of the class. Names made here belong to ${code(how.name!)}.`]
      say(`Runs the body of the class now, to collect what belongs to ${code(how.name!)}.`)
      say(`When the body is done, the name ${code(how.name!)} points to the new class.`)
      return steps
    case 'import':
      if (how.from) say(`Loads the module ${code(how.from)}.`)
      for (const pair of how.names!.slice(0, 3)) {
        const [from, as] = pair.split(':')
        if (how.from) say(`Takes ${code(from)} from it and makes the name ${code(as)} point to it.`)
        else {
          say(`Loads the module ${code(from)}.`)
          say(`Makes the name ${code(as)} point to it.`)
        }
      }
      break
    case 'except':
      if (how.value) say(`Checks whether the error is a ${code('src' in how.value ? how.value.src : 'id' in how.value ? how.value.id : '')}.`)
      if (inBlock()) {
        say(how.value ? 'It is, so the except block runs.' : 'Catches the error, so the except block runs.')
        if (how.name) say(`The name ${code(how.name)} points to the error object.`)
      } else if (next || !t.cut) say('It is not, so Python looks further.')
      break
    case 'with': {
      const opens = how.items!.every((i) => i.value.t === 'call' && i.value.fn === 'open')
      if (!inBlock() && !opened) say(opens ? `Leaves the ${code('with')} block, so the file is closed.` : `Leaves the ${code('with')} block and lets the object tidy up.`)
      else {
        for (const item of how.items!) {
          walk(item.value)
          if (item.as) say(opens ? `Makes the name ${code(item.as)} point to the file object.` : `Enters the block, with ${code(item.as)} for what it gives.`)
        }
        if (opens) say('The file will be closed when the block ends, even after an error.')
      }
      break
    }
    case 'raise':
      if (how.value?.t === 'call') say(`Makes the error object ${code(short(how.value.src))}.`)
      else if (how.value) walk(how.value)
      say(`Raises ${how.value ? 'it' : 'the error again'}: this line stops and Python looks for an ${code('except')}.`)
      break
    case 'assert':
      walk(how.value!)
      say(next?.error && next.line === m.line ? `It is not true, so Python raises ${code(next.error)}.` : 'It is true, so the run goes on.')
      break
    case 'del':
      say(`Removes ${words(how.names!.map(code))}.`)
      break
    case 'decorator':
      return [`Belongs to ${code(`@${how.name!}`)}, a decorator: it takes the function below and gives back what the name will point to.`]
    case 'note':
      return [`Notes that ${code(how.name!)} is meant to be a ${code(how.op!)}. No value is stored by this line.`]
    case 'try':
      return [`Starts a block that Python watches for errors.`]
    case 'break':
      return [`Leaves the loop at once.`, ...(next ? [`Line ${next.line} runs next.`] : [])]
    case 'continue':
      return ['Skips the rest of this turn and goes back to the top of the loop.']
    case 'pass':
      return [`Does nothing. ${code('pass')} only fills the place.`]
    default:
      return ['There is no plain-words summary for this kind of line.']
  }

  elsewhere()
  if (waiting && how.s !== 'assign') {
    flush()
    steps.push('The rest of this line happens after that hands back.')
  } else flush()
  return steps.length ? steps : ['Nothing more happens on this line.']
}

/** At most six, so a busy line still reads at a glance. */
const trim = (steps: string[]) => (steps.length <= 6 ? steps : [...steps.slice(0, 4), `${steps.length - 5} more small steps.`, steps.at(-1)!])

const Sentence = ({ text }: { text: string }) => (
  <>
    {text.split('\u0001').map((piece, i) => {
      if (i === 0) return piece
      const [inside, after] = piece.split('\u0002')
      return (
        <span key={i}>
          <code>{inside}</code>
          {after}
        </span>
      )
    })}
  </>
)

/** CPython's instructions in plain words. Names differ between versions, so an unknown one stands as it is. */
const PLAIN: Record<string, string> = {
  LOAD_NAME: 'fetch the name',
  LOAD_GLOBAL: 'fetch a name of the program',
  LOAD_FAST: 'fetch a local name',
  LOAD_FAST_BORROW: 'fetch a local name',
  LOAD_FAST_CHECK: 'fetch a local name, if it is set',
  LOAD_FAST_LOAD_FAST: 'fetch two local names',
  LOAD_FAST_BORROW_LOAD_FAST_BORROW: 'fetch two local names',
  LOAD_FAST_AND_CLEAR: 'set a local name aside',
  LOAD_DEREF: 'fetch a name from the outer function',
  LOAD_CONST: 'fetch a fixed value',
  LOAD_SMALL_INT: 'fetch a small whole number',
  LOAD_COMMON_CONSTANT: 'fetch a fixed value',
  LOAD_ATTR: 'fetch what comes after the dot',
  LOAD_SPECIAL: 'fetch a built-in method of the object',
  LOAD_BUILD_CLASS: 'fetch the tool that builds classes',
  STORE_NAME: 'point the name at the top value',
  STORE_FAST: 'point a local name at the top value',
  STORE_GLOBAL: 'point a name of the program at the top value',
  STORE_DEREF: 'point an outer name at the top value',
  STORE_FAST_STORE_FAST: 'fill two local names',
  STORE_FAST_LOAD_FAST: 'fill a local name, then fetch one',
  STORE_ATTR: 'store on the object, after the dot',
  STORE_SUBSCR: 'store into the list or dict',
  STORE_SLICE: 'store into a slice',
  DELETE_NAME: 'remove the name',
  DELETE_FAST: 'remove a local name',
  DELETE_SUBSCR: 'remove an item',
  BINARY_SLICE: 'take a slice',
  CALL: 'call, with this many values',
  CALL_KW: 'call, with named values too',
  CALL_FUNCTION_EX: 'call, with values unpacked',
  CALL_INTRINSIC_1: 'do an internal step',
  RETURN_VALUE: 'hand the top value back and leave',
  RETURN_CONST: 'hand this value back and leave',
  RETURN_GENERATOR: 'make a generator',
  YIELD_VALUE: 'hand a value out and pause',
  FORMAT_VALUE: 'turn the value into text',
  FORMAT_SIMPLE: 'turn the value into text',
  FORMAT_WITH_SPEC: 'turn the value into text, in the asked shape',
  CONVERT_VALUE: 'convert the value for the text',
  BUILD_STRING: 'join the pieces into one text',
  BUILD_LIST: 'make a list',
  BUILD_TUPLE: 'make a tuple',
  BUILD_SET: 'make a set',
  BUILD_MAP: 'make a dict',
  BUILD_SLICE: 'make a slice',
  LIST_EXTEND: 'add several items to the list',
  SET_UPDATE: 'add several items to the set',
  LIST_APPEND: 'add one item to the list',
  SET_ADD: 'add one item to the set',
  MAP_ADD: 'add one pair to the dict',
  UNPACK_SEQUENCE: 'split into this many values',
  MAKE_FUNCTION: 'make a function object',
  SET_FUNCTION_ATTRIBUTE: 'attach extras to the function',
  UNARY_NOT: 'turn True and False round',
  UNARY_NEGATIVE: 'make it negative',
  TO_BOOL: 'decide: True or False',
  COMPARE_OP: 'compare the top two',
  CONTAINS_OP: 'check whether one is inside the other',
  IS_OP: 'check whether both are one object',
  POP_TOP: 'throw the top value away',
  COPY: 'copy a value on the stack',
  SWAP: 'swap two values on the stack',
  GET_ITER: 'get an iterator, to take items one by one',
  FOR_ITER: 'take the next item, or leave the loop',
  END_FOR: 'finish the loop',
  POP_ITER: 'put the iterator away',
  SEND: 'pass on to the generator',
  JUMP_FORWARD: 'jump ahead',
  JUMP_BACKWARD: 'jump back to go round again',
  JUMP_BACKWARD_NO_INTERRUPT: 'jump back',
  POP_JUMP_IF_FALSE: 'if False, jump elsewhere',
  POP_JUMP_IF_TRUE: 'if True, jump elsewhere',
  POP_JUMP_IF_NONE: 'if None, jump elsewhere',
  POP_JUMP_IF_NOT_NONE: 'if not None, jump elsewhere',
  IMPORT_NAME: 'load the module',
  IMPORT_FROM: 'take a name out of the module',
  RAISE_VARARGS: 'raise the error',
  RERAISE: 'pass the error on',
  PUSH_EXC_INFO: 'take hold of the error',
  CHECK_EXC_MATCH: 'does the error match?',
  POP_EXCEPT: 'finish handling the error',
  WITH_EXCEPT_START: 'tell the with block about the error',
}

const plain = (op: string, arg: string) => {
  if (op === 'BINARY_OP') return arg === '[]' ? 'take one item out' : arg.endsWith('=') ? 'work it out on the top two, in place if it can' : 'work it out on the top two'
  return PLAIN[op] ?? ''
}

function Bytecode({ t, at }: { t: Traced; at: number }) {
  const m = t.moments[at]
  const found = t.code[`${m.frames.at(-1)?.name ?? ''}:${m.line}`]
  if (!found) return <p className="pb-empty">No instructions for this line.</p>
  return (
    <>
      <p className="pb-hood-note">CPython's own instructions for line {m.line}. A loop or an if can skip some.</p>
      <ol className="pb-ops">
        {found.ops.map(([op, arg], i) => (
          <li key={i}>
            <code>
              <b>{op}</b> {arg}
            </code>
            <span>{plain(op, arg)}</span>
          </li>
        ))}
      </ol>
      {found.more > 0 && <p className="pb-hood-note">and {found.more} more</p>}
    </>
  )
}

/** The names of the frame this line runs in, each with an arrow to its object. */
function Memory({ t, at, now }: { t: Traced; at: number; now: Frames }) {
  const m = t.moments[at]
  const depth = m.frames.length
  // A function that is being left still shows its own names.
  const state = m.returns !== undefined || now.length < depth ? m.frames : now
  const frame = state[depth - 1]
  if (!frame?.names.length) return <p className="pb-empty">No names here yet.</p>
  const was = m.frames[depth - 1]
  const old = (n: Name) => (was?.name === frame.name ? was.names.find((x) => x.name === n.name) : undefined)
  const objects = new Map<string, Name[]>()
  for (const n of frame.names) {
    const key = n.same ? `#${n.same}` : n.name
    objects.set(key, [...(objects.get(key) ?? []), n])
  }
  return (
    <>
      <p className="pb-hood-note">{frame.name ? `Names in the frame of ${frame.name}()` : 'Names of the program'}, after this line</p>
      <ul className="pb-memory">
        {[...objects].map(([key, names]) => {
          const [first] = names
          // The same object under a name of another frame, such as a list given to a function.
          const elsewhere = first.same ? state.flatMap((f) => (f === frame ? [] : f.names.filter((n) => n.same === first.same).map((n) => ({ name: n.name, frame: f.name })))) : []
          const status = !old(first) ? 'new' : old(first)!.value !== first.value ? 'changed' : ''
          return (
            <li key={key}>
              <span className="pb-chips">
                {names.map((n) => (
                  <code key={n.name} className={!old(n) || old(n)!.value !== n.value ? 'is-new' : undefined}>
                    {n.name}
                  </code>
                ))}
                {elsewhere.map((n) => (
                  <code key={`${n.frame}.${n.name}`} className="is-far">
                    {n.name}
                    <small>{n.frame ? `in ${n.frame}()` : 'outside'}</small>
                  </code>
                ))}
              </span>
              <ArrowRight size={16} aria-label="points to" />
              <span className={`pb-object${status ? ' is-new' : ''}`}>
                <small>
                  {first.type}
                  {status && <em>{status}</em>}
                </small>
                <code>{first.value}</code>
              </span>
            </li>
          )
        })}
      </ul>
    </>
  )
}

const TABS = [
  ['does', 'What Python does'],
  ['algo', 'Algorithm'],
  ['flow', 'Flowchart'],
  ['code', 'Instructions'],
  ['memory', 'In memory'],
] as const
type Tab = (typeof TABS)[number][0]

/** What the reader chose, kept for each lesson that is open. The bench is rebuilt for every step. */
const chosen = new Map<string, { open?: boolean; tab: Tab }>()

export function UnderHood({ traced, at, now, output, source, line }: { traced?: Traced; at: number; now: Frames; output: string; source: string; line?: number }) {
  const { task } = useGuide()
  const path = window.location.pathname
  const [, redraw] = useState(0)
  // Observe opens on the names and values in memory; every other step on what Python does.
  const kept = chosen.get(path) ?? { tab: (task.phase === 'observe' ? 'memory' : 'does') as Tab }
  const choose = (change: Partial<typeof kept>) => {
    chosen.set(path, { ...kept, ...change })
    redraw((n) => n + 1)
  }
  const open = kept.open ?? (task.phase === 'understand' || task.phase === 'observe' || task.kind === 'watch')
  const { tab } = kept
  const id = useId()
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (body.current && tab !== 'algo' && tab !== 'flow') body.current.scrollTop = 0
  }, [at, tab])
  const ran = traced && at >= 0 && traced.moments[at]

  return (
    <div className={`pb-hood${open ? '' : ' is-closed'}`} data-guide="hood" data-guide-clear={traced ? true : undefined}>
      <div className="pb-hood-head">
        <button type="button" className="pb-hood-toggle" aria-expanded={open} aria-controls={id} onClick={() => choose({ open: !open })}>
          <ChevronRight size={16} aria-hidden="true" />
          Under the hood
        </button>
        {open && (
          <div className="sim-subtabs" role="group" aria-label="What to show under the hood">
            {TABS.map(([key, label]) => (
              <button key={key} type="button" className="sim-subtab" aria-pressed={tab === key} onClick={() => choose({ tab: key })}>
                {tab === key && <span className="seg-mark" aria-hidden="true" />}
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      <div ref={body} id={id} className="pb-hood-body" hidden={!open} tabIndex={0} role="group" aria-label={TABS.find(([key]) => key === tab)![1]}>
        {tab === 'algo' ? (
          <Algorithm source={source} now={line} />
        ) : tab === 'flow' ? (
          <Flowchart source={source} now={line} />
        ) : !ran ? (
          <p className="pb-empty">Run the program to see what Python does for each line.</p>
        ) : tab === 'does' ? (
          <ol className="pb-steps">
            {trim(explain(traced, at, now, output)).map((step, i) => (
              <li key={i}>
                <span>
                  <Sentence text={step} />
                </span>
              </li>
            ))}
          </ol>
        ) : tab === 'code' ? (
          <Bytecode t={traced} at={at} />
        ) : (
          <Memory t={traced} at={at} now={now} />
        )}
      </div>
    </div>
  )
}
