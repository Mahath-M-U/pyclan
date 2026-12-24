/** An SVG marker sized in diagram coordinates, independent of the line's weight. */
export function DiagramArrow({ id, color }: { id: string; color: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="10" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto">
      <path d="M0 0L10 5L0 10Z" fill={color} />
    </marker>
  )
}
