import type { Topic } from '../modules'
import { py } from './kit'
import type { Def } from './kit'

const ANY: Topic[] = ['gcp', 'aws', 'azure']
const GC = 'https://docs.cloud.google.com'
const AW = 'https://docs.aws.amazon.com'
const LEARN = 'https://learn.microsoft.com/en-us'
const MS = `${LEARN}/azure`
const code = (module: string) => ({ kind: 'code', module, topics: ANY }) as const
const steps = (module: string) => ({ kind: 'steps', module, topics: ANY }) as const

/** Running it: goals, incidents, load, law and cost. Then data, sign-in for companies, and names. */
export const CLOUD_RUN: Def[] = [
  {
    ...code('cloud-operate'),
    id: 'cloud/slos',
    title: 'Set a goal for reliability',
    summary: 'Say how good is good enough, count how much failure is left, and wake people only when it matters.',
    idea: [
      'An SLI is a measurement from the customer’s side, such as “share of requests answered well within 300 ms”. An SLO is the goal for it, such as 99.9 per cent over 30 days. An SLA is a promise in a contract, with money attached, and is set lower than the SLO.',
      'What is missing to 100 per cent is the error budget. At 99.9 per cent, 43 minutes in 30 days may go wrong. While some is left, you release. When it is used up, you repair first.',
      'An alarm looks at how fast the budget is used up. Fast burning wakes somebody, slow burning becomes a ticket.',
    ],
    run: { ask: 'Run it, and see how much failure a month allows', code: py`
minutes = 30 * 24 * 60
for goal in (99, 99.9, 99.99):
    budget = minutes * (100 - goal) / 100
    print(goal, "percent leaves", round(budget, 1), "minutes")
`, why: 'Each nine more leaves a tenth of the time, and costs far more than the one before.' },
    write: [{ ask: 'Work out the SLI in per cent, rounded to 2 digits, and print whether it reaches the goal', starter: ['good = 998_700', 'total = 1_000_000', 'goal = 99.9', ''], answer: ['sli = round(good / total * 100, 2)', 'print(sli, sli >= goal)'], expect: ['99.87 False'], hint: 'Good divided by total, times 100. Then compare with goal.', why: '99.87 looks good and misses the goal. 1 300 requests failed where 1 000 were allowed.' }],
    turn: { ask: 'The burn rate says how many times too fast the budget is used. Today 1.44 per cent of requests fail. Change failing to 1.44', code: py`
allowed = 0.1
failing = 0.1
burn = round(failing / allowed, 1)
days_left = round(30 / burn, 1)
print("burn rate", burn, "budget lasts", days_left, "days")
`, sets: 'failing', to: '1.44', watch: 'days_left', why: 'At a rate of 14.4 the budget of a month is gone in about two days. In Google’s workbook this is the value that wakes somebody.' },
    qs: [
      ['Why not aim for 100 per cent?', 'Every change is a risk, so nothing could change any more', 'It is not a round number', 'The cloud forbids it', 'And customers would not notice: their own network fails more often.'],
      ['The processor is at 95 per cent and customers are happy. Does somebody have to get up at night?', 'No, alarm on what customers feel', 'Yes, always', 'Only on Sundays', 'High load is a reason to look tomorrow. An alarm at night has to mean that customers are suffering.'],
      ['The budget is used up on the 12th. What does the team do?', 'It puts reliability before new features', 'It raises the budget', 'It switches the alarms off', 'That was agreed before, so nobody has to fight about it now.'],
    ],
    terms: [['SLI', 'A measurement of how customers experience the service.'], ['SLO', 'The goal for that measurement.'], ['SLA', 'A promise in a contract, with a penalty.'], ['Error budget', 'How much may go wrong before the goal is missed.'], ['Burn rate', 'How many times too fast the budget is used up.']],
    deep: {
      plain: 'Nothing works all the time. The question is how much failure customers accept, and who decides that. With a number that all have agreed on, the talk between “release faster” and “be more careful” gets easy: look at what is left of the budget.',
      like: ['Pocket money', [['The amount for a month', 'The error budget'], ['Buying something on the first day', 'A risky release'], ['Nothing left on the 20th', 'Only repairs until the month is over']], 'Pocket money left over can be saved. Error budget cannot, so use it for trying things.'],
      example: ['One month of the shop', [
        ['The goal', '99.9 per cent of requests answered well.', [['Budget', '43.2 minutes']]],
        ['Day 4', 'A bad release, taken back quickly.', [['Used', '12 minutes'], ['Left', '31.2 minutes']]],
        ['Day 15', 'The database moves to its standby.', [['Used', '20 minutes'], ['Left', '11.2 minutes']]],
        ['Day 16', 'The team agrees to ship only small changes until the end of the month.'],
      ]],
      myths: [['The cloud provider’s SLA is our SLO', 'It covers their part and pays back some money. Your customers see the whole chain.'], ['More alarms mean more safety', 'People who are woken for nothing stop listening. Few alarms, and each with something to do.']],
      remember: 'Measure what customers feel, agree on a number, and let the budget decide.',
      inside: [
        ['Count events', 'Good requests divided by all requests. That is easier and fairer than minutes of downtime.'],
        ['Place of measurement', 'Measure at the load balancer, not in the program. A program that has crashed does not count its own errors.'],
        ['Two windows', 'A good alarm looks at a long and a short window together. It starts quickly, and stops soon after the trouble is over.'],
        ['The tools', 'Cloud Monitoring, CloudWatch Application Signals and Azure Monitor can all keep SLOs. The numbers are the same.'],
      ],
      fails: [['The SLO is green, and customers complain', 'It measures the wrong thing, such as the home page and not the payment', 'Pick the two or three journeys customers care about, and measure those.']],
      traps: [['The average time is a good SLI', 'An average hides the slow ones. Use the share of requests that were faster than a limit.']],
      senior: [['A service depends on three others with 99.9 per cent each. What can it promise?', 'If all have to work, about 99.7 at best. To promise more, it needs a way to go on without them: a cache, a queue, a simpler answer.']],
      cost: ['From 99.9 to 99.99 often means a second Region and people on call. Ask first what an hour of downtime costs.'],
      links: [['Google SRE workbook: implementing SLOs', 'https://sre.google/workbook/implementing-slos/'], ['Google SRE workbook: alerting on SLOs', 'https://sre.google/workbook/alerting-on-slos/'], ['CloudWatch: SLOs', `${AW}/AmazonCloudWatch/latest/monitoring/CloudWatch-ServiceLevelObjectives.html`], ['Azure: reliability targets', `${MS}/well-architected/reliability/metrics`]],
    },
  },
  {
    ...steps('cloud-operate'),
    id: 'cloud/incidents',
    title: 'When it breaks: handle an incident',
    summary: 'Who decides, who repairs, who talks to customers, and what you learn from it afterwards.',
    idea: [
      'In an incident the first aim is to stop the damage, not to find the cause. Take back the last release, switch a flag off, send traffic to another zone. The reason can wait for daylight.',
      'Give out roles at once. One person leads and decides. One or two work on the system. One writes to customers and colleagues. The leader does not repair.',
      'Afterwards comes a review without blame. It asks what made the mistake possible, and ends with a few tasks that have an owner and a date.',
    ],
    start: 'Customers cannot pay since 14:02',
    steps: [
      ['Detect', 'Notices that customers suffer, before they have to call.', 'An alarm says that 8 per cent of payments fail', 'A dashboard shows when it began'],
      ['Organise', 'Names a leader, sets how serious it is, and opens one place to talk.', 'Asha leads, and this is severity 1', 'A chat channel and a call are opened'],
      ['Stop the damage', 'Brings customers back to work with the fastest safe step.', 'The release of 14:00 is taken back', 'A flag switches the new payment method off'],
      ['Inform', 'Tells customers and colleagues what is known, at fixed times.', 'The status page says “We are working on it, next update at 14:45”', 'The support team gets a text for callers'],
      ['Learn', 'Writes down what happened, and changes what made it possible.', 'The timeline goes into a review without blame', 'A test for expired certificates gets an owner and a date'],
    ],
    qs: [
      ['14:10. You have an idea about the cause, and the last release was at 14:00. What comes first?', 'Take the release back', 'Prove the idea', 'Write the review', 'If it helps, customers can pay again. If not, you have lost two minutes and know more.'],
      ['The review says “Ben made a mistake”. What is missing?', 'Why one mistake could stop all payments', 'Ben’s last name', 'A penalty', 'Tomorrow somebody else makes it. Change the system, so that it does not matter.'],
      ['Who writes to customers during the incident?', 'One person who does nothing else', 'Whoever has time', 'Nobody, until it is over', 'Silence makes people call. A short, honest message at fixed times helps everyone.'],
    ],
    terms: [['Incident', 'Something is broken for customers and needs people now.'], ['Severity', 'How serious it is, in steps agreed beforehand.'], ['Mitigate', 'Stop the damage, before the cause is known.'], ['Postmortem', 'The review afterwards, without blame.'], ['Runbook', 'Written steps for a known problem.']],
    deep: {
      plain: 'Sooner or later something breaks on a Friday evening. Then nobody thinks clearly, and everyone does something. Teams that handle it well are not cleverer. They have agreed beforehand on who does what, and they have practised.',
      like: ['The fire brigade', [['Putting the fire out first', 'Mitigate'], ['One officer who gives orders and holds no hose', 'The incident leader'], ['Finding out later how it began', 'The postmortem']], 'A fire brigade comes from outside. You are often the one who left the stove on, and that must be safe to say.'],
      example: ['Payments, 38 minutes', [
        ['14:02', 'A certificate has expired. Payments begin to fail.', [['Failing', '8 %']]],
        ['14:06', 'The alarm wakes the person on call.', [['Time to detect', '4 min']]],
        ['14:12', 'Three roles are given out, and the first message is on the status page.'],
        ['14:21', 'Payments go to the second provider.', [['Failing', '0 %'], ['Time to restore', '19 min']]],
        ['Next day', 'The review finds that nobody watched the date. Certificates are renewed by themselves now.'],
      ]],
      myths: [['The most experienced person should repair', 'Often they should lead. Somebody has to see the whole.'], ['A review without blame means that nobody is responsible', 'People take on tasks. They just do not have to be afraid of telling the truth.']],
      remember: 'Stop the damage, talk at fixed times, and learn without blame.',
      first: ['cloud/slos'],
      inside: [
        ['One place', 'All decisions go into one channel, with the time. This is later the timeline of the review.'],
        ['One change at a time', 'If three people change something at once, nobody knows what helped.'],
        ['Handover', 'After some hours another leader takes over, with a clear sentence: “You have it now.”'],
        ['Closing', 'The incident ends when customers are well again. Clean-up work becomes normal tasks.'],
      ],
      fails: [['The same incident comes back after a month', 'The tasks of the review were never done', 'Give each an owner and a date, and look at the open ones every week.']],
      traps: [['Restart everything, that usually helps', 'It also deletes the traces. Save the logs and one broken copy first, if customers can wait that minute.']],
      senior: [['How do you practise?', 'With a game day: switch something off on purpose, in a test environment at first, and handle it as if it were real. You will find missing rights and old phone numbers, and better now than at night.']],
      security: ['If somebody may have broken in, keep the evidence, change the credentials, and bring in security and legal early. Deadlines for reporting may be running.'],
      links: [['Google SRE: managing incidents', 'https://sre.google/sre-book/managing-incidents/'], ['Google SRE: postmortem culture', 'https://sre.google/sre-book/postmortem-culture/'], ['AWS Incident Response guide', `${AW}/security-ir/latest/userguide/security-incident-response-guide.html`], ['NIST: incident response', 'https://csrc.nist.gov/pubs/sp/800/61/r3/final']],
    },
  },
  {
    ...code('cloud-operate'),
    id: 'cloud/load-testing',
    title: 'Load tests: find the limit before customers do',
    summary: 'Send your system as many requests as on its busiest day, and read the answer in percentiles.',
    idea: [
      'A load test plays many customers at once. You want to know three things: does it hold the expected load, where does it break, and does it recover.',
      'Look at percentiles, not at the average. p95 = 400 ms means that 95 of 100 requests were faster, and 5 were slower. A few very slow ones hardly move an average, but those are the customers who leave.',
      'Requests in the system at one moment = requests per second × seconds each takes. When answers get slower, more are waiting, and connections and memory run out.',
    ],
    run: { ask: 'Run it, and compare the average with the percentiles', code: py`
times = sorted([90, 95, 100, 100, 105, 110, 110, 120, 130, 2400])
average = sum(times) / len(times)
def percentile(p):
    return times[max(0, round(len(times) * p / 100) - 1)]
print("average", average)
print("p50", percentile(50))
print("p90", percentile(90))
print("max", times[-1])
`, why: 'The average says 336, although nobody waited that long. Nine waited about 100, and one waited 2 400.' },
    write: [{ ask: 'How many requests are in the system at once? Print rate times seconds, as a whole number', starter: ['rate = 200', 'seconds = 0.25', ''], answer: ['print(int(rate * seconds))'], expect: ['50'], hint: 'Multiply the two and turn the result into an int.', why: 'With 50 at once, a pool of 20 database connections is too small. This rule is called Little’s law.' }],
    turn: { ask: 'The database gets slow, and each request takes 2 seconds. Change seconds to 2', code: py`
rate = 200
seconds = 0.25
in_system = int(rate * seconds)
instances = -(-in_system // 80)
print(in_system, "at once,", instances, "instances")
`, sets: 'seconds', to: '2', watch: 'instances', why: 'The same number of customers needs five times the instances, only because they wait longer.' },
    real: { note: 'A test in Python with Locust, and the same idea in k6.', lines: py`
# locustfile.py, then: locust --headless -u 200 -r 10 -t 10m --host https://staging.shop.test
from locust import HttpUser, between, task

class Customer(HttpUser):
    wait_time = between(1, 5)

    @task(10)
    def look(self):
        self.client.get("/products")

    @task(1)
    def buy(self):
        self.client.post("/orders", json={"product": 7, "quantity": 1})

// k6: run with k6 run test.js
import http from 'k6/http'
export const options = {
  stages: [{ duration: '5m', target: 200 }, { duration: '10m', target: 200 }, { duration: '2m', target: 0 }],
  thresholds: { http_req_duration: ['p(95)<400'], http_req_failed: ['rate<0.01'] },
}
export default () => http.get('https://staging.shop.test/products')
` },
    qs: [
      ['All test users ask for product 7. What is wrong with the result?', 'It is too good, because the answer comes from the cache', 'It is too slow', 'Nothing', 'Use many products and customers, spread as in real life.'],
      ['May you run a load test against production of another company?', 'Only with written permission', 'Yes, it is public', 'At night', 'Without permission it is an attack. The clouds have rules for tests on your own account as well.'],
      ['The error rate jumps at 900 requests per second. What do you do with that number?', 'Set a limit below it, and scale before it is reached', 'Keep it secret', 'Test only up to 800', 'A clear “please try again later” for a few is better than a crash for all.'],
    ],
    terms: [['p95', '95 of 100 requests were faster than this.'], ['Throughput', 'Requests that are answered each second.'], ['Ramp up', 'Raising the load step by step.'], ['Soak test', 'A normal load for many hours, to find leaks.'], ['Bottleneck', 'The one part that limits all others.']],
    deep: {
      plain: 'A system that works for ten people can fall over with a thousand. You can find that out on your busiest day, or on a quiet Tuesday with a program that plays a thousand customers. The second is cheaper.',
      like: ['Testing a bridge with trucks full of sand', [['Trucks of sand', 'Virtual users'], ['One more truck at a time', 'Ramp up'], ['The first crack', 'The bottleneck']], 'A bridge is tested once. Software changes every week, so test it again.'],
      example: ['Before the sale', [
        ['Expected', 'Last year’s peak times two.', [['Goal', '400 requests/s']]],
        ['First test', 'At 250 the answers get slow.', [['p95', '3 100 ms']]],
        ['The reason', 'All wait for one of 20 database connections.'],
        ['After the change', 'A connection pooler and an index.', [['Requests/s', '620'], ['p95', '210 ms']]],
      ]],
      myths: [['The cloud scales by itself, so no test is needed', 'Your program may scale. The database, a partner’s service and your quotas do not.'], ['A test in a small environment can be multiplied', 'Bottlenecks move. Test at the real size, for an hour if need be.']],
      remember: 'Realistic users, step by step, percentiles, and look for the one part that limits.',
      first: ['cloud/slos'],
      inside: [
        ['Open or closed', 'With a fixed number of users, a slow system gets fewer requests and looks better than it is. With a fixed rate of arrivals it does not. Real customers arrive at a rate.'],
        ['Warm up', 'The first minutes show cold caches and new instances. Read them apart from the rest.'],
        ['Look inside', 'During the test, watch the processor, the memory, connections and queue lengths. The first one at its limit is your bottleneck.'],
        ['Clean up', 'Test orders must not reach the warehouse. Mark them, and stub what has effects outside.'],
      ],
      fails: [['The test reports errors, and the servers are bored', 'The computer that sends the load is at its limit', 'Send from several machines, or use a load testing service.']],
      traps: [['A percentile can be averaged over servers', 'The average of ten p95 values is not the p95 of all. Collect the raw times or histograms.']],
      senior: [['How do you keep it fast after the test?', 'Put a short load test with thresholds into the pipeline. It fails when p95 gets worse, while the change is still fresh in mind.']],
      cost: ['A test costs like a real peak: instances, traffic and calls to paid services. Set a budget alarm before you start.'],
      links: [['Locust: quickstart', 'https://docs.locust.io/en/stable/quickstart.html'], ['k6: thresholds', 'https://grafana.com/docs/k6/latest/using-k6/thresholds/'], ['Azure Load Testing', `${MS}/app-testing/load-testing/overview-what-is-azure-load-testing`]],
    },
  },
  {
    ...steps('cloud-operate'),
    id: 'cloud/privacy-rules',
    title: 'GDPR, HIPAA and PCI DSS in the cloud',
    summary: 'What the three rules ask for, what the provider does for you, and what stays your job.',
    idea: [
      'GDPR protects personal data of people in the EU: you need a reason to use it, keep only what you need, and give it out or delete it when the person asks. HIPAA protects health data in the USA. PCI DSS protects card data, and is a contract with the card brands and not a law.',
      'The provider has certificates for its buildings and services. That covers its half. Who can read your bucket, how long you keep a log, and where a copy lies is your half. This is called shared responsibility.',
      'The cheapest way through all three is to have less: do not store card numbers, leave names out of logs, and delete what is no longer needed.',
    ],
    start: 'A hospital shop wants to store patients, orders and cards',
    steps: [
      ['Find', 'Lists which personal data you have, where it is, and why.', 'A scan finds names in a forgotten test table', 'Each data field gets a purpose and an end date'],
      ['Reduce', 'Takes out what you do not need.', 'The payment provider keeps the card, and you keep only a token', 'The birth date becomes an age group'],
      ['Agree', 'Signs the contracts that the rules demand.', 'A data processing agreement with the cloud provider', 'A business associate agreement for health data'],
      ['Protect', 'Limits access, encrypts, and writes down who read what.', 'Only two roles may read the patient table', 'Every read of a patient record is in the audit log'],
      ['Answer', 'Reacts to requests from people, and to a leak, in time.', 'A customer asks for a copy of their data', 'A leak is reported to the authority within 72 hours'],
    ],
    qs: [
      ['The cloud is certified for PCI DSS. Is your shop compliant?', 'No, your own part has to be shown as well', 'Yes, automatically', 'Yes, if you use one Region', 'The certificate covers the provider’s part. A table shows which requirement belongs to whom.'],
      ['You store data in Frankfurt. Does GDPR ask for that?', 'No, but it sets conditions for sending data out of the EU', 'Yes, always', 'Only for photos', 'A Region in the EU makes much easier. Look also at support access and copies.'],
      ['A customer wants everything deleted. An invoice has to be kept by tax law. What now?', 'Keep the invoice for that time, and delete the rest', 'Delete all', 'Refuse', 'A legal duty is a reason to keep it. Tell the customer what you keep, and until when.'],
      ['Which of these is personal data under GDPR?', 'An IP address with a time', 'The price of a kettle', 'The number of orders in a year', 'Whatever can be linked to a person counts, also indirectly.'],
    ],
    terms: [['Personal data', 'Anything that can be linked to a person.'], ['Data processing agreement', 'The contract GDPR asks for when others process data for you.'], ['Business associate agreement', 'The contract HIPAA asks for with a provider that handles health data.'], ['Tokenisation', 'A harmless number in place of the real one.'], ['Shared responsibility', 'The provider secures the cloud, you secure what you put in it.']],
    deep: {
      plain: 'Some data can hurt people when it gets into the wrong hands: health, money, where someone lives. So there are rules. They sound different, but they ask the same questions. Do you know what you have? Do you need it? Who can see it? What do you do when it leaks?',
      like: ['Looking after other people’s keys', [['Knowing which keys you have', 'The list of data'], ['Giving back what you do not need', 'Reducing'], ['Telling the owner when one is lost', 'Reporting a leak']], 'A key can be returned. A copy of data can still be anywhere, so make as few as you can.'],
      example: ['Card payment, two ways', [
        ['The form is yours', 'The card number passes through your server.', [['In PCI scope', 'server, logs, network, backups']]],
        ['The form is the provider’s', 'The number goes straight to them.', [['In PCI scope', 'the page that shows the form']]],
        ['What you store', 'A token that only works for your shop.', [['Token', 'tok_4711']]],
        ['Still your job', 'Scripts on the payment page must be known and watched. Version 4 of the standard asks for that.'],
      ]],
      myths: [['Encrypted data does not count as personal data', 'It does, as long as somebody has the key. Encryption lowers the risk of a leak.'], ['Small companies are exempt', 'GDPR has a few exceptions from paperwork, and none from the principles.']],
      remember: 'Know it, reduce it, protect it, and answer in time.',
      first: ['cloud/incidents'],
      inside: [
        ['GDPR', 'It applies since 25 May 2018. A leak that is a risk for people goes to the authority within 72 hours after you know of it. Fines go up to 20 million euros or 4 per cent of worldwide turnover.'],
        ['HIPAA', 'The Security Rule asks for access control, audit logs and a risk analysis. People must be told of a breach within 60 days at the latest. A stricter version has been proposed, and was not final in December 2026.'],
        ['PCI DSS', 'Version 4.0.1 counts. The requirements that had a later date are mandatory since 31 March 2025, among them multi-factor sign-in for all access to card data.'],
        ['Tools', 'Sensitive Data Protection, Amazon Macie and Microsoft Purview look for such data. Audit reports of the providers are in their compliance pages, such as AWS Artifact.'],
      ],
      fails: [['Deleted customers come back after a restore', 'The backup still has them', 'Keep a list of deleted ids and run it again after each restore, and let backups expire.']],
      traps: [['Real customer data makes the best test data', 'Then the test system falls under the same rules. Use invented data.']],
      senior: [['How do you build deletion into a system with twenty services?', 'One service owns the customer id and publishes “delete this person”. Each service has to confirm. Data that cannot be found row by row, such as archives, is encrypted with a key for each person, and you delete the key.']],
      security: ['This lesson explains the ideas. It is no legal advice, and the text of the rule counts.'],
      links: [['GDPR, the text', 'https://eur-lex.europa.eu/eli/reg/2016/679/oj'], ['HHS: the HIPAA Security Rule', 'https://www.hhs.gov/hipaa/for-professionals/security/index.html'], ['PCI Security Standards Council', 'https://www.pcisecuritystandards.org/standards/pci-dss/'], ['AWS: shared responsibility', 'https://aws.amazon.com/compliance/shared-responsibility-model/']],
    },
  },
  {
    ...code('cloud-operate'),
    topics: ['azure'],
    id: 'cloud/azure-cost',
    title: 'Azure costs: see, limit, reduce',
    summary: 'Read the bill by team, be warned in time, and choose between pay as you go, savings plan, reservation and Spot.',
    idea: [
      'Microsoft Cost Management shows what was spent, by subscription, resource group and tag. A budget sends a mail or starts an action at a percentage you choose. It does not switch anything off by itself.',
      'Pay as you go costs most and binds you to nothing. A savings plan is a promise to spend a certain amount per hour for one or three years, on many kinds of compute. A reservation is a promise for one kind of machine in one Region, and saves more. Spot machines are the cheapest, and Azure can take them back at 30 seconds’ notice.',
      'Before you buy anything, switch off what nobody uses. Azure Advisor lists machines that are idle or too big.',
    ],
    run: { ask: 'Run it, and find where the money goes. The prices are examples', code: py`
bill = [
    ("vm-web", "shop", 210.0),
    ("vm-old", "", 180.0),
    ("sql-main", "shop", 320.0),
    ("vm-test", "data", 95.0),
]
by_team = {}
for name, team, cost in bill:
    by_team[team or "no tag"] = by_team.get(team or "no tag", 0) + cost
for team, cost in sorted(by_team.items(), key=lambda x: -x[1]):
    print(team, cost)
`, why: '180 a month belong to nobody. An Azure Policy can demand the tag before a resource is created.' },
    write: [{ ask: 'A test machine costs 0.20 an hour. Print the cost of a month of 730 hours, and of only 12 hours on 22 days', starter: ['price = 0.20', ''], answer: ['print(round(price * 730, 2))', 'print(round(price * 12 * 22, 2))'], expect: ['146.0', '52.8'], hint: 'Price times hours, rounded to 2 digits, on two lines.', why: 'Auto-shutdown in the evening saves more than most discounts.' }],
    turn: { ask: 'A machine runs all day and all year. Change hours to 730 and see which offer is cheaper', code: py`
hours = 200
pay_as_you_go = 0.20 * hours
reserved = 0.12 * 730
best = min(("pay as you go", pay_as_you_go), ("reserved", reserved), key=lambda x: x[1])
print(best[0])
`, sets: 'hours', to: '730', watch: 'best[0]', why: 'A reservation is paid for every hour, used or not. It is worth it for what always runs.' },
    real: { note: 'Look for waste with the Azure CLI.', shell: true, lines: py`
$ az vm list -d --query "[?powerState=='VM stopped'].[name,resourceGroup]" -o table
$ az disk list --query "[?diskState=='Unattached'].[name,diskSizeGB]" -o table
$ az vm deallocate --name vm-test --resource-group test
$ az vm auto-shutdown --name vm-test --resource-group test --time 1900
$ az advisor recommendation list --category Cost -o table
` },
    qs: [
      ['You shut a machine down from inside Windows. Does it still cost money?', 'Yes, until it is deallocated', 'No', 'Only at night', '“Stopped” keeps the hardware for you. “Stopped (deallocated)” gives it back, and you pay only for the disk.'],
      ['Your load is steady, but you will change machine types this year. What fits?', 'A savings plan for compute', 'A reservation for one size', 'Spot', 'It applies to other sizes and Regions too. A reservation saves more if nothing changes.'],
      ['The company owns Windows Server licences with Software Assurance. What do you check?', 'Azure Hybrid Benefit', 'A second subscription', 'A bigger disk', 'Then you do not pay for the licence a second time in the price of the machine.'],
    ],
    terms: [['Budget', 'A limit that warns. It does not stop anything.'], ['Reservation', 'A promise for one kind of resource for one or three years.'], ['Savings plan', 'A promise to spend an amount per hour on compute.'], ['Spot', 'Spare machines at a low price that can be taken back.'], ['Deallocate', 'Give the hardware of a machine back.']],
    deep: {
      plain: 'In the cloud everybody can order something in a minute, and the bill comes at the end of the month. Nobody means to waste money. It happens with machines somebody forgot. So first you make visible who uses what, then you clean up, and only then you ask for discounts.',
      like: ['The electricity in a shared house', [['A meter for each room', 'Tags'], ['A message at 80 per cent', 'A budget'], ['A yearly contract', 'A reservation']], 'A house has a few devices. A company has thousands of resources, so rules have to do the looking.'],
      example: ['From 5 000 to 2 900 a month', [
        ['Look', 'A fifth has no tag, and 14 disks belong to no machine.', [['Bill', '5 000']]],
        ['Clean up', 'Old disks and two forgotten machines are deleted.', [['Bill', '4 300']]],
        ['Right size', 'Six machines never use more than 10 per cent. They get smaller.', [['Bill', '3 700']]],
        ['Commit', 'What always runs gets a reservation.', [['Bill', '2 900']]],
      ]],
      myths: [['Reservations first, they save the most', 'Then you have reserved waste for three years. Clean up before you commit.'], ['A budget protects from a surprise', 'It warns some hours late, and the machines go on. If they must stop, let the budget start an automation.']],
      remember: 'See it, clean it up, make it smaller, then commit.',
      first: ['azure/gce'],
      inside: [
        ['Scopes', 'Management group, subscription, resource group. A budget and a report can stand at each of them.'],
        ['The order of discounts', 'A reservation is applied first, then the savings plan, and the rest costs pay as you go.'],
        ['Exports', 'The daily details can be written into a storage account, for Power BI or your own analysis.'],
      ],
      fails: [['The reservation is only half used', 'The machines were changed to another size', 'Use instance size flexibility within a family, look at the usage every month, and exchange what no longer fits.']],
      traps: [['Logs are cheap', 'Log Analytics charges by gigabyte taken in. A chatty debug log can cost more than the machine it comes from.']],
      senior: [['How do you get teams to care about costs?', 'Show each team its own number every week, next to what it achieved with it, such as cost per order. And let them keep part of what they save for their own projects.']],
      links: [['Cost Management: budgets', `${LEARN}/azure/cost-management-billing/costs/tutorial-acm-create-budgets`], ['Azure savings plan for compute', `${LEARN}/azure/cost-management-billing/savings-plan/savings-plan-overview`], ['Azure Advisor: cost', `${MS}/advisor/advisor-cost-recommendations`]],
    },
  },
  {
    ...steps('cloud-operate'),
    topics: ['azure'],
    id: 'cloud/azure-threats',
    title: 'Threat protection on Azure',
    summary: 'Which service stops an attack at the door, which finds a weak setting, and which one tells you that somebody is inside.',
    idea: [
      'At the door: Azure DDoS Protection takes floods of traffic, and a Web Application Firewall on Application Gateway or Front Door reads the requests and refuses attacks such as SQL injection.',
      'Defender for Cloud has two parts. The first checks settings and gives a secure score; its basic plan is free. The second watches running machines, storage, databases and containers, and costs for each resource.',
      'Microsoft Sentinel collects events from everything, finds patterns, and starts a reaction. It moves completely into the Defender portal: after 31 March 2027 it is no longer in the Azure portal.',
    ],
    start: 'Somebody attacks the shop on Azure',
    steps: [
      ['DDoS Protection', 'Absorbs floods of network traffic before they reach the application.', '40 million packets a second come from everywhere', 'Traffic is far above its usual level, and is cleaned'],
      ['Web Application Firewall', 'Reads each web request and refuses known attacks.', 'A search field contains a piece of SQL', 'One address sends 3 000 sign-ins a minute'],
      ['Defender for Cloud', 'Finds weak settings, and strange behaviour of running resources.', 'A storage account is open to the internet', 'A machine starts to talk to a known mining server'],
      ['Entra ID Protection', 'Rates each sign-in, and asks for more proof when it looks wrong.', 'The same account signs in from two continents', 'A password was found in a leaked list'],
      ['Microsoft Sentinel', 'Joins events of all sources into one incident, and starts a reaction.', 'Five small alarms of three systems are one attack', 'A playbook locks the account and opens a ticket'],
    ],
    real: { note: 'Questions to Sentinel are written in KQL. This one finds accounts with many failed sign-ins and then a good one.', lines: py`
SigninLogs
| where TimeGenerated > ago(1h)
| summarize Failed = countif(ResultType != "0"), Good = countif(ResultType == "0") by UserPrincipalName, IPAddress
| where Failed > 20 and Good > 0
` },
    qs: [
      ['Port 22 of a machine has to be open for repairs now and then. What does Azure offer?', 'Just-in-time access, for some hours and one address', 'Leave it open', 'Another port', 'It is part of Defender for Servers Plan 2. Azure Bastion is another way, without any public port.'],
      ['The secure score is 100 per cent. Are you safe?', 'No, it only says that the known settings are right', 'Yes', 'Only for a year', 'It does not see mistakes in your code, or a stolen password.'],
      ['What is the difference between Defender for Cloud and Sentinel?', 'Defender protects resources, Sentinel joins events from everywhere', 'They are the same', 'Sentinel is the older name', 'Alarms from Defender are one of the sources of Sentinel.'],
    ],
    terms: [['DDoS', 'Many computers flood a service until it gives up.'], ['WAF', 'A firewall that reads web requests.'], ['CSPM', 'Checking all settings for weak points.'], ['SIEM', 'Collects events from all systems and finds attacks in them.'], ['Playbook', 'Steps that run by themselves when an alarm comes.']],
    deep: {
      plain: 'No single product stops all attacks. So you build rings: one that takes the crowd, one that looks into each request, one that looks after your settings, one that watches sign-ins, and one that sees the whole picture.',
      like: ['The security of a museum', [['The fence', 'DDoS Protection'], ['The bag check', 'The WAF'], ['The guard who finds an open window', 'Defender for Cloud'], ['The control room with all cameras', 'Sentinel']], 'A museum closes at night. A cloud never does, so much of the reaction has to run by itself.'],
      example: ['One attack, four traces', [
        ['02:10', 'The firewall refuses 900 requests from one network.'],
        ['02:14', 'A sign-in with the right password from a new country.', [['Risk', 'high']]],
        ['02:15', 'Entra ID asks for a second proof, and none comes.'],
        ['02:16', 'Sentinel joins the three, and the playbook locks the account.', [['Incidents', '1'], ['Alarms in it', '3']]],
      ]],
      myths: [['Azure protects everything as part of the price', 'It protects its platform. Your settings, your identities and your data are your part.'], ['More alarms are better', 'A tired team misses the real one. Join them, and switch off what nobody acts on.']],
      remember: 'Door, requests, settings, sign-ins, whole picture.',
      first: ['azure-cert/entra', 'azure/lb'],
      inside: [
        ['Posture', 'Defender for Cloud compares each resource with the Microsoft cloud security benchmark, and orders the findings by risk.'],
        ['Workloads', 'The paid plans add sensors: for servers, containers, storage, databases, APIs and AI services.'],
        ['Collection', 'Connectors bring logs into a Log Analytics workspace. Sentinel’s rules run as queries over it.'],
        ['Reaction', 'Playbooks are Logic Apps. They lock an account, isolate a machine or ask a person.'],
      ],
      fails: [['The firewall lets everything through', 'It is still in detection mode', 'Read its log for some days, add exceptions for what is legitimate, and then switch to prevention.']],
      traps: [['Send all logs to Sentinel, to be safe', 'You pay by gigabyte. Begin with sign-ins, administrator actions and the firewall, and send bulky logs to a cheaper tier.']],
      senior: [['Where do you start with a small team?', 'Multi-factor sign-in for all, the free posture check, and one alarm for risky administrator actions. That stops most attacks. A SIEM without someone to read it is an expensive archive.']],
      security: ['Protect the protectors: only a few may change alarm rules, and each change is logged.'],
      cost: ['Defender plans are priced for each resource, Sentinel by the data it takes in. Try both on one subscription first.'],
      links: [['Defender for Cloud', `${MS}/defender-for-cloud/defender-for-cloud-introduction`], ['Defender for Cloud: posture management', `${MS}/defender-for-cloud/concept-cloud-security-posture-management`], ['Microsoft Sentinel', `${MS}/sentinel/overview`], ['Azure DDoS Protection', `${MS}/ddos-protection/ddos-protection-overview`]],
    },
  },
  {
    ...steps('cloud-operate'),
    topics: ['gcp'],
    id: 'cloud/gcp-evolve',
    title: 'Plan the next version of an architecture',
    summary: 'An architecture is never finished. See early what will change, and leave room for it.',
    idea: [
      'The Professional Cloud Architect exam asks for this in section 1.5: improvements of cloud and technology, the way business needs develop, and a cloud-first design. In daily work it is a review once or twice a year.',
      'Three sources tell you what is coming. The provider announces new and retired services in its release notes. The business says where it wants to grow. And your own numbers show which part costs or fails most.',
      'Not everything has to be replaced. Order the ideas by gain, risk and effort, try the best one small, and write down what you decided and why.',
    ],
    start: 'The yearly look at the architecture of the shop',
    steps: [
      ['Watch', 'Collects what changes outside: new, renamed and retired services.', 'The release notes announce the end of an old runtime', 'A new machine family costs less for the same work'],
      ['Ask the business', 'Finds out what the company wants to do next.', 'The shop wants to open in Brazil next year', 'Marketing expects three times the orders'],
      ['Measure', 'Looks at cost, incidents and speed of what you have.', 'Half of all incidents come from one service', 'The database is full in eight months'],
      ['Decide', 'Orders the ideas, and writes the decision down.', 'A short record says why Cloud SQL stays for now', 'Two ideas are put off, with a date to look again'],
      ['Try', 'Tests the best idea on something small.', 'One service moves to the new machine type for a month', 'A proof of concept is thrown away afterwards'],
    ],
    qs: [
      ['A service you use will be switched off in 12 months. When do you begin?', 'Now, with a plan and a small test', 'In 11 months', 'When it is switched off', 'Moving always takes longer than planned, and everybody else moves in the last month.'],
      ['What belongs in a decision record?', 'The situation, the choice, and what speaks against it', 'Only the result', 'The names of those who were against it', 'In two years someone will ask why. The reasons may not hold any more, and then it may be changed.'],
      ['A colleague wants to rewrite everything for the newest service. What do you ask?', 'Which number gets better, and by how much', 'Which colour the logo has', 'Whether others do it', 'New is not a reason. Less cost, fewer incidents or a faster release is.'],
    ],
    terms: [['Deprecation', 'A service still runs, and its end has been announced.'], ['Decision record', 'A short text: situation, choice, consequences.'], ['Proof of concept', 'A small test that shows whether an idea works.'], ['Technical debt', 'Short cuts from the past that cost time today.'], ['Cloud-first', 'New things are designed for the cloud from the start.']],
    deep: {
      plain: 'You built something that fits today. In two years the company will be bigger, the provider will have better services, and one of the old ones will be gone. Whoever looks ahead twice a year can choose. Whoever does not gets surprised.',
      like: ['A city that is never finished', [['Roads planned for more traffic', 'Room to grow'], ['One quarter rebuilt at a time', 'A step-by-step move'], ['The archive of the building office', 'Decision records']], 'A city cannot be tried out first. A part of an architecture can.'],
      example: ['The review of the shop', [
        ['Outside', 'One runtime ends in September.', [['Must', 'by September']]],
        ['Business', 'Brazil is planned for spring.', [['Need', 'a Region in São Paulo']]],
        ['Numbers', 'The reports slow the main database down.', [['Cost', '40 % of the load']]],
        ['Decision', 'Reports move to BigQuery first. That helps the other two.', [['Order', '1 reports, 2 runtime, 3 Brazil']]],
      ]],
      myths: [['A good architect plans ten years ahead', 'Nobody can. A good one makes changes cheap.'], ['Multi-cloud keeps all doors open', 'It costs every day, for a door that is seldom used. Clean borders between parts help more.']],
      remember: 'Look twice a year, order by gain and risk, try small, write it down.',
      first: ['cloud/slos'],
      inside: [
        ['Notices', 'Google Cloud lists deprecations with their dates, and sends mails to the contacts of a project. Check that somebody reads them.'],
        ['Recommendations', 'Active Assist looks at your use and proposes smaller machines, unused rights and idle resources.'],
        ['The frame', 'The Well-Architected Framework asks about operations, security, reliability, cost, performance and sustainability. It is a good list for the review.'],
        ['The way over', 'Put the new part beside the old one, send it a little traffic, and take the old one away at the end.'],
      ],
      fails: [['The review produces 60 ideas and no change', 'Nobody has time that was set aside for them', 'Choose three, give them an owner, and put them into the normal plan of the team.']],
      traps: [['Keep the proof of concept and build on it', 'It was made fast and without tests. Take what you learned, and build it properly.']],
      senior: [['How do you convince a manager to pay for work nobody sees?', 'With their own numbers: incidents per month, days until a feature is out, cost per order. Then show how one change moves one of them.']],
      links: [['Professional Cloud Architect: exam guide', 'https://cloud.google.com/learn/certification/guides/professional-cloud-architect'], ['Google Cloud Well-Architected Framework', `${GC}/architecture/framework`], ['Google Cloud: architecture decision records', `${GC}/architecture/architecture-decision-records`]],
    },
  },
  {
    ...code('cloud-data'),
    id: 'cloud/spark',
    title: 'Apache Spark: one job on many machines',
    summary: 'Data that does not fit on one computer is cut into pieces, and many computers work on it together.',
    idea: [
      'Spark cuts a table into partitions and gives each to a worker. You write what should happen to the table, and Spark decides which worker does what.',
      'Nothing runs until you ask for a result. filter and select are only noted down as a plan. show, count or write start the work, and Spark first makes the plan better.',
      'Grouping and joining need rows from all workers in one place. They travel over the network, and this shuffle is the slowest part of most jobs.',
    ],
    run: { ask: 'Run it, and watch two workers count, and then join their results', code: py`
partitions = [
    [("tea", 2), ("mug", 1), ("tea", 1)],
    [("mug", 4), ("tea", 3)],
]
partial = []
for n, rows in enumerate(partitions):
    counts = {}
    for name, q in rows:
        counts[name] = counts.get(name, 0) + q
    print("worker", n, counts)
    partial.append(counts)

total = {}
for counts in partial:
    for name, q in counts.items():
        total[name] = total.get(name, 0) + q
print("after the shuffle", total)
`, why: 'Each worker added up its own rows first. So only four small numbers had to travel, and not all rows.' },
    write: [{ ask: 'Print which partition each customer goes to: the number modulo 4', starter: ['customers = [2041, 2042, 2044, 2045]', ''], answer: ['for c in customers:', '    print(c, c % 4)'], expect: ['2041 1', '2042 2', '2044 0', '2045 1'], hint: 'c % 4 is the rest after dividing by 4.', why: 'The same customer always lands on the same worker, so all their rows meet there.' }],
    turn: { ask: 'The plan is only noted down. What does this print?', code: py`
done = []
def read():
    for n in range(3):
        done.append(n)
        yield n
plan = (n * 10 for n in read() if n > 0)
print("read so far:", len(done))
print("result:", list(plan))
`, right: 'read so far: 0 / result: [10, 20]', wrong: ['read so far: 3 / result: [10, 20]', 'read so far: 3 / result: [0, 10, 20]'], why: 'As with Spark: until somebody asks for the result, not one row has been read.' },
    real: { note: 'PySpark. The same code runs on a laptop and on a hundred machines.', lines: py`
from pyspark.sql import SparkSession
from pyspark.sql import functions as F

spark = SparkSession.builder.appName("sales").getOrCreate()
sales = spark.read.parquet("gs://shop-lake/sales/")          # or s3://, abfss://
result = (sales.filter(F.col("country") == "IN")
               .groupBy("product")
               .agg(F.sum("amount").alias("total"))
               .orderBy(F.desc("total")))
result.explain()
result.write.mode("overwrite").parquet("gs://shop-lake/reports/india/")
` },
    qs: [
      ['Your data has 2 GB. Do you need Spark?', 'No, pandas or a database is simpler and faster', 'Yes', 'Only in the cloud', 'Spreading work costs time as well. Spark pays off when one machine is no longer enough.'],
      ['199 tasks are done after a minute, and one runs for an hour. What is the reason?', 'One key has most of the rows', 'A broken worker', 'Too little code', 'This is skew. Handle the big key apart, or let adaptive execution split it.'],
      ['You join a huge table with a list of 200 countries. What does Spark do well?', 'It sends the small list to every worker', 'It sorts both', 'It refuses', 'A broadcast join. The big table does not have to travel.'],
    ],
    terms: [['Partition', 'A piece of a table that one worker handles.'], ['Shuffle', 'Rows travel between workers, so that equal keys meet.'], ['Lazy', 'Nothing runs until a result is needed.'], ['Skew', 'One partition is much bigger than the others.'], ['Parquet', 'A file format that stores columns together.']],
    deep: {
      plain: 'Counting the words of one book is easy. For a whole library you take a hundred helpers, give each some shelves, and add up their notes at the end. Spark is the foreman who gives out the shelves, collects the notes, and replaces a helper who falls ill.',
      like: ['Counting votes in a country', [['One polling station', 'A partition'], ['Each station adds up first', 'The partial count'], ['Reports go to the capital', 'The shuffle']], 'Stations are about the same size. Data often is not, and then everyone waits for the biggest.'],
      example: ['A year of sales, 2 TB', [
        ['Read', 'Only two of forty columns are needed, and Parquet allows that.', [['Read', '100 GB of 2 TB']]],
        ['Filter', 'Each worker throws away other countries.', [['Rows', '1.2 billion → 90 million']]],
        ['Group', 'Sums per product travel.', [['Shuffle', '40 MB']]],
        ['Write', '20 machines, and then they are gone.', [['Time', '4 minutes']]],
      ]],
      myths: [['Spark keeps everything in memory', 'It keeps what it needs for a moment. What does not fit goes to disk.'], ['More machines always help', 'Beyond some point they only wait for the shuffle, or for one big partition.']],
      remember: 'Cut, work side by side, and let as little as possible travel.',
      first: ['python/pandas', 'python/generators'],
      inside: [
        ['The driver', 'Your program. It builds the plan and gives out tasks. collect() brings all rows to it, and can kill it.'],
        ['The plan', 'Spark moves filters to the front and drops columns nobody needs. explain() shows the result.'],
        ['Stages', 'Between two shuffles, a worker does everything in one go. Each shuffle starts a new stage.'],
        ['Where it runs', 'Managed Service for Apache Spark on Google Cloud (it was called Dataproc), Amazon EMR and AWS Glue, Azure Databricks and Microsoft Fabric.'],
      ],
      fails: [['The job dies with “out of memory”', 'collect() on a big table, or one huge partition', 'Write the result to storage, and look for skew in the Spark UI.']],
      traps: [['A Python function for each row', 'Every row then travels to Python and back. Use the built-in functions, which run inside the engine.']],
      senior: [['When do you use the warehouse and not Spark?', 'For everything that can be said well in SQL. BigQuery, Redshift and Synapse need no cluster. Spark is for code: complex rules, machine learning, unusual formats.']],
      cost: ['Pay for a cluster only while a job runs: use the serverless offer, or let it delete itself after ten idle minutes.'],
      links: [['Apache Spark: SQL guide', 'https://spark.apache.org/docs/latest/sql-programming-guide.html'], ['Apache Spark: tuning', 'https://spark.apache.org/docs/latest/sql-performance-tuning.html'], ['Managed Service for Apache Spark', `${GC}/managed-spark/docs`], ['Amazon EMR Serverless', `${AW}/emr/latest/EMR-Serverless-UserGuide/emr-serverless.html`]],
    },
  },
  {
    ...code('cloud-data'),
    id: 'cloud/dashboards',
    title: 'Dashboards people can trust',
    summary: 'Turn tables into a page that answers one question, with numbers that mean the same for everybody.',
    idea: [
      'A dashboard is for somebody and for a decision. Begin with the question, such as “Do we need to order more stock today?”, and show the two or three numbers that answer it.',
      'Two dashboards often show two different sales figures, and both are right: one counts returns, the other does not. So define each number once, in a shared model, and let all reports use that.',
      'The tools are Data Studio and Looker on Google Cloud, AWS Quick Sight, and Microsoft Power BI. They read from the warehouse, and hold little data themselves.',
    ],
    run: { ask: 'Run it, and see two honest answers to “How much did we sell?”', code: py`
rows = [
    {"order": 1, "amount": 100, "status": "paid"},
    {"order": 2, "amount": 80, "status": "returned"},
    {"order": 3, "amount": 50, "status": "paid"},
]
gross = sum(r["amount"] for r in rows)
net = sum(r["amount"] for r in rows if r["status"] != "returned")
print("gross sales", gross)
print("net sales", net)
`, why: 'Neither is wrong. A dashboard that only says “Sales” is.' },
    write: [{ ask: 'Print the growth against last month in per cent, rounded to 1 digit, with a % sign', starter: ['last, now = 2300, 2530', ''], answer: ['print(f"{round((now - last) / last * 100, 1)}%")'], expect: ['10.0%'], hint: 'The difference divided by last month, times 100.', why: 'A number alone says little. Beside last month, or a goal, it becomes a message.' }],
    turn: { ask: 'Two shops have 10 and 1 000 visitors. What is the true share of buyers?', code: py`
shops = [(5, 10), (100, 1000)]
average = sum(b / v for b, v in shops) / len(shops)
real = sum(b for b, v in shops) / sum(v for b, v in shops)
print(round(average * 100), round(real * 100))
`, right: '30 10', wrong: ['30 30', '10 30'], why: 'An average of percentages treats the tiny shop like the big one. Add up first, then divide.' },
    qs: [
      ['The numbers on the dashboard are from yesterday. What do you show?', 'The time of the last update, clearly', 'Nothing', 'An apology', 'People decide on it. They have to know how old it is.'],
      ['Each branch manager may see only their own branch. Where is that decided?', 'In the data model, with rules per row', 'With a filter on the page', 'With a separate dashboard for each', 'A filter can be changed by the reader. A rule in the model or in the warehouse cannot.'],
      ['A colleague wants 40 charts on one page. What do you suggest?', 'The three that change a decision, and the rest one click away', 'Smaller charts', 'More colours', 'Whoever has to search does not look a second time.'],
    ],
    terms: [['BI', 'Business intelligence: turning company data into answers.'], ['Metric', 'A number with a fixed definition.'], ['Semantic model', 'Where names, joins and calculations are defined once.'], ['Dimension', 'What you split a number by, such as country or month.'], ['Row-level security', 'Each reader sees only the rows they may see.']],
    deep: {
      plain: 'Companies have more tables than anyone can read. A dashboard picks a few numbers and draws them, so that a manager sees in ten seconds whether something needs attention. The drawing is the easy part. The hard part is that all agree on what a number means.',
      like: ['The dashboard of a car', [['Speed, fuel, one warning lamp', 'Three numbers that matter'], ['Not the temperature of every screw', 'Leaving things out'], ['Speed means the same in every car', 'A shared definition']], 'A car shows this second. Most business dashboards show yesterday, and must say so.'],
      example: ['“Do we reorder today?”', [
        ['The question', 'It comes from the buyer, every morning at 8.'],
        ['The number', 'Days until sold out = stock divided by sales per day.', [['Kettle', '3 days'], ['Mug', '41 days']]],
        ['The picture', 'A list, the shortest on top, and everything below 5 days marked.'],
        ['The action', 'A link opens the purchase order for that product.'],
      ]],
      myths: [['Real time is always better', 'It costs more, and most decisions are taken once a day.'], ['The tool makes the difference', 'All of them draw good charts. The definitions behind them make the difference.']],
      remember: 'One reader, one question, three numbers, one definition.',
      first: ['python/sql-sqlite', 'gcp/bigquery'],
      inside: [
        ['The model', 'Fact tables hold events, such as sales. Dimension tables hold what describes them, such as products. Together they form a star.'],
        ['The query', 'Each chart becomes an SQL query. Ten charts and a hundred readers are a thousand queries.'],
        ['The cache', 'Tools keep results for a while: Quick Sight in SPICE, Power BI in an imported model, Data Studio in extracts.'],
        ['The names', 'Looker Studio has been called Data Studio again since April 2026. Amazon QuickSight is now AWS Quick Sight, a part of AWS Quick.'],
      ],
      fails: [['The bill of the warehouse triples after a new dashboard', 'Each visit scans the whole table', 'Partition the table by date, build a small summary table, and use the cache.']],
      traps: [['Start the axis at 97 to make the change visible', 'A small change then looks huge. For bars, begin at zero.']],
      senior: [['Finance and sales show different revenue in the same meeting. What do you do?', 'Get both into one room, find the difference row by row, and write down one definition with an owner. Then both reports read it from the same model.']],
      security: ['A dashboard “for anyone with the link” is public. Give access to groups.'],
      links: [['Google: Looker Studio is Data Studio', 'https://cloud.google.com/blog/products/data-analytics/looker-studio-is-data-studio'], ['AWS Quick: user guide', `${AW}/quick/latest/userguide/what-is.html`], ['Power BI: star schema', `${LEARN}/power-bi/guidance/star-schema`]],
    },
  },
  {
    ...code('cloud-data'),
    id: 'cloud/scheduled-jobs',
    title: 'Jobs that run by the clock',
    summary: 'Run a report every night at 2, notice when it did not run, and make a second run harmless.',
    idea: [
      'Two parts work together. A scheduler knows when, and a job knows what. On Google Cloud they are Cloud Scheduler and Cloud Run jobs, on AWS EventBridge Scheduler and a Lambda function or an ECS task, on Azure a job of Container Apps with its own schedule.',
      'The time is written as a cron expression: minute, hour, day of the month, month, day of the week. “0 2 * * 1-5” is 2:00 from Monday to Friday. Always say which time zone.',
      'A job can run twice, or not at all. Write it so that a second run changes nothing, and set an alarm for the run that is missing.',
    ],
    run: { ask: 'Run it, and see which times fit the expression', code: py`
from datetime import datetime

def fits(field, value):
    if field == "*":
        return True
    if "-" in field:
        low, high = map(int, field.split("-"))
        return low <= value <= high
    return int(field) == value

def due(cron, t):
    minute, hour, day, month, weekday = cron.split()
    return (fits(minute, t.minute) and fits(hour, t.hour) and fits(day, t.day)
            and fits(month, t.month) and fits(weekday, t.isoweekday() % 7))

for t in (datetime(2026, 12, 25, 2, 0), datetime(2026, 12, 26, 2, 0)):
    print(t.strftime("%a %H:%M"), due("0 2 * * 1-5", t))
`, why: 'Friday fits and Saturday does not. All five fields have to agree.' },
    write: [{ ask: 'Write save(day, total) so that running it twice for the same day leaves one entry', starter: ['report = {}', ''], answer: ['def save(day, total):', '    report[day] = total', ''], tail: ['save("2026-12-24", 900)', 'save("2026-12-24", 900)', 'print(len(report), report)'], expect: ["1 {'2026-12-24': 900}"], hint: 'Use the day as the key: report[day] = total.', why: 'With a list and append, the second run would have doubled the sales of the day.' }],
    turn: { ask: 'The job works out “yesterday” from the clock. It failed on the 24th and is started again on the 26th. Which day does it report?', code: py`
from datetime import date, timedelta
today = date(2026, 12, 26)
print("report for", today - timedelta(days=1))
`, right: 'report for 2026-12-25', wrong: ['report for 2026-12-23', 'report for 2026-12-24'], why: 'The 23rd is never reported. Hand the day to the job as a parameter, and a late run can still do the right one.' },
    real: { note: 'The same job on three clouds.', shell: true, lines: py`
# Google Cloud
$ gcloud run jobs create nightly --image "$IMAGE" --region europe-west1 --max-retries 2 --task-timeout 30m
$ gcloud scheduler jobs create http nightly-2am --location europe-west1 --schedule "0 2 * * *" --time-zone "Asia/Kolkata" \
    --uri "https://run.googleapis.com/v2/projects/shop/locations/europe-west1/jobs/nightly:run" \
    --oauth-service-account-email scheduler@shop.iam.gserviceaccount.com

# AWS: six fields, with the year at the end
$ aws scheduler create-schedule --name nightly --schedule-expression "cron(0 2 * * ? *)" --schedule-expression-timezone "Asia/Kolkata" \
    --flexible-time-window Mode=OFF --target file://target.json

# Azure: the time is UTC
$ az containerapp job create --name nightly --resource-group shop --environment shop-env --trigger-type Schedule \
    --cron-expression "30 20 * * *" --image "$IMAGE" --replica-timeout 1800 --replica-retry-limit 2
` },
    qs: [
      ['A report at 2:30 is missing one night in March. Why?', 'The clocks went forward, and 2:30 did not exist', 'The job was tired', 'The month is too short', 'Use UTC, or an hour that always exists. In autumn the same hour comes twice.'],
      ['How do you notice that a job has not run?', 'An alarm when the sign of life is missing', 'An alarm on errors', 'By asking customers', 'A job that never started makes no error. Let it report success, and watch for the silence.'],
      ['The job takes 70 minutes and starts every hour. What happens?', 'Two run at once, unless you forbid it', 'The second waits by itself', 'The first is stopped', 'Set the limit to one, or use a lock. And ask why it takes so long.'],
    ],
    terms: [['Cron expression', 'Five fields that say when something runs.'], ['Job', 'A program that starts, does its work and ends.'], ['Backfill', 'Running a job again for days in the past.'], ['Heartbeat', 'A sign of life. If it is missing, an alarm goes off.']],
    deep: {
      plain: 'Much work in a company has a time: invoices on the first of the month, a report each morning, a clean-up on Sunday night. Nobody should have to press a button for that. A small service looks at the clock and starts your program, which does its work and ends.',
      like: ['An alarm clock and a baker', [['The clock', 'The scheduler'], ['The baker', 'The job'], ['No bread at 7', 'The missing heartbeat']], 'A baker sees that the bread is already baked. Your job must check that itself.'],
      example: ['Sales of the day', [
        ['02:00', 'The scheduler starts the job, and hands it the day.', [['day', '2026-12-24']]],
        ['02:01', 'It deletes what is there for this day, and writes it new.'],
        ['02:06', 'It reports success.', [['Last success', '02:06']]],
        ['Next night', 'No report by 03:00. The alarm goes off, and someone starts it again for the same day.'],
      ]],
      myths: [['A small server with crontab is enough', 'Until it is replaced one night, and nobody knows what was on it.'], ['The scheduler guarantees exactly one start', 'Most promise at least one. Plan for two.']],
      remember: 'Say the time zone, hand over the day, survive a second run, and watch for silence.',
      first: ['python/dates', 'cloud/queue-worker'],
      inside: [
        ['The trigger', 'The scheduler sends a request to the job’s address, with an identity that may start exactly this job.'],
        ['The run', 'A container starts, works and ends. Exit code 0 means success, and anything else is tried again.'],
        ['Many at once', 'A job can start in several tasks. Each knows its number and takes its share of the work.'],
        ['Steps that depend on each other', 'For those, use a workflow tool such as Workflows, Step Functions or Apache Airflow, and not two clocks with a guess in between.'],
      ],
      fails: [['Everything starts at midnight, and the database is slow', 'Everybody writes 0 0 * * *', 'Spread the times, and use odd minutes.']],
      traps: [['The day of the week is the same everywhere', 'In classic cron 0 is Sunday. In AWS 1 is Sunday. Write MON-FRI where you can.']],
      senior: [['Yesterday’s numbers change when late orders come in. How do you handle that?', 'Let each run compute the last three days again. As each day is replaced as a whole, that is safe, and late orders are included.']],
      cost: ['A job costs only while it runs. A server that waits for 2:00 costs all day.'],
      links: [['Cloud Run: jobs on a schedule', `${GC}/run/docs/execute/jobs-on-schedule`], ['EventBridge Scheduler: schedule types', `${AW}/scheduler/latest/UserGuide/schedule-types.html`], ['Azure Container Apps: jobs', `${MS}/container-apps/jobs`]],
    },
  },
  {
    ...steps('cloud-data'),
    id: 'cloud/ml-platforms',
    title: 'Machine learning platforms',
    summary: 'From a table to a prediction that is used every day: what a platform does at each step, and what it is called on each cloud.',
    idea: [
      'A model that works in a notebook is a fifth of the way. The rest is getting fresh data, training again, comparing versions, serving predictions and noticing when they get worse. A platform has a tool for each.',
      'On AWS it is Amazon SageMaker AI, on Azure Azure Machine Learning. On Google Cloud it is the Gemini platform, which was called Vertex AI until 2026. Ready-made language models are a different shelf: Amazon Bedrock, Microsoft Foundry, and Gemini on the same platform.',
      'Before you train anything, ask whether you need to. For many tasks a ready model, a simple rule or a query in the warehouse (BigQuery ML, Redshift ML) is enough.',
    ],
    start: 'The shop wants to predict which orders will be returned',
    steps: [
      ['Prepare', 'Brings the data into a form a model can learn from, the same way each time.', 'Weight and price of each product become columns', 'Orders without a date are taken out'],
      ['Train', 'Lets a model learn from examples, and compares several tries.', 'Twenty settings are tried side by side', 'A machine with a GPU is rented for an hour'],
      ['Register', 'Keeps each finished model with its data, its numbers and who approved it.', 'Version 7 is approved, version 6 is kept', 'The card of the model says what it must not be used for'],
      ['Serve', 'Gives predictions, one at a time or for a whole table.', 'The shop asks about one order and gets 0.82', 'All orders of the night are rated in one go'],
      ['Watch', 'Compares today’s data and results with those of the training.', 'Customers from a new country look different from the training data', 'Accuracy falls, and a new training is started'],
    ],
    real: { note: 'Often enough: a model inside the warehouse, in two queries.', lines: py`
CREATE MODEL shop.returns
OPTIONS (model_type = 'LOGISTIC_REG', input_label_cols = ['returned']) AS
SELECT price, weight, category, returned FROM shop.orders WHERE order_date < '2026-10-01';

SELECT * FROM ML.EVALUATE(MODEL shop.returns,
  (SELECT price, weight, category, returned FROM shop.orders WHERE order_date >= '2026-10-01'));
` },
    qs: [
      ['The model was excellent in the test and is poor in the shop. What do you suspect first?', 'It learned from something that is not known yet when it has to predict', 'The computer is too slow', 'The customers are wrong', 'For example the return label. This is called leakage.'],
      ['Predictions are needed once a night for a million orders. What do you use?', 'A batch job', 'An endpoint that is always on', 'A person', 'An endpoint costs all day. A batch job costs for twenty minutes.'],
      ['Who decides that a new version goes live?', 'A person or a rule, after comparing it with the current one', 'The newest always wins', 'The provider', 'And it starts with a small share of the traffic, like any release.'],
    ],
    terms: [['Training', 'A model learns from examples.'], ['Endpoint', 'An address that answers with a prediction.'], ['Model registry', 'A list of all versions with their numbers and approvals.'], ['Drift', 'The world has changed since the training.'], ['Feature', 'One column that a model learns from.']],
    deep: {
      plain: 'Machine learning finds rules in examples. You show the computer ten thousand old orders and which of them came back. Then it guesses for a new one. A platform is the workshop around that: storage for the examples, machines for the learning, a shelf for finished models, and a watch on how well they do.',
      like: ['A bakery that develops a recipe', [['Trying twenty doughs', 'Training'], ['The book with all recipes', 'The registry'], ['Selling the bread', 'Serving'], ['Customers’ taste changes', 'Drift']], 'A recipe can be explained. Many models cannot, and for some decisions that is not acceptable.'],
      example: ['Predicting returns', [
        ['Data', '200 000 orders from two years.', [['Returned', '9 %']]],
        ['First model', 'It says “no return” for all, and is right 91 times in 100.', [['Accuracy', '91 %'], ['Found returns', '0 %']]],
        ['Better', 'A model that learns from size, category and customer.', [['Found returns', '64 %']]],
        ['In use', 'For high risk, the shop shows the size table before the order.', [['Returned', '7 %']]],
      ]],
      myths: [['Accuracy says how good it is', 'Not when one answer is rare, as the first model shows. Look at how many cases it finds, and how many alarms are false.'], ['Once trained, it stays good', 'Prices, seasons and people change. Plan the next training from the start.']],
      remember: 'Simple first, compare honestly, and watch it after the release.',
      first: ['python/pandas', 'agentic/generative-vs-predictive'],
      inside: [
        ['Pipelines', 'The steps are written as code and run as a whole. So the training can be repeated with new data, without anyone clicking.'],
        ['Split by time', 'Train on the past, test on what came after. A random split lets the model peek into the future.'],
        ['The same preparation', 'Training and serving must compute each column in the same way. A feature store keeps them in one place.'],
        ['Many machines', 'Bigger models are trained on several GPUs. The platform starts them, and stops them when it is done.'],
      ],
      fails: [['The bill shows an endpoint nobody uses', 'It was made for a test and runs all day', 'Delete it, or let it scale to zero where the platform allows it.']],
      traps: [['Train a model of your own for texts', 'A ready language model with good instructions is usually better and cheaper. Train for what is special in your numbers.']],
      senior: [['How do you prove that the model earns its cost?', 'Give half of the customers the old rule and half the model, and compare money, not accuracy. If the difference does not pay for the operation, keep the rule.']],
      security: ['Decisions about people, such as credit or jobs, fall under extra rules in the EU AI Act. Let a person decide, and be able to explain it.'],
      cost: ['Endpoints that are always on and forgotten notebooks cost most. Give both an end date.'],
      links: [['Google Cloud: machine learning on the Gemini platform', `${GC}/gemini/platform/machine-learning`], ['What is Amazon SageMaker AI?', `${AW}/sagemaker/latest/dg/whatis.html`], ['Azure Machine Learning', `${MS}/machine-learning/overview-what-is-azure-machine-learning`], ['BigQuery ML', `${GC}/bigquery/docs/bqml-introduction`]],
    },
  },
  {
    ...code('cloud-data'),
    topics: ['gcp'],
    id: 'cloud/gcp-pipeline',
    title: 'A data pipeline on Google Cloud',
    summary: 'Bring events from Pub/Sub into BigQuery, count them by the minute, and handle those that come late.',
    idea: [
      'The usual chain is Pub/Sub for taking events in, Dataflow for working on them, and BigQuery for keeping and asking. If the events only have to be stored, Pub/Sub can write to BigQuery directly, without Dataflow.',
      'Dataflow runs programs written with Apache Beam. The same program can handle a file from yesterday and a stream that never ends.',
      'Events come late: a phone was in a tunnel. So count by the time at which something happened, not by when it arrived. A window is a piece of time. The watermark is the estimate of how far everything has arrived, and closes a window.',
    ],
    run: { ask: 'Run it, and watch a late event reach the right minute', code: py`
events = [
    ("12:00:10", "12:00:11"),
    ("12:00:40", "12:00:41"),
    ("12:01:05", "12:01:06"),
    ("12:00:55", "12:01:20"),
]
by_arrival, by_event = {}, {}
for happened, arrived in events:
    by_arrival[arrived[:5]] = by_arrival.get(arrived[:5], 0) + 1
    by_event[happened[:5]] = by_event.get(happened[:5], 0) + 1
print("by arrival ", by_arrival)
print("by event   ", by_event)
`, why: 'The last event happened at 12:00 and came at 12:01. Only the count by event time is right.' },
    write: [{ ask: 'Put bad events aside: print the good amounts, then how many were bad', starter: ['raw = ["12", "7", "oops", "3"]', 'good, bad = [], []', ''], answer: ['for x in raw:', '    if x.isdigit():', '        good.append(int(x))', '    else:', '        bad.append(x)', 'print(good)', 'print(len(bad), "bad")'], expect: ['[12, 7, 3]', '1 bad'], hint: 'x.isdigit() is True for "12". Everything else goes into bad.', why: 'One broken event must not stop the stream. The bad ones go to a table of their own, where someone can look at them.' }],
    turn: { ask: 'Events may be up to 30 seconds late. One comes after 45. Change allowed to 60', code: py`
allowed = 30
late = 45
result = "counted" if late <= allowed else "dropped"
print(result)
`, sets: 'allowed', to: '60', watch: 'result', why: 'It is counted now, and the result is final later. That is the trade: complete or fast.' },
    real: { note: 'A Beam pipeline in Python. Without a runner option it runs on your computer.', lines: py`
import json
import apache_beam as beam
from apache_beam.options.pipeline_options import PipelineOptions
from apache_beam.transforms.window import FixedWindows

options = PipelineOptions(streaming=True, runner="DataflowRunner", project="shop",
                          region="europe-west1", temp_location="gs://shop-tmp/df")
with beam.Pipeline(options=options) as p:
    (p | beam.io.ReadFromPubSub(subscription="projects/shop/subscriptions/clicks")
       | beam.Map(json.loads)
       | beam.Map(lambda e: (e["product"], 1))
       | beam.WindowInto(FixedWindows(60))
       | beam.CombinePerKey(sum)
       | beam.Map(lambda kv: {"product": kv[0], "clicks": kv[1]})
       | beam.io.WriteToBigQuery("shop:web.clicks_per_minute", schema="product:STRING,clicks:INTEGER"))
` },
    qs: [
      ['The events only have to land in BigQuery, unchanged. What do you build?', 'A BigQuery subscription in Pub/Sub', 'A Dataflow job', 'A Spark cluster', 'It writes by itself. Less to run, and less to pay for.'],
      ['Your SQL turns raw tables into clean ones each hour, inside BigQuery. What fits?', 'Dataform or scheduled queries', 'Dataflow', 'Cloud Run', 'The data does not have to leave BigQuery. This order, load first and transform there, is called ELT.'],
      ['The oldest message in the subscription is 40 minutes old and getting older. What does it mean?', 'The pipeline is slower than the events', 'The clock is wrong', 'Pub/Sub is full', 'Look for the slow step in the Dataflow job graph, and let it have more workers.'],
    ],
    terms: [['Event time', 'When something happened, not when it arrived.'], ['Window', 'A piece of time that is counted together.'], ['Watermark', 'The estimate up to which time all events have arrived.'], ['Apache Beam', 'A way to write pipelines for files and streams.'], ['Dead-letter table', 'Where events go that could not be read.']],
    deep: {
      plain: 'A shop produces events all day: someone looked, someone bought, a parcel left. To see what is going on now, these have to flow somewhere, be cleaned, be counted, and end in a table that a dashboard can ask. That flow is a pipeline.',
      like: ['A letter sorting centre', [['The letter boxes', 'Pub/Sub'], ['The sorting machine', 'Dataflow'], ['The archive', 'BigQuery'], ['A letter with an unreadable address', 'The dead-letter table']], 'A postmark shows when a letter was handed in. With events, the sender has to write the time into it.'],
      example: ['One minute of clicks', [
        ['12:00 to 12:01', '2 events arrive in time.', [['Window 12:00', '2']]],
        ['12:01:06', 'The first event of the next minute.', [['Window 12:01', '1']]],
        ['12:01:20', 'One more for 12:00, from a phone in a tunnel.', [['Window 12:00', '3']]],
        ['12:01:30', 'The watermark passes. The result of 12:00 is written.', [['Row', 'kettle, 3']]],
      ]],
      myths: [['Streaming is always better than a nightly job', 'It runs all day, and someone has to look after it. If nobody acts within minutes, load once an hour.'], ['Each event arrives exactly once', 'Dataflow takes care of that inside. At the edges you need an id for each event.']],
      remember: 'Event time, windows, a place for the bad ones, and the simplest chain that does it.',
      first: ['gcp/pubsub', 'gcp/bigquery'],
      inside: [
        ['The buffer', 'Pub/Sub keeps messages for 7 days if nobody takes them. A pipeline can stand still for an hour without losing anything.'],
        ['The state', 'For each window and key, Dataflow remembers the count so far, on disk. A worker can fail, and the count survives.'],
        ['The update', 'A running job can be replaced by a new version, which takes over the state if the steps still fit.'],
        ['The table', 'Partition it by day and cluster it by product. Then a question about today reads today only.'],
      ],
      fails: [['Results for a quiet topic never appear', 'The watermark stands still, because no events come', 'Add a trigger that gives a result after some time, whatever the watermark says.']],
      traps: [['Work out sums later from the raw table each time', 'With a billion rows, every dashboard visit costs money. Keep a table with sums per minute.']],
      senior: [['The rule for “a visit” has changed. How do you correct the last year?', 'Keep raw events for good, in BigQuery or Cloud Storage. Then run the same Beam code over the old files, write a new table, compare, and switch over.']],
      cost: ['A streaming job costs all day. Look at the smallest machine and the number of workers, and use a direct subscription where nothing is calculated.'],
      links: [['Dataflow: streaming pipelines', `${GC}/dataflow/docs/concepts/streaming-pipelines`], ['Pub/Sub: BigQuery subscriptions', `${GC}/pubsub/docs/bigquery`], ['Apache Beam: programming guide', 'https://beam.apache.org/documentation/programming-guide/'], ['Dataform', `${GC}/dataform/docs/overview`]],
    },
  },
  {
    ...code('cloud-data'),
    topics: ['aws'],
    id: 'cloud/aws-db-cost',
    title: 'Databases on AWS that cost less',
    summary: 'Match the database and its payment model to the load, the way the Solutions Architect exam asks in task 4.3.',
    idea: [
      'First the kind of load. A steady one gets a provisioned instance with a commitment. One that comes and goes gets something that scales: Aurora Serverless v2, which can pause at zero, or DynamoDB on demand.',
      'Then take work away from the expensive part. A cache in front answers repeated reads. Old rows move to S3, where Athena can still ask them. RDS Proxy shares connections, so that a thousand Lambda functions do not need a bigger instance.',
      'And look at what runs along: a standby in a second zone doubles the instance price, backups beyond the free amount cost by gigabyte, and so do snapshots nobody deletes.',
    ],
    run: { ask: 'Run it, and see which model wins for which load. The prices are examples', code: py`
HOURS = 730
def cost(busy_hours, units):
    provisioned = 0.29 * HOURS
    serverless = 0.12 * units * busy_hours
    return round(provisioned), round(serverless)

print("always busy  ", cost(730, 4))
print("office hours ", cost(180, 4))
print("test database", cost(40, 2))
`, why: 'Serverless costs more for each busy hour and nothing while it is paused. So it wins when there are long breaks.' },
    write: [{ ask: 'A cache answers 80 per cent of 5 000 reads a second. Print how many are left for the database', starter: ['reads = 5000', 'hit_rate = 80', ''], answer: ['print(reads * (100 - hit_rate) // 100)'], expect: ['1000'], hint: 'What the cache does not answer is 100 minus hit_rate per cent.', why: 'A fifth of the reads can be done by a much smaller instance. The cache costs too, so compare both.' }],
    turn: { ask: 'Nobody works at the weekend. Change busy_hours to 180', code: py`
busy_hours = 730
provisioned = 212
serverless = round(0.48 * busy_hours)
choice = "serverless" if serverless < provisioned else "provisioned"
print(choice, min(serverless, provisioned))
`, sets: 'busy_hours', to: '180', watch: 'choice', why: 'With 180 busy hours it costs 86 and not 212.' },
    qs: [
      ['A table in DynamoDB has the same traffic day and night. Which mode?', 'Provisioned, with auto scaling and perhaps reserved capacity', 'On demand', 'It makes no difference', 'On demand is for traffic you cannot predict. For steady traffic, provisioned costs less.'],
      ['Reports slow down the main database once a day. What costs least?', 'Move the data to S3 and ask it with Athena, or use a small read replica', 'Double the instance', 'Forbid reports', 'You would pay for the double instance for 24 hours, because of one.'],
      ['A development database runs in two zones. What do you change?', 'One zone is enough there, and it stops at night', 'Nothing', 'Three zones', 'Multi-AZ protects production. RDS can be stopped for up to 7 days, and then starts again by itself.'],
      ['More than a quarter of your Aurora bill is for I/O. What do you look at?', 'Aurora I/O-Optimized', 'A smaller disk', 'Another Region', 'You then pay more for instance and storage, and nothing for each request.'],
    ],
    terms: [['Provisioned', 'You pay for a fixed size, used or not.'], ['On demand', 'You pay for each request.'], ['ACU', 'The unit of Aurora Serverless: about 2 GiB of memory with the CPU for it.'], ['RDS Proxy', 'Shares a few database connections among many callers.'], ['Database Savings Plans', 'A lower price for a promise to spend an amount per hour for one year.']],
    deep: {
      plain: 'A database is often the biggest line on the bill, because it runs all the time and was made big for the worst day. To save, you ask three questions. When is it busy? Which work does it not have to do itself? And what runs beside it that nobody needs?',
      like: ['A car for each need', [['Your own car', 'A provisioned instance'], ['A taxi', 'On demand and serverless'], ['A leasing contract', 'A savings plan or reserved instance']], 'You can sell a car. A commitment runs to its end.'],
      example: ['The databases of the shop', [
        ['Main database', 'Busy all day. A smaller Graviton instance with a commitment.', [['Before', '640'], ['After', '390']]],
        ['Sessions', 'They move from the database to a table in DynamoDB.', [['After', '25']]],
        ['Test', 'Aurora Serverless v2 that pauses at zero.', [['Before', '212'], ['After', '14']]],
        ['Snapshots', '400 old ones are deleted.', [['Before', '90'], ['After', '6']]],
      ]],
      myths: [['Serverless is always cheaper', 'For steady load it costs more. It saves in the breaks.'], ['A bigger instance is the way out of slow queries', 'An index often does more, and is almost free.']],
      remember: 'Load first, then take work away, then commit.',
      first: ['aws/sql', 'aws/firestore', 'aws-cert/cost'],
      inside: [
        ['Pausing', 'Aurora Serverless v2 can go down to 0 ACUs when no connection is open. The next connection wakes it, and waits for some seconds.'],
        ['Commitments', 'Reserved instances are for one engine and family in one Region. Database Savings Plans save up to 35 per cent, for one year, and also hold when you change engine, size or Region.'],
        ['Engines', 'The free engines, PostgreSQL and MySQL, have no licence in the price. Leaving Oracle or SQL Server often saves more than any discount.'],
        ['Backups', 'Backup storage up to the size of your database is free for RDS. Longer retention and manual snapshots come on top.'],
      ],
      fails: [['The serverless database never pauses', 'A connection pool or a monitor keeps a connection open', 'Close idle connections, and look at the metric for the capacity.']],
      traps: [['Read replicas make writes faster', 'They only take reads away. For writes you need better queries, batches or another design.']],
      senior: [['When do you leave the relational database?', 'When a clear part of the load asks only by key, in huge numbers, such as sessions or carts. Move this part, and leave the rest where questions change.']],
      cost: ['Tag databases by team and environment. Test databases that run at night are the most common waste.'],
      links: [['SAA-C03: domain 4', `${AW}/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03-domain4.html`], ['Aurora Serverless: pause at zero', `${AW}/AmazonRDS/latest/AuroraUserGuide/aurora-serverless-v2-auto-pause.html`], ['Database Savings Plans', 'https://aws.amazon.com/savingsplans/database-pricing/'], ['DynamoDB: capacity modes', `${AW}/amazondynamodb/latest/developerguide/capacity-mode.html`]],
    },
  },
  {
    ...steps('cloud-signin'),
    id: 'cloud/company-signon',
    title: 'One sign-in for the whole company: SAML and SCIM',
    summary: 'Staff sign in once and reach every tool. When somebody leaves, one switch closes all doors.',
    idea: [
      'The company has one place that knows its people: the identity provider, such as Microsoft Entra ID, Okta or Google Cloud Identity. A tool does not ask for a password. It sends the browser there, and gets a signed statement back.',
      'SAML 2.0 is the older form of that statement, written in XML, and common in business software. OpenID Connect does the same with JSON tokens, and is the better choice for something new.',
      'SAML answers “who is signing in now?”. It does not say who has left. For that there is SCIM: the identity provider creates, changes and deactivates accounts in each tool through an API.',
    ],
    start: 'Priya starts on Monday and leaves in June',
    steps: [
      ['HR system', 'Is the first to know that somebody joins, moves or leaves.', 'Priya’s first day is entered', 'Priya moves from sales to finance'],
      ['Identity provider', 'Knows each person, checks the sign-in, and holds the groups.', 'It asks for password and passkey', 'Priya is put into the group “finance”'],
      ['SCIM', 'Creates, changes and deactivates the account in each tool.', 'An account appears in the travel tool on day one', 'On the last day, the account in 30 tools is deactivated'],
      ['SAML or OIDC', 'Carries the signed statement about who has just signed in.', 'The browser brings a signed XML statement to the tool', 'The tool checks signature, audience and time'],
      ['The tool', 'Maps groups to rights, and opens the session.', 'The group “finance” may see invoices', 'After 8 hours it sends the browser to sign in again'],
    ],
    real: { note: 'The heart of a SAML statement, and the SCIM call that locks an account.', lines: py`
<saml:Subject><saml:NameID>priya@shop.test</saml:NameID></saml:Subject>
<saml:Conditions NotBefore="2026-12-25T08:00:00Z" NotOnOrAfter="2026-12-25T08:05:00Z">
  <saml:AudienceRestriction><saml:Audience>https://travel.example/saml</saml:Audience></saml:AudienceRestriction>
</saml:Conditions>

PATCH /scim/v2/Users/2819c223
{ "schemas": ["urn:ietf:params:scim:api:messages:2.0:PatchOp"],
  "Operations": [{ "op": "replace", "path": "active", "value": false }] }
` },
    qs: [
      ['Priya has left. Her sign-in is locked, and there is no SCIM. What can still be open?', 'A session that is running, and API keys she made in the tool', 'Nothing', 'Only the canteen', 'SAML is asked only at the next sign-in. SCIM deactivates the account itself.'],
      ['What must a tool check in a SAML statement?', 'Signature, audience, time, and that it was not used before', 'Only the name', 'The length', 'Use a well-known library. Hand-written XML signature checks have had many holes.'],
      ['The identity provider is down. Who can still get in?', 'A sealed emergency account with its own strong sign-in', 'Everybody', 'Nobody, that is planned', 'Keep one or two such accounts, test them, and set an alarm for each use.'],
    ],
    terms: [['Identity provider', 'The one place that checks who somebody is.'], ['SAML', 'A signed XML statement about a sign-in.'], ['SCIM', 'An API to create and deactivate accounts in many tools.'], ['SSO', 'Single sign-on: sign in once and reach all tools.'], ['Provisioning', 'Creating accounts and rights.']],
    deep: {
      plain: 'A company uses fifty tools. With a password for each, people write them on paper, and when somebody leaves, a few accounts are always forgotten. So there is one place for people and sign-in, and all tools trust it.',
      like: ['The badge of an office building', [['The badge office', 'The identity provider'], ['Showing the badge at a door', 'SAML or OIDC'], ['Blocking the badge at all doors', 'SCIM']], 'A door opens or not. A tool also needs to know what you may do inside.'],
      example: ['Priya’s first and last day', [
        ['Monday, 08:00', 'HR enters her, and accounts appear in 12 tools.', [['Tickets to IT', '0']]],
        ['Monday, 09:00', 'She signs in once with a passkey, and opens three tools.'],
        ['April', 'She moves to finance. Groups change, and with them her rights.', [['Sales tool', 'closed'], ['Finance tool', 'open']]],
        ['30 June, 17:00', 'HR ends the contract in the system.', [['Accounts deactivated', '12 of 12']]],
      ]],
      myths: [['SSO is less safe, because one password opens all', 'That one sign-in can be protected well, with passkeys and risk checks. Fifty weak passwords cannot.'], ['SAML is outdated and must go', 'It works and is everywhere. Choose OpenID Connect for new things, and leave running SAML alone.']],
      remember: 'SAML or OIDC lets people in. SCIM makes sure they are out again.',
      first: ['auth/oidc'],
      inside: [
        ['The way of the browser', 'The tool redirects to the provider with a request. The provider signs a response, and the browser posts it back. The two servers never talk to each other.'],
        ['The certificate', 'The tool knows the provider’s public certificate. When it expires, nobody can sign in, so note the date.'],
        ['SCIM', 'RFC 7643 describes users and groups, RFC 7644 the calls. The provider pushes changes every few minutes, or at once.'],
        ['On the clouds', 'AWS IAM Identity Center, Google Cloud with Workforce Identity Federation, and Entra ID for Azure let staff in through the company’s provider, without cloud passwords.'],
      ],
      fails: [['“Invalid audience” or “not yet valid”', 'The entity id differs by a slash, or a clock is wrong', 'Copy the entity id exactly, and let servers get their time from the network.']],
      traps: [['Match people by mail address', 'Addresses change with a marriage and are given out again. Use an id that never changes.']],
      senior: [['How do rights stay right over the years?', 'Give rights to groups and never to people. Let group membership follow from the HR data where it can, and let each owner confirm the rest twice a year.']],
      security: ['Protect the administrators of the identity provider most of all. Whoever controls it, controls every tool.'],
      links: [['RFC 7644: SCIM protocol', 'https://www.rfc-editor.org/rfc/rfc7644'], ['Microsoft Entra: SAML single sign-on', `${LEARN}/entra/identity-platform/single-sign-on-saml-protocol`], ['AWS IAM Identity Center: provisioning', `${AW}/singlesignon/latest/userguide/provision-automatically.html`], ['OWASP: SAML security', 'https://cheatsheetseries.owasp.org/cheatsheets/SAML_Security_Cheat_Sheet.html']],
    },
  },
  {
    ...code('cloud-signin'),
    id: 'cloud/zero-trust',
    title: 'Zero trust: the network is no proof',
    summary: 'Being inside the company network opens nothing. Every request is checked: who, which device, for what.',
    idea: [
      'The old idea was a wall: outside is bad, inside is good. One stolen laptop inside the wall then reaches everything. Zero trust means that no request is trusted because of where it comes from.',
      'Each request is decided anew, from several facts: the person and how strongly they signed in, the state of the device, what they want, and how unusual it is. And it opens one application, not a network.',
      'The clouds have a gate for that: Identity-Aware Proxy on Google Cloud, AWS Verified Access, and Conditional Access with Entra Private Access from Microsoft.',
    ],
    run: { ask: 'Run it, and see how each request is decided', code: py`
def decide(user, device, app):
    if not user["mfa"]:
        return "refuse: weak sign-in"
    if app["sensitive"] and not device["managed"]:
        return "refuse: unknown device"
    if user["group"] not in app["groups"]:
        return "refuse: not your job"
    return "allow"

payroll = {"sensitive": True, "groups": ["hr"]}
asha = {"group": "hr", "mfa": True}
print("office laptop:", decide(asha, {"managed": True}, payroll))
print("hotel computer:", decide(asha, {"managed": False}, payroll))
print("ben:", decide({"group": "sales", "mfa": True}, {"managed": True}, payroll))
`, why: 'The network does not appear in the rules at all. Asha is allowed from her own laptop, wherever it is, and refused on a strange computer.' },
    write: [{ ask: 'Write next_step(risk): "allow" below 30, "ask again" below 70, otherwise "block"', starter: [], answer: ['def next_step(risk):', '    if risk < 30:', '        return "allow"', '    if risk < 70:', '        return "ask again"', '    return "block"', ''], tail: ['print(next_step(10), next_step(50), next_step(90))'], expect: ['allow ask again block'], hint: 'Two ifs and a return at the end.', why: 'Between yes and no there is a third answer: prove it once more. It annoys few and stops many.' }],
    turn: { ask: 'An old rule trusts the office network. An attacker sits on an office computer. What happens?', code: py`
def old_rule(ip, signed_in):
    return "allow" if ip.startswith("10.") else ("allow" if signed_in else "refuse")
print(old_rule("10.4.7.1", signed_in=False))
`, right: 'allow', wrong: ['refuse', 'It stops with a TypeError'], why: 'Nobody asked who it is. That is the hole zero trust closes.' },
    qs: [
      ['Does zero trust make a VPN unnecessary?', 'Often for web applications, because the gate checks each request', 'No, a VPN is zero trust', 'Yes, by law', 'A VPN opens a network. The gate opens one application. Some old software still needs the VPN.'],
      ['Two of your own services talk inside the same network. What does zero trust ask?', 'That each proves its identity to the other', 'Nothing, they are inside', 'That they share a password', 'With mutual TLS or tokens of their workload identity, and a rule for who may call whom.'],
      ['Where do you begin?', 'Strong sign-in for everybody, then the most sensitive application', 'With a new firewall', 'With all applications at once', 'Stolen passwords are the most common way in. It is a road of several years, so take the part with the most effect first.'],
    ],
    terms: [['Zero trust', 'No request is trusted because of where it comes from.'], ['Lateral movement', 'An attacker goes from one system to the next inside.'], ['Device posture', 'Is the device known, up to date and encrypted?'], ['Microsegmentation', 'Small zones, so that one break-in stays small.'], ['Continuous evaluation', 'Access ends when something changes, not only at the next sign-in.']],
    deep: {
      plain: 'Castles had a moat, and whoever was inside could go anywhere. Companies built their networks the same way. Today staff work at home, programs run in three clouds, and attackers come in with a stolen password. So the guard no longer stands at the gate of the castle, but at each room.',
      like: ['A hospital', [['The front door is open to all', 'The network'], ['Each ward and cupboard has its own check', 'Each application'], ['A badge that opens only what the job needs', 'Least privilege']], 'A nurse is known by face. A program sees only proofs, so they have to be strong.'],
      example: ['The same stolen password, two companies', [
        ['Wall', 'The attacker signs in to the VPN.', [['Reachable', '400 systems']]],
        ['Wall, day 3', 'They find an old file server with backups.'],
        ['Zero trust', 'The gate asks for a passkey and a known device.', [['Reachable', '0 systems']]],
        ['Zero trust, minute 1', 'The attempt is unusual. The person is asked, and the password is changed.'],
      ]],
      myths: [['It is a product', 'It is a way of deciding. Products help with parts of it.'], ['It means distrusting your colleagues', 'It distrusts requests. Good colleagues notice it less than a VPN.']],
      remember: 'Check every request: who, device, purpose. Location proves nothing.',
      first: ['auth/oidc', 'cloud/company-signon'],
      inside: [
        ['Decision and gate', 'NIST SP 800-207 separates two parts. One decides from all facts, the other sits in the way of the request and carries the decision out.'],
        ['The signals', 'Sign-in strength, device, place, time and past behaviour come from different systems, and arrive within seconds.'],
        ['The proof for the application', 'The gate adds a signed header with the identity. The application checks the signature, so nobody can walk around the gate.'],
        ['Between services', 'A service mesh gives each service a certificate and encrypts the traffic. Rules say who may call which address.'],
      ],
      fails: [['The gate is in place, and an attacker calls the server directly', 'The server is still open to the internet beside the gate', 'Accept only traffic from the gate, and check its signed header.']],
      traps: [['Ask for a second proof at every click', 'People then confirm anything. Ask when the risk changes, and use passkeys, which cannot be tricked out of them.']],
      senior: [['How do you show progress to the board?', 'With three numbers: share of sign-ins that cannot be phished, share of applications behind the gate, and how many systems one ordinary account can reach. The last one should fall.']],
      links: [['NIST SP 800-207: Zero Trust Architecture', 'https://csrc.nist.gov/pubs/sp/800/207/final'], ['Identity-Aware Proxy', `${GC}/iap/docs/concepts-overview`], ['AWS Verified Access', `${AW}/verified-access/latest/ug/what-is-verified-access.html`], ['Microsoft: Conditional Access', `${LEARN}/entra/identity/conditional-access/overview`]],
    },
  },
  {
    ...code('cloud-signin'),
    id: 'cloud/cors',
    title: 'CORS: why the browser refuses your API',
    summary: 'Your page calls your API, and the browser says “blocked by CORS policy”. Understand the rule, and open only what you need.',
    idea: [
      'An origin is scheme, host and port: https://shop.test is one, https://api.shop.test another. A page may send requests to another origin, but the browser shows it the answer only if that server allows it, with the header Access-Control-Allow-Origin.',
      'For requests that a simple form could not send, such as with JSON or with PUT, the browser asks first. This preflight is an OPTIONS request. Only after a good answer does the real one go out.',
      'CORS protects people in their browser. It does not protect your API: a program outside a browser does not care. For that you need sign-in.',
    ],
    run: { ask: 'Run it, and see how the browser compares origins', code: py`
from urllib.parse import urlsplit

def origin(url):
    p = urlsplit(url)
    port = p.port or {"https": 443, "http": 80}[p.scheme]
    return (p.scheme, p.hostname, port)

page = "https://shop.test/cart"
for api in ("https://shop.test/api", "https://api.shop.test/", "http://shop.test/api", "https://shop.test:443/x"):
    print(origin(api) == origin(page), api)
`, why: 'Another host or another scheme is another origin. Port 443 is the usual one for https, so the last is the same.' },
    write: [{ ask: 'Write allow(origin): give the origin back if it is in ALLOWED, otherwise None', starter: ['ALLOWED = {"https://shop.test", "http://localhost:5173"}', ''], answer: ['def allow(origin):', '    return origin if origin in ALLOWED else None', ''], tail: ['print(allow("https://shop.test"))', 'print(allow("https://evil.test"))'], expect: ['https://shop.test', 'None'], hint: 'return origin if origin in ALLOWED else None.', why: 'The header holds one origin or *. So a server with several allowed pages compares, and sends back the one that asked.' }],
    turn: { ask: 'The server allows * and the page sends cookies. Does the page get the answer?', code: py`
def browser_shows(allow_origin, page, with_cookies):
    if with_cookies:
        return allow_origin == page
    return allow_origin in ("*", page)
print(browser_shows("*", "https://shop.test", with_cookies=True))
`, right: 'False', wrong: ['True', 'It stops with a ValueError'], why: 'With cookies the browser wants the exact origin, and also Access-Control-Allow-Credentials: true.' },
    real: { note: 'CORS in FastAPI, and for a bucket that takes uploads from a page.', lines: py`
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://shop.test"],
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
    max_age=600,
)

# Google Cloud Storage: gcloud storage buckets update gs://shop-files --cors-file=cors.json
[{ "origin": ["https://shop.test"], "method": ["PUT"], "responseHeader": ["Content-Type"], "maxAgeSeconds": 600 }]
` },
    qs: [
      ['The call works in curl and fails in the browser. What is missing?', 'The CORS header of the server', 'A faster network', 'A newer curl', 'curl does not know the rule. Only browsers enforce it.'],
      ['The browser reports CORS, and the log of the API shows an error 500. What do you repair?', 'The error 500 first', 'The browser', 'The page', 'Error pages often come without the header, so the browser reports CORS and hides the real reason.'],
      ['How can you do without CORS altogether?', 'Serve page and API under the same origin', 'Use http', 'Use a longer address', 'For example /api behind the same load balancer. That also saves the preflight.'],
    ],
    terms: [['Origin', 'Scheme, host and port together.'], ['CORS', 'Rules with which a server lets pages of other origins read its answers.'], ['Preflight', 'The question the browser asks before the real request.'], ['Same-origin policy', 'A page may read only answers from its own origin.']],
    deep: {
      plain: 'You are signed in to your bank in one tab. In another tab you open a strange page. Without a rule, that page could call the bank in your name and read the balance. Browsers do not allow it: a page may read only its own server. CORS is the way for a server to make an exception.',
      like: ['A post room that opens letters only for the addressee', [['The addressee', 'The page’s own origin'], ['A list of people who may collect as well', 'Access-Control-Allow-Origin'], ['Asking before a big parcel is sent', 'The preflight']], 'The letter was still sent and read by the other side. CORS hides the answer, and does not undo the request.'],
      example: ['One POST from the shop', [
        ['The page', 'https://shop.test wants to send JSON to https://api.shop.test.'],
        ['The question', 'OPTIONS /orders, with Origin and the wanted method.', [['Origin', 'https://shop.test']]],
        ['The answer', 'Yes, this origin may use POST with this header.', [['Status', '204'], ['Allow-Origin', 'https://shop.test']]],
        ['The request', 'Now the POST goes out, and the page may read the answer.', [['Status', '201']]],
      ]],
      myths: [['CORS makes my API safe', 'It loosens a rule of the browser. Your API needs sign-in and rights in any case.'], ['* is dangerous', 'For public data without cookies it is fine. For everything else name the origins.']],
      remember: 'The browser asks, the server answers with a header, and only pages are affected.',
      first: ['python/web-service'],
      inside: [
        ['Simple requests', 'GET, HEAD and POST with a form or plain text go out without a question. The server does the work, even if the page may not see the result.'],
        ['Preflight', 'Its answer can be remembered. max_age says for how many seconds, and browsers have their own upper limit.'],
        ['Vary', 'If you answer with the asking origin, send Vary: Origin too. Otherwise a cache gives the header for one page to another.'],
        ['Cookies', 'They travel to another site only with SameSite=None and Secure, and with credentials switched on in the page.'],
      ],
      fails: [['The preflight gets 401', 'The gateway wants a token for OPTIONS too, and the browser never sends one there', 'Let OPTIONS through without sign-in, and let the CORS part answer before the sign-in.']],
      traps: [['Send back whatever origin asks, with credentials', 'Then every page in the world may read in the name of your users. Compare with a fixed list.']],
      senior: [['Which design avoids most CORS trouble?', 'One origin for page and API, with the paths split at the load balancer or CDN. Then cookies are simple, there is no preflight, and one thing less to get wrong.']],
      security: ['CORS does not stop forged requests. For cookies you also need SameSite and a CSRF token.'],
      links: [['MDN: CORS', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS'], ['FastAPI: CORS', 'https://fastapi.tiangolo.com/tutorial/cors/'], ['Cloud Storage: CORS', `${GC}/storage/docs/cross-origin`]],
    },
  },
  {
    ...code('cloud-basics'),
    topics: ['gcp'],
    id: 'cloud/gcp-dns',
    title: 'Cloud DNS: names, zones and routing',
    summary: 'Point a name at your service, keep internal names private, and send visitors to the right place.',
    idea: [
      'Cloud DNS answers the question “which address belongs to this name?”. A managed zone holds the records of a domain. A public zone answers the whole internet, a private one only the VPC networks you choose.',
      'Each record has a type and a lifetime (TTL). A gives an IPv4 address, AAAA an IPv6 address, CNAME another name, MX the mail server, TXT any text. Others keep the answer for as long as the TTL says.',
      'A routing policy can choose the answer: by weight, by the place of the visitor, or a second address when the first fails its health check.',
    ],
    run: { ask: 'Run it, and watch how a resolver remembers an answer until its time is over', code: py`
zone = {"shop.test": "34.1.1.1"}
cache = {}

def resolve(name, now, ttl=300):
    if name in cache and cache[name][1] > now:
        return cache[name][0], "from cache"
    cache[name] = (zone[name], now + ttl)
    return zone[name], "asked Cloud DNS"

print(resolve("shop.test", 0))
zone["shop.test"] = "34.2.2.2"
print(resolve("shop.test", 100))
print(resolve("shop.test", 301))
`, why: 'The address had changed, and for 300 seconds visitors still went to the old one. That is not an error. It is the TTL.' },
    write: [{ ask: 'Write route(country): the address for "IN", and the one under "default" for everyone else', starter: ['records = {"IN": "34.93.0.1", "default": "34.1.1.1"}', ''], answer: ['def route(country):', '    return records.get(country, records["default"])', ''], tail: ['print(route("IN"), route("BR"))'], expect: ['34.93.0.1 34.1.1.1'], hint: 'records.get(country, records["default"]).', why: 'This is geolocation routing in one line. Cloud DNS takes the closest Region of those you gave it.' }],
    turn: { ask: 'You move to a new server tomorrow. Change ttl to 60 today', code: py`
ttl = 86400
hours = round(ttl / 3600, 2)
print("visitors may see the old address for", hours, "hours")
`, sets: 'ttl', to: '60', watch: 'hours', why: 'Lower the TTL a day before a move, and raise it again afterwards. It only helps once the old, long answers have run out.' },
    real: { note: 'A zone and two records with gcloud.', shell: true, lines: py`
$ gcloud dns managed-zones create shop --dns-name="shop.example." --description="Shop" --visibility=public
$ gcloud dns record-sets create shop.example. --zone=shop --type=A --ttl=300 --rrdatas=34.1.1.1
$ gcloud dns record-sets create www.shop.example. --zone=shop --type=CNAME --ttl=300 --rrdatas=shop.example.

# Nine of ten visitors to the old address, one to the new one
$ gcloud dns record-sets create api.shop.example. --zone=shop --type=A --ttl=60 \
    --routing-policy-type=WRR --routing-policy-data="0.9=34.1.1.1;0.1=34.2.2.2"

$ gcloud dns managed-zones create internal --dns-name="corp.internal." --description="Internal" --visibility=private --networks=prod
$ dig +short shop.example
` },
    qs: [
      ['The zone is ready, and nobody on the internet finds the name. What was forgotten?', 'The name servers of the zone at the registrar', 'A restart', 'A bigger machine', 'The registrar has to say that Cloud DNS answers for this domain. Copy the four names from the zone.'],
      ['The database should be reachable by name only inside the VPC. Which zone?', 'A private zone', 'A public zone with a secret name', 'No zone', 'Secret names in public zones are found quickly, for example through certificates.'],
      ['Why can the bare domain shop.example not be a CNAME?', 'Beside a CNAME no other record may stand, and the top needs SOA and NS', 'It is too short', 'Google forbids it', 'Use an A record to the load balancer. Cloud DNS also has ALIAS records for this case.'],
    ],
    terms: [['Managed zone', 'Holds all records of a domain.'], ['TTL', 'For how many seconds others may keep an answer.'], ['A record', 'A name and its IPv4 address.'], ['CNAME', 'A name that points to another name.'], ['DNSSEC', 'Signatures that prove an answer was not changed.']],
    deep: {
      plain: 'People remember names, and computers need numbers. DNS is the phone book in between. When somebody types shop.example, their computer asks around until it reaches the server that knows this domain. If the domain is with Cloud DNS, that server is Google’s.',
      like: ['Asking your way to an office', [['“Ask at the town hall”', 'The registry for .example'], ['“Third floor, says the receptionist”', 'The name server of the zone'], ['Remembering it for next time', 'The cache and the TTL']], 'A receptionist sees that you are lost. DNS gives the same answer, right or wrong, until its time is up.'],
      example: ['First visit to the shop', [
        ['The computer', 'It asks its resolver for shop.example.'],
        ['The registry', 'It names the four servers of Cloud DNS.', [['NS', 'ns-cloud-a1.googledomains.com …']]],
        ['Cloud DNS', 'It gives the address and the TTL.', [['A', '34.1.1.1'], ['TTL', '300']]],
        ['Second visit', 'Within five minutes nobody is asked again.', [['Time', '0 ms']]],
      ]],
      myths: [['DNS changes need 48 hours', 'They need as long as the TTL of the old answer. With 300 seconds, that is five minutes.'], ['DNS failover is as fast as a load balancer', 'Visitors keep the old answer for a while. Inside one application, use the load balancer.']],
      remember: 'Zone, records, TTL. And tell the registrar.',
      first: ['gcp/lb', 'gcp-cert/vpc'],
      inside: [
        ['Anycast', 'The same address is announced from many places. The question goes to the nearest one, and that makes it fast.'],
        ['Private answers', 'In a VPC, machines ask 169.254.169.254. Private zones are looked at before public ones.'],
        ['Hybrid', 'Forwarding zones send questions for corp.local to your own servers. An inbound policy lets your offices ask Cloud DNS.'],
        ['Health checks', 'A failover policy needs them. For public names they check from several Regions, and internal ones use the state of a load balancer.'],
      ],
      fails: [['Only some visitors reach the new server', 'Others still have the old answer', 'Leave the old server running until its TTL is over, and a little longer.']],
      traps: [['Switch DNSSEC on, and that is it', 'The registrar needs the DS record as well. Take it out there before you ever switch it off, or the domain is gone for many.']],
      senior: [['How do you move a domain between providers without an outage?', 'Build all records at the new one and compare the answers with dig. Lower the TTL, change the name servers at the registrar, and leave both running for two days.']],
      cost: ['You pay a small amount for each zone and for each million questions.'],
      links: [['Cloud DNS overview', `${GC}/dns/docs/overview`], ['Cloud DNS: routing policies', `${GC}/dns/docs/routing-policies-overview`], ['RFC 1034: domain names', 'https://www.rfc-editor.org/rfc/rfc1034']],
    },
  },
]
