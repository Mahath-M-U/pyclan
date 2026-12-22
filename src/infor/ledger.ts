import { AlertTriangle, ArrowLeftRight, BarChart3, Building2, CalendarCheck, CalendarClock, CalendarX, Coins, FileSearch, Landmark, Layers, Lock, PackageSearch, RotateCcw, SquarePen, Stamp, TrendingDown, Waypoints } from 'lucide-react'
import type { ProcessDef, Values } from '../process/types'
import { LN_DOCS } from './docs'
import { NOTHING, io, openRun } from './model'
import type { ProcessResult } from './model'

/** Record to report in Infor LN: journals, integration transactions, and closing the period. */

export type R2RSettings = {
  entry: 'right' | 'reversed' | 'notFinalized'
  integration: 'posted' | 'mapping' | 'mappingFixed' | 'posting' | 'postingFixed'
  bank: 'matched' | 'unmatched' | 'unmatchedFixed'
  grni: 'agrees' | 'differs' | 'differsFixed'
  depreciation: 'posted' | 'forgotten'
  currency: 'none' | 'differences'
  intercompany: 'none' | 'agrees' | 'missing'
  order: 'right' | 'ledgerFirst'
  late: 'none' | 'reopened' | 'nextPeriod'
  yearEnd: 'no' | 'provisional' | 'final'
  group: boolean
}

export const DEFAULT_R2R: R2RSettings = {
  entry: 'right',
  integration: 'posted',
  bank: 'matched',
  grni: 'agrees',
  depreciation: 'posted',
  currency: 'none',
  intercompany: 'none',
  order: 'right',
  late: 'none',
  yearEnd: 'no',
  group: false,
}

