import { py } from './kit'
import type { CodeDef, Def, StepsDef } from './kit'

const code = (module: string) => ({ kind: 'code', module }) as const satisfies Partial<CodeDef>
const steps = (module: string) => ({ kind: 'steps', module }) as const satisfies Partial<StepsDef>
const LN = 'https://docs.infor.com/ln/2026.x/en-us/lnolh'

/** Selling, buying, storing, and what the books make of it. */
export const ERP_TRADE: Def[] = [
  {
    ...steps('erp-documents'),
    topics: ['sap'],
    id: 'erp/sap-sales',
    title: 'Sales in SAP, in depth',
    summary: 'What is behind a sales order: who buys, where the price comes from, when it can be delivered, and who may have credit.',
    idea: [
      'Each order belongs to a sales area: sales organisation, distribution channel and division. Customer data, prices and rules are kept for this combination. So the same customer can have other terms in the shop than in wholesale.',
      'The price is built from condition records. The system looks from the special to the general: a price for this customer and product first, then for the price group, then the list price. Discounts, freight and tax follow in a fixed order, the pricing procedure.',
      'The available-to-promise check (ATP) looks at stock and at what is coming, and confirms a date. After that, a credit check can hold the order. Both happen while the customer is still on the phone.',
    ],
    start: 'A customer orders 20 laptops by phone',
    steps: [
      ['Find the customer', 'Business partner and sales area decide the terms.', 'Ship to Pune, send the invoice to Mumbai', 'Load the terms for wholesale and not those of the shop'],
      ['Work out the price', 'Condition records are searched from special to general.', 'Take the customer’s own price before the list price', 'Take off 5 per cent from 10 pieces upwards'],
      ['Confirm a date', 'ATP compares the wish with stock and planned receipts.', 'Promise 12 now and 8 on Friday', 'Keep a share of the stock for important customers'],
      ['Check credit', 'Open invoices and orders are compared with the limit.', 'Hold the order, because 9 000 are overdue', 'Release the order after a call with accounting'],
      ['Deliver and bill', 'Picking, goods issue, invoice.', 'Post the goods issue for 12 laptops', 'Bill two deliveries on one invoice'],
    ],
    qs: [
      ['A price in the order looks wrong. Where do you look first?', 'In the analysis of the pricing: which record was found, and which not', 'In the invoice', 'In the warehouse', 'The analysis shows each step of the search. Usually a record has expired, or belongs to another sales area.'],
      ['Who gets the goods and who pays can be two different companies. How is that solved?', 'With partner functions: sold-to, ship-to, bill-to, payer', 'With two orders', 'It is not possible', 'They come from the customer’s master data and can be changed in the order.'],
      ['Stock is short, and an important customer orders late. What helps?', 'Allocation, or a new distribution by priority', 'Deleting other orders', 'Nothing', 'Advanced ATP in S/4HANA can share out scarce stock by rules, and check other plants for you.'],
    ],
    terms: [['Sales area', 'Sales organisation, distribution channel and division together.'], ['Condition record', 'A stored price, discount or surcharge with its dates.'], ['Pricing procedure', 'The order in which prices and discounts are calculated.'], ['ATP', 'Available to promise: what can be confirmed for which date.'], ['Partner function', 'The part a business partner plays, such as payer.']],
    deep: {
      plain: 'For the customer an order is one sentence: “20 laptops, please”. The system has to answer five questions with it: Who are you? What do you pay? When can we deliver? Do we trust you with an invoice? And how do the goods get to you? This lesson takes the sentence apart.',
      like: ['Booking a flight', [['The price depends on date and card', 'Condition records'], ['“Two seats left at this price”', 'ATP'], ['“Payment refused”', 'Credit check']], 'An airline shows everyone the same page. A company has agreed something different with each big customer.'],
      example: ['20 laptops for a wholesaler', [
        ['Customer', 'Sales area wholesale, delivery to Pune.', [['Payer', 'head office Mumbai']]],
        ['Price', 'Own price, and 5 per cent for quantity.', [['Each', '$720 → $684']]],
        ['Date', 'Two confirmed schedule lines.', [['Today', '12'], ['Friday', '8']]],
        ['Credit', 'Within the limit.', [['Used', '64 %']]],
        ['Billed', 'One invoice after the second delivery.', [['Total', '$13 680']]],
      ]],
      myths: [['The price is in the product', 'In the material there is a cost. What a customer pays is decided by condition records.'], ['A confirmed date is a guess', 'It is worked out from stock, orders and lead times. It is as good as these.']],
      remember: 'Who, how much, when, on which trust, and then deliver.',
      first: ['start/erp-documents'],
      inside: [
        ['Document types', 'Standard order, rush order, returns, credit memo request. The type controls numbers, checks and what comes next.'],
        ['Item categories', 'They decide for each line: is it priced, delivered, billed, or free of charge?'],
        ['Copy control', 'It says what is taken from the order to the delivery and from there to the invoice.'],
        ['Incompletion', 'If the payment term is missing, the order is saved as incomplete and does not go to delivery.'],
      ],
      fails: [['Orders are delivered and never billed', 'A billing block, or missing data', 'Look at the billing due list each day. It is the money you have earned and not asked for.']],
      traps: [['A new condition type for each wish', 'After ten years, no one understands the price any more. Use existing ones with other records.']],
      senior: [['How do you test a new pricing procedure?', 'Take 200 real orders of last month, price them again with the new one, and explain each difference before it goes live.']],
      links: [['SAP: sales order and contract management', 'https://learning.sap.com/courses/functions-innovations-in-sap-s-4hana-sales/working-with-settlement-management_dc9ca6aa-ad79-4047-9dae-e51c9ddfc906'], ['SAP S/4HANA Sales', 'https://www.sap.com/products/erp/s4hana/features/sales.html']],
    },
  },
  {
    ...steps('erp-documents'),
    topics: ['infor'],
    id: 'erp/ln-sales',
    title: 'Sales in Infor LN, in depth',
    summary: 'Follow a machine from quotation to invoice, and see how the order type decides which steps there are.',
    idea: [
      'In LN the order type holds the procedure. It lists the activities, such as approve, release to warehousing, deliver, release to invoicing, and says for each one whether it runs by itself or a person starts it.',
      'A quotation or a contract can come first. A contract holds price and quantity for a year, and each order takes something from it. Prices come from price books and discount schedules.',
      'The sales order does not deliver. When it is released, Warehousing gets an outbound order. After the shipment the lines go to Invoicing, and from there to accounts receivable.',
    ],
    start: 'A customer asks for a quotation for a pump',
    steps: [
      ['Quote', 'An offer with price, date and chance of success.', 'Offer a pump for $1 900, valid for 30 days', 'Note that a rival has offered less'],
      ['Order', 'The accepted offer becomes an order of a certain type.', 'Turn the quotation into an order', 'Choose the order type for a return'],
      ['Release to warehousing', 'The warehouse gets an outbound order.', 'Create the outbound order for one pump', 'Check whether the pump is in stock at the promised date'],
      ['Deliver', 'Picking, shipment and papers.', 'Confirm the shipment and print the delivery note', 'Hand the pump with its serial number to the carrier'],
      ['Invoice', 'Delivered lines become an invoice.', 'Release the delivered line to Invoicing', 'Send the invoice and post the receivable'],
    ],
    qs: [
      ['An order does not move on. What do you look at first?', 'The next activity of the order, and whether it is automatic', 'The price book', 'The routing', 'If an activity is set to manual, LN waits for a person. The order shows which one is due.'],
      ['Returns need an inspection before the credit note. How do you set this up?', 'With an order type of its own for returns', 'With a note in the text field', 'With a second company', 'So each return takes the same way, whoever enters it.'],
      ['The price was wrong, and the goods are gone. What now?', 'Change prices after delivery, or send a credit note if it was invoiced', 'Change the old invoice', 'Delete the order', 'An invoice that was sent is never changed. It is corrected by another document.'],
    ],
    terms: [['Order type', 'Decides the steps an order goes through.'], ['Activity', 'One step in an order procedure.'], ['Business partner', 'A company you deal with, with roles such as sold-to and invoice-to.'], ['Price book', 'A list of prices with dates and quantities.'], ['Release', 'Handing the order on to the next department.']],
    deep: {
      plain: 'Selling a machine is not one step but a chain: offer, order, delivery, invoice. Some sales skip a step, such as spare parts over the counter. LN does not hide this in the program. It stands in the order type, and a key user can read and change it.',
      like: ['A board game with different boards', [['The board', 'The order type'], ['A field on it', 'An activity'], ['“Wait until you throw a six”', 'A manual activity']], 'In a game you all play on one board. A company has one for sales, returns and service.'],
      example: ['Pump for a waterworks', [
        ['3 March', 'Quotation, valid for 30 days.', [['Price', '$1 900']]],
        ['17 March', 'Accepted. The order takes over all lines.', [['Order', 'SLS004410']]],
        ['2 May', 'Shipped with its serial number.', [['Serial', 'P-7731']]],
        ['3 May', 'Invoice, payable in 30 days.', [['Receivable', '$1 900']]],
      ]],
      myths: [['Everything has to be released by hand', 'Most activities can run by themselves. Leave a person only where somebody has to decide.'], ['The order type is only a label', 'It decides which checks, documents and postings happen.']],
      remember: 'The order type is the way, and the activity shows where you stand.',
      first: ['start/erp-documents'],
      inside: [
        ['Prices', 'LN looks for the most specific agreement first: contract, then price book of the customer, then the general one.'],
        ['Blocks', 'A customer over the credit limit blocks the order. A signal can warn, or stop it.'],
        ['Order to order', 'A sales line can create a production or purchase order of its own. The link stays visible from both sides.'],
        ['Service', 'After the sale the serial number lives on in Service, with warranty and maintenance.'],
      ],
      fails: [['Delivered, and no invoice for weeks', 'The release to invoicing is manual, and nobody does it', 'Set it to automatic, or run the session as a job each night.']],
      traps: [['A new order type for each customer', 'Fifty types cannot be looked after. Keep a few, and use fields for the differences.']],
      senior: [['How do you find where orders lose time?', 'Take the dates of each activity for the last 500 orders. The longest gap is nearly always one manual release that nobody owns.']],
      links: [['Infor LN: sales orders user guide', 'https://docs.infor.com/ln/10.7/en-us/lnolh/docs/ln_10.7_salessoug__en-us.pdf'], ['Infor LN: product model in a sales order', `${LN}/tipcfug/tiom100009.html`]],
    },
  },
  {
    ...steps('erp-documents'),
    topics: ['sap', 'infor'],
    id: 'erp/drop-shipment',
    title: 'Drop shipment: sell what you never touch',
    summary: 'Your customer orders from you, and your supplier delivers straight to them. Follow goods, papers and money.',
    idea: [
      'With a drop shipment, also called third-party or direct delivery, the sales order creates a purchase. The purchase order carries the address of your customer. The goods never enter your warehouse.',
      'You have two invoices: one from your supplier, one to your customer. The question is when you may send yours. Either the supplier reports the shipment, or you wait for their invoice.',
      'There is no stock posting, since you never had the goods. But the cost has to land in the same period as the sale. Otherwise one month looks too good, and the next too bad.',
    ],
    start: 'A customer in Lima orders a desk that you do not keep',
    steps: [
      ['Sales order', 'The line is marked for direct delivery.', 'Accept the desk for $400', 'Promise the date that the supplier has named'],
      ['Purchase', 'A purchase order is created from the sales line.', 'Order the desk for $300, delivery address Lima', 'Ask the supplier to put your name on the delivery note'],
      ['Supplier ships', 'The goods go straight to the customer.', 'Report the shipment with a tracking number', 'Record the statistical goods receipt, without any stock'],
      ['Supplier invoice', 'You are billed for what was shipped.', 'Check $300 against the purchase order', 'Pay the supplier after 30 days'],
      ['Bill the customer', 'You bill what was really delivered.', 'Send the invoice for $400 to Lima', 'Remind the customer who has not paid'],
    ],
    qs: [
      ['The supplier ships 8 of 10. How many do you bill?', '8', '10', 'None', 'The quantity comes from the shipping report or the supplier invoice, and not from the order.'],
      ['The customer wants to send the desk back. What is hard about it?', 'It goes to the supplier, or into a warehouse that has never had it', 'Nothing', 'The price', 'Agree with the supplier beforehand who takes returns, and who pays the freight.'],
      ['Which goods suit drop shipment?', 'Big, rarely sold things that the supplier has in stock', 'Cheap things sold daily', 'Things you make yourself', 'You save storage and one transport. In return, you give the delivery out of your hands.'],
    ],
    terms: [['Drop shipment', 'The supplier delivers straight to your customer.'], ['Third-party item', 'The name for such a line in SAP. In the standard its item category is TAS.'], ['Direct delivery', 'The name for it in Infor LN.'], ['Statistical goods receipt', 'Confirms the delivery without changing stock.']],
    deep: {
      plain: 'You run a furniture shop without a warehouse. Someone orders a desk, you order it from the maker, and they send it to your customer. The customer thinks it came from you. It is a simple idea, and it has one weak point: you do not see the desk, and still you are responsible.',
      like: ['Sending flowers by phone', [['You order at the shop in your town', 'The sales order'], ['A florist far away delivers', 'The supplier'], ['You pay one, and they settle with the other', 'Two invoices']], 'With flowers nobody asks for a return.'],
      example: ['A desk for Lima', [
        ['Order', 'Sold for 400, bought for 300.', [['Margin', '$100']]],
        ['Shipped', 'The supplier reports a tracking number.', [['Stock', '0']]],
        ['Received bill', 'Checked and posted on 28 March.', [['Cost', '$300']]],
        ['Billed', 'On the same day, so both are in March.', [['Sales', '$400']]],
      ]],
      myths: [['Without a warehouse there is no risk', 'The customer has a contract with you. Late or broken goods are your problem.'], ['The supplier must not know the price', 'They know only theirs. Take care that your price is not on the delivery note.']],
      remember: 'One sale, one purchase, no stock, and bill only what was shipped.',
      first: ['start/erp-documents', 'start/erp-three-way'],
      inside: [
        ['In SAP', 'The item category creates a purchase requisition when the order is saved. It becomes a purchase order that has the customer’s address in it.'],
        ['In Infor LN', 'The delivery type of the line is set to direct delivery. It can also happen automatically above a quantity, or when stock is short. Warehousing is not involved.'],
        ['Who is the seller?', 'If you only bring people together, accounting rules may see you as an agent. Then only the commission is your revenue.'],
        ['Tax', 'Three countries can be involved in one delivery. Clear the tax with an expert before the first shipment.'],
      ],
      fails: [['The customer has the goods, and nobody sent an invoice', 'The supplier did not report the shipment', 'Make the shipping report part of the contract, and look at open third-party orders each week.']],
      traps: [['Bill when the order is placed', 'If the supplier cannot deliver, you have billed for nothing. Wait for the report.']],
      senior: [['Which numbers show whether a supplier is fit for it?', 'Share delivered on time, share reported the same day, and complaints. The second matters most, because without it you are blind.']],
      links: [['SAP: steps of third-party order processing', 'https://learning.sap.com/courses/configuring-cross-application-processes-in-sap-s-4hana-sales-and-procurement/identifying-the-process-steps-of-third-party-order-processing_a9bb8246-e816-47eb-95a9-a8bdb6ac2724'], ['Infor LN: sales orders user guide', 'https://docs.infor.com/ln/10.7/en-us/lnolh/docs/ln_10.7_salessoug__en-us.pdf']],
    },
  },
  {
    ...code('erp-documents'),
    topics: ['sap', 'infor'],
    id: 'erp/consignment',
    title: 'Consignment: pay when you use it',
    summary: 'Goods lie at one company and belong to another. Work out who owns what, and when money is due.',
    idea: [
      'With consignment, where the goods are and who owns them are two different things. Your supplier puts 100 filters into your warehouse. They belong to the supplier until you take one out.',
      'Taking one out is the purchase. At this moment it becomes yours, and a debt arises. Once a month you settle what was taken, often without an invoice from the supplier.',
      'It works in the other direction too. Your goods lie at a customer, in your books, and you bill them when the customer reports what was used.',
    ],
    run: { ask: 'Run it, and see stock and debt move at different times', code: py`
stock, owed, price = 0, 0, 12
for what, q in [("supplier fills up", 100), ("we use", 30), ("we use", 25)]:
    if what == "supplier fills up":
        stock += q
    else:
        stock -= q
        owed += q * price
    print(f"{what:<18} in the shelf {stock:>3}, we owe {owed}")
`, why: 'On the day of delivery you owed nothing. The debt grew only with use.' },
    write: [{ ask: 'Print the value of our own stock: only lines whose owner is "us"', starter: ['stock = [("filter", 45, 12, "supplier"), ("belt", 10, 30, "us"), ("seal", 200, 2, "us")]', ''], answer: ['print(sum(q * p for _, q, p, owner in stock if owner == "us"))'], expect: ['700'], hint: 'Go through all four values of a line, and take q * p if the owner is "us".', why: 'The filters are on your shelf and not in your balance sheet. Whoever counts them in, shows too much.' }],
    turn: { ask: 'A pallet with filters falls down in our warehouse. Who pays?', code: py`
contract = {"loss in the warehouse": "customer", "too old": "supplier"}
print(contract["loss in the warehouse"])
`, right: 'customer', wrong: ['supplier', 'KeyError'], why: 'The owner is one matter, and who carries the risk is another. The contract has to say it before something happens.' },
    qs: [
      ['Who gains what from consignment?', 'The customer ties up less money, the supplier gets a firm place', 'Only the supplier gains', 'Only the customer gains', 'It suits steady customers and goods that do not age quickly.'],
      ['When does the supplier have revenue?', 'When the customer takes the goods out', 'On delivery', 'At the end of the year', 'Before that nothing was sold. The goods have only changed their place.'],
      ['The report of use comes a month late. What follows?', 'Revenue and stock of the supplier are wrong for that month', 'Nothing', 'The goods go back', 'Good contracts ask for weekly reports, or give the supplier a view into the stock.'],
    ],
    terms: [['Consignment', 'Goods lie at the customer and still belong to the supplier.'], ['Withdrawal', 'Taking goods out. At that moment they are bought.'], ['Vendor-managed inventory', 'The supplier watches the stock and fills it up by itself.'], ['Settlement', 'Billing all withdrawals of a period.']],
    deep: {
      plain: 'A shop wants to have everything in stock and pay for nothing. A supplier wants to be in every shop. Consignment brings these together: the goods are there, but the shop pays only when it sells or uses something. The system has to know for each piece whose it is.',
      like: ['The minibar in a hotel room', [['The bottles are in your room', 'Stock at the customer'], ['They belong to the hotel', 'The supplier is the owner'], ['You drink one, it goes on the bill', 'The withdrawal']], 'In a hotel somebody checks on departure. In a company this has to be agreed.'],
      example: ['Filters in March', [
        ['1 March', '100 filters arrive.', [['Our stock value', '$0']]],
        ['March', '55 are taken out in 14 withdrawals.', [['Debt', '$660']]],
        ['31 March', 'One settlement for all of them.', [['Document', '1']]],
        ['1 April', 'The supplier fills up to 100.', [['Delivery', '55']]],
      ]],
      myths: [['Consignment is free storage for the supplier', 'The customer gives the room, and gets availability and time to pay for it.'], ['Consignment and VMI are the same', 'One is about who owns the goods, the other about who watches the stock. They often come together.']],
      remember: 'Place and owner are two things, and taking out is buying.',
      first: ['start/erp-documents'],
      inside: [
        ['In SAP, from suppliers', 'The purchase order has item category K. The receipt goes into a special stock without value. Withdrawals are settled in a run.'],
        ['In SAP, at customers', 'Four orders: fill-up, issue, returns and pick-up. Only issue and returns touch the invoice.'],
        ['In Infor LN', 'Ownership is part of the stock. The payment term “pay on use” creates the order for payment when goods are issued.'],
        ['Counting', 'Both sides count together at least once a year, and compare the books. Differences are settled by contract.'],
      ],
      fails: [['The auditor finds goods on the shelf that are in no list', 'Consignment goods were stored without being booked', 'Receive them into their own stock type at once, even if they are worth nothing in your books.']],
      traps: [['Move everything to consignment, it costs nothing', 'The supplier calculates the cost into the price, and may want to have slow goods paid after 90 days.']],
      senior: [['What has to be in the contract?', 'Who insures, who counts, how use is reported, after how long goods must be bought or taken back, and what happens if one side goes bankrupt.']],
      links: [['SAP: supplier consignment', 'https://learning.sap.com/courses/implementing-sap-s-4hana-cloud-public-edition-sourcing-and-procurement/carrying-out-supplier-consignment-solution-process_c554392e-3ea6-4018-8a44-fe22c83239b6'], ['Infor LN: consignment (not owned) inventory', 'https://docs.infor.com/ln/2025.x/en-us/lnolh/crossvmiug/whom000330.html']],
    },
  },
  {
    ...code('erp-documents'),
    topics: ['sap', 'infor'],
    id: 'erp/rebates',
    title: 'Rebates: money back at the end of the year',
    summary: 'A customer who buys much gets something back later. Collect the sales, put money aside, and settle.',
    idea: [
      'A discount is taken off at once. A rebate comes afterwards, when a goal was reached: “3 per cent back if you buy for more than 100 000 this year”.',
      'So you owe something before you know how much. Each month you estimate and put money aside. This is an accrual, and it lowers the revenue of the month in which you sold.',
      'At the end the real amount is worked out and paid as a credit note, and the accrual is dissolved. In S/4HANA this is done with condition contracts. The old rebate agreements from ECC can no longer be created there.',
    ],
    run: { ask: 'Run it, and watch sales reach the next step of the rebate', code: py`
def rate(total):
    return 0.05 if total >= 200_000 else 0.03 if total >= 100_000 else 0

total = 0
for quarter, sales in [("Q1", 60_000), ("Q2", 50_000), ("Q3", 70_000), ("Q4", 45_000)]:
    total += sales
    print(quarter, total, f"{rate(total):.0%}", "owed:", round(total * rate(total)))
`, why: 'With Q4 the rate jumped for the whole year. If you had put aside only 3 per cent, a gap appears now.' },
    write: [{ ask: 'Print how much is missing: the rebate owed minus the money put aside', starter: ['sales, rate = 225_000, 0.05', 'put_aside = 5_400', ''], answer: ['print(round(sales * rate - put_aside))'], expect: ['5850'], hint: 'Sales times rate is what you owe. Subtract what was put aside.', why: 'It hits the profit in December. A better forecast would have spread it over the year.' }],
    turn: { ask: 'In December the customer lacks a bit to reach the next step. Change extra to 6000', code: py`
sales = 195_000
extra = 0
total = sales + extra
rebate = total * (0.05 if total >= 200_000 else 0.03)
print("rebate", round(rebate))
`, sets: 'extra', to: '6000', watch: 'round(rebate)', why: 'For 6 000 more in sales the customer gets 4 200 back. Everybody buys in December, and nobody in January.' },
    qs: [
      ['Why not book the rebate in December, when it is paid?', 'The sales of March would look too good', 'It is forbidden to pay in December', 'The customer would complain', 'Revenue is shown at the amount you expect to keep. IFRS 15 calls this variable consideration.'],
      ['What replaces the old rebate agreement in S/4HANA?', 'The condition contract in settlement management', 'A spreadsheet', 'A second price list', 'It works for customers and for suppliers, and reads the sales straight from the documents.'],
      ['Your supplier gives you a rebate. What changes?', 'Your purchases become cheaper, so your cost of goods falls', 'Your sales go up', 'Nothing', 'It is the same contract seen from the other side, and money comes in.'],
    ],
    terms: [['Rebate', 'Money back later, when a goal was reached.'], ['Accrual', 'Money put aside for something you already owe.'], ['Condition contract', 'The agreement in SAP, with partners, goals and dates.'], ['Tiered rate', 'A rate that rises with the quantity.'], ['Settlement', 'Working out and paying the real amount.']],
    deep: {
      plain: 'Big customers often do not want a lower price but a reward at the end. For the seller that is attractive, because the customer stays. But the reward belongs to the sales of the whole year. If nobody thinks of it before December, a good year ends with a bad surprise.',
      like: ['The stamp card of a café', [['A stamp for each coffee', 'Counting the sales'], ['The tenth is free', 'The goal'], ['The café owes you something already with nine', 'The accrual']], 'A free coffee is small. Rebates can be bigger than the profit.'],
      example: ['A wholesaler in one year', [
        ['Agreed', '3 per cent from 100 000, 5 per cent from 200 000.', [['Expected', '3 %']]],
        ['Each month', '3 per cent of sales are put aside.', [['By November', '$5 400']]],
        ['December', 'The higher step is reached.', [['Owed', '$11 250']]],
        ['January', 'A credit note is sent and the accrual dissolved.', [['Difference', '$5 850']]],
      ]],
      myths: [['A rebate is a marketing cost', 'As a rule it lowers revenue, unless you really get a service for it.'], ['Rebates are paid by themselves', 'Many are forgotten, on both sides. Whoever buys should keep a list of what is due.']],
      remember: 'Count, put aside, settle.',
      first: ['erp/sap-sales', 'start/erp-close'],
      inside: [
        ['Business volume', 'The contract says which sales count: which products, which customers, minus returns.'],
        ['Partial settlement', 'Many contracts pay each quarter in advance, and balance everything at the end.'],
        ['In Infor LN', 'The module Commissions and Rebates keeps the agreements. The amount owed becomes a rebate order, and from it a credit note or an invoice line below zero.'],
        ['Control', 'A rebate can hide a bribe. So contracts need approval, and payment goes only to the customer.'],
      ],
      fails: [['The customer counts higher sales than you do', 'Returns or other companies of their group are treated differently', 'Define both in the contract, and send a statement each quarter.']],
      traps: [['Put aside the lowest rate, that is safest', 'It is the most dangerous. Take the rate that you expect by the end of the year.']],
      senior: [['When would you advise against rebates?', 'If they only push orders into December. Then a lower price for steady monthly orders is better for both.']],
      links: [['SAP: settlement management', 'https://learning.sap.com/courses/functions-innovations-in-sap-s-4hana-sales/working-with-settlement-management_dc9ca6aa-ad79-4047-9dae-e51c9ddfc906'], ['IFRS 15, the standard', 'https://www.ifrs.org/content/dam/ifrs/publications/html-standards/english/2026/issued/ifrs15.html']],
    },
  },
  {
    ...steps('erp-three-way'),
    topics: ['sap'],
    id: 'erp/sap-purchasing',
    title: 'Purchasing in SAP, in depth',
    summary: 'Sources, contracts, approvals and special kinds of buying, behind the simple purchase order.',
    idea: [
      'Before the order comes the question: from whom? Info records keep price and delivery time for each supplier and material. A source list says who is allowed. With both, planning can propose a supplier by itself.',
      'Whoever buys again and again agrees on terms once. A contract fixes price and quantity, and orders call off from it. A scheduling agreement goes further and has fixed dates.',
      'Approval depends on amount, material group or cost centre. In S/4HANA you set it up as a flexible workflow: conditions, steps, approvers. The old release strategy with classes still exists on-premise.',
    ],
    start: 'The assembly line needs 5 000 batteries a month',
    steps: [
      ['Request', 'A purchase requisition says what is needed and when.', 'Report a need for 5 000 batteries in May', 'Say to which cost centre the office chairs belong'],
      ['Find a source', 'Info records, source list, quotations.', 'Compare three offers for batteries', 'See that only two suppliers are approved for this part'],
      ['Agree', 'A contract or a scheduling agreement for the year.', 'Fix 60 000 batteries at $11 for a year', 'Agree on a lower price from 80 000'],
      ['Order and approve', 'The order calls off from the contract and is approved.', 'Call off 5 000 from the contract', 'Send the order to the head of purchasing, because it is above 50 000'],
      ['Receive and rate', 'Goods come in, and the supplier is rated.', 'Record that the delivery came two days late', 'Send 40 damaged ones back'],
    ],
    qs: [
      ['MRP proposes batteries without a supplier. What is missing?', 'A source of supply that is valid, such as an info record or contract', 'The bill of materials', 'The price for customers', 'Then a buyer has to assign it by hand for each requisition.'],
      ['You send steel to a company that makes housings out of it. Which kind of buying is that?', 'Subcontracting', 'Consignment', 'Drop shipment', 'The purchase order has your steel as a component. It stays in your books although it lies there.'],
      ['An employee splits an order of 9 000 into two of 4 500. Why?', 'To stay below the limit for approval', 'To help the supplier', 'To save paper', 'It is a classic trick. Let a report search for equal suppliers within a few days.'],
    ],
    terms: [['Purchase requisition', 'The internal wish to buy something.'], ['Info record', 'Price and terms of a supplier for one material.'], ['Source list', 'Which suppliers are allowed for a material, and when.'], ['Scheduling agreement', 'A long-term agreement with delivery dates.'], ['Subcontracting', 'A supplier works with material that you provide.']],
    deep: {
      plain: 'Ordering is easy. Buying well is not. Somebody has to know who can deliver, at what price, how reliably, and who in the company may decide. SAP keeps this knowledge in master data and contracts. If it is well looked after, most orders go through without a person.',
      like: ['Planning a wedding', [['Three offers for the food', 'Quotations'], ['The contract with the hall', 'The outline agreement'], ['“Above 500 we both decide”', 'The approval']], 'A wedding happens once. A company buys the same batteries every month, so good terms pay off.'],
      example: ['Batteries for a year', [
        ['Offers', 'Three suppliers, one of them too slow.', [['Best', '$11.00']]],
        ['Contract', 'Quantity and price for twelve months.', [['Target', '60 000']]],
        ['May', 'MRP creates the call-off, and nobody types.', [['Order', '5 000']]],
        ['Rated', 'On time in 10 of 12 deliveries.', [['Score', '83']]],
      ]],
      myths: [['The cheapest supplier is the best', 'Count returns, delays and freight. A line that stands still costs more than any discount.'], ['Approvals make buying safe', 'If a manager approves 80 a day unread, they do nothing. Fewer and better limits help more.']],
      remember: 'Need, source, agreement, approval, receipt, rating.',
      first: ['start/erp-three-way'],
      inside: [
        ['Account assignment', 'A purchase for stock goes to the material. One for use goes to a cost centre, an order, a project or an asset.'],
        ['Item categories', 'Standard, consignment, subcontracting, third-party, service. They change what is posted.'],
        ['Buying by catalogue', 'For office goods, employees choose from a catalogue. Price and supplier are already agreed.'],
        ['Central procurement', 'A hub system can bundle the contracts of several ERPs, and shows who buys what from whom.'],
      ],
      fails: [['Invoices are blocked again and again for the price', 'The info record is out of date', 'Take the price from the contract, and let somebody look at records that end next month.']],
      traps: [['Order by phone, and enter it afterwards', 'Then the order is only paper. No approval, no price check, and the invoice comes as a surprise.']],
      senior: [['How do you save 5 per cent without pressing suppliers?', 'Look at spend by supplier and material group. Usually ten suppliers sell you the same thing. Bundle it with two, and buy only by contract.']],
      links: [['SAP: sourcing and procurement', 'https://learning.sap.com/courses/implementing-sap-s-4hana-cloud-public-edition-sourcing-and-procurement/carrying-out-supplier-consignment-solution-process_c554392e-3ea6-4018-8a44-fe22c83239b6'], ['SAP S/4HANA: procurement', 'https://www.sap.com/products/erp/s4hana/features/procurement.html']],
    },
  },
  {
    ...steps('erp-three-way'),
    topics: ['sap', 'infor'],
    id: 'erp/buying-services',
    title: 'Buying services: nothing arrives in a box',
    summary: 'Cleaning, consulting, repairs. Who confirms that the work was done, and what is the invoice compared with?',
    idea: [
      'With goods, the warehouse counts. With services nobody sees a box. So a person who saw the work enters it: hours, days or a finished result. In SAP this is the service entry sheet.',
      'Somebody else approves the entry. Only then is there something the invoice can be compared with. That is three-way matching again: order, confirmed service, invoice.',
      'If you do not know yet what will be needed, such as in repairs, order with a limit: “up to 5 000 for unplanned work”. The entry says later what it was.',
    ],
    start: 'The heating breaks down in the office',
    steps: [
      ['Order', 'Planned work with a price, unplanned work with a limit.', 'Order 10 hours at $90, and up to $500 for material', 'Write into the order when the work has to be finished'],
      ['Work', 'The supplier does it, and writes down hours and material.', 'Repair the pump on Tuesday', 'Have the timesheet signed on site'],
      ['Enter', 'What was done is entered against the order.', 'Enter 8 hours and a seal for $40', 'Attach a photo of the finished work'],
      ['Approve', 'Someone who knows the work confirms it.', 'Compare the 8 hours with the visitor list', 'Send the entry back, because the travel time is counted twice'],
      ['Match and pay', 'The invoice is compared with what was approved.', 'Block an invoice for 10 hours', 'Pay $760 after 30 days'],
    ],
    qs: [
      ['Who should not approve the entry?', 'The one who entered it', 'The head of the building', 'The project lead', 'Two people, otherwise hours can be invented. This is segregation of duties.'],
      ['A consultant works for months. How do you keep an overview of the costs?', 'Monthly entries, and an accrual for work not yet entered', 'One entry at the end', 'Wait for the invoice', 'The cost belongs to the month in which the work was done.'],
      ['What does SAP Fieldglass do beside the ERP?', 'It manages external workers and service contracts', 'It cleans offices', 'It plans production', 'It has requests, rates, access and timesheets. Approved ones go to the ERP for payment.'],
    ],
    terms: [['Service entry sheet', 'The record of what work was done, against an order.'], ['Limit item', 'A line with an upper amount for work that is not known yet.'], ['Statement of work', 'A description of the result, with a price and a date.'], ['Rate card', 'Agreed prices per hour or day, by kind of work.']],
    deep: {
      plain: 'Companies often spend more on services than on material, and control them less. If 100 screws are missing, everybody notices. If ten hours of consulting are missing, nobody does. So an ERP needs a step in which a person says: yes, this was done, and it was good.',
      like: ['A craftsman at home', [['“About ten hours, plus material”', 'The order with a limit'], ['You sign the slip', 'Entry and approval'], ['The bill says twelve hours', 'The invoice that does not match']], 'At home you were there. In a company the one who pays was not.'],
      example: ['Repair of the heating', [
        ['Order', 'Ten hours planned, and a limit for material.', [['Up to', '$1 400']]],
        ['Entry', '8 hours and one seal.', [['Value', '$760']]],
        ['Invoice', 'For ten hours and the seal.', [['Value', '$940']]],
        ['Result', 'Blocked. After a call a corrected one arrives.', [['Paid', '$760']]],
      ]],
      myths: [['The signed timesheet is enough', 'On paper it cannot be compared with anything. It has to be entered against the order.'], ['For services, two-way matching will do', 'Then you pay what was ordered, and not what was done.']],
      remember: 'Order with a limit, enter, let another one approve, then match.',
      first: ['start/erp-three-way'],
      inside: [
        ['In SAP', 'With lean services, a service is a simple material of the kind service. After approval, the entry sheet posts a goods receipt, and the invoice refers to it.'],
        ['In Infor LN', 'Services are bought with cost or service items, received without a warehouse, and charged to a project or a department.'],
        ['By milestones', 'For fixed prices, pay by result: 30 per cent after the design, 70 per cent after acceptance.'],
        ['Employed or not?', 'In many countries someone who works like an employee counts as one. Clear contracts and limits in time protect both.'],
      ],
      fails: [['Invoices come before the entry', 'The people who ordered do not know that they have to enter it', 'Let the supplier enter it in a portal. Your people then only have to approve.']],
      traps: [['One order of a million for “IT services”', 'Nothing can be compared with it. Order by topic, with a rate and an end.']],
      senior: [['How do you get control of consulting costs?', 'Buy results and not days where possible, one owner for each order, a limit that really stops, and each quarter the question of whether we still need it.']],
      links: [['SAP: procurement of services', 'https://learning.sap.com/courses/implementing-sap-s-4hana-cloud-public-edition-sourcing-and-procurement/carrying-out-procurement-of-services-process-steps_d7e7ed75-95a3-4392-a4eb-ef66728bdad7'], ['SAP: manage service entry sheets', 'https://help.sap.com/docs/SAP_S4HANA_CLOUD/0e602d466b99490187fcbb30d1dc897c/02d4f657772ebc12e10000000a4450e5.html']],
    },
  },
  {
    ...steps('erp-supply'),
    topics: ['sap'],
    id: 'erp/sap-warehouse',
    title: 'Inside the warehouse with SAP EWM',
    summary: 'From the truck to the shelf and back: how the system sends people through a big warehouse.',
    idea: [
      'Inventory management knows that 500 laptops are in the building. Extended Warehouse Management (EWM) knows on which shelf, in which box, and who is on the way to it.',
      'Each movement is a warehouse task: take 10 from here, bring them there. EWM bundles tasks into a warehouse order, a package of work for one person, and shows it on a scanner.',
      'Rules choose the places. When putting away: near the exit if it sells often, cool if it must be. When picking: the oldest first, or the box that will be empty then. Waves collect orders that go with the same truck.',
    ],
    start: 'A truck brings 500 laptops, and 40 customers are waiting',
    steps: [
      ['Receive', 'The inbound delivery is compared with what is on the truck.', 'Count 500 laptops at door 4', 'Send ten boxes to quality inspection'],
      ['Put away', 'The system looks for a place, and a person confirms it.', 'Bring a pallet to rack 12, level 3', 'Choose a place near the exit, because laptops sell often'],
      ['Pick', 'Orders become tasks, sorted by the way through the hall.', 'Take 3 laptops from rack 12', 'Bundle the orders for the truck at 16:00 in one wave'],
      ['Pack', 'Boxes are chosen, weighed and labelled.', 'Pack 3 laptops in box size M', 'Print the label with the tracking number'],
      ['Ship', 'Loading, and goods issue to finance.', 'Load the boxes at door 2', 'Post the goods issue, so that billing can begin'],
    ],
    qs: [
      ['A picker finds 8 where 10 should be. What do they do?', 'Report it on the scanner, so another place is chosen and a count starts', 'Look for them in the whole hall', 'Pick 8 and say nothing', 'This is an exception code. The stock is corrected while the memory is fresh.'],
      ['A company still uses the old Warehouse Management (LE-WM) in S/4HANA. What applies?', 'The right to use it ended in May 2026. Move to EWM or Stock Room Management', 'Nothing has changed', 'It was never allowed', 'It was part of the compatibility packs. SAP had extended the end from December 2025 by five months.'],
      ['When does a warehouse need EWM at all?', 'With many places, people and orders a day', 'Always', 'Only for food', 'For a small storeroom, inventory management with storage bins in people’s heads is enough.'],
    ],
    terms: [['Storage bin', 'The smallest place in a warehouse, with its own address.'], ['Warehouse task', 'One movement from a place to another.'], ['Warehouse order', 'A package of tasks for one person.'], ['Handling unit', 'Goods and packaging together, with one number.'], ['Wave', 'Orders that are picked at the same time.']],
    deep: {
      plain: 'In a hall as big as five football fields, nobody can remember where things are. If you put something in the wrong place, it is lost. So each shelf has an address, each movement is scanned, and the system plans the ways, so that people walk less and carry more.',
      like: ['A big library', [['The number on the shelf', 'The storage bin'], ['A list of books sorted by floor', 'The warehouse order'], ['A book in the wrong place is lost', 'The reason for scanning']], 'In a library readers fetch things themselves. Here, 40 customers are waiting for the truck at 16:00.'],
      example: ['Monday, 08:00 to 16:00', [
        ['08:10', 'The truck is unloaded and counted.', [['Received', '500']]],
        ['09:30', 'Everything has a place.', [['Tasks', '25']]],
        ['13:00', 'The wave for the evening is started.', [['Orders', '40'], ['Pickers', '3']]],
        ['15:50', 'Loaded and posted.', [['On time', '40 of 40']]],
      ]],
      myths: [['Fixed places for each product are best', 'They stay empty when a product is sold out. Free places, chosen by rules, use the hall better.'], ['EWM makes the walking shorter by itself', 'Only if the rules fit. Look at them again when the assortment changes.']],
      remember: 'Every place has an address, every movement a task, every task a scan.',
      first: ['start/erp-supply'],
      inside: [
        ['Embedded or on its own', 'EWM runs inside S/4HANA, or as a separate system for big warehouses that must go on when the ERP stands still.'],
        ['Basic and advanced', 'Basic functions are in the S/4HANA licence. Labour management, material flow control and others need the advanced one.'],
        ['Several steps', 'Goods can pass counting, unpacking and quality on their way. EWM knows the next station.'],
        ['Machines', 'Conveyors and shuttles get their tasks from the material flow system in EWM, robots through their own connection.'],
      ],
      fails: [['The system says 12 in stock, and the shelf is empty', 'Someone moved it without a scan', 'Count a few places each day instead of all once a year, and look for the reason of each difference.']],
      traps: [['Switch on all functions at the start', 'People have to learn it on Monday morning with trucks at the door. Begin with receive, put away, pick and ship.']],
      senior: [['Which numbers do you want each morning?', 'Lines picked per hour, share of orders shipped on time, differences in counting, and orders older than a day. They show people, rules, discipline and trouble.']],
      links: [['SAP: positioning warehouse management', 'https://learning.sap.com/courses/exploring-business-processes-for-supply-chain-execution-in-sap-s-4hana-cloud-private-edition/positioning-warehouse-management'], ['SAP: introducing EWM', 'https://learning.sap.com/courses/exploring-business-processes-in-sap-ewm-for-sap-s-4hana-cloud-private-edition/introducing-sap-s4-hana-extended-warehouse-management']],
    },
  },
  {
    ...code('erp-close'),
    topics: ['sap', 'infor'],
    id: 'erp/tax',
    title: 'VAT and sales tax in an ERP',
    summary: 'Find the right tax for a sale, post it to the right account, and report it to the authorities.',
    idea: [
      'With value added tax (VAT, in India GST) each company adds tax to its sales and gets back what it paid on purchases. It hands over the difference. So tax is not a cost but money that passes through.',
      'Which rate applies depends on who sells what to whom, and where it goes. The ERP works it out from the countries, the tax class of the customer and that of the product. The result is a tax code.',
      'The code decides the rate, the account and the box in the tax return. In the USA there is sales tax with thousands of areas. There, companies connect a tax service that knows all rates.',
    ],
    run: { ask: 'Run it, and see what is left to pay after a month', code: py`
sales = [(1000, 0.18), (500, 0.05)]
purchases = [(600, 0.18)]
output_tax = sum(net * rate for net, rate in sales)
input_tax = sum(net * rate for net, rate in purchases)
print("collected from customers", round(output_tax, 2))
print("paid to suppliers", round(input_tax, 2))
print("to the tax office", round(output_tax - input_tax, 2))
`, why: 'The company pays only on what it added to the value. That is where the name comes from.' },
    write: [{ ask: 'Work out net and tax from a gross price of 118 at 18 per cent, and print both with 2 digits', starter: ['gross, rate = 118, 0.18', ''], answer: ['net = gross / (1 + rate)', 'print(f"{net:.2f} {gross - net:.2f}")'], expect: ['100.00 18.00'], hint: 'Divide gross by 1.18. The tax is the difference.', why: '18 per cent of 118 would be 21.24. The rate always refers to the net amount.' }],
    turn: { ask: 'A German company sells to a company in France. Change buyer to "FR"', code: py`
seller, buyer = "DE", "DE"
buyer = "DE"
has_vat_id = True
rate = 0 if buyer != seller and has_vat_id else 0.19
print("tax rate", rate)
`, sets: 'buyer', to: '"FR"', watch: 'rate', why: 'In the EU, goods sold to a company in another member state are free of tax here, and the buyer declares it there. You need a valid VAT number and proof that the goods arrived.' },
    qs: [
      ['The tax on an invoice is wrong. What do you check first?', 'Countries, tax class of customer and product, and the tax code that was found', 'The logo on the invoice', 'The credit limit', 'The tax code is the result of a search. Look which of its inputs was wrong.'],
      ['What changes with electronic invoices?', 'The invoice is a data record that machines read, and some states get it at once', 'The invoice is sent as a PDF', 'Tax is no longer due', 'A PDF is a picture of an invoice. Italy, India, Poland and others want structured data.'],
      ['When does digital reporting for trade within the EU begin?', '1 July 2030', 'It began in 2010', 'Never', 'This is part of ViDA, VAT in the Digital Age. Many countries start their own rules earlier, such as Germany, where bigger companies have to send e-invoices from 2027 and all others from 2028.'],
    ],
    terms: [['Output tax', 'Tax you add to your sales.'], ['Input tax', 'Tax you paid on purchases and get back.'], ['Tax code', 'A key for rate, account and box in the tax return.'], ['Reverse charge', 'The buyer declares the tax and not the seller.'], ['E-invoice', 'An invoice as structured data.']],
    deep: {
      plain: 'Hardly anything in an ERP is as unforgiving as tax. If a price is wrong, a customer calls. If the tax is wrong for two years, the authority calls, and wants it back with interest. So the system should find the right tax by itself, and a person should be able to see why.',
      like: ['A toll for each part of the way', [['Each company pays for its own stretch', 'Tax on the added value'], ['The receipt from the last stretch counts', 'Input tax'], ['The driver at the end pays all', 'The consumer']], 'A toll is the same for everyone. Tax depends on goods, place and customer.'],
      example: ['A kettle on its way', [
        ['Maker', 'Sells for 100, and adds 18.', [['Hands over', '18']]],
        ['Shop', 'Sells for 150, and adds 27.', [['Gets back', '18'], ['Hands over', '9']]],
        ['Customer', 'Pays 177 and gets nothing back.', [['Tax carried', '27']]],
        ['State', 'Got 18 and 9.', [['In all', '27']]],
      ]],
      myths: [['VAT is a cost for companies', 'Only if they cannot deduct it, such as many banks and doctors.'], ['Tax is a setting that you make once', 'Rates and rules change every year in some country. Someone has to be responsible for it.']],
      remember: 'Who, what, where: these give the tax code, and the code does the rest.',
      first: ['start/erp-close'],
      inside: [
        ['In SAP', 'In sales, the pricing procedure finds the tax by condition records. In purchasing, a buyer or a rule sets the code. Both post through the tax procedure of the country.'],
        ['In Infor LN', 'Tax handling gives defaults by country and item. Exceptions cover special cases, and a test session shows which code a case would get.'],
        ['With a tax service', 'For the USA and others, LN and SAP can ask a provider such as Avalara or Vertex. The ERP still needs tax codes to find the accounts.'],
        ['Reporting', 'SAP Document and Reporting Compliance builds returns and sends e-invoices in the format of each country.'],
      ],
      fails: [['The tax return does not match the ledger', 'Someone posted to the tax account by hand', 'Lock the account for manual entries, and compare both each month before you send it.']],
      traps: [['Choose the tax code by feeling', 'Two codes can have the same rate and belong into different boxes. Let the system find it.']],
      senior: [['The company starts selling in a new country. What do you ask?', 'Do we need a registration there? Who imports? Which rates apply to our goods? Is e-invoicing a must? And who will check it each month? Ask before the first order.']],
      links: [['European Commission: VAT in the Digital Age', 'https://taxation-customs.ec.europa.eu/taxation/vat/vat-digital-age-vida_en'], ['Infor LN: setting up a tax declaration', `${LN}/comtaxug/tcom000137a.html`], ['Infor LN: using the Avalara tax provider', `${LN}/comtaxug/tcom006037.html`], ['SAP Document and Reporting Compliance', 'https://www.sap.com/products/financial-management/document-reporting-compliance.html']],
    },
  },
  {
    ...code('erp-close'),
    topics: ['sap', 'infor'],
    id: 'erp/revenue',
    title: 'When is a sale a sale? Revenue recognition',
    summary: 'Money in the bank is not yet revenue. Split a contract into its promises, and recognise each when it is kept.',
    idea: [
      'The rule IFRS 15 (in the USA ASC 606) has five steps. Find the contract. Find the promises in it. Find the price. Spread the price over the promises. Recognise revenue when a promise is kept.',
      'A laptop with two years of service holds two promises. The laptop is handed over today. The service is given over 24 months. So only part of the money is revenue today, even if the customer has paid it all.',
      'The price is spread by what each thing would cost alone. What was paid and not yet earned stands in the balance sheet as a contract liability.',
    ],
    run: { ask: 'Run it, and split a bundle that is sold for 1 000', code: py`
price = 1000
alone = {"laptop": 900, "service, 24 months": 300}
total = sum(alone.values())
for name, p in alone.items():
    print(f"{name:<20}{price * p / total:>8.2f}")
print("revenue on the first day", price * 900 / total)
`, why: 'The discount of 200 is spread over both. You cannot say that it was only for the service.' },
    write: [{ ask: 'Print how much of the service (250 for 24 months) is earned after 6 months, and how much is still owed', starter: ['service, months, passed = 250, 24, 6', ''], answer: ['earned = service / months * passed', 'print(earned, service - earned)'], expect: ['62.5 187.5'], hint: 'Divide by the months and multiply by those that have passed.', why: '187.50 is a debt: not of money, but of work.' }],
    turn: { ask: 'The laptop is paid on 28 March and handed over on 2 April. Change handed_over to "April"', code: py`
paid = "March"
handed_over = "March"
revenue_in = handed_over
print("revenue in", revenue_in)
`, sets: 'handed_over', to: '"April"', watch: 'revenue_in', why: 'What counts is when the customer gets control, and not when the money comes.' },
    qs: [
      ['A customer pays a licence for three years in advance, with access through the internet. When is it revenue?', 'Bit by bit over three years', 'All at once', 'At the end', 'Access is given each day. That is why software companies show so much deferred revenue.'],
      ['Customers may return goods for 30 days, and 5 per cent usually do. What do you recognise?', '95 per cent, and a liability for the rest', '100 per cent', 'Nothing for 30 days', 'You recognise the amount that you expect to keep.'],
      ['Sales signs a side letter: “you can cancel at any time”. Why does finance need to know?', 'It can change the contract, and with it the revenue', 'For the birthday list', 'It does not matter', 'Hidden side letters are behind some of the biggest accounting scandals.'],
    ],
    terms: [['Performance obligation', 'A promise in a contract that can stand alone.'], ['Stand-alone selling price', 'What it would cost on its own.'], ['Contract liability', 'Paid by the customer, and not yet earned.'], ['Contract asset', 'Earned, and not yet billed.'], ['Over time or at a point in time', 'The two ways in which a promise is kept.']],
    deep: {
      plain: 'A gym sells a yearly pass in January. Has it earned twelve months of money in January? If you say yes, January looks brilliant and the rest of the year terrible. Accounting therefore asks not when money comes, but when you have done what was promised.',
      like: ['A season ticket for the theatre', [['Paid in September', 'The contract liability'], ['After each evening a part is earned', 'Revenue over time'], ['A free drink is part of it', 'A second promise']], 'With a theatre you can count the evenings. For building a ship, you have to estimate how far it is.'],
      example: ['Laptop and service for $1 000', [
        ['Promises', 'Two: the laptop, and the service.', [['Alone', '$900 + $300']]],
        ['Spread', 'In the same proportion.', [['Laptop', '$750'], ['Service', '$250']]],
        ['Day one', 'The laptop is handed over.', [['Revenue', '$750']]],
        ['Each month', 'One twenty-fourth of the service.', [['Revenue', '$10.42']]],
      ]],
      myths: [['Billed is earned', 'An invoice asks for money. Whether it is earned is decided by what was delivered.'], ['This concerns only software companies', 'Also machines with installation, phones with contracts, and buildings that take years.']],
      remember: 'Contract, promises, price, split, and recognise when kept.',
      first: ['start/erp-close', 'start/erp-documents'],
      inside: [
        ['In SAP', 'Revenue Accounting and Reporting (RAR) collects orders, deliveries and invoices from sales, and builds a revenue contract from them. For projects and services there is event-based revenue recognition.'],
        ['In Infor LN', 'Invoicing keeps revenue lines with a recognition date of their own, which can be later than the invoice. Projects can recognise by progress.'],
        ['Progress', 'For long projects you measure costs so far against all expected costs, or milestones that were reached.'],
        ['Changes', 'If a contract is extended, you decide whether it is a new one or changes the old. That has to be written down.'],
      ],
      fails: [['Revenue jumps at the end of each quarter', 'Goods were shipped early that nobody had asked for yet', 'Look at terms of delivery and returns in the next weeks. Auditors do the same.']],
      traps: [['Work it out once a year in a spreadsheet', 'With a hundred contracts that goes well. With ten thousand, nobody can prove it any more.']],
      senior: [['Sales plans a new bundle. What do you ask them?', 'What exactly do we promise, what does each part cost alone, can the customer cancel, and when do they have it? With these four answers, the accounting is nearly done.']],
      links: [['IFRS 15, the standard', 'https://www.ifrs.org/content/dam/ifrs/publications/html-standards/english/2026/issued/ifrs15.html'], ['SAP: revenue accounting and reporting', 'https://learning.sap.com/courses/discover-the-capabilities-of-sap-solutions-for-qtc-management-private-cloud-for-solution-architects/analyze-the-revenue-accounting-and-reporting-process']],
    },
  },
  {
    ...code('erp-close'),
    topics: ['sap', 'infor'],
    id: 'erp/leases',
    title: 'Leases: rented, and still in the balance sheet',
    summary: 'Why a rented office appears as an asset and a debt, and how each month’s payment is split.',
    idea: [
      'Under IFRS 16, whoever rents something for longer shows two things in the balance sheet: the right to use it, and the debt of the payments still to come. Before that, rents were hidden in the notes.',
      'The debt is the present value of all future payments. 1 000 in two years are worth less than 1 000 today. The rate is that of the lease, or what a loan would cost you.',
      'Each month brings two postings. The right of use is written off evenly. The payment is split into interest and repayment. Leases of up to 12 months and things of low value can be left out.',
    ],
    run: { ask: 'Run it, and see what three yearly payments of 10 000 are worth today', code: py`
rate = 0.05
debt = 0
for year in (1, 2, 3):
    today = 10_000 / (1 + rate) ** year
    debt += today
    print(year, round(today))
print("debt and right of use", round(debt))
`, why: 'You will pay 30 000, and 27 232 stand in the books. The difference is interest, which comes with time.' },
    write: [{ ask: 'Split the first payment: print interest and repayment, rounded', starter: ['debt, rate, payment = 27_232, 0.05, 10_000', ''], answer: ['interest = debt * rate', 'print(round(interest), round(payment - interest))'], expect: ['1362 8638'], hint: 'Interest is debt times rate. The rest of the payment lowers the debt.', why: 'With each year there is less interest and more repayment, as with a loan for a house.' }],
    turn: { ask: 'The company takes the car for only 12 months, without a purchase option. Change months to 12', code: py`
months = 36
in_balance_sheet = months > 12
print("in the balance sheet:", in_balance_sheet)
`, sets: 'months', to: '12', watch: 'in_balance_sheet', why: 'Short leases may be booked as a simple cost. But if you are quite sure to extend it, the extension counts.' },
    qs: [
      ['Which of these is a lease under IFRS 16?', 'A delivery van with a fixed number plate, for three years', 'A seat on a train', 'A software subscription in the cloud', 'There has to be a certain thing whose use you control for a time.'],
      ['The rent rises with the price index. What do you do?', 'Work out the debt anew, and adjust the right of use', 'Nothing', 'Cancel the contract', 'That is why hundreds of leases cannot be handled by hand. Each change is a new calculation.'],
      ['Why does the profit before interest and depreciation (EBITDA) look better after IFRS 16?', 'The rent became depreciation and interest, which stand below it', 'The rent was forgiven', 'Sales went up', 'Nothing has changed in the bank account. Compare only companies with the same rules.'],
    ],
    terms: [['Right-of-use asset', 'The right to use something, shown as an asset.'], ['Lease liability', 'The present value of payments still to come.'], ['Present value', 'What a later payment is worth today.'], ['Lessee and lessor', 'The one who rents, and the one who rents out.']],
    deep: {
      plain: 'Two airlines fly the same planes. One bought them on credit, the other leases them. In the old books the second one looked free of debt, although it had to pay just as long. Since 2019 both have to show what they owe. That makes them comparable, and gives accounting more to do.',
      like: ['A mobile phone paid in 24 parts', [['You use it from the first day', 'The right of use'], ['You owe 24 payments', 'The lease liability'], ['Paid at once, it would be cheaper', 'The interest']], 'In the end the phone is yours. A rented office is not.'],
      example: ['An office for three years', [
        ['Start', 'Asset and debt are equal.', [['Each', '$27 232']]],
        ['First year', 'A third of the asset is written off.', [['Write-off', '$9 077']]],
        ['Payment', '$10 000 leave the bank.', [['Interest', '$1 362'], ['Repaid', '$8 638']]],
        ['After a year', 'Asset and debt are no longer equal.', [['Asset', '$18 155'], ['Debt', '$18 594']]],
      ]],
      myths: [['Only real estate matters', 'Cars, copiers, IT equipment and even storage tanks count. The hard part is finding all contracts.'], ['The one who rents out books it the same way', 'For lessors little has changed. They still separate finance leases from operating leases.']],
      remember: 'Right of use on one side, debt on the other, and interest in between.',
      first: ['start/erp-close'],
      inside: [
        ['In SAP', 'Contract and Lease Management holds the contracts, works out the values and creates the postings for IFRS 16 and US GAAP (ASC 842).'],
        ['With Infor', 'Infor has a lease accounting product for IFRS 16 and US GAAP. Its guide does not name LN, so ask which way fits your version. Many LN users work the values out in a lease tool, and post them to the ledger.'],
        ['Two rules at once', 'A group may need IFRS, US GAAP and local rules side by side. Parallel ledgers keep them apart.'],
        ['Hidden leases', 'A transport contract with certain trucks can contain a lease. Purchasing has to ask about it when signing.'],
      ],
      fails: [['The auditor finds leases that nobody knew', 'Contracts lie in the departments', 'Search the payables for the same amount to the same supplier each month. That finds most of them.']],
      traps: [['Always assume the shortest time', 'If you put a new kitchen into the office, you will probably stay. The likely time counts.']],
      senior: [['Lease or buy, now that both are in the balance sheet?', 'Look at money and not at appearance: total payments, what it is worth at the end, who repairs it, and how free you want to be.']],
      links: [['IFRS 16, the standard', 'https://www.ifrs.org/issued-standards/list-of-standards/ifrs-16-leases/'], ['SAP: contract and lease management', 'https://help.sap.com/docs/SAP_S4HANA_CLOUD/70747b45a7ab457b8eafbf4474a20d0c/b7138d1ebe19469a889137bc1abd3ae5.html']],
    },
  },
  {
    ...steps('erp-close'),
    topics: ['infor'],
    id: 'erp/ln-finance',
    title: 'How finance is set up in Infor LN',
    summary: 'Companies, accounts, dimensions and the mapping that turns a goods movement into a ledger entry.',
    idea: [
      'LN separates logistic companies, which buy, make and store, from financial companies, which keep books. Several logistic companies can post to one financial company, and enterprise units say which belongs where.',
      'Each goods movement creates an integration transaction, for example “material issued to production”. The mapping scheme says which account and which dimensions it goes to. Accountants write the rules, and no one has to know accounts in the warehouse.',
      'Dimensions answer questions beside the account: which department, which product group, which project. They keep the chart of accounts short.',
    ],
    start: 'A new factory has to be able to post',
    steps: [
      ['Structure', 'Which company keeps the books for whom.', 'Let two factories post to one financial company', 'Set the home currency and the reporting currency'],
      ['Accounts and dimensions', 'The chart of accounts and what else is to be analysed.', 'Create the account 1300 Inventory', 'Create a dimension for each product group'],
      ['Mapping', 'Rules from the event to the account.', 'Send “purchase receipt” to inventory and goods received', 'Let scrap from line 2 go to the cost centre of line 2'],
      ['Process and post', 'Transactions are mapped and handed to the ledger.', 'Post the 340 transactions of today', 'Repair one that found no account, and map it again'],
      ['Close', 'Periods are closed part by part.', 'Compare the inventory account with the stock value', 'Close the period for payables and leave the ledger open'],
    ],
    qs: [
      ['A transaction was posted to the wrong account by the mapping. How do you repair it?', 'Correct the rule and map it again. LN reverses and posts anew', 'Change the entry in the ledger', 'Leave it', 'So the source and the ledger stay the same, and the next one goes right.'],
      ['Why can nobody post by hand to the inventory account?', 'It is an integration account, so it always matches the stock', 'It is a mistake', 'It is a secret', 'If one could, it would never agree with the warehouse again.'],
      ['Account or dimension: sales by region?', 'Dimension', 'An account for each region', 'A company for each region', 'With 40 accounts and 12 regions you would have 480 accounts.'],
    ],
    terms: [['Financial company', 'A company in LN that keeps books.'], ['Integration transaction', 'What a logistic event tells finance.'], ['Mapping scheme', 'The rules that find account and dimensions.'], ['Dimension', 'A second way to sort postings, such as by department.'], ['Reconciliation', 'Comparing two sources that must agree.']],
    deep: {
      plain: 'In the factory, someone scans a pallet. In the ledger, an entry of 4 000 appears, on the right accounts. Between them stands a set of rules. If it is well made, finance never has to ask what happened. If it is not, people search for differences at each month-end.',
      like: ['The sorting centre of the post', [['The letter with its address', 'The integration transaction'], ['The table with postcodes', 'The mapping scheme'], ['The box “address unknown”', 'Transactions that found no account']], 'A letter that goes wrong comes back. A wrong entry stays, until somebody notices.'],
      example: ['A receipt of screens', [
        ['Event', '100 screens arrive at a value of 14 000.', [['Kind', 'purchase receipt']]],
        ['Mapped', 'The rule for this item group is found.', [['Debit', '1300'], ['Credit', '2150']]],
        ['Posted', 'With the dimension “displays”.', [['Period', 'March']]],
        ['Compared', 'Stock value and account agree.', [['Difference', '0']]],
      ]],
      myths: [['One can set up finance after the start', 'From the first receipt, transactions are waiting. Without mapping they pile up.'], ['The more dimensions, the better', 'Each has to be right on each posting. Use those for which somebody really reads a report.']],
      remember: 'Event, rule, account. And each month compare both sides.',
      first: ['start/erp-close'],
      inside: [
        ['Priorities', 'The mapping looks at several levels: first a special rule, such as item and warehouse, then a general one.'],
        ['Between companies', 'If debit and credit belong to two financial companies, LN creates the intercompany entries.'],
        ['Periods', 'Fiscal, reporting and tax periods can differ. Each part, such as sales or purchasing, has its own lock.'],
        ['Subledgers', 'Payables and receivables keep single invoices. Their sum stands in the ledger on a control account.'],
      ],
      fails: [['Stock and ledger differ by a few thousand', 'Transactions were not mapped, or someone posted by hand', 'Work through the reconciliation by type of transaction, and not by amount.']],
      traps: [['Send everything that finds no rule to one account', 'It is convenient, and in December 9 000 entries lie there. Better let them fail, and repair the rule.']],
      senior: [['How do you test a mapping before the start?', 'List all kinds of events the company has, run each once in a test company, and let accounting sign the entries. It takes two days and saves the first month-end.']],
      links: [['Infor LN: mapping scheme details', `${LN}/tfolh/help/tf/gld/tfgld4574m000.html`], ['Infor LN: user guide for integration mapping', 'https://docs.infor.com/ln/10.7/en-us/lnolh/docs/ln_10.7_tfintmapug__en-us.pdf']],
    },
  },
]
