import { highlightPython } from '../lib/highlight'

export function CodeLine({ line }: { line: string }) {
  return (
    <code>
      {highlightPython(line).map((token, index) =>
        token.kind === 'plain' ? (
          token.text
        ) : (
          <span key={index} className={`tok-${token.kind}`}>
            {token.text}
          </span>
        ),
      )}
    </code>
  )
}
