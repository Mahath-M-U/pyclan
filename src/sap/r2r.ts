import { AlertTriangle, ArrowLeftRight, BadgeCheck, BarChart3, Building2, CalendarCheck, CalendarX, CircleSlash, Coins, FilePen, FileSearch, Hourglass, Landmark, Layers, ListChecks, Lock, RotateCcw, Scale, SquarePen, Stamp, TrendingDown } from 'lucide-react'
import type { ProcessDef, Values } from '../process/types'
import { SAP_DOCS } from './docs'
import { io, NO_POSTING, openBook } from './model'
import type { ProcessResult } from './model'

/** Record to report: from single journal entries to a closed period, financial statements and the group. */

export type R2RSettings = {
  entry: 'right' | 'unbalanced' | 'parked' | 'wrongAccount'
  approval: 'notNeeded' | 'approved' | 'reworked' | 'rejected'
  period: 'open' | 'closed' | 'moved'
  bank: 'matched' | 'unmatched' | 'unmatchedFixed'
  depreciation: 'posts' | 'error' | 'errorFixed'
  accrual: 'none' | 'reversed' | 'forgotten'
  grir: 'clear' | 'open'
  currency: 'none' | 'loss' | 'gain' | 'noRate'
  intercompany: 'none' | 'agrees' | 'difference' | 'differenceFixed'
  yearEnd: 'no' | 'yes' | 'audit'
  group: boolean
}

export const DEFAULT_R2R: R2RSettings = {
  entry: 'right',
  approval: 'notNeeded',
  period: 'open',
  bank: 'matched',
  depreciation: 'posts',
  accrual: 'none',
  grir: 'clear',
  currency: 'none',
  intercompany: 'none',
  yearEnd: 'no',
  group: false,
}

const RENT = 1200
const DEPRECIATION = 250
const ACCRUAL = 300
const ACTUAL = 310
const GRIR = 400
const SOLD = 500
const AUDIT = 80

