import type { DocLink } from '../explorer/types'

const LN = 'https://docs.infor.com/ln'

/** Infor's own documentation pages that this explorer follows, plus one outside source for history. */
export const LN_DOCS = {
  salesProcedure: { label: 'Infor LN: Sales order procedure', url: `${LN}/10.8/en-us/lnolh/salessoug/tdom000055.html` },
  blocking: { label: 'Infor LN: Blocking sales orders', url: `${LN}/10.8/en-us/lnolh/salessoug/tdomsls09410.html` },
  purchaseProcedure: { label: 'Infor LN: Purchase order procedure', url: `${LN}/10.8/en-us/lnolh/procpoug/tdom000040.html` },
  matchApprove: { label: 'Infor LN: Match and approve purchase invoices', url: `${LN}/10.6/en-us/lnolh/help/tf/onlinemanual/000106.html` },
  finIntegration: { label: 'Infor LN: Financial integrations overview', url: `${LN}/10.8/en-us/lnolh/tfgldug/tfint400000.html` },
  product: { label: 'Infor: LN product page and history', url: 'https://www.infor.com/products/ln' },
  baanWiki: { label: 'Wikipedia: Baan Corporation (not an Infor source)', url: 'https://en.wikipedia.org/wiki/Baan_ERP' },
} satisfies Record<string, DocLink>
