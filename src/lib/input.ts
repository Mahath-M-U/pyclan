/**
 * Clean-up for everything a reader types into the site. PyClan has no server,
 * and typed text is only ever shown as text (React escapes it), never run as
 * HTML or JavaScript. These limits keep a pasted megabyte or stray control
 * characters from slowing the page or confusing a parser.
 */

export const LIMITS = {
  /** Search boxes. */
  query: 100,
  /** One line in the Git terminal. */
  command: 300,
  /** Code in a practice editor, or a file in the Git simulator. */
  code: 20_000,
  /** What a practice program reads with input(). */
  stdin: 5_000,
  /** Free text in a demo, such as a question for a model. */
  text: 2_000,
} as const

// C0 controls except tab (\t) and newline (\n), plus DEL and C1 controls.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g
// Bidirectional overrides can make text read differently from what it is.
const BIDI = /[\u202a-\u202e\u2066-\u2069]/g

/** Text with control characters removed, cut to `max` characters. Newlines stay unless `singleLine`. */
export function cleanText(value: string, max: number, { singleLine = false } = {}): string {
  let text = value.replace(/\r\n?/g, '\n').replace(CONTROL, '').replace(BIDI, '')
  if (singleLine) text = text.replace(/[\n\t]+/g, ' ')
  return text.length > max ? text.slice(0, max) : text
}

/** A search box's text: one line, at most LIMITS.query characters. */
export function cleanQuery(value: string): string {
  return cleanText(value, LIMITS.query, { singleLine: true })
}

/** A typed number kept finite and within range; undefined for an empty or invalid value. */
export function clampNumber(value: number, min: number, max: number): number | undefined {
  if (!Number.isFinite(value)) return undefined
  return Math.min(max, Math.max(min, value))
}
