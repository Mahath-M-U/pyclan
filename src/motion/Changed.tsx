import { useState } from 'react'

/** A value that rises into place when it changes. It stands there at once and never counts up. */
export function Changed({ value }: { value: string }) {
  const [first] = useState(value)
  const [moved, setMoved] = useState(false)
  if (!moved && value !== first) setMoved(true)
  return (
    <span key={value} className={moved ? 'mo-rise' : undefined}>
      {value}
    </span>
  )
}
