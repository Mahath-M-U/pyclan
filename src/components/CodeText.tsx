/** Text whose code stands between backticks. The names of errors get their own colour. */
export function CodeText({ text }: { text: string }) {
  return text.split('`').map((part, i) =>
    i % 2 === 0 ? (
      part
    ) : (
      <code key={i} className={part.endsWith('Error') ? 'is-error' : undefined}>
        {part}
      </code>
    ),
  )
}
