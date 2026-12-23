/**
 * A Python program read as an algorithm: the lines grouped by their indents
 * into steps, decisions and loops, each said in plain words. It reads only the
 * text of the program, so it works before the program has run. Lines it does
 * not recognise are shown as the code itself.
 */

export type Block =
  | { type: 'step'; line: number; text: string; end?: boolean }
  | { type: 'choice'; line: number; text: string; branches: { line: number; label: string; body: Block[] }[] }
  | { type: 'loop'; line: number; text: string; body: Block[] }
  | { type: 'group'; line: number; text: string; body: Block[] }

/** Marks a piece of code inside a sentence, the way the Under the hood panel does. */
const code = (text: string) => `\u0001${text.length > 48 ? `${text.slice(0, 47)}…` : text}\u0002`

interface Line {
  line: number
  indent: number
  text: string
}

/** The program's logical lines: comments and blank lines dropped, brackets that run on joined into one. */
function lines(source: string): Line[] {
  const out: Line[] = []
  const raw = source.split('\n')
  for (let i = 0; i < raw.length; i++) {
    const first = raw[i]
    let text = stripComment(first).trimEnd()
    if (!text.trim()) continue
    const start = i
    while (depth(text) > 0 && i + 1 < raw.length) text += ` ${stripComment(raw[++i]).trim()}`
    out.push({ line: start + 1, indent: first.length - first.trimStart().length, text: text.trim() })
  }
  return out
}

/** A line without its comment. A # inside quotes stays. */
function stripComment(text: string): string {
  let quote = ''
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quote) {
      if (c === '\\') i++
      else if (c === quote) quote = ''
    } else if (c === '"' || c === "'") quote = c
    else if (c === '#') return text.slice(0, i)
  }
  return text
}

/** How many brackets are still open at the end of a line, quotes skipped. */
function depth(text: string): number {
  let open = 0
  let quote = ''
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quote) {
      if (c === '\\') i++
      else if (c === quote) quote = ''
    } else if (c === '"' || c === "'") quote = c
    else if ('([{'.includes(c)) open++
    else if (')]}'.includes(c)) open--
  }
  return open
}

/** Where the colon that ends a header stands: the first outside brackets and quotes. -1 if there is none. */
function colonAt(text: string): number {
  let open = 0
  let quote = ''
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quote) {
      if (c === '\\') i++
      else if (c === quote) quote = ''
    } else if (c === '"' || c === "'") quote = c
    else if ('([{'.includes(c)) open++
    else if (')]}'.includes(c)) open--
    else if (c === ':' && open === 0) return i
  }
  return -1
}

/** A header and what follows its colon on the same line, such as "if x: print(x)". */
function split(text: string): { headText: string; rest: string } {
  if (!/^(if|elif|else|for|while|try|except|finally|with|def|class)\b/.test(text)) return { headText: text, rest: '' }
  const at = colonAt(text)
  return at < 0 ? { headText: text, rest: '' } : { headText: text.slice(0, at + 1), rest: text.slice(at + 1).trim() }
}

const head = (text: string, word: string) => text.slice(word.length, text.endsWith(':') ? -1 : undefined).trim()

/**
 * The target and the value of "a = b", or nothing. A scan, not a regular
 * expression, so a long line costs one pass: the editor reads every keystroke.
 */
function assignment(text: string): [string, string] | undefined {
  let open = 0
  let quote = ''
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quote) {
      if (c === '\\') i++
      else if (c === quote) quote = ''
    } else if (c === '"' || c === "'") quote = c
    else if ('([{'.includes(c)) open++
    else if (')]}'.includes(c)) open--
    else if (c === '=' && open === 0 && text[i + 1] !== '=' && !'=!<>+-*/%&|^:'.includes(text[i - 1] ?? '')) {
      const target = text.slice(0, i).replace(/:[^=]*$/, '').trim()
      const value = text.slice(i + 1).trim()
      return /^[A-Za-z_][\w.[\]'", ]*$/.test(target) && value ? [target, value] : undefined
    }
  }
  return undefined
}

/** Longer lines are shown as code: the patterns below are meant for ordinary statements. */
const LONGEST = 400

