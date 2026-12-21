import type { CategoryId, Level } from './courses'

export type CategoryFilter = 'all' | CategoryId
export type LevelFilter = 'all' | Level
export type LengthFilter = 'any' | 'short' | 'medium' | 'long'

export const lengthOptions: { id: LengthFilter; label: string }[] = [
  { id: 'any', label: 'Any length' },
  { id: 'short', label: 'Under 30 min' },
  { id: 'medium', label: '30 to 45 min' },
  { id: 'long', label: 'Over 45 min' },
]
