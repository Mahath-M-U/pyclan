import { CodeText } from '../../components/CodeText'

/** What an answer was worth, said once and read out by screen readers. */
export const Note = ({ tone, children }: { tone: 'right' | 'wrong'; children: string }) => (
  <p className={`lp-note is-${tone}`} role="status">
    <strong>{tone === 'right' ? 'Right.' : 'Not yet.'}</strong> <CodeText text={children} />
  </p>
)
