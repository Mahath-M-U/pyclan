/** A plain progress bar. It has no words of its own, so the count beside it must say the same. */
export function Bar({ share }: { share: number }) {
  return (
    <span className="lp-bar" aria-hidden="true">
      <span style={{ transform: `scaleX(${share})` }} />
    </span>
  )
}
