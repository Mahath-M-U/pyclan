import { py } from './kit'
import type { CodeDef, Def, StepsDef } from './kit'

const code = { kind: 'code', module: 'erp-produce' } as const satisfies Partial<CodeDef>
const steps = { kind: 'steps', module: 'erp-produce' } as const satisfies Partial<StepsDef>
const LN = 'https://docs.infor.com/ln/2026.x/en-us/lnolh'

/** Making things, and knowing what they cost. */
export const ERP_PRODUCE: Def[] = [
  {
    ...steps,
    topics: ['sap'],
    id: 'erp/plan-to-produce',
    title: 'Plan to produce in SAP',
    summary: 'Follow 100 laptops from the plan to the shelf: planned order, production order, confirmation, goods receipt, settlement.',
    idea: [
      'Planning (MRP) compares what is needed with what is there, and writes planned orders. A planned order is a proposal. Nobody has to act on it, and the next planning run may change it.',
      'Shortly before the start it is converted into a production order. The order has a copy of the bill of materials and of the routing, with quantities, times and planned costs. After its release, people may take parts and work on it.',
      'Three postings tell finance what happened: parts go out of stock (goods issue), hours are confirmed, and finished laptops go into stock (goods receipt). What is left on the order in the end is the variance, and settlement moves it on.',
    ],
    start: 'Customers will need 100 laptops in March',
    steps: [
      ['Plan', 'MRP compares demand with stock and proposes what to make and buy.', 'Work out that 100 laptops are missing in March', 'Propose to buy 100 screens in time'],
      ['Create and release', 'A planned order becomes a production order, and people may begin.', 'Copy the bill of materials and the routing into an order', 'Check that all parts are there, and set the status Released'],
      ['Issue parts', 'Parts leave the warehouse and are charged to the order.', 'Post 100 screens from stock to the order', 'Take screws off the stock automatically when the work is confirmed'],
      ['Confirm work', 'People report quantities, times and scrap for each operation.', 'Report 98 good ones and 2 scrapped', 'Report 6.5 hours at the assembly line'],
      ['Receive and settle', 'Finished goods go into stock, and the rest of the costs is moved on.', 'Post 98 laptops into stock at standard cost', 'Move the difference between actual and standard to a variance account'],
    ],
    qs: [
      ['Parts were issued and nothing has been finished at the end of the month. Where are the costs?', 'They are work in process', 'They are lost', 'They are in sales', 'WIP stands in the balance sheet until the laptops are done. It is cancelled when the order is delivered or technically completed.'],
      ['An order was released, and then the bill of materials changed. What does the order use?', 'Its own copy, from the day it was created', 'The new one', 'None', 'The order has to be read again or changed by hand. That is on purpose, because work may have begun.'],
      ['Small screws are not issued one by one. How are they posted?', 'By backflushing: taken off when the work is confirmed', 'Not at all', 'Once a year', 'The system multiplies the finished quantity by the bill of materials. Scrap that is not reported makes the stock wrong.'],
    ],
    terms: [['Planned order', 'A proposal of planning to make or buy.'], ['Production order', 'The instruction to make a quantity by a date.'], ['Routing', 'The operations in their order, with work centres and times.'], ['Confirmation', 'The report of quantities, times and scrap.'], ['Backflush', 'Parts are taken off stock automatically when work is confirmed.']],
    real: { note: 'The same steps as they appear in SAP: the Fiori app, and the old transaction where it still exists.', lines: py`
Plan               Schedule MRP Runs, Monitor Material Coverage      MD01N, MD04
Convert            Convert Planned Orders                            CO40, CO41
Create, release    Manage Production Orders (F2336)                  CO01, CO02
Issue parts        Post Goods Movement                               MIGO (movement type 261)
Confirm            Confirm Production Operation (F3069)              CO11N
Receive            Post Goods Movement                               MIGO (movement type 101)
Settle             period-end job, or posted with each event         KO88, CO88
` },
    deep: {
      plain: 'A factory has to know what to make, when, from which parts, and by whom. If somebody only shouts it across the hall, parts are missing, and nobody knows what a laptop cost. The production order holds all of this together, from the first screw to the cost at the end.',
      like: ['A cake for Saturday', [['“We need a cake”', 'The planned order'], ['The recipe on the kitchen table', 'The production order with its copy of parts and steps'], ['Flour is gone, the cake is there', 'Goods issue and goods receipt']], 'At home nobody asks what the cake cost. In a factory this question is half of the order.'],
      example: ['Order 1000417, 100 laptops', [
        ['Released', 'Planned costs are calculated.', [['Planned', '$52 000']]],
        ['Issued', '100 sets of parts leave the stock.', [['Costs so far', '$46 000']]],
        ['Confirmed', '98 good, 2 scrapped, half an hour more than planned.', [['Costs so far', '$52 900']]],
        ['Received', '98 laptops at a standard cost of $520.', [['Credit', '$50 960']]],
        ['Settled', 'The order is empty, and the rest is explained.', [['Variance', '$1 940']]],
      ]],
      myths: [['MRP tells the factory what to do', 'It proposes. A planner looks at exceptions and decides.'], ['When the goods are received, the order is done', 'It still has to be completed technically and settled. Otherwise open orders pile up and planning counts on them.']],
      remember: 'Propose, release, issue, confirm, receive, settle.',
      first: ['start/erp-supply'],
      inside: [
        ['MRP Live', 'In S/4HANA the planning run works in the database, so big plants can plan several times a day. Finite capacity and detailed scheduling are done in PP/DS.'],
        ['Stock types', 'Finished goods can go to quality inspection first. They exist then, and cannot be sold yet.'],
        ['Other ways to produce', 'Repetitive manufacturing works without single orders, by quantity and period. Process industries use process orders with a recipe.'],
        ['Costs at once', 'With event-based posting, WIP and variances appear with each step and not only at month-end. SAP recommends this in the public cloud edition.'],
      ],
      fails: [['Orders are released, and parts are missing on the line', 'Nobody ran the availability check, or the stock is wrong', 'Check when releasing, and count critical parts often.']],
      traps: [['Confirm everything on Friday', 'Then the stock is wrong for five days, and planning works with it.']],
      senior: [['The variance of one product is high each month. Where do you look?', 'Split it: price of parts, quantity used, hours, lot size. If the quantity is off each time, the bill of materials is wrong, and not the people.']],
      links: [['SAP: make-to-stock production, discrete manufacturing', 'https://help.sap.com/docs/s4hana-cloud-best-practices/make-to-stock-production-discrete-manufacturing-bj5-kz/overview-table?locale=en-US&state=PRODUCTION&version=2608'], ['SAP: manufacturing in the public edition', 'https://learning.sap.com/courses/implementing-sap-s-4hana-cloud-public-edition-manufacturing-execution/introducing-sap-s-4hana-cloud-public-edition-manufacturing_f3508f88-1b58-4e99-9f5e-44c13140396a']],
    },
  },
  {
    ...steps,
    topics: ['infor'],
    id: 'erp/ln-production',
    title: 'Plan to produce in Infor LN',
    summary: 'Follow a machine from the plan to the warehouse in LN: Enterprise Planning, job shop order, material, hours, completion.',
    idea: [
      'Enterprise Planning works out planned production orders and planned purchase orders. A planner confirms them, and they are transferred to the execution level. There they become real orders.',
      'The job shop order has materials from the bill of material and operations from the routing. When it is released, LN asks the warehouse for the materials with an outbound order. Production and warehouse are two parts that send each other orders.',
      'Operations are reported complete, with good and rejected quantities. Hours are booked on them. Then the order is reported complete, the products go to the warehouse, and at the end the order is closed, and its results are calculated.',
    ],
    start: 'A customer needs 10 pumps in six weeks',
    steps: [
      ['Plan', 'Enterprise Planning proposes orders for make and buy.', 'Find out that 10 pumps and 20 seals are missing', 'Transfer a planned order to the execution level'],
      ['Release', 'The order may be worked on, and material is asked for.', 'Send an outbound order for 20 seals to the warehouse', 'Print the papers, or show the work on the screen of the shop floor'],
      ['Issue material', 'The warehouse delivers to the order or to a stock beside the line.', 'Pick 20 seals and bring them to the work centre', 'Record which lot number went into which pump'],
      ['Report operations', 'Finished, rejected and hours are reported, operation by operation.', 'Report 10 pumps as assembled, 1 rejected at testing', 'Book 14 hours on the operation Assembly'],
      ['Complete and close', 'The products go to the warehouse, and the costs are compared.', 'Receive 9 pumps in the warehouse by an inbound order', 'Work out the difference between estimated and actual costs'],
    ],
    qs: [
      ['The order is released, and the material has not arrived. Where do you look?', 'At the outbound order in Warehousing', 'In the routing', 'In the sales order', 'Production only asked. Whether the seals were picked, is a question for the warehouse.'],
      ['What is a phantom in a bill of material?', 'A part that is assembled in passing and never goes to stock', 'A wrong entry', 'A part without a price', 'Its own parts are moved into the order above, so no separate order is needed.'],
      ['A big machine takes months and is made only once. What fits better than a job shop order from stock?', 'Project control, with planning by activities', 'Kanban', 'A purchase order', 'LN is made for companies that build to order. A project collects demand, costs and dates of one customer.'],
    ],
    terms: [['Enterprise Planning', 'The part of LN that plans supply and demand.'], ['Job shop order', 'An order to make a quantity, with materials and operations.'], ['Work centre', 'A group of people or machines that does operations.'], ['Floor stock', 'Cheap material that lies beside the line and is not issued order by order.'], ['Outbound order line', 'The request to the warehouse to deliver something.']],
    deep: {
      plain: 'Infor LN grew up in factories for machines, aircraft and vehicles. There a product has thousands of parts, and takes weeks. So LN separates clearly: planning proposes, production makes, the warehouse brings and takes. Each part sends the other an order, and that makes it easy to see where something is stuck.',
      like: ['A restaurant with a separate cellar', [['The menu plan for the week', 'Enterprise Planning'], ['The kitchen writes a slip to the cellar', 'The outbound order'], ['The dish goes to the counter', 'Reporting complete']], 'In a kitchen everybody hears when something is missing. In a factory it has to stand on a screen.'],
      example: ['10 pumps', [
        ['Week 1', 'The planned order is transferred.', [['Order', 'PRD000812']]],
        ['Week 3', 'Released. The warehouse picks 20 seals and 10 housings.', [['Material', '$3 100']]],
        ['Week 5', 'Assembled and tested, one is rejected.', [['Hours', '14'], ['Good', '9']]],
        ['Week 6', 'Nine go to the warehouse, one is repaired.', [['Actual against estimate', '+4 %']]],
      ]],
      myths: [['LN is SAP with other names', 'The chain is the same. But LN separates logistic and financial companies, and sends work to the warehouse as orders of its own.'], ['Each part has to be issued', 'Floor stock and backflushing exist for a reason. Track what is expensive or critical.']],
      remember: 'Production asks, the warehouse brings, and closing the order shows what it cost.',
      first: ['start/erp-supply'],
      inside: [
        ['Origin of orders', 'An order can come from planning, from a sales order, from a kanban signal, or be entered by hand. The origin decides who may change it.'],
        ['Backflushing', 'Materials and hours can be booked automatically when an operation is reported complete, by the estimated quantities.'],
        ['Assembly', 'For lines that build mixed variants, such as trucks, LN has assembly orders with line stations and a sequence.'],
        ['Shop floor', 'People can start and stop work on a terminal. Times and quantities then come from there and not from paper.'],
      ],
      fails: [['An order cannot be closed', 'Outbound lines are still open, or hours were not processed', 'Check warehouse orders and hours first. Nothing may be on its way.']],
      traps: [['Release all orders on Monday, then everybody knows what to do', 'The material of the whole week leaves the stock, and the urgent order finds none. Release what can start soon.']],
      senior: [['Planned dates are never met. What do you check?', 'The lead times in the routing against real ones, waiting and moving times, and the capacity of the bottleneck. Planning is only as good as these three.']],
      links: [['Infor LN: manufacturing user guide', `${LN}/timanufactug/default.html`]],
    },
  },
  {
    ...code,
    topics: ['sap'],
    id: 'erp/product-cost',
    title: 'What does a product cost? (SAP)',
    summary: 'Calculate the standard cost of a laptop from parts, work and overhead, compare it with reality, and see the profit.',
    idea: [
      'A cost estimate goes through the bill of materials and the routing. Quantity times price for each part, time times rate for each operation, and a surcharge for what cannot be counted, such as rent.',
      'If the estimate is released, it becomes the standard price. For a month or a year, each laptop goes into stock at this value, whatever it really cost. The difference is shown as a variance.',
      'The material ledger can work out the actual cost at month-end and spread the differences over stock and sales. In S/4HANA the ledger itself is always active, while actual costing is switched on separately.',
    ],
    run: { ask: 'Run it, and see what the 520 dollars are made of', code: py`
parts = [("screen", 1, 140), ("board", 1, 210), ("case", 1, 60), ("battery", 1, 50)]
work = [("assembly", 0.5, 40), ("test", 0.25, 40)]
material = sum(q * p for _, q, p in parts)
labour = sum(h * rate for _, h, rate in work)
overhead = 30.0
print("material", material)
print("labour", labour)
print("overhead", overhead)
print("standard cost", material + labour + overhead)
`, why: 'Most of it is material. An hour saved in assembly helps less than a screen that costs 5 per cent less.' },
    write: [{ ask: 'Print the margin in dollars, and as a percentage of the price with 1 digit', starter: ['price, cost = 799, 520', ''], answer: ['margin = price - cost', 'print(margin, f"{margin / price * 100:.1f}%")'], expect: ['279 34.9%'], hint: 'The margin is price minus cost. Divide it by the price, not by the cost.', why: 'Freight, discounts and service still come off this. Margin analysis shows them for each customer and product.' }],
    turn: { ask: 'The supplier raises the price of the screen. Change screen to 175', code: py`
screen = 140
other = 380
standard = 520
variance = screen + other - standard
print("price variance per laptop:", variance)
`, sets: 'screen', to: '175', watch: 'variance', why: 'The standard price does not move. The 35 dollars show up as a variance, and someone asks why.' },
    real: { note: 'Where this happens in SAP.', lines: py`
CK11N    cost estimate for one product              (app: Create Material Cost Estimate)
CK40N    costing run for many products              (app: Manage Costing Runs, Estimated Costs)
CK24     mark and release: it becomes the standard price
KKBC_ORD analysis of one order: plan, actual, variance
CKMLCP   actual costing run at month-end            (app: Manage Costing Runs, Actual Costs)
` },
    qs: [
      ['When does a new standard cost take effect?', 'When it is released, usually at the start of a period', 'At once when it is calculated', 'When a customer pays', 'At release, the stock you have is valued anew, and the difference is posted.'],
      ['Sales asks which customers bring profit. Which tool answers that?', 'Margin analysis', 'MRP', 'The cost estimate', 'It is part of the Universal Journal in S/4HANA: revenue and costs by customer, product and region.'],
      ['Why not simply use the last purchase price as the cost?', 'It jumps, and hides whether production got better', 'It is forbidden', 'It is always too high', 'A fixed standard makes deviations visible. Many companies want both, and use actual costing beside it.'],
    ],
    terms: [['Standard cost', 'The planned cost of a product, fixed for a time.'], ['Activity rate', 'What an hour at a work centre costs.'], ['Overhead', 'Costs that cannot be assigned to one product directly.'], ['Variance', 'Actual cost minus standard cost.'], ['Material ledger', 'Keeps the value of each material in several currencies and valuations.']],
    deep: {
      plain: 'If you do not know what a product costs, you do not know whether you earn money with it. Parts are easy. But how much of the hall, the electricity and the planner belongs to one laptop? Product costing gives an agreed answer, and shows each month how far reality was away from it.',
      like: ['A budget for a holiday', [['The plan: hotel, food, train', 'The standard cost'], ['What you really spent', 'The actual cost'], ['“Food was 80 more”', 'The variance']], 'After a holiday the matter is closed. In a company the variance goes into the profit of the month.'],
      example: ['One laptop, March', [
        ['Plan', 'The estimate is released on 1 March.', [['Standard', '$520']]],
        ['Reality', 'Screens were dearer, assembly was faster.', [['Actual', '$541']]],
        ['Split', 'Price and quantity are shown apart.', [['Price', '+$25'], ['Time', '-$4']]],
        ['Profit', 'Sold for $799, with the real cost.', [['Margin', '$258']]],
      ]],
      myths: [['A variance means that somebody made a mistake', 'Often the plan was old. First ask whether the standard still fits.'], ['Fixed costs do not belong into a product', 'It depends on the question. For a price floor leave them out, for a yearly profit you need them.']],
      remember: 'Estimate, release, compare, explain.',
      first: ['erp/plan-to-produce', 'start/erp-close'],
      inside: [
        ['Cost components', 'The estimate keeps material, labour and overhead apart through all levels. So you still see the share of labour in a finished machine.'],
        ['Rates', 'A rate is planned cost of a cost centre divided by planned hours. Fewer hours than planned leave costs behind that nobody has paid for.'],
        ['Variance categories', 'Input price, input quantity, resource usage, lot size and scrap. Each points to another department.'],
        ['Actual costing', 'At month-end, price differences of parts roll up through the products to the cost of goods sold.'],
      ],
      fails: [['The estimate is far too low', 'A part has no price, or the routing has no times', 'Read the messages of the estimate. A missing price is counted as zero.']],
      traps: [['Calculate anew each week, to be exact', 'Then no variance ever appears, and nobody learns. Fix it for a time, and look at the differences.']],
      senior: [['Sales wants to sell at 480, below cost. What do you say?', 'Ask what the costs would be without this order. If the hall is empty anyway, everything above material and extra hours helps, once. As a rule it ruins the price.']],
      links: [['SAP: material ledger', 'https://learning.sap.com/courses/product-cost-planning-in-sap-s-4hana/describing-material-ledger'], ['SAP: performing settlement', 'https://learning.sap.com/courses/cost-object-controlling-in-sap-s-4hana/performing-settlement'], ['SAP: production costs, event-based', 'https://help.sap.com/docs/SAP_S4HANA_CLOUD/4032610758dc437089f0c28320eec93f/5298d94893d14aac8472fbc4ac1075ea.html']],
    },
  },
  {
    ...code,
    topics: ['infor'],
    id: 'erp/ln-cost',
    title: 'What does a product cost? (Infor LN)',
    summary: 'Roll costs up through the levels of a machine, and compare estimate and reality for one order.',
    idea: [
      'LN calculates the standard cost level by level. First the purchased parts, then the assemblies made from them, then the machine. Each level adds its operations and surcharges.',
      'Cost components keep the kinds of cost apart, such as material, labour, machine and subcontracting. The report shows them for each product and each order.',
      'Not every item uses a standard. LN also values stock by moving average, by lot, by serial number, or first in first out. A machine that is built once for one customer is best valued by its own costs.',
    ],
    run: { ask: 'Run it, and watch the costs roll up from the parts to the pump', code: py`
bom = {"pump": [("motor", 1), ("housing", 1)], "housing": [("casting", 1), ("seal", 2)]}
bought = {"motor": 180, "casting": 70, "seal": 4}
labour = {"pump": 36, "housing": 22}

def cost(item):
    if item in bought:
        return bought[item]
    return labour[item] + sum(q * cost(part) for part, q in bom[item])

print("housing", cost("housing"))
print("pump", cost("pump"))
`, why: 'The housing had to be known before the pump could be calculated. That is why it is called a roll-up.' },
    write: [{ ask: 'Print each cost component with its difference: actual minus estimate', starter: ['estimate = {"material": 258, "labour": 58}', 'actual = {"material": 249, "labour": 71}', ''], answer: ['for name in estimate:', '    print(name, actual[name] - estimate[name])'], expect: ['material -9', 'labour 13'], hint: 'Go through the names in estimate, and subtract.', why: 'In sum it is only 4 more. Apart, you see that labour needs a look.' }],
    turn: { ask: 'The company buys the motor from another supplier. Change motor to 150', code: py`
motor = 180
housing = 100
labour = 36
pump = motor + housing + labour
print("pump", pump)
`, sets: 'motor', to: '150', watch: 'pump', why: 'In LN the new price takes effect with the next actualised calculation, and the stock is valued anew.' },
    qs: [
      ['A special machine is built once. Which valuation fits?', 'Its own actual costs, by serial number or project', 'A standard for the year', 'The price of the last one', 'There is no second one to compare with. The contract price stands against what it really cost.'],
      ['What does LN do when a new standard cost is actualised?', 'It values the stock anew and posts the difference', 'It changes old invoices', 'It closes all orders', 'So the stock account and the stock list still agree.'],
      ['Subcontracted work costs more than planned. Where is it visible?', 'In its own cost component on the order', 'Only at the supplier', 'Nowhere', 'Provided that components were separated in the setup. This is hard to change later.'],
    ],
    terms: [['Cost roll-up', 'Calculating costs level by level, from the parts upwards.'], ['Cost component', 'A kind of cost, such as material or labour.'], ['Surcharge', 'An extra amount or percentage for indirect costs.'], ['Inventory valuation', 'The rule by which stock gets its value.'], ['Actualise', 'Make a calculated standard cost valid.']],
    deep: {
      plain: 'A pump has parts, and some parts have parts themselves. To know what it costs, you begin at the bottom and work upwards. LN does this for thousands of items. After the work, it puts the real costs beside the estimate, and shows where they differ.',
      like: ['The bill of a wedding', [['The flowers alone', 'A cost component'], ['The table with everything on it', 'An assembly'], ['The whole evening', 'The finished product']], 'A wedding is billed once. A product is calculated again each time prices change.'],
      example: ['Order for 10 pumps', [
        ['Estimated', 'From bill of material and routing.', [['Per pump', '$316']]],
        ['Material', 'Castings were bought cheaper.', [['Difference', '-$9']]],
        ['Labour', 'Testing took longer.', [['Difference', '+$13']]],
        ['Result', 'The order is closed, and the variance is posted.', [['Per pump', '$320']]],
      ]],
      myths: [['The cheaper the estimate, the better', 'An estimate that is too low makes each order look bad, and leads to prices that lose money.'], ['Costing is a matter for finance', 'Engineering sets the parts, production the times, purchasing the prices. Finance only adds them up.']],
      remember: 'From the bottom to the top, in components, and then compare.',
      first: ['erp/ln-production'],
      inside: [
        ['Three amounts', 'An order has estimated costs, actual costs and the value at which products go to stock. Variances are made from these.'],
        ['Rates', 'Labour and machine rates are kept for each work centre or task, and can include their own overhead.'],
        ['Surcharges', 'For stock-keeping, buying or administration, as a percentage or an amount, by item or by warehouse.'],
        ['Projects', 'For engineer-to-order, costs are collected by project, element and activity, and are compared with the contract.'],
      ],
      fails: [['The cost of an assembly does not change, although a part got dearer', 'Only the part was calculated', 'Run the calculation for all levels, and then actualise it.']],
      traps: [['One cost component for everything', 'It is simple on the first day. After that, nobody can explain a difference.']],
      senior: [['How often should standards be renewed?', 'Once a year as a rule, and in between for parts whose price moves strongly, with a limit set by finance. Each renewal needs an approval, because it moves the profit.']],
      links: [['Infor LN: manufacturing user guide', `${LN}/timanufactug/default.html`]],
    },
  },
  {
    ...code,
    topics: ['sap', 'infor'],
    id: 'erp/process-manufacturing',
    title: 'Paint, food and medicine: process manufacturing',
    summary: 'Some products are mixed and not assembled. Work with recipes, batches, co-products and best-before dates.',
    idea: [
      'A laptop can be taken apart again, paint cannot. Process industries work with a formula: so much of each ingredient for a batch of 1 000 litres. Quantities are scaled, and some ingredients evaporate.',
      'Out of one process several things can come. A co-product is wanted and carries a share of the costs. A by-product comes along anyway, such as whey from making cheese.',
      'Each batch gets a number, and its properties are measured: strength, colour, best-before date. If something is wrong, you have to find within hours all customers who got it.',
    ],
    run: { ask: 'Run it, and scale a formula for 1 000 litres to an order of 2 500', code: py`
formula = {"water": 600, "resin": 300, "pigment": 120}
base, order = 1000, 2500
yield_share = 0.98
factor = order / base / yield_share
for name, q in formula.items():
    print(f"{name:<8}{q * factor:>8.1f}")
`, why: 'Two per cent are lost in pipes and tanks. So you have to put in a bit more than you want to take out.' },
    write: [{ ask: 'Find the customers who got something from batch B7', starter: ['made = {"P1": ["B7", "B8"], "P2": ["B9"], "P3": ["B7"]}', 'sold = {"P1": ["Asha", "Omar"], "P2": ["Li"], "P3": ["Rosa"]}', ''], answer: ['hit = [p for p, used in made.items() if "B7" in used]', 'print([c for p in hit for c in sold[p]])'], expect: ["['Asha', 'Omar', 'Rosa']"], hint: 'First find the products made with B7, then collect their customers.', why: 'This is a trace forwards. In a recall, the law gives you hours, not weeks.' }],
    turn: { ask: 'One process gives cream and skimmed milk. Costs are shared by value. Change cream_value to 900', code: py`
cost = 1000
cream_value = 300
milk_value = 900
share = cost * cream_value / (cream_value + milk_value)
print("cream carries", round(share))
`, sets: 'cream_value', to: '900', watch: 'round(share)', why: 'If cream becomes worth more, it carries more. The cost of the process is still 1 000.' },
    qs: [
      ['The resin of today is stronger than usual. What does the plant do?', 'It corrects the quantity by the measured strength', 'It takes the usual quantity', 'It stops the plant', 'This is called active ingredient management. The formula is valid for a normal strength.'],
      ['Two batches with different best-before dates are in stock. Which goes out first?', 'The one that expires first', 'The bigger one', 'The newest', 'First expired, first out (FEFO). Many customers also want a minimum remaining life.'],
      ['You make both devices and liquids. Which orders do you use in SAP?', 'Production orders for devices, process orders for liquids', 'Only production orders', 'Only purchase orders', 'A process order uses a master recipe with phases and resources.'],
    ],
    terms: [['Formula', 'Ingredients and quantities for a batch.'], ['Master recipe', 'Formula plus the steps, with their settings.'], ['Batch', 'A quantity made together, with one number. Also called a lot.'], ['Co-product', 'A second wanted product of the same process.'], ['Shelf life', 'How long a batch may be used.']],
    deep: {
      plain: 'In one kind of factory, parts are screwed together. In the other, things are mixed, heated and filled. Here nothing can be counted in pieces, quantities vary a little, and what came out has to be measured. So an ERP needs other master data: recipes instead of parts lists, and batches with properties.',
      like: ['Making jam', [['The recipe for one kilo', 'The formula'], ['Weight that boils away', 'The yield'], ['The date on the lid', 'Batch and shelf life']], 'At home you taste. A factory measures, writes it down, and signs it.'],
      example: ['Blue paint, batch B7', [
        ['Order', '2 500 litres.', [['Pigment', '306.1 kg']]],
        ['Made', 'The colour is measured, and a little pigment is added.', [['Colour', 'in range']]],
        ['Released', 'Quality signs, and only now may it be sold.', [['Status', 'unrestricted']]],
        ['Filled', '2 496 litres in cans, all with B7 on them.', [['Yield', '99.8 %']]],
      ]],
      myths: [['A recipe is a bill of materials for liquids', 'It also has times, temperatures, order of adding and limits. The same ingredients in another order can be another product.'], ['By-products are waste', 'Some are sold, some cost money to get rid of. Both belong into the calculation.']],
      remember: 'Scale by yield, measure each batch, and be able to trace in both directions.',
      first: ['start/erp-supply'],
      inside: [
        ['Phases', 'A process order has operations with phases, such as heating to 80 degrees for 20 minutes. Values can come straight from the machines.'],
        ['Batch search', 'When delivering, the system looks for batches that fit the customer: strength, age, country approval.'],
        ['Catch weight', 'A cheese is sold by the piece and priced by the kilo. Stock is kept in two units.'],
        ['Records', 'For medicine, a batch record with signatures proves how it was made. Electronic signatures follow strict rules, such as 21 CFR Part 11 in the USA.'],
      ],
      fails: [['After a complaint nobody can say what was in it', 'Batch numbers were not recorded when filling', 'Scan the batch at each issue and receipt, and make it a must.']],
      traps: [['Keep recipes in a spreadsheet, the ERP has only the total', 'Then nobody knows which version was used. Recipes need versions and approval.']],
      senior: [['How do you test whether you could do a recall?', 'Choose any batch, start the clock, and list all customers and all raw material. If it takes longer than two hours, repair the gap you found. Repeat it each year.']],
      links: [['SAP: discrete and process manufacturing', 'https://help.sap.com/docs/SAP_S4HANA_CLOUD/2bba750d1e124e1ea2a039bb1cd9b6c5/26ebed4e2dc24f5ea06491950d3b1b72.html'], ['GS1: traceability', 'https://www.gs1.org/standards/gs1-global-traceability-standard'], ['Infor LN: manufacturing user guide', `${LN}/timanufactug/default.html`]],
    },
  },
  {
    ...code,
    topics: ['sap', 'infor'],
    id: 'erp/kanban',
    title: 'Kanban: an empty box is the order',
    summary: 'Supply parts by use and not by plan, and work out how many boxes you need.',
    idea: [
      'Beside the line stand boxes with parts. If one is empty, that is the signal to bring a full one. Nobody plans, and nobody writes an order. This is called pull.',
      'The number of boxes follows from daily use, the time until a full box is back, a reserve, and the size of a box. Too few, and the line stops. Too many, and money lies around.',
      'In the ERP each box is a card with a status, such as full and empty. A scan sets it to empty, and the system creates the transfer, the production order or the purchase order.',
    ],
    run: { ask: 'Run it, and see boxes become empty and come back', code: py`
boxes = ["full", "full", "full"]
def show(what):
    print(f"{what:<18}", boxes)

show("morning")
boxes[0] = "empty"
show("first one used")
boxes[0], boxes[1] = "in transit", "empty"
show("second one used")
boxes[0] = "full"
show("first one is back")
`, why: 'The third box was the reserve while the first was away. No one had to plan it.' },
    write: [{ ask: 'Work out the number of boxes, rounded up: use per day × days × (1 + reserve) ÷ box size', starter: ['import math', 'per_day, days, reserve, box = 240, 2, 0.25, 100', ''], answer: ['print(math.ceil(per_day * days * (1 + reserve) / box))'], expect: ['6'], hint: 'math.ceil(…) rounds up. Inside is the formula of the task.', why: 'That is 600 parts in the loop. If a box comes back in one day and not in two, three are enough.' }],
    turn: { ask: 'The way back takes longer since the warehouse moved. Change days to 4', code: py`
import math
days = 2
boxes = 6
needed = math.ceil(240 * days * 1.25 / 100)
print("line stops:", needed > boxes)
`, sets: 'days', to: '4', watch: 'needed', why: 'The number of boxes fits one situation. When use or time changes, calculate it again.' },
    qs: [
      ['Which part suits kanban best?', 'One that is used evenly every day', 'One that is needed twice a year', 'One made for a single customer', 'Pull lives from steady use. Rare or expensive parts are better planned.'],
      ['Who starts the supply?', 'The one who uses the parts, by emptying a box', 'The MRP run at night', 'The supplier', 'So exactly what was used is replaced.'],
      ['Use grows by half for a promotion. What do you do?', 'Add cards for this time', 'Nothing, kanban finds its own way', 'Switch off scanning', 'The loop only knows the past. Known peaks need a person.'],
    ],
    terms: [['Pull', 'Supply starts when something was used.'], ['Kanban card', 'The signal for one box. Today often a barcode.'], ['Control cycle', 'Who supplies whom, with how many boxes of what size.'], ['Supermarket', 'A small stock from which lines take what they need.'], ['Takt time', 'The rhythm in which customers need a product.']],
    deep: {
      plain: 'At home you buy milk when the second-to-last bottle is opened. You need no plan and no computer. Kanban does this in a factory. Toyota saw that a simple signal at the right place works better than a clever plan that is out of date by noon.',
      like: ['The toilet paper on the shelf', [['The last pack is opened', 'The empty box'], ['You put it on the list', 'The scan'], ['One pack in reserve', 'The safety factor']], 'At home it does not matter if it comes on Thursday or Friday. A line stops after minutes.'],
      example: ['Screws at line 3', [
        ['07:40', 'A box is empty, and the worker scans its code.', [['Status', 'empty']]],
        ['07:41', 'The warehouse sees a transfer on the screen.', [['Quantity', '100']]],
        ['08:20', 'The full box is there and is scanned.', [['Status', 'full']]],
        ['Evening', 'The loop turned three times.', [['Used', '300']]],
      ]],
      myths: [['Kanban needs no ERP', 'Cards work without one. But then purchasing and accounting do not know what is going on.'], ['Kanban means no stock', 'It means a stock with an upper limit that everybody can see.']],
      remember: 'Empty box, scan, full box. And count the boxes again when life changes.',
      first: ['start/erp-supply'],
      inside: [
        ['In SAP', 'A control cycle joins a supply area with a source: production in house, supplier, or stock transfer. The kanban board shows all boxes in colours.'],
        ['In Infor LN', 'Floor stock and kanban supply a shop floor warehouse. The signal creates a transfer or an order.'],
        ['With suppliers', 'The supplier sees the empty boxes in a portal and delivers. A scheduling agreement holds price and terms.'],
        ['With MRP', 'Planning still runs for the raw material behind it, and to tell suppliers what is coming.'],
      ],
      fails: [['The system says full, the box is empty', 'Somebody took parts without scanning', 'Make scanning part of the movement: the empty box only fits on a shelf with a scanner.']],
      traps: [['More boxes solve every problem', 'They hide it. Take one away now and then, and see what does not work.']],
      senior: [['How do you begin in a plant that plans everything?', 'With one line and twenty steady parts. Measure missing parts and stock before and after. The next line will ask for it by itself.']],
      links: [['SAP: discrete manufacturing', 'https://help.sap.com/docs/SAP_S4HANA_CLOUD/2bba750d1e124e1ea2a039bb1cd9b6c5/26ebed4e2dc24f5ea06491950d3b1b72.html'], ['Infor LN: manufacturing user guide', `${LN}/timanufactug/default.html`]],
    },
  },
  {
    ...code,
    topics: ['sap', 'infor'],
    id: 'erp/variants',
    title: 'One product, a million variants',
    summary: 'Customers choose colour, size and extras. Describe the choices once, and let rules find parts, price and mistakes.',
    idea: [
      'With 5 screens, 4 memories, 6 colours and 3 keyboards you have 360 laptops. Nobody creates 360 materials. You create one that can be configured, with characteristics and their values.',
      'One bill of materials holds all possible parts. A rule at each part says when it is needed. So one configuration picks its own parts, its operations and its price.',
      'Other rules forbid what does not go together. The customer sees at once that the small case cannot take the big battery, and not after three weeks.',
    ],
    run: { ask: 'Run it, and see a choice become a parts list', code: py`
super_bom = [
    ("board", lambda c: True),
    ("screen 14", lambda c: c["size"] == 14),
    ("screen 16", lambda c: c["size"] == 16),
    ("graphics card", lambda c: c["use"] == "games"),
]
choice = {"size": 16, "use": "games"}
print([part for part, needed in super_bom if needed(choice)])
print([part for part, needed in super_bom if needed({"size": 14, "use": "office"})])
`, why: 'The list of parts exists only once. The rules cut out what a customer needs.' },
    write: [{ ask: 'Write price(c): 700, plus 200 for size 16, plus 300 for use "games"', starter: [], answer: ['def price(c):', '    total = 700', '    if c["size"] == 16:', '        total += 200', '    if c["use"] == "games":', '        total += 300', '    return total', ''], tail: ['print(price({"size": 14, "use": "office"}), price({"size": 16, "use": "games"}))'], expect: ['700 1200'], hint: 'Begin with 700, and add with two separate ifs.', why: 'Surcharges for values instead of a price list with 360 lines.' }],
    turn: { ask: 'A rule says: the graphics card needs size 16. Change size to 16', code: py`
size = 14
use = "games"
valid = not (use == "games" and size < 16)
print("can be built:", valid)
`, sets: 'size', to: '16', watch: 'valid', why: 'The configurator says so while the customer is still choosing. In the factory it would have cost a day.' },
    qs: [
      ['The same variant is ordered 200 times a month. What do you do?', 'Create it as a material variant and keep it in stock', 'Configure it each time', 'Take it off the list', 'Then planning can work with it, and delivery takes a day.'],
      ['Which engine does SAP recommend for new models in S/4HANA?', 'Advanced variant configuration (AVC)', 'Classic LO-VC', 'A spreadsheet', 'In the public cloud edition it is the only one. Classic is still maintained on-premise, and its functions are frozen.'],
      ['How does Infor LN build a variant from a sales order?', 'The product configurator asks for options and generates items and structure', 'A person types the parts', 'It does not', 'Generic items carry the options and constraints. From the answers comes a product variant.'],
    ],
    terms: [['Characteristic', 'Something the customer can choose, such as size.'], ['Configurable material', 'One material that stands for all variants.'], ['Super BOM', 'A bill of materials with all possible parts.'], ['Constraint', 'A rule about what fits together.'], ['Make to order', 'Production starts when the order is there.']],
    deep: {
      plain: 'People want to choose, and factories want to make the same thing all the time. Variant configuration brings both together. You describe the building kit and its rules once. Each customer then gets something of their own, and the factory still gets a clear list of parts and steps.',
      like: ['Ordering a pizza', [['Size and toppings', 'Characteristics and values'], ['“Extra cheese: 1.50”', 'The surcharge'], ['No pineapple on the calzone', 'The constraint']], 'With pizza, everything goes with everything. With machines most combinations are impossible.'],
      example: ['A laptop for Omar', [
        ['Choice', 'Size 16, for games, blue.', [['Combinations', '360']]],
        ['Checked', 'The small battery is not offered any more.'],
        ['Order', 'Price and parts are worked out.', [['Price', '$1 200'], ['Parts', '14 of 61']]],
        ['Made', 'The production order carries the configuration to the line.', [['Delivery', '9 days']]],
      ]],
      myths: [['More choice sells more', 'Most customers take one of few combinations. Look at the last year before you add an option.'], ['The configurator is a matter for sales', 'Its rules come from engineering, and must change with each new part.']],
      remember: 'One product, many values, rules for parts, price and what does not fit.',
      first: ['start/erp-supply'],
      inside: [
        ['Classes', 'Characteristics are collected in a class, and this is assigned to the material. A profile says how it is configured.'],
        ['Dependencies', 'Selection conditions pick parts, procedures set values, and constraints watch over combinations.'],
        ['Tables', 'Long rules, such as which engine fits which frame, belong into a variant table. An engineer can look after it without code.'],
        ['Planning', 'Nobody can forecast 360 variants. You plan the common parts, and shares such as “40 per cent take size 16”.'],
      ],
      fails: [['An order arrives in the factory without a screen', 'No condition was true for the chosen value', 'Test each value at least once, and let a report list the parts that are never or always chosen.']],
      traps: [['Put every rule into code', 'After two years nobody dares to change it. Use tables and constraints that an engineer can read.']],
      senior: [['When is configuration the wrong answer?', 'If each machine is really designed anew, that is a project with engineering. And if there are only ten versions, make ten materials.']],
      links: [['SAP: variant configuration in S/4HANA', 'https://learning.sap.com/courses/implementing-variant-configuration-in-sap-s4hana'], ['Infor LN: product model in a sales order', `${LN}/tipcfug/tiom100009.html`]],
    },
  },
]
