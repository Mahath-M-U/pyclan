import { downloadText } from '../lib/markdown'

interface PageActionsProps {
  /** File name for the Markdown download, for example "python-cheat-sheet.md". */
  markdownName: string
  /** Builds the Markdown only when the button is pressed. */
  toMarkdown: () => string
}

/**
 * Print or save as PDF, and save as Markdown: shared by reference pages. Goes
 * straight inside the page's article, before its heading, so it can stay in
 * view while the page scrolls.
 */
export function PageActions({ markdownName, toMarkdown }: PageActionsProps) {
  return (
    <div className="page-actions">
      <button type="button" className="button button-outline" onClick={() => window.print()}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M5.5 7.5V3h9v4.5M5.5 14.5h-2v-7h13v7h-2M5.5 11.5h9V17h-9z" />
        </svg>
        Print or save as PDF
      </button>
      <button
        type="button"
        className="button button-outline"
        onClick={() => downloadText(markdownName, toMarkdown())}
      >
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M10 3v9M6 8.5l4 4 4-4M4 16.5h12" />
        </svg>
        Save as Markdown
      </button>
    </div>
  )
}
