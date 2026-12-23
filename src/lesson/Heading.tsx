import { createElement } from 'react'
import type { HTMLAttributes } from 'react'

/** A heading at the level that fits the page around it. HTML has six. */
export const Heading = ({ level, ...rest }: { level: number } & HTMLAttributes<HTMLHeadingElement>) => createElement(`h${Math.min(level, 6)}`, rest)