export function runR2R(s: R2RSettings): ProcessResult {
  const b = openRun('r2r')
  const { facts, stop } = b
  const D = LN_DOCS
  const GLD = 'General Ledger'
  const CMG = 'Cash Management'
  /** What still stands in the way of closing. */
  const open: string[] = []

  b.step({ at: 'journal', title: 'Journal entry in a batch', role: 'Accountant', session: 'Transaction Entry (tfgld1140m000)', status: 'done', why: 'Rent of 1,200 is entered by hand. In LN, entries are collected in a batch, and a batch is not final until it has been finalized.', doc: D.reversals, io: io(GLD, ['Batch:             2026-0412', 'Transaction type:  JRN', 'Debit:             rent 1200', 'Credit:            bank in transit 1200'], 'Entered', { check: ['debit 1200 = credit 1200', 'the period is open'], reply: 'Document JRN 00000512 is saved.' }) })
  if (s.entry === 'notFinalized') {
    b.step({ at: 'finalize', title: 'The batch is not finalized', role: 'Accountant', status: 'blocked', why: 'The batch was left open over the weekend. Its entries can still be changed, so the ledger does not count them as definite and the period cannot close.', doc: D.closePeriods, io: io(GLD, ['Batch:             2026-0412', 'Status:            not finalized'], 'Not final', { facts: [NOTHING] }) })
    open.push('a batch that is not finalized')
  } else b.step({ at: 'finalize', title: 'Finalization run', role: 'Accountant', status: 'done', why: 'The run checks the batch and makes its entries definite. After this nobody can change them.', doc: D.reversals, finance: { step: 'Finalized journal entry', what: 'The entries of the batch update the ledger for good.' }, io: io(GLD, ['Batch:             2026-0412'], 'Finalized', { check: ['every document in the batch balances'], reply: 'The batch is finalized.' }) })
  if (s.entry === 'reversed') {
    b.step({ at: 'reverse', title: 'Wrong entry reversed', role: 'Accountant', session: 'Reverse Entry (tfgld1295m000)', status: 'done', why: 'The rent went to the wrong account. Only finalized entries can be reversed, and each of them only once. LN creates the opposite entry with a link to the first.', doc: D.reversals, finance: { step: 'Reversal', what: 'The opposite of the first entry.' }, io: io(GLD, ['Document:          JRN 00000512', 'Reversal date:     today'], 'Reversed', { check: ['the entry is finalized', 'not reversed before'], change: ['New document:      JRN 00000513'], reply: 'JRN 00000513 is created.' }) })
    b.step({ at: 'journal', title: 'Right entry posted and finalized', role: 'Accountant', session: 'Transaction Entry (tfgld1140m000)', status: 'done', why: 'The rent is entered again on the right account, in a new batch.', doc: D.reversals, finance: { step: 'Corrected journal entry', what: 'The rent, on the right account.' }, io: io(GLD, ['Batch:             2026-0413', 'Debit:             rent 1200', 'Credit:            bank in transit 1200'], 'Finalized', { check: ['debit 1200 = credit 1200'], reply: 'Document JRN 00000514 is finalized.' }) })
  }

  // What logistics sends.
  const INT = 'Integration Transactions (tfgld4582m000)'
  if (s.integration === 'posted') b.step({ at: 'integration', title: 'Integration transactions posted', role: 'LN', session: INT, status: 'done', why: 'Receipts, issues and invoices of the month arrive from logistics. The mapping scheme gives each one its ledger accounts.', doc: D.integrationTransactions, finance: { step: 'Integration transactions', what: 'All of this month’s transactions from logistics.' }, io: io('Financials', ['Period:            this month'], 'Posted', { check: ['not mapped: 0', 'not posted: 0'], reply: 'All transactions are posted.' }) })
  else {
    const map = s.integration.startsWith('mapping')
    b.step({ at: 'intError', title: map ? 'Some transactions have a mapping error' : 'Some transactions have a posting error', role: 'LN', session: INT, status: 'blocked', why: map ? 'A new item group is not in the mapping scheme, so LN does not know which account to use.' : 'The accounts were found, but one of them is blocked for posting.', doc: D.integrationTransactions, io: io('Financials', ['Period:            this month', `Status:            ${map ? 'Mapping Error' : 'Posting Error'}`], map ? 'Mapping error' : 'Posting error', { check: ['14 transactions are not in the ledger'], reply: '14 transactions with errors.' }) })
    if (s.integration.endsWith('Fixed')) b.step({ at: 'integration', title: 'Cause corrected, transactions posted again', role: 'Financial controller', session: map ? 'Remap Integration Transactions (tfgld4282m100)' : INT, status: 'done', why: map ? 'The item group is added to a new version of the scheme, the scheme is activated, and the transactions are mapped again.' : 'The ledger account is released, and the posting is repeated.', doc: D.integrationTransactions, finance: { step: 'Integration transactions', what: 'All of this month’s transactions from logistics, after the correction.' }, io: io('Financials', [map ? 'Mapping scheme:    item group added, active' : 'Ledger account:    released', `Action:            ${map ? 'remap and post' : 'post again'}`], 'Posted', { check: ['not mapped: 0', 'not posted: 0'], reply: 'All transactions are posted.' }) })
    else open.push(`14 integration transactions with ${map ? 'mapping' : 'posting'} errors`)
  }

  // Bank.
  if (s.bank === 'matched') b.step({ at: 'bank', title: 'Bank statement converted, matched and posted', role: 'Cash management', session: 'Match Electronic Bank Statements (tfcmg5210m000)', status: 'done', why: 'The file from the bank is converted (tfcmg5202m000), each line is matched, and the result is posted (tfcmg5210m100).', doc: D.bankStatements, finance: { step: 'Bank statement', what: 'The rent has left the bank account.' }, io: io(CMG, ['Statement:         43', 'Line 3:            −1200, rent'], 'Posted', { check: ['line 3 matches JRN 00000512'], reply: 'The statement is posted.' }) })
  else {
    b.step({ at: 'bankOpen', title: 'A line of the bank statement has no match', role: 'LN', session: 'Match Electronic Bank Statements (tfcmg5210m000)', status: 'blocked', why: 'The text of the bank says only “SEPA 88417”, and no rule recognizes it.', doc: D.bankStatements, io: io(CMG, ['Statement:         43', 'Line 3:            −1200, SEPA 88417'], 'Not matched', { check: ['matching rules: no result'], reply: '1 line is not matched.', facts: [NOTHING] }) })
    if (s.bank === 'unmatchedFixed') b.step({ at: 'bank', title: 'Line matched by hand and posted', role: 'Cash management', session: 'Electronic Bank Statement Matching Results (tfcmg2500m100)', status: 'done', why: 'The clerk recognizes the rent by its amount and date, and links the line to it.', doc: D.bankStatements, finance: { step: 'Bank statement', what: 'The rent has left the bank account.' }, io: io(CMG, ['Statement:         43, line 3', 'Match with:        the rent'], 'Posted', { reply: 'The statement is posted.' }) })
    else open.push('a bank statement line without a match')
  }

  const AC = 'Fixed Assets'
  if (s.depreciation === 'forgotten') {
    b.step({ at: 'assets', title: 'Depreciation has not been run', role: 'Asset accountant', session: 'Asset Book Depreciation (tffam1215m000)', status: 'stopped', why: 'Machines have lost value this month, but the cost is not in the books yet.', doc: D.depreciation, io: io(AC, ['Asset book:        company', 'Period:            this month', 'Run:               no'], 'Not run', { facts: [NOTHING] }) })
    open.push('depreciation that has not been run')
  } else b.step({ at: 'assets', title: 'Depreciation of 250 calculated and posted', role: 'Asset accountant', session: 'Asset Book Depreciation (tffam1215m000)', status: 'done', why: 'Each asset book calculates its own depreciation, so one asset can follow different rules for tax and for reporting.', doc: D.depreciation, finance: { step: 'Depreciation', what: 'The month’s share of the cost of machines and equipment.' }, io: io(AC, ['Asset book:        company', 'Period:            this month'], 'Posted', { check: ['assets in use: 48'], reply: 'Depreciation is posted.' }) })

  if (s.currency === 'differences') b.step({ at: 'currency', title: 'Currency differences calculated', role: 'Accountant', session: 'Calculate Currency Differences (tfgld5201m000)', status: 'done', why: 'An open supplier invoice of 1,000 euros was booked at 1.10 and is worth 1.15 on the last day: a loss of 50 that nobody has paid yet. Differences on invoices that have been paid are written off with tfacp2240m000 and tfacr2250m000.', doc: D.closePeriods, finance: { step: 'Currency differences', what: 'An unrealized loss of 50.' }, io: io(GLD, ['Date:              last day of the month', 'Open invoice:      EUR 1000 at 1.10'], 'Calculated', { check: ['rate on the last day: 1.15', '1150 − 1100 = 50'], reply: 'The differences are posted.' }) })

  if (s.intercompany !== 'none') {
    const ok = s.intercompany === 'agrees'
    b.step({ at: 'interco', title: ok ? 'Entry for a sister company posted in both' : 'No relation to the sister company is set up', role: ok ? 'LN' : 'Accountant', session: 'Inter-Company Relations (tfgld0515m000)', status: ok ? 'done' : 'blocked', why: ok ? 'Part of the rent belongs to another company of the group. LN posts it in both companies and uses the relation between them to keep each one in balance.' : 'Part of the rent belongs to another company of the group. Without a relation LN has no account for what the two owe each other, so the entry cannot be posted.', doc: D.companies, finance: ok ? { step: 'Intercompany entry', what: 'What one company owes the other, in the books of both.' } : undefined, io: io(GLD, ['From company:      1000', 'To company:        1100', 'Amount:            500'], ok ? 'Posted in both' : 'Not posted', { check: [ok ? 'relation 1000 → 1100: accounts found' : 'relation 1000 → 1100: missing'], reply: ok ? 'The entry is posted in both companies.' : 'No inter-company relation was found.' }) })
    if (!ok) open.push('an intercompany entry without a relation')
  }

  // Goods received, not invoiced.
  const differs = s.grni !== 'agrees'
  b.step({ at: 'grni', title: differs ? 'Goods received, not invoiced: ledger and logistics differ' : 'Goods received, not invoiced: checked', role: 'Accountant', session: 'GRNI checklist (tfgld4495m200)', status: differs ? 'blocked' : 'done', why: differs ? 'Receipts without an invoice add up to 400 in logistics, but the ledger account shows 460. Somebody posted 60 to it by hand.' : 'Receipts that nobody has billed yet are a debt. The list from logistics is compared with the ledger account, and both show 400.', doc: D.grni, io: io('Financials', ['Integration period: closed first', 'Receipts without an invoice: 400'], differs ? 'Difference 60' : 'Agrees', { check: [`ledger account: ${differs ? 460 : 400}`, `difference: ${differs ? 60 : 0}`], reply: differs ? 'The balances do not agree.' : 'The balances agree.', facts: [NOTHING] }) })
  if (s.grni === 'differsFixed') b.step({ at: 'grni', title: 'Manual posting corrected', role: 'Accountant', session: 'Reverse Entry (tfgld1295m000)', status: 'done', why: 'The entry of 60 is reversed. This account should only get postings from logistics, so it is blocked for manual entries from now on.', doc: D.grni, finance: { step: 'Correction of the GRNI account', what: 'The manual entry of 60 is reversed.' }, io: io(GLD, ['Document:          the manual entry of 60'], 'Agrees', { check: ['400 = 400'], reply: 'The balances agree.' }) })
  else if (differs) open.push('a difference of 60 in goods received, not invoiced')

  // Close.
  if (open.length) {
    facts.blockedAt = 'close'
    b.step({ at: 'subledgers', title: 'The period cannot be closed', role: 'Financial controller', session: 'Close Periods (tfgld1206m000)', status: 'blocked', why: `Still open: ${open.join('; ')}.`, doc: D.closePeriods, simplified: 'LN refuses some of these by itself. Others, such as a forgotten depreciation, only a person with a checklist notices.', io: io(GLD, ['Period:            this month', 'Close:             ACP, ACR, CMG'], 'Not closed', { check: open.map((o) => `open: ${o}`), reply: 'The period stays open.', facts: [NOTHING] }) })
    return stop('blocked', `The period cannot be closed yet. Still open: ${open.join('; ')}.`)
  }
  if (s.order === 'ledgerFirst') b.step({ at: 'wrongOrder', title: 'General Ledger cannot be closed first', role: 'LN', session: 'Close Periods (tfgld1206m000)', status: 'blocked', why: 'Accounts Payable, Accounts Receivable and Cash Management still post to the ledger. They have to be closed before it.', doc: D.closePeriods, io: io(GLD, ['Period:            this month', 'Close:             GLD'], 'Refused', { check: ['ACP: open', 'ACR: open', 'CMG: open'], reply: 'Close the other modules first.', facts: [NOTHING] }) })
  b.step({ at: 'subledgers', title: 'Payables, receivables and cash closed', role: 'Financial controller', session: 'Close Periods (tfgld1206m000)', status: 'done', why: 'The modules that feed the ledger are closed first, so nothing new can arrive while the ledger is being checked.', doc: D.closePeriods, io: io(GLD, ['Period:            this month', 'Close:             ACP, ACR, CMG'], 'Closed', { check: ['no unfinished batches'], reply: 'The modules are closed.', facts: [NOTHING] }) })
  b.step({ at: 'close', title: 'General Ledger closed', role: 'Financial controller', session: 'Close Periods (tfgld1206m000)', status: 'done', why: 'The period now has the status Closed. It can still be reopened; only Finally Closed is permanent.', doc: D.closePeriods, io: io(GLD, ['Period:            this month', 'Close:             GLD'], 'Closed', { check: ['ACP, ACR, CMG: closed', 'all batches: finalized'], change: ['Period status:     Closed'], reply: 'The period is closed.', facts: [NOTHING] }) })
  facts.history = true
  b.step({ at: 'report', title: 'Trial balance and statements printed', role: 'Accountant', status: 'done', why: 'Totals per ledger account, then the balance sheet and the income statement.', doc: D.closePeriods, io: io(GLD, ['Period:            this month'], 'Printed', { check: ['debits = credits'], reply: 'The statements are printed.', facts: [NOTHING] }) })

  if (s.late !== 'none') {
    const again = s.late === 'reopened'
    b.step({ at: 'late', title: again ? 'A large late invoice: the period is reopened' : 'A late transaction moves to the next period', role: again ? 'Financial controller' : 'LN', session: again ? 'Close Periods (tfgld1206m000)' : undefined, status: 'info', why: again ? 'The status is Closed, not Finally Closed, so the period can be opened again. The invoice is posted, the period is closed once more, and the statements are printed again.' : 'A receipt from last month reaches Financials after the close. Closed Period Handling decides what happens: post in the current period, in the next open period, or reopen. Here it goes to the next open period.', doc: D.closePeriods, finance: { step: 'Late transaction', what: again ? 'Posted in the period it belongs to.' : 'Posted in the next open period.' }, io: io(GLD, ['Transaction date:  last month', `Period status:     ${again ? 'Closed → Open → Closed' : 'Closed'}`], again ? 'Reopened' : 'Next period', { check: [again ? 'status is not Finally Closed' : 'Closed Period Handling: next open period'], reply: again ? 'The period is closed again.' : 'The transaction is posted in the next period.' }) })
  }

  if (s.yearEnd !== 'no') {
    b.step({ at: 'year', title: 'Provisional closing of the year', role: 'Financial controller', session: 'Provisional Year Closing (tfgld6201m000)', status: 'done', why: 'Opening balances of the new year are created while the old year can still change. The run can be repeated after each correction.', doc: D.yearEnd, finance: { step: 'Opening balances', what: 'Balance sheet accounts go to the new year; the result goes to equity.' }, io: io(GLD, ['Year:              this year', 'Type:              provisional'], 'Provisional', { check: ['every period of the year: closed'], reply: 'Opening balances are created.' }) })
    if (s.yearEnd === 'final') b.step({ at: 'final', title: 'All periods finally closed', role: 'Financial controller', session: 'Close Periods (tfgld1206m000)', status: 'done', why: 'The auditor has signed. Finally Closed cannot be undone, and each period needs the ones before it to be finally closed too.', doc: D.yearEnd, io: io(GLD, ['Periods:           1 to 12', 'Status:            Finally Closed'], 'Finally closed', { check: ['previous periods: finally closed', 'audit: signed'], reply: 'The periods are finally closed.', facts: [NOTHING] }) })
  }
  if (s.group) b.step({ at: 'group', title: 'Balances sent to the group company', role: 'Group accountant', session: 'Finance Company Parameters (tfgld0503m000)', status: 'done', why: 'The parameters say which group company this company belongs to. Its balances are transferred there, converted to the currency of the group, and business between the companies is taken out.', doc: D.companies, simplified: 'The transfer and the eliminations are several steps in LN; here they are one.', finance: { step: 'Group figures', what: 'Balances in the group company, not in this one.' }, io: io('Group company', ['Company:           1000', 'Group company:     9000'], 'Consolidated', { check: ['the period is closed in every company', 'intercompany balances agree'], reply: 'The balances are in the group company.' }) })

  return stop('complete', s.group ? 'Record to report complete: the period is closed, and its figures are in the group company.' : s.yearEnd === 'final' ? 'Record to report complete: the year is finally closed and cannot be reopened.' : s.yearEnd === 'provisional' ? 'Record to report complete: the year is provisionally closed and can still be corrected.' : s.late === 'nextPeriod' ? 'The period is closed. A late transaction is in the next one.' : 'Record to report complete: the period is closed and reported.')
}

