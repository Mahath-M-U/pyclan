export type TokenKind = 'keyword' | 'builtin' | 'string' | 'number' | 'comment' | 'decorator' | 'name' | 'plain'

export interface Token {
  text: string
  kind: TokenKind
}

const KEYWORDS = new Set([
  'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except',
  'False', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'None', 'nonlocal', 'not', 'or',
  'pass', 'raise', 'return', 'True', 'try', 'while', 'with', 'yield',
])

const BUILTINS = new Set([
  'print', 'range', 'len', 'int', 'str', 'float', 'type', 'input', 'open', 'sum',
  'list', 'dict', 'set', 'tuple', 'sorted', 'enumerate', 'zip', 'randint', 'self',
  'frozendict', 'sentinel',
])

/** lazy is a keyword only here; anywhere else it is an ordinary name. */
const LAZY_IMPORT = /^\s*lazy\s+(?:import|from)\b/

// One alternation per token type, tried left to right at each position.
// Order matters: comments and strings must win over names inside them.
const TOKEN_PATTERN =
  /(#.*$)|([rfbut]?"(?:\\.|[^"\\])*"|[rfbut]?'(?:\\.|[^'\\])*')|(\b\d+(?:\.\d+)?\b)|(@\w+)|([A-Za-z_]\w*)|(\s+|.)/g

/**
 * A deliberately small Python tokenizer for the short, single-line
 * snippets on course cards. It is not a full lexer: it does not handle
 * multi-line strings, which the cards never show.
 */
export function highlightPython(line: string): Token[] {
  const tokens: Token[] = []
  let previousWord = ''

  for (const match of line.matchAll(TOKEN_PATTERN)) {
    const [text, comment, string, number, decorator, word] = match
    let kind: TokenKind = 'plain'

    if (comment) kind = 'comment'
    else if (string) kind = 'string'
    else if (number) kind = 'number'
    else if (decorator) kind = 'decorator'
    else if (word) {
      if (KEYWORDS.has(word) || (word === 'lazy' && LAZY_IMPORT.test(line))) kind = 'keyword'
      else if (BUILTINS.has(word)) kind = 'builtin'
      else if (previousWord === 'def' || previousWord === 'class') kind = 'name'
    }

    if (word) previousWord = word
    else if (text.trim()) previousWord = ''

    // Merge runs of plain text so the DOM stays small.
    const last = tokens.at(-1)
    if (kind === 'plain' && last?.kind === 'plain') last.text += text
    else tokens.push({ text, kind })
  }

  return tokens
}