export function runR2R(s: R2RSettings): ProcessResult {
  const b = openBook('r2r')
  const D = SAP_DOCS
  const GL = 'General ledger (FI-GL)'
  const facts = { deliveredQty: 0, billedAmount: 0, paid: false, blockReasons: [] as string[], released: false, openQty: 0 }
  const stop = (outcome: ProcessResult['outcome'], summary: string) => b.close(outcome, summary, facts)
  /** What still stands in the way of closing. */
  const open: string[] = []
  const entry = ['Company code:      1710', 'Posting date:      28 of the month', `Debit:             Operating expenses ${RENT}`, `Credit:            Bank clearing ${RENT}`, 'Text:              Rent']

  if (s.entry === 'unbalanced')
    b.step({ at: 'entryError', title: 'Entry does not balance', role: 'Accountant', transaction: 'FB50', status: 'blocked', why: 'Debits and credits must be equal in every entry. The credit side was typed as 1,020 instead of 1,200, so SAP does not post it. The accountant corrects the amount.', doc: D.r2r, io: io(GL, [`Debit:             Operating expenses ${RENT}`, 'Credit:            Bank clearing 1020'], 'Not posted', { check: ['debit 1200 − credit 1020 = 180'], reply: 'The balance is not zero: 180.', facts: [NO_POSTING] }) })
  if (s.entry === 'parked')
    b.step({ at: 'parked', title: 'Entry is parked until the receipt is found', role: 'Accountant', transaction: 'FBV1', status: 'info', why: 'The landlord’s invoice is missing. Parking saves the entry with a number, without posting it. Parked entries are listed before the close, because each one is a cost that is not in the books yet.', doc: D.journalWorkflow, io: io(GL, entry, 'Parked', { reply: 'Document 0100000400 was parked.', facts: [NO_POSTING] }) })

  if (s.period !== 'open') {
    b.step({ at: 'period', title: 'The posting period is closed', role: 'System', transaction: 'FB50', status: 'blocked', why: 'The entry is dated in last month, and that month has been closed. The posting period variant says for each account type which periods are open.', doc: D.periods, io: io(GL, ['Posting date:      28 of last month'], 'Not posted', { check: ['open for G/L accounts: this month only'], reply: 'Posting period is not open.', facts: [NO_POSTING] }) })
    if (s.period === 'closed') return stop('blocked', 'The entry cannot post in a closed period. It needs a date in an open one, or finance must open the period for a chosen group of users.')
    b.step({ at: 'period', title: 'Entry moved to the open period', role: 'Accountant', status: 'done', why: 'The amount is small, so the cost is shown in this month. Reopening a reported month is only worth it for something that changes the picture.', doc: D.periods, io: io(GL, ['Posting date:      today'], 'Changed', { check: ['this month is open'], facts: [NO_POSTING] }) })
  }

  if (s.approval !== 'notNeeded') {
    const ask = (title: string, status: 'done' | 'info' | 'stopped', why: string, code: string, reply: string) =>
      b.step({ at: 'approve', title, role: 'Reviewer', app: 'Verify General Journal Entries', status, why, doc: D.journalWorkflow, io: io(GL, ['Journal entry:     0100000400', `Amount:            ${RENT}`], code, { check: ['the reviewer is not the person who entered it'], reply, facts: [NO_POSTING] }) })
    if (s.approval === 'rejected') {
      ask('Reviewer rejects the entry', 'stopped', 'The rent was already posted by a recurring entry, so this one would count it twice. The requester sees the comment, and the entry is never posted.', 'Rejected', 'The journal entry was rejected.')
      return stop('stopped', 'The reviewer rejected the entry, so it never reached the ledger.')
    }
    if (s.approval === 'reworked') ask('Reviewer sends the entry back', 'info', 'The text does not say which month the rent is for. The requester changes it and submits it again, which starts the workflow from the beginning.', 'Sent back', 'The journal entry was sent back to the requester.')
    ask('Reviewer approves the entry', 'done', 'Somebody other than the person who entered it checks amount, account and receipt. Only then is it posted.', 'Approved', 'The journal entry was approved.')
  }

  const wrong = s.entry === 'wrongAccount'
  const account = wrong ? 'Office equipment' : 'Operating expenses'
  b.step({
    at: 'entry',
    title: wrong ? 'Rent posted to the wrong account' : 'Journal entry posted',
    role: 'Accountant',
    transaction: s.entry === 'parked' ? 'FBV0' : 'FB50',
    status: wrong ? 'info' : 'done',
    why: wrong ? 'The entry balances and posts, but the rent is now an asset. SAP cannot see that: the rule about debits and credits says nothing about the right account.' : `${s.entry === 'parked' ? 'The receipt has arrived, so the parked entry is posted. ' : ''}The entry is in the Universal Journal, where finance and controlling read the same line items.`,
    doc: D.r2r,
    makes: ['Journal entry', '0100000400', `Rent, ${RENT}`],
    posts: [wrong ? 'Rent, wrong account' : 'Rent', [account, RENT, 0], ['Bank clearing', 0, RENT]],
    io: io(GL, wrong ? entry.map((l) => l.replace('Operating expenses', 'Office equipment')) : entry, 'Posted', { check: [`debit ${RENT} = credit ${RENT}`, 'the posting period is open'], reply: 'Document 0100000400 was posted in company code 1710.' }),
  })
  if (wrong) {
    b.step({ at: 'reverse', title: 'Wrong entry reversed', role: 'Accountant', transaction: 'FB08', status: 'done', why: 'A posted entry is never changed or deleted. The reversal posts the opposite and gives a reason, so an auditor can follow both.', makes: ['Journal entry', '0100000401', 'Reverses 0100000400'], posts: ['Reversal', ['Bank clearing', RENT, 0], ['Office equipment', 0, RENT]], io: io(GL, ['Document:          0100000400', 'Reversal reason:   01 (reversal in current period)'], 'Reversed', { check: ['the period of the original is still open'], reply: 'Document 0100000401 was posted.' }) })
    b.step({ at: 'entry', title: 'Rent posted to the right account', role: 'Accountant', transaction: 'FB50', status: 'done', why: 'The corrected entry gets a number of its own.', doc: D.r2r, makes: ['Journal entry', '0100000402', `Rent, ${RENT}`], posts: ['Rent', ['Operating expenses', RENT, 0], ['Bank clearing', 0, RENT]], io: io(GL, entry, 'Posted', { reply: 'Document 0100000402 was posted.' }) })
  }

  // Bank.
  const settle = { posts: ['Bank statement', ['Bank clearing', RENT, 0], ['Bank', 0, RENT]] as ['Bank statement', ['Bank clearing', number, number], ['Bank', number, number]] }
  const matched = s.bank === 'matched'
  if (matched)
    b.step({ at: 'bank', title: 'Bank statement matches the books', role: 'System', transaction: 'FF_5', status: 'done', why: 'The statement is imported, and rules match each line with an open item. The clearing account goes back to zero.', doc: D.bankStatement, ...settle, io: io('Bank accounting (FI-BL)', ['Bank statement:    0043', `Item 3:            −${RENT}, rent`], 'Matched', { check: [`open item in bank clearing: ${RENT}`], reply: 'Statement 0043: 1 of 1 items posted.' }) })
  else {
    b.step({ at: 'bankOpen', title: 'A bank statement item finds no match', role: 'System', transaction: 'FF_5', status: 'blocked', why: 'The bank’s text does not name the rent, so no rule fits. The money has left the account, but the books still show it as on its way.', doc: D.bankStatement, io: io('Bank accounting (FI-BL)', ['Bank statement:    0043', `Item 3:            −${RENT}, “SEPA 88417”`], 'Not matched', { check: ['rules: no open item found'], reply: 'Statement 0043: 1 item needs to be processed by hand.', facts: [NO_POSTING] }) })
    if (s.bank === 'unmatchedFixed') b.step({ at: 'bankOpen', title: 'Item assigned by hand', role: 'Cash accountant', app: 'Reprocess Bank Statement Items', status: 'done', why: 'The accountant finds the rent by its amount and date and assigns the item. A new rule will catch it next month.', doc: D.bankStatement, ...settle, io: io('Bank accounting (FI-BL)', ['Bank statement:    0043, item 3', 'Assign to:         document of the rent'], 'Matched', { reply: 'The item was posted.' }) })
    else open.push(`${RENT} in bank clearing`)
  }

  // Closing work.
  b.step({ at: 'subledger', title: 'Subledgers are closed first', role: 'Close manager', app: 'Manage Posting Periods', status: 'done', why: 'Customers, suppliers and materials are closed for the month, so that no late invoice moves the figures. The general ledger stays open for the closing entries.', doc: D.periods, io: io(GL, ['Account types:     customers, suppliers, materials', 'Open period:       next month'], 'Closed', { change: ['General ledger:    this month stays open'], reply: 'Posting periods were changed.', facts: [NO_POSTING] }) })

  if (s.depreciation !== 'posts')
    b.step({ at: 'assetError', title: 'Depreciation run ends with an error', role: 'System', transaction: 'AFAB', status: 'blocked', why: 'One machine belongs to a cost centre that was locked last week, so its depreciation has no place to go. The test run shows this before anything is posted.', doc: D.depreciation, io: io('Asset accounting (FI-AA)', ['Company code:      1710', 'Test run:          yes'], 'Error list', { check: ['asset 1000042: cost centre 17101301 is locked'], reply: '1 asset with errors.', facts: [NO_POSTING] }) })
  if (s.depreciation === 'error') open.push('depreciation not posted')
  else b.step({ at: 'assets', title: `Depreciation of ${DEPRECIATION} posted`, role: 'Asset accountant', transaction: 'AFAB', status: 'done', why: `${s.depreciation === 'errorFixed' ? 'The machine is moved to an active cost centre and the run is repeated. ' : ''}The run posts this month’s share of the cost of machines and equipment.`, doc: D.depreciation, makes: ['Journal entry', '0100000410', `Depreciation, ${DEPRECIATION}`], posts: ['Depreciation', ['Depreciation expense', DEPRECIATION, 0], ['Accumulated depreciation', 0, DEPRECIATION]], io: io('Asset accounting (FI-AA)', ['Company code:      1710', 'Test run:          no'], 'Posted', { check: ['error list: empty'], reply: 'Depreciation was posted.' }) })

  if (s.accrual !== 'none') b.step({ at: 'accrual', title: `Electricity accrued: ${ACCRUAL}`, role: 'Accountant', transaction: 'FBS1', status: 'done', why: 'The electricity was used this month, but the bill comes next month. An estimate is posted now, with a date on which it is to be reversed.', doc: D.accruals, makes: ['Accrual', '0100000411', `Electricity, ${ACCRUAL}, reverse on day 1`], posts: ['Accrual', ['Operating expenses', ACCRUAL, 0], ['Accrued liabilities', 0, ACCRUAL]], io: io(GL, [`Amount:            ${ACCRUAL} (estimate)`, 'Reversal date:     day 1 of next month'], 'Posted', { reply: 'Document 0100000411 was posted.' }) })

  if (s.grir === 'open') b.step({ at: 'grir', title: `Goods received but not invoiced: ${GRIR}`, role: 'Accountant', transaction: 'F.19', status: 'done', why: 'GR/IR shows a credit, because goods came and the invoice did not. For the balance sheet it is moved to an account that says what it is: a debt without an invoice. The posting is taken back on the first day of the next month.', doc: D.grir, makes: ['Journal entry', '0100000412', `GR/IR regrouped, ${GRIR}`], posts: ['GR/IR regrouped', ['GR/IR clearing', GRIR, 0], ['Goods not yet invoiced', 0, GRIR]], io: io(GL, ['GR/IR account:     credit balance', 'Lines:             1, delivery of 24 of the month'], 'Regrouped', { check: ['no invoice posted by the key date'], reply: 'Document 0100000412 was posted.', facts: [['The balance before', 'It was built up by goods receipts outside this run']] }) })

  const fx = s.currency === 'loss' ? 50 : s.currency === 'gain' ? -40 : 0
  if (s.currency === 'noRate') {
    b.step({ at: 'fxError', title: 'Currency valuation stops: a rate is missing', role: 'System', transaction: 'FAGL_FCV', status: 'blocked', why: 'An open supplier invoice of 1,000 euros has to be valued at the rate of the last day, and nobody has entered that rate.', doc: D.currency, io: io(GL, ['Key date:          last day of the month', 'Open item:         EUR 1,000'], 'Not valued', { check: ['rate EUR to USD on the key date: missing'], reply: 'Enter the exchange rate.', facts: [NO_POSTING] }) })
    open.push('open items in euros not valued')
  } else if (fx) {
    const amount = Math.abs(fx)
    b.step({ at: 'fx', title: `Open euro invoice valued: ${fx > 0 ? 'loss' : 'gain'} of ${amount}`, role: 'Accountant', transaction: 'FAGL_FCV', status: 'done', why: `The invoice of 1,000 euros was booked at 1.10. On the last day the rate is ${fx > 0 ? '1.15, so it costs 50 more' : '1.06, so it costs 40 less'} in dollars. The difference is unrealised: nothing has been paid yet.`, doc: D.currency, simplified: fx < 0 ? 'Some accounting rules do not let a company show unrealised gains. Then only losses are posted.' : undefined, makes: ['Journal entry', '0100000413', `Currency valuation, ${amount}`], posts: ['Currency valuation', ['Unrealised currency result', Math.max(fx, 0), Math.max(-fx, 0)], ['Payables valuation', Math.max(-fx, 0), Math.max(fx, 0)]], io: io(GL, ['Key date:          last day of the month', 'Open item:         EUR 1,000 at 1.10 = 1,100', `New value:         EUR 1,000 at ${fx > 0 ? '1.15 = 1,150' : '1.06 = 1,060'}`], 'Valued', { reply: 'Document 0100000413 was posted, with its reversal for next month.' }) })
  }

  const together = s.intercompany !== 'none' || s.group
  if (together) {
    b.step({ at: 'interco', title: `Sale of ${SOLD} to a sister company`, role: 'Accountant', status: 'info', why: 'Your company shows a receivable from the sister company; its books should show a payable of the same amount. Both carry the other one as trading partner, which makes them comparable.', doc: D.intercompany, makes: ['Journal entry', '0100000414', `Intercompany sale, ${SOLD}`], posts: ['Intercompany sale', ['Intercompany receivables', SOLD, 0], ['Intercompany revenue', 0, SOLD]], io: io(GL, ['Trading partner:   1720', `Amount:            ${SOLD}`], 'Posted', { reply: 'Document 0100000414 was posted.' }) })
    const differs = s.intercompany === 'difference' || s.intercompany === 'differenceFixed'
    if (differs) {
      b.step({ at: 'intercoGap', title: 'The sister company shows 450, not 500', role: 'System', app: 'Intercompany Matching and Reconciliation', status: 'blocked', why: 'The matching finds the two sides and a difference of 50. The cause can be timing, a wrong amount or the currency; here one line of the invoice was not posted on the other side.', doc: D.intercompany, io: io('Intercompany reconciliation (ICMR)', ['Company 1710:      receivable 500', 'Company 1720:      payable 450'], 'Difference 50', { check: ['same currency: yes', 'difference: 50 → transaction difference'], reply: 'The pair cannot be closed.', facts: [NO_POSTING] }) })
      if (s.intercompany === 'differenceFixed') b.step({ at: 'intercoGap', title: 'Sister company posts the missing line', role: 'Accountant of company 1720', status: 'done', why: 'The side that is wrong corrects its books. Adjusting your own right figure would only hide the mistake.', doc: D.intercompany, io: io('Intercompany reconciliation (ICMR)', ['Company 1720:      + 50, missing line'], 'Agrees', { check: ['500 = 500'], reply: 'The pair is reconciled.', facts: [['Accounting', 'Posted in company 1720, not here']] }) })
      else open.push('intercompany difference of 50')
    }
  }

  // Close.
  facts.blockReasons = open
  if (open.length) {
    b.step({ at: 'check', title: 'Closing checks find open points', role: 'Close manager', app: 'Financial Closing Cockpit', status: 'blocked', why: `The closing list still shows: ${open.join(', ')}. Closing now would report figures that are known to be wrong.`, doc: D.r2r, io: io(GL, ['Closing list:      this month'], 'Not ready', { check: open.map((o) => `open: ${o}`), reply: 'The period cannot be closed.', facts: [NO_POSTING] }) })
    return stop('blocked', `The month cannot be closed yet: ${open.join(', ')}.`)
  }
  b.step({ at: 'check', title: 'Trial balance checked', role: 'Close manager', app: 'Financial Closing Cockpit', status: 'done', why: 'Every task on the closing list is done, debits equal credits, and large changes since last month have an explanation.', doc: D.r2r, io: io(GL, ['Closing list:      this month'], 'Ready', { check: ['all tasks are finished', 'debits = credits', 'changes over 10% are explained'], reply: 'Ready to close.', facts: [NO_POSTING] }) })
  b.step({ at: 'close', title: 'Period closed', role: 'Close manager', transaction: 'OB52', app: 'Manage Posting Periods', status: 'done', why: 'The month is now closed for all accounts. From here on its figures do not move.', doc: D.periods, io: io(GL, ['Open period:       next month', 'Account types:     all'], 'Closed', { reply: 'Posting periods were changed.', facts: [NO_POSTING] }) })
  facts.released = true
  const result = () => ['Operating expenses', 'Depreciation expense', 'Unrealised currency result', 'Intercompany revenue'].reduce((n, a) => n - b.balance(a as 'Operating expenses'), 0)
  const profit = result()
  const words = (n: number) => (n < 0 ? `a loss of ${-n}` : `a profit of ${n}`)
  b.step({ at: 'report', title: 'Financial statements created', role: 'Financial accountant', transaction: 'F.01', status: 'done', why: `Balance sheet and income statement come straight from the journal. The entries of this run alone give ${words(profit)}.`, doc: D.r2r, makes: ['Financial statements', 'This month', words(profit)], io: io(GL, ['Company code:      1710', 'Period:            this month'], 'Created', { check: ['assets = liabilities + equity'], reply: 'Financial statement created.', facts: [NO_POSTING] }) })

  // Day one of the next month.
  const reversals: [string, number, 'Accrual' | 'GR/IR' | 'Currency'][] = []
  if (s.accrual === 'reversed') reversals.push([`accrual of ${ACCRUAL}`, ACCRUAL, 'Accrual'])
  if (s.grir === 'open') reversals.push([`GR/IR regrouping of ${GRIR}`, GRIR, 'GR/IR'])
  if (fx) reversals.push([`currency valuation of ${Math.abs(fx)}`, fx, 'Currency'])
  if (reversals.length) {
    const lines = reversals.flatMap(([, n, kind]): [Parameters<typeof b.balance>[0], number, number][] =>
      kind === 'Accrual'
        ? [['Accrued liabilities', n, 0], ['Operating expenses', 0, n]]
        : kind === 'GR/IR'
          ? [['Goods not yet invoiced', n, 0], ['GR/IR clearing', 0, n]]
          : [['Payables valuation', Math.max(n, 0), Math.max(-n, 0)], ['Unrealised currency result', Math.max(-n, 0), Math.max(n, 0)]],
    )
    b.step({ at: 'nextDay', title: 'Closing entries reversed on day one', role: 'System', transaction: s.accrual === 'reversed' ? 'F.81' : undefined, status: 'done', why: `These entries were only right for the last day of the month: ${reversals.map(([t]) => t).join(', ')}. They are taken back, so that the real documents can post normally.`, doc: s.accrual === 'reversed' ? D.accruals : D.currency, makes: ['Reversals', '0100000501', 'Day 1 of next month'], posts: ['Reversed on day one', ...lines], io: io(GL, ['Posting date:      day 1 of next month', ...reversals.map(([t]) => `Reverse:           ${t}`)], 'Reversed', { check: ['next month is open'], reply: 'Document 0100000501 was posted.' }) })
  }
  if (s.accrual !== 'none')
    b.step({ at: 'nextDay', title: `The electricity bill arrives: ${ACTUAL}`, role: 'Accounts payable clerk', transaction: 'FB60', status: s.accrual === 'forgotten' ? 'blocked' : 'done', why: s.accrual === 'forgotten' ? `The bill is posted in full, but nobody reversed the estimate. The cost is in the books twice: ${ACCRUAL} and ${ACTUAL}.` : `The bill is posted in full. Together with the reversal, only ${ACTUAL - ACCRUAL} stays in the new month: the difference between estimate and bill.`, doc: D.accruals, makes: ['Supplier invoice', '1900000600', `Electricity, ${ACTUAL}`], posts: ['Electricity bill', ['Operating expenses', ACTUAL, 0], ['Payables (supplier)', 0, ACTUAL]], io: io('Accounts payable (FI-AP)', ['Supplier:          17300050', `Amount:            ${ACTUAL}`], s.accrual === 'forgotten' ? 'Counted twice' : 'Posted', { check: [s.accrual === 'forgotten' ? 'accrual 0100000411: still open' : 'accrual 0100000411: reversed'], reply: 'Document 1900000600 was posted.' }) })

  if (s.yearEnd !== 'no') {
    if (s.yearEnd === 'audit') b.step({ at: 'special', title: `Auditor asks for a correction of ${AUDIT}`, role: 'Accountant', transaction: 'FB50', status: 'info', why: 'December is closed, so the correction goes into period 13. Up to four special periods keep audit entries apart from normal business, and only a few users can post there.', doc: D.periods, makes: ['Journal entry', '0100000490', `Audit correction, period 13, ${AUDIT}`], posts: ['Audit correction', ['Operating expenses', AUDIT, 0], ['Accrued liabilities', 0, AUDIT]], io: io(GL, ['Period:            13', `Amount:            ${AUDIT}`], 'Posted', { check: ['period 13 is open for this user group'], reply: 'Document 0100000490 was posted.' }) })
    b.step({ at: 'year', title: 'Balances carried forward to the new year', role: 'Close manager', transaction: 'FAGLGVTR', status: 'done', why: `Balance sheet accounts keep their balance. Income and expense accounts start the new year at zero, and their result goes to retained earnings.${s.yearEnd === 'audit' ? ' A later correction in the old year is carried forward too.' : ''}`, doc: D.carryforward, simplified: 'The carryforward does not post a normal journal entry, so the balances shown here do not change.', io: io(GL, ['Ledger:            0L', 'From, to:          this year, next year'], 'Carried forward', { check: ['a retained earnings account is assigned'], change: ['Balance sheet:     same balances in the new year', 'Income, expenses:  0 in the new year'], reply: 'Balance carryforward was carried out.', facts: [NO_POSTING] }) })
  }

  if (s.group) {
    b.step({ at: 'eliminate', title: `Sale of ${SOLD} eliminated for the group`, role: 'Group accountant', status: 'done', why: 'Seen from outside, the group has sold nothing: goods moved from one pocket to the other. Group reporting takes out the sale, the cost, the receivable and the payable. The books of the companies stay as they are.', doc: D.intercompany, simplified: 'Currency translation and profit in stock are left out.', makes: ['Group journal entry', '1000000021', `Elimination, ${SOLD}`], posts: ['Group: elimination', ['Group: revenue eliminated', SOLD, 0], ['Group: costs eliminated', 0, SOLD], ['Group: payables eliminated', SOLD, 0], ['Group: receivables eliminated', 0, SOLD]], io: io('Group reporting', ['Companies:         1710 and 1720', `Revenue, cost:     ${SOLD}`, `Receivable, payable: ${SOLD}`], 'Eliminated', { check: ['both sides are reconciled'], reply: 'Elimination was posted at group level.' }) })
    b.step({ at: 'group', title: 'Group statements released', role: 'Group accountant', status: 'done', why: 'The figures of all companies are validated, translated into the group currency, and added up after the eliminations.', doc: D.consolidation, makes: ['Group statements', 'This month', 'Released'], io: io('Group reporting', ['Consolidation group: all companies'], 'Released', { check: ['validation rules passed', 'group balance sheet balances'], reply: 'The group statements were released.', facts: [NO_POSTING] }) })
  }

  if (s.accrual === 'forgotten') return stop('open', `The month is closed, but the accrual was never reversed, so electricity costs ${ACCRUAL} too much.`)
  return stop('complete', s.group ? 'Record to report complete: the month is closed and the group statements are released.' : s.yearEnd !== 'no' ? 'Record to report complete: the year is closed and its balances are carried forward.' : `Record to report complete: the month is closed with ${words(profit)}.`)
}

