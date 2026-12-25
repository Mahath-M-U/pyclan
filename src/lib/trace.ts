import type { CodeNote } from '../components/CodeTip'
import type { DocLink } from '../explorer/types'

/**
 * One run of any simulator, message by message: what went in, what was sent
 * at each step, what came back with which status, and what came out. Every
 * simulator builds one of these, so they all show a run in the same way.
 */

export type Tone = 'ok' | 'warn' | 'bad' | 'info'

/** One message, or one check inside a system (from and to are then the same). */
export interface Wire {
  /** What kind of message: Request, Answer, Event, Check. */
  tag: string
  from: string
  to: string
  /** The message as it is sent, line by line. */
  lines: string[]
  /** The status it carries, such as 200 OK. */
  code?: string
  tone?: Tone
  /** It crosses a network encrypted, so nobody on the way can read it. */
  sealed?: boolean
  /** How it travels, such as HTTPS or SQL over TLS. */
  how?: string
}

export interface TraceStep {
  title: string
  /** The step in a few words, under its title. */
  sub: string
  text: string
  tone: Tone
  /** The status shown in lists. */
  code?: string
  time?: string
  /** It runs after the caller already has an answer. */
  background?: boolean
  wires: Wire[]
  /** Name, value and, where the value needs one, a note behind an icon. */
  facts: [string, string, CodeNote?][]
  docs?: DocLink[]
  /** Another way to do the same step, such as the API call for a screen. It is not part of the run. */
  also?: { title: string; parts: Payload[] }
  simplified?: string
  /** The part of the picture this step belongs to. */
  at?: string
}

export interface Payload {
  label: string
  lines: string[]
  code?: string
  tone?: Tone
  /** More about it for the overview, such as who it runs as. */
  facts?: [string, string][]
}

export interface Trace {
  input: Payload
  output: Payload
  steps: TraceStep[]
}

/** Size of the text shown, as it would be sent. */
export const bytesOf = (w: Pick<Wire, 'lines'>) => new TextEncoder().encode(w.lines.join('\r\n')).length

/** All messages in order, each with the step it belongs to. */
export const wiresOf = (t: Trace) => t.steps.flatMap((s, step) => s.wires.map((w) => ({ w, step })))

const METHOD = /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+(\S+)/

/** The value of a header, if the message has it. */
function header(lines: string[], name: string): string | undefined {
  const line = lines.find((l) => l.toLowerCase().startsWith(`${name.toLowerCase()}:`))
  return line?.slice(name.length + 1).trim()
}

/** Whether a request proves who sent it, and how. */
function tokenIn(lines: string[], how = 'HTTPS'): string {
  const auth = header(lines, 'Authorization')
  const who = auth?.match(/\(([^()]+)\)\s*$/)?.[1]
  // An ARN is known by its last part, such as user/asha.
  const by = who ? `, for ${who.replace(/^arn:\S*:/, '')}` : ''
  if (auth) {
    if (/if it asks/.test(auth)) return 'Only if your app asks for one'
    if (/^AWS4/.test(auth)) return `Yes, an AWS signature${by}`
    if (/^Basic/i.test(auth)) return 'No, a user name and password (Basic)'
    if (/^Bearer/i.test(auth)) return `Yes, a bearer token${by}`
    return `Yes${by}`
  }
  if (header(lines, 'x-api-key') ?? header(lines, 'api-key')) return 'No, an API key'
  if (header(lines, 'Cookie')) return 'No, a session cookie'
  if (/[?&](X-Amz-Signature|X-Goog-Signature|sig)=/i.test(lines.join('\n'))) return 'No, a signature in the address'
  if (how !== 'HTTPS') return 'Not on each call; the connection is signed in when it opens'
  return 'No'
}

/** The tokens a model counted, from any vendor’s usage block. */
function modelTokens(lines: string[]): string | undefined {
  const text = lines.join('\n')
  const count = (names: string) => text.match(new RegExp(`"(?:${names})":\\s*(\\d+)`))?.[1]
  const input = count('promptTokenCount|inputTokens|prompt_tokens|input_tokens|inputTextTokenCount|token_count')
  const output = count('candidatesTokenCount|outputTokens|completion_tokens|output_tokens')
  return input ? `${input} in${output ? `, ${output} out` : ''}` : undefined
}

/** What a message is, in place of its full text. Nothing for a check inside one system, which is short already. */
export function wireFacts(w: Pick<Wire, 'tag' | 'lines' | 'how' | 'sealed'>): [string, string][] {
  const { lines, how } = w
  const facts: [string, string][] = []
  const call = lines.map((l) => l.match(METHOD)).find(Boolean)
  const asks = !!call || /^(Request|Query|Delivery|Event|Input)$/.test(w.tag)
  // SQL may start with a comment about its parameters.
  const first = lines.find((l) => l.trim() && !l.startsWith('--')) ?? w.tag
  if (how?.startsWith('SQL') && asks) facts.push(['Type', `SQL ${first.split(' ')[0]}`])
  else if (how === 'Redis protocol' && asks) facts.push(['Type', `Redis ${first.split(' ')[0]}`])
  else if (call && how !== 'Redis protocol') facts.push(['Type', `${call[1]} ${call[2]}`])
  else if (w.tag === 'Request') facts.push(['Type', first])
  else if (w.tag !== 'Answer') facts.push(['Type', w.tag])
  if (asks) {
    const host = header(lines, 'Host')
    if (host) facts.push(['Host', host])
    facts.push(['Token added', tokenIn(lines, how)])
  } else if (/access_token|id_token|"token"|^set-cookie:/im.test(lines.join('\n'))) facts.push(['Returns', /^set-cookie:/im.test(lines.join('\n')) ? 'A session cookie' : 'A token'])
  const tokens = asks ? undefined : modelTokens(lines)
  if (tokens) facts.push(['Model tokens', tokens])
  const type = header(lines, 'Content-Type') ?? (!asks && /^[[{]/.test(lines[0] ?? '') ? 'application/json' : undefined)
  if (how) facts.push(['Sent over', `${how}${w.sealed ? ', encrypted' : ''}`])
  facts.push(['Content', lines[0] === '(no body)' ? 'No body' : `${type ? `${type}, ` : ''}${bytesOf(w).toLocaleString('en-US')} B`])
  return facts
}

/** The first message out and the last answer back, which stand for the whole run. */
export function endsOf(t: Trace): { out?: Wire; back?: Wire } {
  const all = t.steps.filter((s) => !s.background).flatMap((s) => s.wires).filter((w) => w.from !== w.to)
  const out = all[0]
  const back = out && all.findLast((w) => w.tag === 'Answer' && w.to === out.from)
  return { out, back }
}
