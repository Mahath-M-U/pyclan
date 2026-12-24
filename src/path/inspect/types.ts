/** What the state of a bench looks like at one moment, for the Inspector. */
export interface InspectRow {
  key: string
  value: string
  code?: boolean
  change?: 'new' | 'changed' | 'gone'
  tone?: 'good' | 'bad' | 'main'
  note?: string
}

export interface InspectGroup {
  id: string
  title: string
  /** Said while there is nothing in it. */
  empty: string
  rows: InspectRow[]
  bar?: { total: number; unit: string; parts: { label: string; value: number }[] }
}