const v = (s: Values) => s as unknown as R2RSettings
const ready = (s: Values) => {
  const x = v(s)
  return x.entry !== 'notFinalized' && ['posted', 'mappingFixed', 'postingFixed'].includes(x.integration) && x.bank !== 'unmatched' && x.grni !== 'differs' && x.depreciation === 'posted' && x.intercompany !== 'missing'
}

export const R2R_DEF: ProcessDef = {
  id: 'r2r',
  name: 'Record to report',
  summary: 'From journals and integration transactions to a closed period.',
  usual: { ...DEFAULT_R2R },
  fields: [
    { key: 'entry', group: 'Transactions', label: 'Journal entry', options: [['right', 'Right, and finalized'], ['reversed', 'On the wrong account'], ['notFinalized', 'Batch not finalized']] },
    { key: 'integration', group: 'Transactions', label: 'Integration transactions', options: [['posted', 'All posted'], ['mapping', 'Mapping error'], ['mappingFixed', 'Mapping error, then remapped'], ['posting', 'Posting error'], ['postingFixed', 'Posting error, then repeated']] },
    { key: 'bank', group: 'Transactions', label: 'Bank statement', options: [['matched', 'Every line matches'], ['unmatched', 'One line without a match'], ['unmatchedFixed', 'No match, then by hand']] },
    { key: 'depreciation', group: 'Closing work', label: 'Depreciation', options: [['posted', 'Posted'], ['forgotten', 'Not run']] },
    { key: 'currency', group: 'Closing work', label: 'Open invoice in euros', options: [['none', 'None'], ['differences', 'The rate has changed']] },
    { key: 'intercompany', group: 'Closing work', label: 'Entry for a sister company', options: [['none', 'None'], ['agrees', 'Posted in both'], ['missing', 'Relation not set up']] },
    { key: 'grni', group: 'Closing work', label: 'Goods received, not invoiced', options: [['agrees', 'Ledger and logistics agree'], ['differs', 'They differ by 60'], ['differsFixed', 'They differ, then corrected']] },
    { key: 'order', group: 'Closing', label: 'What is closed first', options: [['right', 'Payables, receivables, cash'], ['ledgerFirst', 'The General Ledger']], when: ready },
    { key: 'late', group: 'Closing', label: 'After the close', options: [['none', 'Nothing arrives'], ['reopened', 'A large late invoice'], ['nextPeriod', 'A small late receipt']], when: ready },
    { key: 'yearEnd', group: 'Closing', label: 'End of the year', options: [['no', 'No, a normal period'], ['provisional', 'Provisional closing'], ['final', 'Final closing']], when: ready },
    { key: 'group', group: 'Closing', label: 'Group company', options: [['false', 'Not needed'], ['true', 'Consolidated']], when: ready },
  ],
  map: {
    lanes: ['Accountant', 'Integration', 'Cash management', 'Fixed assets', 'Controller', 'Group'],
    nodes: [
      { id: 'journal', label: 'Journal entry', icon: SquarePen, lane: 0, col: 0, main: true },
      { id: 'finalize', label: 'Finalize the batch', icon: Stamp, lane: 0, col: 1, main: true },
      { id: 'reverse', label: 'Reversal', icon: RotateCcw, lane: 0, col: 2 },
      { id: 'intError', label: 'Error in posting', icon: AlertTriangle, lane: 1, col: 2 },
      { id: 'integration', label: 'Integration transactions', icon: Waypoints, lane: 1, col: 3, main: true },
      { id: 'bankOpen', label: 'No match', icon: FileSearch, lane: 2, col: 3 },
      { id: 'bank', label: 'Bank statement', icon: Landmark, lane: 2, col: 4, main: true },
      { id: 'assets', label: 'Depreciation', icon: TrendingDown, lane: 3, col: 4, main: true },
      { id: 'currency', label: 'Currency differences', icon: Coins, lane: 0, col: 5 },
      { id: 'interco', label: 'Sister company', icon: ArrowLeftRight, lane: 5, col: 5 },
      { id: 'grni', label: 'Not invoiced yet', icon: PackageSearch, lane: 0, col: 6, main: true },
      { id: 'wrongOrder', label: 'Wrong order', icon: CalendarX, lane: 4, col: 6 },
      { id: 'subledgers', label: 'Close ACP, ACR, CMG', icon: Lock, lane: 4, col: 7, main: true },
      { id: 'close', label: 'Close the ledger', icon: CalendarCheck, lane: 4, col: 8, main: true },
      { id: 'report', label: 'Statements', icon: BarChart3, lane: 0, col: 8, main: true },
      { id: 'late', label: 'Late transaction', icon: CalendarClock, lane: 4, col: 9 },
      { id: 'year', label: 'Provisional year end', icon: Layers, lane: 4, col: 10 },
      { id: 'final', label: 'Finally closed', icon: Lock, lane: 4, col: 11 },
      { id: 'group', label: 'Group company', icon: Building2, lane: 5, col: 11 },
    ],
  },
  cases: [
    { id: 'reversed', group: 'Transactions', title: 'Entry on the wrong account', what: 'Reversed once, then entered again.', set: { entry: 'reversed' } },
    { id: 'notFinalized', group: 'Transactions', title: 'Batch not finalized', what: 'The period cannot be closed.', set: { entry: 'notFinalized' } },
    { id: 'mapping', group: 'Transactions', title: 'Mapping error', what: 'An item group is missing in the scheme.', set: { integration: 'mapping' } },
    { id: 'remapped', group: 'Transactions', title: 'Transactions remapped', what: 'After the scheme has been corrected.', set: { integration: 'mappingFixed' } },
    { id: 'posting', group: 'Transactions', title: 'Posting error', what: 'The ledger account is blocked.', set: { integration: 'posting' } },
    { id: 'reposted', group: 'Transactions', title: 'Posting repeated', what: 'The account is released first.', set: { integration: 'postingFixed' } },
    { id: 'bank', group: 'Transactions', title: 'Bank line without a match', what: 'The text does not name the payment.', set: { bank: 'unmatched' } },
    { id: 'bankFixed', group: 'Transactions', title: 'Bank line matched by hand', what: 'By amount and date.', set: { bank: 'unmatchedFixed' } },
    { id: 'assets', group: 'Closing work', title: 'Depreciation forgotten', what: 'A cost is missing from the month.', set: { depreciation: 'forgotten' } },
    { id: 'currency', group: 'Closing work', title: 'Currency differences', what: 'An open invoice is worth more in dollars now.', set: { currency: 'differences' } },
    { id: 'interco', group: 'Closing work', title: 'Entry for a sister company', what: 'LN posts it in both companies.', set: { intercompany: 'agrees' } },
    { id: 'noRelation', group: 'Closing work', title: 'Sister company not set up', what: 'The entry cannot be posted.', set: { intercompany: 'missing' } },
    { id: 'grni', group: 'Closing work', title: 'GRNI does not agree', what: 'Somebody posted to the account by hand.', set: { grni: 'differs' } },
    { id: 'grniFixed', group: 'Closing work', title: 'GRNI corrected', what: 'The manual entry is reversed.', set: { grni: 'differsFixed' } },
    { id: 'order', group: 'Closing', title: 'Ledger closed first', what: 'LN refuses: the other modules still post.', set: { order: 'ledgerFirst' } },
    { id: 'reopened', group: 'Closing', title: 'Period reopened', what: 'Possible while it is not finally closed.', set: { late: 'reopened' } },
    { id: 'next', group: 'Closing', title: 'Late transaction in the next period', what: 'Closed Period Handling decides.', set: { late: 'nextPeriod' } },
    { id: 'provisional', group: 'Closing', title: 'Provisional year end', what: 'It can be repeated after corrections.', set: { yearEnd: 'provisional' } },
    { id: 'final', group: 'Closing', title: 'Final year end', what: 'It cannot be undone.', set: { yearEnd: 'final' } },
    { id: 'group', group: 'Closing', title: 'Consolidation', what: 'Balances go to the group company.', set: { group: true } },
    { id: 'hard', group: 'Closing', title: 'A hard close', what: 'Errors in posting, bank and GRNI, all solved, then year end and group.', set: { entry: 'reversed', integration: 'mappingFixed', bank: 'unmatchedFixed', grni: 'differsFixed', currency: 'differences', intercompany: 'agrees', order: 'ledgerFirst', late: 'reopened', yearEnd: 'final', group: true } },
  ],
}
