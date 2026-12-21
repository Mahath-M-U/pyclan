import type { CategoryId, Level } from './courses'

export type CategoryFilter = 'all' | CategoryId
export type LevelFilter = 'all' | Level
export type LengthFilter = 'any' | 'short' | 'medium' | 'long'

export const lengthOptions: { id: LengthFilter; label: string }[] = [
  { id: 'any', label: 'Any length' },
  { id: 'short', label: '15 min or less' },
  { id: 'medium', label: 'About 20 min' },
  { id: 'long', label: '25 min or more' },
]