const v = (s: Values) => s as unknown as R2RSettings

export const R2R_DEF: ProcessDef = {
  id: 'r2r',
  name: 'Record to report',
  summary: 'From journal entries to a closed month, statements and the group.',
  usual: DEFAULT_R2R,
  fields: [
    { key: 'entry', group: 'Journal entry', label: 'Journal entry', options: [['right', 'Right the first time'], ['unbalanced', 'Does not balance at first'], ['parked', 'Parked until the receipt is there'], ['wrongAccount', 'Posted to the wrong account']] },
    { key: 'period', group: 'Journal entry', label: 'Posting period', options: [['open', 'Open'], ['closed', 'Closed'], ['moved', 'Closed, entry moved to an open one']] },
    { key: 'approval', group: 'Journal entry', label: 'Review of the entry', options: [['notNeeded', 'Not needed'], ['approved', 'Approved'], ['reworked', 'Sent back, then approved'], ['rejected', 'Rejected']], when: (s) => v(s).period !== 'closed' },
    { key: 'bank', group: 'Closing work', label: 'Bank statement', options: [['matched', 'Everything matches'], ['unmatched', 'One item without a match'], ['unmatchedFixed', 'No match, then assigned']] },
    { key: 'depreciation', group: 'Closing work', label: 'Depreciation run', options: [['posts', 'Posts'], ['error', 'Ends with an error'], ['errorFixed', 'Error, then repeated']] },
    { key: 'accrual', group: 'Closing work', label: 'Bill that comes next month', options: [['none', 'None'], ['reversed', 'Accrued, then reversed'], ['forgotten', 'Accrued, reversal forgotten']] },
    { key: 'grir', group: 'Closing work', label: 'Goods without an invoice', options: [['clear', 'None'], ['open', '400 still in GR/IR']] },
    { key: 'currency', group: 'Closing work', label: 'Open invoice in euros', options: [['none', 'None'], ['loss', 'The euro has risen'], ['gain', 'The euro has fallen'], ['noRate', 'The exchange rate is missing']] },
    { key: 'intercompany', group: 'Closing work', label: 'Sister company', options: [['none', 'No business with it'], ['agrees', 'Both sides agree'], ['difference', 'It shows 50 less'], ['differenceFixed', 'It shows 50 less, then corrects it']] },
    { key: 'yearEnd', group: 'Year and group', label: 'End of the year', options: [['no', 'No, a normal month'], ['yes', 'Yes'], ['audit', 'Yes, with an audit correction']] },
    { key: 'group', group: 'Year and group', label: 'Group statements', options: [['false', 'Not needed'], ['true', 'Consolidated']] },
  ],
  map: {
    lanes: ['Accountant', 'Reviewer', 'Bank', 'Assets and subledgers', 'Closing', 'Group'],
    nodes: [
      { id: 'entryError', label: 'Does not balance', icon: CircleSlash, lane: 0, col: 0 },
      { id: 'parked', label: 'Parked entry', icon: Hourglass, lane: 0, col: 0 },
      { id: 'period', label: 'Closed period', icon: CalendarX, lane: 0, col: 1 },
      { id: 'approve', label: 'Review', icon: Stamp, lane: 1, col: 1 },
      { id: 'entry', label: 'Journal entry', icon: SquarePen, lane: 0, col: 2, main: true },
      { id: 'reverse', label: 'Reversal', icon: RotateCcw, lane: 0, col: 3 },
      { id: 'bank', label: 'Bank statement', icon: Landmark, lane: 2, col: 3, main: true },
      { id: 'bankOpen', label: 'No match', icon: FileSearch, lane: 2, col: 3 },
      { id: 'subledger', label: 'Close subledgers', icon: Lock, lane: 3, col: 4, main: true },
      { id: 'assetError', label: 'Run with errors', icon: AlertTriangle, lane: 3, col: 5 },
      { id: 'assets', label: 'Depreciation', icon: TrendingDown, lane: 3, col: 6, main: true },
      { id: 'accrual', label: 'Accrual', icon: FilePen, lane: 4, col: 5 },
      { id: 'grir', label: 'Regroup GR/IR', icon: Scale, lane: 4, col: 6 },
      { id: 'fx', label: 'Currency valuation', icon: Coins, lane: 4, col: 7 },
      { id: 'fxError', label: 'Missing rate', icon: Coins, lane: 4, col: 7 },
      { id: 'interco', label: 'Sister company', icon: ArrowLeftRight, lane: 5, col: 7 },
      { id: 'intercoGap', label: 'Sides differ', icon: AlertTriangle, lane: 5, col: 8 },
      { id: 'check', label: 'Closing checks', icon: ListChecks, lane: 4, col: 8, main: true },
      { id: 'close', label: 'Close the period', icon: CalendarCheck, lane: 4, col: 9, main: true },
      { id: 'report', label: 'Statements', icon: BarChart3, lane: 0, col: 9, main: true },
      { id: 'nextDay', label: 'Day one', icon: RotateCcw, lane: 0, col: 10 },
      { id: 'special', label: 'Period 13', icon: BadgeCheck, lane: 4, col: 10 },
      { id: 'year', label: 'Carry forward', icon: Layers, lane: 4, col: 11 },
      { id: 'eliminate', label: 'Elimination', icon: ArrowLeftRight, lane: 5, col: 10 },
      { id: 'group', label: 'Group statements', icon: Building2, lane: 5, col: 11 },
    ],
  },
  cases: [
    { id: 'unbalanced', group: 'Journal entry', title: 'Entry that does not balance', what: 'SAP refuses it until debit equals credit.', set: { entry: 'unbalanced' } },
    { id: 'parked', group: 'Journal entry', title: 'Parked entry', what: 'Saved without posting until the receipt is there.', set: { entry: 'parked' } },
    { id: 'wrong', group: 'Journal entry', title: 'Posted to the wrong account', what: 'It is reversed and posted again, never edited.', set: { entry: 'wrongAccount' } },
    { id: 'closed', group: 'Journal entry', title: 'Posting to a closed period', what: 'The entry is refused.', set: { period: 'closed' } },
    { id: 'moved', group: 'Journal entry', title: 'Entry moved to the open period', what: 'A small late cost goes into this month.', set: { period: 'moved' } },
    { id: 'approved', group: 'Journal entry', title: 'Entry reviewed by a second person', what: 'It posts only after approval.', set: { approval: 'approved' } },
    { id: 'rework', group: 'Journal entry', title: 'Entry sent back by the reviewer', what: 'It is changed, and the workflow starts again.', set: { approval: 'reworked' } },
    { id: 'rejected', group: 'Journal entry', title: 'Entry rejected', what: 'It never reaches the ledger.', set: { approval: 'rejected' } },
    { id: 'bank', group: 'Closing work', title: 'Bank item without a match', what: 'The clearing account is not zero, so the month stays open.', set: { bank: 'unmatched' } },
    { id: 'bankFixed', group: 'Closing work', title: 'Bank item assigned by hand', what: 'The clearing account goes back to zero.', set: { bank: 'unmatchedFixed' } },
    { id: 'assets', group: 'Closing work', title: 'Depreciation run with an error', what: 'A locked cost centre stops one asset.', set: { depreciation: 'error' } },
    { id: 'assetsFixed', group: 'Closing work', title: 'Depreciation run repeated', what: 'The asset is corrected and the run posts.', set: { depreciation: 'errorFixed' } },
    { id: 'accrual', group: 'Closing work', title: 'Cost accrued and reversed', what: 'The cost lands in the month it belongs to.', set: { accrual: 'reversed' } },
    { id: 'forgotten', group: 'Closing work', title: 'Accrual never reversed', what: 'The same cost is counted twice.', set: { accrual: 'forgotten' } },
    { id: 'grir', group: 'Closing work', title: 'Goods received, not invoiced', what: 'GR/IR is regrouped for the balance sheet.', set: { grir: 'open' } },
    { id: 'loss', group: 'Closing work', title: 'Unrealised currency loss', what: 'An open euro invoice is valued on the last day.', set: { currency: 'loss' } },
    { id: 'gain', group: 'Closing work', title: 'Unrealised currency gain', what: 'The same step, the other way.', set: { currency: 'gain' } },
    { id: 'rate', group: 'Closing work', title: 'Exchange rate missing', what: 'The valuation stops, and so does the close.', set: { currency: 'noRate' } },
    { id: 'agrees', group: 'Closing work', title: 'Sister companies agree', what: 'Receivable and payable are the same.', set: { intercompany: 'agrees' } },
    { id: 'gap', group: 'Closing work', title: 'Sister companies differ', what: 'A difference of 50 stops the close.', set: { intercompany: 'difference' } },
    { id: 'gapFixed', group: 'Closing work', title: 'Intercompany difference corrected', what: 'The side that is wrong posts the missing line.', set: { intercompany: 'differenceFixed' } },
    { id: 'year', group: 'Year and group', title: 'Year-end carryforward', what: 'The result moves to retained earnings.', set: { yearEnd: 'yes' } },
    { id: 'audit', group: 'Year and group', title: 'Audit correction in period 13', what: 'A special period keeps it apart.', set: { yearEnd: 'audit' } },
    { id: 'group', group: 'Year and group', title: 'Consolidation of the group', what: 'Sales inside the group are eliminated.', set: { intercompany: 'agrees', group: true } },
    { id: 'hard', group: 'Year and group', title: 'A hard close', what: 'Accrual, GR/IR, currency, intercompany and group in one run.', set: { bank: 'unmatchedFixed', depreciation: 'errorFixed', accrual: 'reversed', grir: 'open', currency: 'loss', intercompany: 'differenceFixed', yearEnd: 'audit', group: true } },
  ],
}