/** One plain line for a simple statement. */
export function describe(text: string): string {
  if (text.length > LONGEST) return `Run ${code(text)}`
  let m: RegExpMatchArray | null
  if ((m = text.match(/^print\((.*)\)$/))) return m[1].trim() ? `Show ${code(m[1].trim())} in the terminal` : 'Show an empty line in the terminal'
  if ((m = text.match(/^([A-Za-z_][\w.]*(?:\s*,\s*[A-Za-z_][\w.]*)*)\s*=\s*(?:int|float)?\(?\s*input\((.*)\)\)?$/)))
    return `Ask the user ${m[2] ? code(m[2]) : 'for a value'} and keep the answer in ${code(m[1])}`
  if ((m = text.match(/^([A-Za-z_][\w.[\]'"]*)\s*([+\-*/%]|\/\/|\*\*)=\s*(.+)$/))) {
    const what = { '+': 'Add', '-': 'Take', '*': 'Multiply', '/': 'Divide', '%': 'Keep the remainder of dividing', '//': 'Divide, rounding down,', '**': 'Raise' }[m[2]]!
    const join = { '+': 'to', '-': 'from', '*': 'by', '/': 'by', '%': 'by', '//': 'by', '**': 'to the power' }[m[2]]!
    return m[2] === '+' || m[2] === '-' ? `${what} ${code(m[3])} ${join} ${code(m[1])}` : `${what} ${code(m[1])} ${join} ${code(m[3])}`
  }
  const set = assignment(text)
  if (set) return `Set ${code(set[0])} to ${code(set[1])}`
  if ((m = text.match(/^return\b\s*(.*)$/))) return m[1] ? `Give back ${code(m[1])}` : 'Give back nothing and leave the function'
  if ((m = text.match(/^yield\b\s*(.*)$/))) return `Hand out ${code(m[1])} and wait for the next request`
  if ((m = text.match(/^import\s+(.+)$/))) return `Load the ${code(m[1])} module`
  if ((m = text.match(/^from\s+(\S+)\s+import\s+(.+)$/))) return `Load ${code(m[2])} from ${code(m[1])}`
  if ((m = text.match(/^raise\b\s*(.*)$/))) return m[1] ? `Stop with the error ${code(m[1])}` : 'Raise the error again'
  if ((m = text.match(/^assert\s+(.+)$/))) return `Check that ${code(m[1])}, and stop if it is not`
  if ((m = text.match(/^del\s+(.+)$/))) return `Remove ${code(m[1])}`
  if (text === 'break') return 'Leave the loop'
  if (text === 'continue') return 'Go straight to the next round of the loop'
  if (text === 'pass') return 'Do nothing'
  if ((m = text.match(/^([A-Za-z_][\w.]*)\.(append|extend|insert|add|update|pop|remove|sort|clear)\((.*)\)$/))) {
    const verb = { append: 'Add', extend: 'Add the items of', insert: 'Insert', add: 'Add', update: 'Update with', pop: 'Take out', remove: 'Remove', sort: 'Sort', clear: 'Empty' }[m[2]]!
    return m[3] && !['sort', 'clear'].includes(m[2]) ? `${verb} ${code(m[3])} ${m[2] === 'pop' ? 'from' : m[2] === 'remove' ? 'from' : m[2] === 'update' ? 'in' : 'to'} ${code(m[1])}` : `${verb} ${code(m[1])}`
  }
  if (/^[A-Za-z_][\w.]*\(.*\)$/.test(text)) return `Call ${code(text)}`
  return `Run ${code(text)}`
}

/** The program as a tree of blocks. */
export function parse(source: string): Block[] {
  const all = lines(source)
  let i = 0
  const body = (indent: number): Block[] => {
    const out: Block[] = []
    while (i < all.length && all[i].indent >= indent) {
      const l = all[i]
      if (l.indent > indent) {
        // A deeper line without a header to belong to: read it at this level.
        out.push(...body(l.indent))
        continue
      }
      i++
      const t = l.text
      const inner = () => (i < all.length && all[i].indent > indent ? body(all[i].indent) : [])
      const { headText, rest } = split(t)
      const tail = rest ? [{ type: 'step' as const, line: l.line, text: describe(rest) }] : null

      if (/^if\b/.test(headText)) {
        const branches = [{ line: l.line, label: 'Yes', body: tail ?? inner() }]
        let rest: { line: number; label: string; body: Block[] } | undefined
        const chain: string[] = [head(headText, 'if')]
        while (i < all.length && all[i].indent === indent && /^(elif|else)\b/.test(all[i].text)) {
          const e = all[i++]
          const part = split(e.text)
          const own = part.rest ? [{ type: 'step' as const, line: e.line, text: describe(part.rest) }] : null
          if (e.text.startsWith('elif')) {
            const cond = head(part.headText, 'elif')
            chain.push(cond)
            branches.push({ line: e.line, label: `Else, if ${code(cond)}`, body: own ?? inner() })
          } else rest = { line: e.line, label: 'Otherwise', body: own ?? inner() }
        }
        if (rest) branches.push(rest)
        else branches.push({ line: l.line, label: 'Otherwise', body: [] })
        out.push({ type: 'choice', line: l.line, text: `Is ${code(chain[0])} true?`, branches })
      } else if (/^for\b/.test(headText)) {
        const m = head(headText, 'for').match(/^(.+?)\s+in\s+(.+)$/)
        out.push({ type: 'loop', line: l.line, text: m ? `For each ${code(m[1])} in ${code(m[2])}` : `Repeat for ${code(head(headText, 'for'))}`, body: tail ?? inner() })
      } else if (/^while\b/.test(headText)) {
        const cond = head(headText, 'while')
        out.push({ type: 'loop', line: l.line, text: cond === 'True' ? 'Repeat until a line leaves the loop' : `Repeat while ${code(cond)}`, body: tail ?? inner() })
      } else if (/^def\b/.test(headText)) {
        out.push({ type: 'group', line: l.line, text: `Define the function ${code(head(headText, 'def'))}. Its steps run only when it is called`, body: inner() })
      } else if (/^class\b/.test(headText)) {
        out.push({ type: 'group', line: l.line, text: `Define the class ${code(head(headText, 'class'))}`, body: inner() })
      } else if (/^try\b/.test(headText)) {
        out.push({ type: 'group', line: l.line, text: 'Try these steps', body: tail ?? inner() })
      } else if (/^except\b/.test(headText)) {
        const [what, name] = head(headText, 'except').split(/\s+as\s+/)
        out.push({ type: 'group', line: l.line, text: what ? `If ${code(what)} happens${name ? `, kept as ${code(name)}` : ''}, do this instead` : 'If any error happens, do this instead', body: tail ?? inner() })
      } else if (/^else\b/.test(headText)) {
        out.push({ type: 'group', line: l.line, text: 'If nothing went wrong, also do this', body: tail ?? inner() })
      } else if (/^finally\b/.test(headText)) {
        out.push({ type: 'group', line: l.line, text: 'Whatever happened, finish with this', body: tail ?? inner() })
      } else if (/^with\b/.test(headText)) {
        out.push({ type: 'group', line: l.line, text: `Open ${code(head(headText, 'with'))}, and close it again after these steps`, body: tail ?? inner() })
      } else if (/^@/.test(t)) {
        out.push({ type: 'step', line: l.line, text: `Wrap the next definition with ${code(t.slice(1))}` })
      } else {
        out.push({ type: 'step', line: l.line, text: describe(t), end: /^(return|raise|break|continue)\b/.test(t) })
      }
    }
    return out
  }
  return body(all[0]?.indent ?? 0)
}

/** The algorithm as numbered lines, with the depth of each. */
export function numbered(blocks: Block[], prefix = ''): { n: string; text: string; line: number; depth: number }[] {
  const depth = prefix ? prefix.split('.').length - 1 : 0
  return blocks.flatMap((b, i) => {
    const n = `${prefix}${i + 1}`
    const self = { n, text: b.text, line: b.line, depth }
    if (b.type === 'step') return [self]
    if (b.type === 'choice')
      return [
        self,
        ...b.branches.flatMap((br, j) => {
          const label = j === 0 ? 'If yes' : br.label === 'Otherwise' ? 'Otherwise' : br.label
          const steps = br.body.length ? numbered(br.body, `${n}.${j + 1}.`) : []
          return [{ n: `${n}.${j + 1}`, text: steps.length ? label : `${label}, do nothing`, line: br.line, depth: depth + 1 }, ...steps.map((s) => ({ ...s, depth: s.depth + 0 }))]
        }),
      ]
    return [self, ...numbered(b.body, `${n}.`)]
  })
}
