import type { CodeNote } from '../components/CodeTip'

/**
 * Sessions that readers may know under another code, or that were in doubt.
 * Looked up in Infor's help for LN 10.3 to 2026.x in December 2026.
 */
const NOTES: Record<string, CodeNote> = {
  tfacr3605m000: {
    tone: 'warn',
    text: 'This code depends on your release. Up to LN 10.4, reminders used three sessions: Select Invoices for Reminding (tfacr3210m000), Reminder Advice (tfacr3110s000) and Print Reminder Letters (tfacr3420m000). Infor’s help marks them as expired from LN 10.5.',
  },
  tffam8230m000: {
    tone: 'warn',
    text: 'You may know another code. Older releases also have Asset Book Depreciation (tffam1215m000). It is in Infor’s help up to 2024.x, and no longer in 2025.x.',
  },
  bptmm1100m000: {
    tone: 'info',
    text: 'Checked: this code is the same in Infor’s help from LN 10.3 to 2026.x.',
  },
}

/** The note for the first session code in a text such as "Mass Depreciation (tffam8230m000)". */
export const codeNote = (text: string): CodeNote | undefined => NOTES[text.match(/[a-z]{5}\d{4}[a-z]\d{3}/)?.[0] ?? '']
