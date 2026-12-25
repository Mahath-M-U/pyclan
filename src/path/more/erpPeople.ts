import { py } from './kit'
import type { CodeDef, Def, StepsDef } from './kit'

const code = (module: string) => ({ kind: 'code', module }) as const satisfies Partial<CodeDef>
const steps = (module: string) => ({ kind: 'steps', module }) as const satisfies Partial<StepsDef>
const LN = 'https://docs.infor.com/ln/2026.x/en-us'

/** People in the system, extensions, and the way to a new system. */
export const ERP_PEOPLE: Def[] = [
  {
    ...steps('erp-people'),
    topics: ['sap', 'infor'],
    id: 'erp/hire-to-retire',
    title: 'Hire to retire',
    summary: 'Follow one person through the company: applied, hired, paid, promoted, left. And see what the ERP needs to know about it.',
    idea: [
      'Staff data usually live in a system of their own, such as SAP SuccessFactors or Infor HCM. The ERP gets only what it needs: who somebody is, their cost centre and manager, and that they may be paid.',
      'The hire date starts a chain: account, laptop, rights, payroll, training. The last working day has to start the same chain backwards. The way out is forgotten more often, and it is the dangerous one.',
      'Payroll turns hours and contracts into payments. The ledger gets sums per cost centre, and not the salaries of single people. Only few may see those.',
    ],
    start: 'Priya applies for a job in planning',
    steps: [
      ['Recruit', 'A post is approved, advertised and filled.', 'Approve a post in the budget of planning', 'Invite Priya and four others to an interview'],
      ['Hire', 'The person gets a record, a contract and a first day.', 'Create the employee record from 1 May', 'Order a laptop and an account for the first day'],
      ['Work and time', 'Hours, absences and travel are recorded.', 'Approve ten days of leave in August', 'Book 6 hours on a project'],
      ['Pay', 'Payroll works out gross, deductions and net.', 'Work out tax and social insurance for May', 'Post salaries by cost centre to the ledger'],
      ['Change and leave', 'Promotion, move, and the last day.', 'Move Priya to purchasing, and take away the old rights', 'Block the account on the evening of the last day'],
    ],
    qs: [
      ['Priya moves from planning to purchasing. What is forgotten most often?', 'Taking away the old rights', 'The new business card', 'The new salary', 'After three moves somebody can order, approve and pay. Rights should hang on the role and not on the person.'],
      ['Finance wants the staff costs by department. What does it get from payroll?', 'Sums by cost centre', 'All payslips', 'Nothing', 'As little as necessary. If a department has only one person, the sum is their salary, so it may have to be merged.'],
      ['Which system is right if both have a different cost centre?', 'The one that was named as the leading system for this field', 'The newer one', 'The ERP, always', 'Usually HR leads for the person, and finance for the list of cost centres.'],
    ],
    terms: [['Employee record', 'The master data of a person at work.'], ['Position', 'A post in the organisation, also when nobody fills it.'], ['Payroll', 'Working out and paying wages.'], ['Joiner, mover, leaver', 'The three moments at which rights must change.'], ['Leading system', 'The one that is right when two differ.']],
    deep: {
      plain: 'For the company, a person is also a chain of records: application, contract, account, hours, pay, farewell. If one link is missing, someone sits there without a laptop on the first day, or can still see all customer data a year after leaving. This lesson follows the chain from end to end.',
      like: ['Moving into and out of a flat', [['Contract and keys', 'Hire and rights'], ['Rent each month', 'Payroll'], ['Handing back all keys', 'The last working day']], 'A flat has two keys. An employee has thirty rights in twelve systems, and nobody has a list by heart.'],
      example: ['Priya, from May on', [
        ['1 May', 'The record is created, and the ERP gets it at night.', [['Cost centre', '4100 Planning']]],
        ['31 May', 'First payroll.', [['Gross', '100 %'], ['Net', '71 %']]],
        ['1 October', 'She moves to purchasing.', [['Rights', '6 new, 9 gone']]],
        ['Years later', 'She leaves. The account is blocked the same evening.', [['Open rights', '0']]],
      ]],
      myths: [['HR data are ordinary master data', 'They are among the most sensitive. Illness, salary and warnings need strict limits, and dates for deletion.'], ['When someone leaves, you delete everything', 'Payroll records have to be kept for years by law. Block them, and delete when the time is over.']],
      remember: 'Joiner, mover, leaver: each has a chain, and the last one counts most.',
      first: ['start/erp-basics'],
      inside: [
        ['With SAP', 'Employee Central in SuccessFactors usually leads. Payroll runs in Employee Central Payroll or in an SAP system of your own. S/4HANA gets workers as business partners, and gives back cost centres.'],
        ['With Infor', 'LN keeps employees for hours, projects and approvals. HR and payroll run in Infor HCM or in a national system, connected through ION.'],
        ['By date', 'HR data have a validity. A promotion on 1 July is entered in May, and works by itself on that day.'],
        ['Payroll twice', 'A test run finds errors before the real one. After it, payments and postings leave together.'],
      ],
      fails: [['Someone gets paid after leaving', 'The notice reached HR after payroll had closed', 'Agree on a last date for changes, and compare leavers with the payment list before each run.']],
      traps: [['Copy the rights of a colleague', 'You copy ten years of exceptions. Give the rights of the role.']],
      senior: [['How do you check that leavers are really out?', 'Each week, compare the list of active accounts in all systems with the list of active staff. What is only in the first one is blocked the same day.']],
      security: ['Few people need to see salaries. Log who opened such a record, and look at that log.'],
      links: [['SAP: Employee Central integration', 'https://help.sap.com/docs/successfactors-employee-central-integration-to-business-suite'], ['SAP: Employee Central Payroll with S/4HANA Cloud', 'https://help.sap.com/docs/SAP_S4HANA_CLOUD/6b39bd1d0e5e4099a5b65d835c29c696/25d820f179854df1ac53c0dd50fb1c12.html'], ['Infor: human capital management', 'https://www.infor.com/solutions/human-capital-management']],
    },
  },
  {
    ...code('erp-people'),
    topics: ['sap', 'infor'],
    id: 'erp/duties',
    title: 'Segregation of duties: nobody does it all alone',
    summary: 'Find people who can create a supplier and pay them too, and decide what to do about it.',
    idea: [
      'Whoever can create a supplier, order from it and release the payment, can pay themselves. Segregation of duties (SoD) splits such chains among people, so that fraud needs at least two.',
      'You write down which pairs of tasks do not go together. Then a program compares them with everybody’s rights. Most conflicts come from many harmless roles that nobody ever took away.',
      'In a team of three it cannot be split completely. Then you need a control instead: a manager who looks at each new supplier with a payment, every month, and signs.',
    ],
    run: { ask: 'Run it, and find the conflicts', code: py`
rules = [("create supplier", "release payment"), ("order goods", "confirm receipt")]
rights = {
    "Asha": {"create supplier", "order goods"},
    "Omar": {"release payment"},
    "Li": {"create supplier", "order goods", "release payment"},
}
for name, tasks in rights.items():
    hits = [r for r in rules if set(r) <= tasks]
    print(name, "CONFLICT" if hits else "ok", *hits)
`, why: 'Li has three rights that are each harmless. Only two of them together are a risk.' },
    write: [{ ask: 'Add up the tasks of all of Li’s roles, and print them sorted', starter: ['roles = {"buyer": {"order goods"}, "clerk": {"create supplier", "pay"}}', 'li = ["buyer", "clerk"]', ''], answer: ['tasks = set()', 'for role in li:', '    tasks |= roles[role]', 'print(sorted(tasks))'], expect: ["['create supplier', 'order goods', 'pay']"], hint: 'Begin with an empty set, and add the set of each role with |=.', why: 'Conflicts arise between roles. If you check each role alone, you do not find them.' }],
    turn: { ask: 'Li gives up one role. Change li to ["buyer"]', code: py`
roles = {"buyer": {"order"}, "clerk": {"create supplier", "pay"}}
li = ["buyer", "clerk"]
tasks = set().union(*(roles[r] for r in li))
conflict = {"create supplier", "pay"} <= tasks
print("conflict:", conflict)
`, sets: 'li', to: '["buyer"]', watch: 'conflict', why: 'But look at the role “clerk” as well. The conflict is inside it, and the next person will have it again.' },
    qs: [
      ['The only accountant is on holiday, and someone needs all rights for a week. What do you do?', 'Give them for a limited time, with a record of what was done, and look at it afterwards', 'Pass on the password', 'Wait a week', 'In SAP Access Control this is called firefighter. Everything is logged and read by another person.'],
      ['A report finds 4 000 conflicts. Where do you begin?', 'With the roles that cause most of them', 'With the letter A', 'With the newest person', 'Usually ten roles make up most of the list. If you repair them, it shrinks by itself.'],
      ['What about technical users of interfaces?', 'They belong into the check, because they often have all rights', 'They are harmless', 'They do not exist', 'An interface that may create suppliers and pay is a door without a lock.'],
    ],
    terms: [['Segregation of duties', 'Dangerous steps are divided among people.'], ['Conflict', 'One person has two tasks that do not go together.'], ['Compensating control', 'A check that replaces a separation that is not possible.'], ['Emergency access', 'High rights for a short time, with a log.'], ['Recertification', 'Managers confirm regularly who still needs which rights.']],
    deep: {
      plain: 'In a cinema one person sells the ticket and another tears it. It is not because the cinema distrusts its people. It is because one alone could let friends in for free. An ERP moves millions. So the same thought applies there: whoever orders does not confirm the receipt, and whoever creates a supplier does not pay.',
      like: ['A safe with two keys', [['Two people have to be there', 'Segregation of duties'], ['The camera in the room', 'The log'], ['The spare key in a sealed envelope', 'Emergency access']], 'With a safe you see who has a key. In an ERP, you have to calculate it from hundreds of roles.'],
      example: ['The check in spring', [
        ['Rules', '120 pairs that do not go together.', [['Critical', '18']]],
        ['Found', '310 conflicts with 64 people.', [['From 9 roles', '260']]],
        ['Repaired', 'These nine roles are split.', [['Left', '50']]],
        ['Decided', '38 are taken away, 12 get a monthly check.', [['Signed by', 'head of finance']]],
      ]],
      myths: [['It is about distrusting people', 'It protects them too. Whoever could not have done it is not a suspect.'], ['Once cleaned up, it stays clean', 'Each new role and each move can create a conflict. Check before you assign, not a year later.']],
      remember: 'Rules in pairs, checked before assigning, and a control where it cannot be split.',
      first: ['erp/hire-to-retire', 'start/erp-three-way'],
      inside: [
        ['In SAP', 'Rights hang on authorisation objects in roles. Access Control checks requests before a role is given. Mainstream maintenance of version 12.0 ends with 2027, and SAP names GRC for SAP HANA as its successor. In the cloud there is Identity Access Governance.'],
        ['In Infor', 'LN has roles for sessions and data. Infor GRC can check them against a set of rules, and workflows ask for approval.'],
        ['Inside a document', 'Four eyes can also be built into the process: a changed bank account is only valid when a second person has confirmed it.'],
        ['The law', 'For companies on US stock markets, the Sarbanes-Oxley Act asks for proof that such controls work.'],
      ],
      fails: [['After the clean-up nobody can work', 'Roles were cut without asking what people really do', 'Look at what was used in the last year, and take away the unused first.']],
      traps: [['Accept each conflict with a short note', 'After a year there are 300 notes and no control. Each needs an owner, a check and an end.']],
      senior: [['A five-person company says SoD is impossible for them. What do you suggest?', 'Split three things only: supplier bank data, payments, and the bank statement. And the owner looks at the payment list each week. That covers most of the damage.']],
      security: ['Changing a supplier’s bank account is the favourite trick of fraudsters. Call back on a known number before you release it.'],
      links: [['SAP Access Control', 'https://www.sap.com/products/financial-management/access-control.html'], ['NIST: separation of duty', 'https://csrc.nist.gov/glossary/term/separation_of_duty'], ['Infor: governance, risk and compliance', 'https://docs.infor.com/grc/latest/en-us/grc/grcolh/oin1626678087072.html']],
    },
  },
  {
    ...steps('erp-people'),
    topics: ['sap', 'infor'],
    id: 'erp/user-training',
    title: 'Teach people a new ERP',
    summary: 'The best system fails if nobody can use it on Monday. Plan training by role, practise with real cases, and stay close afterwards.',
    idea: [
      'People do not learn a system, they learn their own work in it. So you train by role: the buyer learns buying, with their suppliers and their data. A tour of all menus helps nobody.',
      'Key users come first. They are from the departments, help to design and test, and later teach their colleagues. They are believed more than any consultant.',
      'Training three months before the start is forgotten. Two to four weeks before is good, with a system for practice. After the start, people need help at their desk, while they work.',
    ],
    start: 'In ten weeks 300 people change to the new system',
    steps: [
      ['Find out', 'Who does what today, and what changes for them.', 'List 14 roles and how many people have each', 'Write down what changes for the warehouse'],
      ['Prepare key users', 'Colleagues who will teach the others.', 'Give 20 colleagues a day a week for it', 'Let them test the returns process themselves'],
      ['Build exercises', 'Real cases in a system for practice.', 'Load 50 real suppliers into the practice system', 'Write the exercise “the delivery is 3 pieces short”'],
      ['Train', 'By role, briefly, and by doing.', 'Practise two hours with eight buyers', 'Let everybody do their three most common tasks alone'],
      ['Support', 'Help at the desk after the start.', 'Put people in yellow vests into the warehouse for two weeks', 'Collect the questions each evening, and answer the ten most common'],
    ],
    qs: [
      ['How do you know that the training worked?', 'People do their tasks alone in the practice system', 'They signed the list', 'They liked the food', 'Let them show it. Whoever cannot do it yet gets a second date before the start.'],
      ['A department says: “We have no time for training”. What do you answer?', 'With numbers: two hours now, or two weeks of chaos later', 'Nothing', 'Then without it', 'And take it to the project sponsor. Whoever is not trained gets no access on the first day.'],
      ['The cloud version changes every few months. What does that mean for training?', 'It never ends, and needs a small team that stays', 'It is repeated from the start', 'Nothing', 'Short notes about what is new for your role are enough, if somebody writes them.'],
    ],
    terms: [['Key user', 'A colleague from the department who knows the system well.'], ['Practice system', 'A copy in which nothing can go wrong.'], ['Role-based training', 'Everybody learns what they need for their work.'], ['Hypercare', 'The weeks after the start, with extra help.'], ['Digital adoption', 'Help that appears inside the application.']],
    deep: {
      plain: 'After an ERP project people often say “the system is bad”. If you look closer, somebody clicks through seven screens, because nobody showed them the short way. Training is a small part of the cost and a big part of the success. And it is the first thing to be cut when money is short.',
      like: ['Learning to drive', [['Theory alone is not enough', 'Slides'], ['An empty car park', 'The practice system'], ['The first weeks with somebody beside you', 'Hypercare']], 'With driving you begin when you are ready. Here 300 people begin on the same Monday.'],
      example: ['The warehouse, 40 people', [
        ['Week -8', 'Four key users test and complain.', [['Changes', '11']]],
        ['Week -3', 'Five groups, two hours each, with scanners.', [['Trained', '40']]],
        ['Week -1', 'Everybody does three tasks alone.', [['Passed', '37 of 40']]],
        ['Week 1', 'Two helpers in each shift.', [['Questions a day', '64 → 9']]],
      ]],
      myths: [['The new interface explains itself', 'The buttons perhaps. Why an order is blocked, and what to do now, it does not.'], ['Videos replace training', 'They are good for looking things up. For the first time, people need to try it and ask.']],
      remember: 'By role, with real cases, shortly before, and stay close afterwards.',
      first: ['start/erp-basics'],
      inside: [
        ['With SAP', 'Many companies record exercises in SAP Enable Now. SAP bought WalkMe, which shows help inside the application, and leads customers from Enable Now to it.'],
        ['With Infor', 'Infor U offers courses by product and role. Help pages for LN can be opened from each session.'],
        ['Materials', 'A page with five steps and a picture is read. A manual with 200 pages is not.'],
        ['Measuring', 'Look at blocked documents, corrections and calls by role. There you see who needs another hour.'],
      ],
      fails: [['After a month, everyone is back in spreadsheets', 'One step was too slow or was never explained', 'Sit beside them for a morning. Usually it is one report that is missing.']],
      traps: [['Train the managers, they will pass it on', 'They do not do the work in the system. Train the people who do.']],
      senior: [['The budget for training is halved. What do you keep?', 'The key users, the practice system and the helpers in the first two weeks. What goes is thick manuals and general courses.']],
      links: [['SAP Learning', 'https://learning.sap.com/'], ['SAP: test management in Cloud ALM', 'https://support.sap.com/en/alm/sap-cloud-alm/implementation/sap-cloud-alm-implementation-expert-portal/testmanagement.html'], ['WalkMe', 'https://www.walkme.com/'], ['Infor U', 'https://www.infor.com/customer-success/education']],
    },
  },
  {
    ...code('erp-platform'),
    topics: ['sap'],
    id: 'erp/rap',
    title: 'Write an app in ABAP with RAP',
    summary: 'The modern way to build in ABAP: a data model, a behaviour, a service. And what SAP does for you in between.',
    idea: [
      'RAP, the ABAP RESTful Application Programming Model, has layers. CDS views describe the data. The behaviour definition says what may be done with it: create, change, delete, and actions such as “approve”. A service offers it by OData.',
      'With “managed”, SAP does the standard work: reading, locking, saving. You write only what is special. A validation checks and can refuse. A determination fills in values. An action does something that has a name.',
      'Drafts are included. If somebody closes the browser in the middle, their half-finished input is still there tomorrow, and nobody else sees it as a real document.',
    ],
    run: { ask: 'Run it, and see the order in which RAP works. The framework is played by a small class', code: py`
class Managed:
    def save(self, row):
        self.determine(row)
        errors = self.validate(row)
        print("refused:" if errors else "saved:", errors or row)

class TravelRequest(Managed):
    def determine(self, row):
        row["total"] = row["days"] * row["per_day"]
    def validate(self, row):
        return ["too expensive"] if row["total"] > 2000 else []

TravelRequest().save({"days": 3, "per_day": 200})
TravelRequest().save({"days": 9, "per_day": 300})
`, why: 'You wrote two small methods. When they are called, and what happens around them, was decided by the framework.' },
    write: [{ ask: 'Write approve(row): if the status is "open" set it to "approved", otherwise raise a ValueError with the text "not open"', starter: [], answer: ['def approve(row):', '    if row["status"] != "open":', '        raise ValueError("not open")', '    row["status"] = "approved"', ''], tail: ['r = {"status": "open"}', 'approve(r)', 'print(r["status"])', 'try:', '    approve(r)', 'except ValueError as e:', '    print("error:", e)'], expect: ['approved', 'error: not open'], hint: 'First check and raise the error. After it, change the status.', why: 'An action has a name that business people use. That is better than letting anyone change the field “status”.' }],
    turn: { ask: 'The check should also look at the amount. Change limit to 500', code: py`
limit = 2000
total = 600
allowed = total <= limit
print("saved:", allowed)
`, sets: 'limit', to: '500', watch: 'allowed', why: 'The rule sits in the behaviour. So it holds for the app, for the interface and for Excel uploads.' },
    real: { note: 'The four parts in ABAP, shortened.', lines: py`
// 1  Data: a CDS view entity
define root view entity ZR_Travel as select from ztravel
{ key travel_id as TravelId, days as Days, per_day as PerDay, total as Total, status as Status }

// 2  Behaviour definition
managed implementation in class zbp_r_travel unique;
strict ( 2 );
with draft;
define behavior for ZR_Travel alias Travel
persistent table ztravel
draft table ztravel_d
lock master total etag LastChangedAt
authorization master ( instance )
{
  create; update; delete;
  determination setTotal on modify { field Days, PerDay; }
  validation checkTotal on save { field Total; create; }
  action approve result [1] $self;
}

" 3  The validation in the behaviour class
METHOD checkTotal.
  READ ENTITIES OF zr_travel IN LOCAL MODE
    ENTITY Travel FIELDS ( Total ) WITH CORRESPONDING #( keys )
    RESULT DATA(travels).
  LOOP AT travels INTO DATA(travel) WHERE Total > 2000.
    APPEND VALUE #( %tky = travel-%tky ) TO failed-travel.
  ENDLOOP.
ENDMETHOD.

// 4  Service definition, then a service binding of type OData V4 - UI
define service ZUI_Travel { expose ZR_Travel as Travel; }
` },
    qs: [
      ['Where do you put the rule “total at most 2 000”?', 'In a validation of the behaviour', 'In the screen', 'In a mail to all', 'Then it holds for every way in. A check in the screen can be bypassed.'],
      ['You need a customer’s address. How do you read it in ABAP Cloud?', 'Through a released CDS view or interface', 'Straight from table KNA1', 'With a copy of the table', 'ABAP Cloud allows only released objects. That is what makes upgrades quiet.'],
      ['What do you get without programming a screen?', 'A Fiori elements app made from annotations', 'Nothing', 'A PDF', 'List, detail page, search and draft come from the service and the annotations of the CDS view.'],
    ],
    terms: [['CDS view entity', 'A data model in ABAP, defined on the database.'], ['Behaviour definition', 'What may be done with the data.'], ['Validation', 'Checks, and can refuse to save.'], ['Determination', 'Fills in values by itself.'], ['EML', 'Entity Manipulation Language: ABAP commands for reading and changing such objects.']],
    deep: {
      plain: 'In old ABAP programs everything stands in one file: reading, checking, screen, saving. Each program locks and saves in its own way. RAP separates these things, and takes over what is the same everywhere. What is left is the part only you know: the rules of your company.',
      like: ['A form at an office', [['The fields on the paper', 'The CDS view'], ['What the clerk may do with it', 'The behaviour'], ['The counter where you hand it in', 'The service']], 'On paper you can write anything. Here a wrong form does not get past the counter.'],
      example: ['A travel request', [
        ['Typed in', '3 days at 200. The browser is closed by mistake.', [['Status', 'draft']]],
        ['Next day', 'The draft is still there. A total appears.', [['Total', '600']]],
        ['Saved', 'The validation has nothing against it.', [['Status', 'open']]],
        ['Approved', 'The manager uses the action.', [['Status', 'approved']]],
      ]],
      myths: [['ABAP is dying out', 'With ABAP Cloud and RAP it is SAP’s way for extensions inside S/4HANA and on BTP. The old style is what goes.'], ['RAP is only for new tables', 'With “unmanaged” you can put it around existing logic. And you can extend SAP’s own released objects.']],
      remember: 'Data, behaviour, service. Write only the rules that are yours.',
      first: ['start/erp-platform'],
      inside: [
        ['Two phases', 'In the interaction phase changes stay in a buffer. In the save sequence, everything is checked and written together or not at all.'],
        ['Changes by others', 'A lock keeps two people apart, and the etag notices when the record has changed since it was read.'],
        ['Tests', 'ABAP Unit can test behaviour with doubles for the database, without touching real data.'],
        ['Clean core levels', 'SAP rates extensions from A, only released objects, to D, such as changes to SAP’s own code. RAP on released objects is A.'],
      ],
      fails: [['The app shows nothing', 'The service binding is not published, or the user lacks the right', 'Try the preview in the development tool first, and then look at the access control of the CDS view.']],
      traps: [['Write with UPDATE into the table inside a determination', 'It goes past the buffer and the checks. Change data with EML.']],
      senior: [['RAP or CAP for a new extension?', 'Close to the data of S/4HANA, and a team that knows ABAP: RAP. On its own with several sources, and a team that knows JavaScript or Java: CAP.']],
      links: [['SAP: ABAP RESTful Application Programming Model', 'https://help.sap.com/docs/abap-cloud/abap-rap/abap-restful-application-programming-model'], ['SAP: course on transactional apps with RAP', 'https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model'], ['SAP: drafts for a managed object', 'https://help.sap.com/docs/abap-cloud/abap-rap/adding-draft-capabilities-to-managed-business-object']],
    },
  },
  {
    ...code('erp-platform'),
    topics: ['sap'],
    id: 'erp/cap',
    title: 'Build beside the ERP with CAP',
    summary: 'Describe data and service in a few lines, and get a running OData service. Then add your own rules in JavaScript or Java.',
    idea: [
      'CAP, the SAP Cloud Application Programming Model, starts from a model. You write entities and services in CDS files. Out of them CAP makes database tables, an OData interface with search and paging, and test data from CSV files.',
      'For your rules you add handlers. “before” checks an input, “on” does the work itself, “after” changes the answer. What you do not write is done by CAP.',
      'It runs on your laptop with SQLite, and on BTP with SAP HANA Cloud or PostgreSQL. Data in S/4HANA are read through its APIs, so the ERP itself stays unchanged.',
    ],
    run: { ask: 'Run it, and see a model become a service. This is the idea of CAP in a few lines', code: py`
model = {"Requests": ["ID", "item", "amount"]}
data = {"Requests": [{"ID": 1, "item": "desk", "amount": 300}, {"ID": 2, "item": "lamp", "amount": 40}]}

def get(path):
    name, _, key = path.strip("/").partition("/")
    rows = data[name]
    return rows if not key else next(r for r in rows if r["ID"] == int(key))

print(list(model))
print(get("/Requests/2"))
print(len(get("/Requests")))
`, why: 'Nobody wrote a function for “read request 2”. It follows from the model.' },
    write: [{ ask: 'Write before_create(row): raise a ValueError("amount must be positive") if the amount is 0 or less', starter: [], answer: ['def before_create(row):', '    if row["amount"] <= 0:', '        raise ValueError("amount must be positive")', ''], tail: ['before_create({"amount": 5})', 'print("ok")', 'try:', '    before_create({"amount": 0})', 'except ValueError as e:', '    print("400", e)'], expect: ['ok', '400 amount must be positive'], hint: 'Compare row["amount"] with 0, and raise the error.', why: 'In CAP it is this.before("CREATE", …) with req.error(…). For simple cases, @assert.range in the model is enough.' }],
    turn: { ask: 'The S/4HANA system is down for maintenance. What do users see here?', code: py`
def read_supplier():
    raise TimeoutError("S/4HANA does not answer")
cache = {"supplier": "Nova (as of 08:00)"}
try:
    print(read_supplier())
except TimeoutError:
    print(cache["supplier"])
`, right: 'Nova (as of 08:00)', wrong: ['S/4HANA does not answer', 'Nothing'], why: 'An app beside the ERP has to decide what it does without it. A copy with its time is honest and useful.' },
    real: { note: 'A complete small service. Begin with npm i -g @sap/cds-dk, cds init requests, cds watch. It answers at localhost:4004.', lines: py`
// db/schema.cds
namespace shop;
entity Requests {
  key ID   : UUID;
  item     : String(80) @mandatory;
  amount   : Decimal(11,2);
  status   : String enum { open; approved } default 'open';
}

// srv/request-service.cds
using { shop } from '../db/schema';
service RequestService @(requires: 'authenticated-user') {
  entity Requests as projection on shop.Requests;
  action approve(request : UUID) returns String;
}

// srv/request-service.js
const cds = require('@sap/cds')
module.exports = class RequestService extends cds.ApplicationService {
  init() {
    const { Requests } = this.entities
    this.before('CREATE', Requests, (req) => {
      if (req.data.amount <= 0) req.error(400, 'amount must be positive')
    })
    this.on('approve', async (req) => {
      await UPDATE(Requests, req.data.request).with({ status: 'approved' })
      return 'approved'
    })
    return super.init()
  }
}
` },
    qs: [
      ['A field is missing in a standard screen of S/4HANA. CAP?', 'No, key user extensibility inside S/4HANA', 'Yes', 'A new ERP', 'Small things close to the standard are done with a tool in S/4HANA. CAP is for apps of their own.'],
      ['How does your app get suppliers from S/4HANA?', 'Through its released API, with a destination on BTP', 'With a copy of the database', 'From a spreadsheet', 'The destination holds address and sign-in, so none of that stands in the code.'],
      ['Who may read which requests?', '@requires and @restrict in the model say it', 'Everyone', 'It is checked in the browser', 'So the rule stands beside the data and holds for each way in.'],
    ],
    terms: [['CAP', 'SAP’s model for services in Node.js and Java.'], ['CDS', 'The language for entities and services.'], ['Handler', 'Your code before, on or after an event.'], ['BTP', 'SAP Business Technology Platform, where such apps run.'], ['Destination', 'A stored address with sign-in for another system.']],
    deep: {
      plain: 'Many departments need a small app: a request, an approval, a list. If it is built inside the ERP, each upgrade becomes a risk. Built beside it, you need a database, an interface, sign-in and tests. CAP brings these along, so you begin with the question what your data look like.',
      like: ['A house from prefabricated parts', [['The plan', 'The CDS model'], ['Walls and pipes come ready', 'Tables and OData'], ['You choose the kitchen', 'Your handlers']], 'A house cannot be torn down and put up again every day. With cds watch, that is what happens at each save.'],
      example: ['An approval app in two days', [
        ['First hour', 'The model with one entity. The service answers.', [['Lines', '15']]],
        ['Day one', 'Rules and an action are added.', [['Lines', '60']]],
        ['Day two', 'Fiori screens from annotations, and sign-in.', [['Roles', '2']]],
        ['Released', 'On BTP, with SAP HANA Cloud.', [['Changes in S/4HANA', '0']]],
      ]],
      myths: [['CAP binds you to SAP HANA', 'It also works with PostgreSQL and SQLite. What binds you more is BTP with its services.'], ['Side by side is always better', 'Each app needs operation, monitoring and a budget. For one field, that is too much.']],
      remember: 'Model first, let CAP do the rest, and add only your rules.',
      first: ['start/erp-platform', 'erp/rap'],
      inside: [
        ['Events', 'Everything in CAP is an event: reading, writing, actions, messages. Handlers hang on these.'],
        ['Reuse', 'Aspects such as managed add who created and changed something, and cuid adds a key.'],
        ['Remote services', 'You import the description of an S/4HANA API, and can test against a mock on your laptop.'],
        ['Several customers', 'CAP can keep tenants apart, if a partner wants to sell the app to many companies.'],
      ],
      fails: [['It works on the laptop and not on BTP', 'The database or sign-in is configured only for one profile', 'Look at cds env for the profile production, and test with a real service early.']],
      traps: [['Copy all of the ERP data into your app', 'Then you have two truths. Read it when you need it, or keep a small copy with its time.']],
      senior: [['What do you ask before you agree to build an extension?', 'Is there a standard for it, who will look after it in three years, and what happens on the day it fails. Half of the wishes end with the first question.']],
      links: [['CAP: getting started', 'https://cap.cloud.sap/docs/get-started/'], ['CAP: core services in Node.js', 'https://cap.cloud.sap/docs/node.js/core-services']],
    },
  },
  {
    ...code('erp-platform'),
    topics: ['infor'],
    id: 'erp/ln-migration',
    title: 'Bring your data into Infor LN',
    summary: 'Clean, translate, load, compare. Practise the way of old data into a new LN before the weekend it counts.',
    idea: [
      'Not everything moves. Master data that are still used, open orders, stock and balances do. Old invoices usually stay in the old system or in an archive.',
      'LN has the Exchange module for loading. A scheme describes the file, its fields, and where each goes. Order matters: first units and item groups, then items, then their bills of material, then stock.',
      'You compare after each load: number of records, sums, samples. And you practise everything several times with the clock running, because the weekend is short.',
    ],
    run: { ask: 'Run it, and see which old records cannot go in', code: py`
units = {"PCS": "pcs", "KG": "kg"}
old = [("A-1", "PCS", 30), ("A-2", "STK", 12), ("A-3", "KG", 4.5), ("A-1", "PCS", 30)]
seen, good, bad = set(), [], []
for item, unit, stock in old:
    if item in seen:
        bad.append((item, "double"))
    elif unit not in units:
        bad.append((item, f"unknown unit {unit}"))
    else:
        seen.add(item)
        good.append((item, units[unit], stock))
print("load:", good)
print("clean:", bad)
`, why: 'Two of four need a decision. Better now than on the Sunday evening of the start.' },
    write: [{ ask: 'Compare old and new: print "ok" if number and sum agree, otherwise "STOP"', starter: ['old = [120.5, 80.0, 40.0]', 'new = [120.5, 80.0, 39.0]', ''], answer: ['same = len(old) == len(new) and sum(old) == sum(new)', 'print("ok" if same else "STOP")'], expect: ['STOP'], hint: 'Compare len(old) with len(new), and sum(old) with sum(new).', why: 'The number of rows agreed. Only the sum showed that something is wrong.' }],
    turn: { ask: 'You load the bills of material before the items. What happens?', code: py`
items = set()
bom = [("pump", "motor")]
for product, part in bom:
    if part not in items:
        print("refused:", part)
items.add("motor")
`, right: 'refused: motor', wrong: ['Nothing is printed', 'KeyError'], why: 'LN checks references. So write down the order of the loads once, and keep to it.' },
    qs: [
      ['How do you handle 40 000 items that nobody has used for five years?', 'Leave them in the archive', 'Load them, just in case', 'Delete them everywhere', 'Each old item makes searching and planning harder. If one is needed, it is loaded later.'],
      ['Who decides which of two customer records is right?', 'The department that works with it', 'The IT', 'The newer date', 'IT can find doubles. What is right, sales has to say.'],
      ['The third rehearsal takes 61 hours, and the weekend has 48. What do you do?', 'Load what is ready earlier, and shorten the slow steps', 'Hope', 'Leave out the comparison', 'Items and customers can be loaded a week before. Only stock and open orders have to wait.'],
    ],
    terms: [['Exchange scheme', 'Describes in LN how files are read or written.'], ['Batch', 'A group of tables that is loaded together.'], ['Cutover', 'The time in which the old system stops and the new one starts.'], ['Rehearsal', 'A complete trial of the move, with the clock.'], ['Reconciliation', 'Comparing old and new by number and sum.']],
    deep: {
      plain: 'If you move house, you do not take everything along. You sort, throw away, pack in the right order, and count the boxes. With an ERP it is the same, only that you have one weekend, and on Monday the trucks are at the door. So it is practised until it is boring.',
      like: ['Moving house', [['Clearing out the cellar', 'Cleaning the data'], ['A label on each box: kitchen', 'The mapping of fields'], ['Counting boxes at both ends', 'The reconciliation']], 'With a house you can fetch a forgotten box on Tuesday. An order that was forgotten is a customer without goods.'],
      example: ['The third rehearsal', [
        ['Friday 18:00', 'The old system is closed for entries.', [['Clock', '0 h']]],
        ['Saturday', 'Stock and open orders are loaded.', [['Rows', '212 000']]],
        ['Sunday 10:00', 'The inventory value differs.', [['Difference', '$4 180']]],
        ['Sunday 14:00', 'One warehouse was missing. Repaired, compared, released.', [['Clock', '44 h']]],
      ]],
      myths: [['Data can be cleaned in the new system', 'Then you learn a new system and repair data at the same time. Clean before.'], ['Loading is the work', 'Deciding is. Which records, which rules, who signs.']],
      remember: 'Clean, translate, load in order, compare, and practise with the clock.',
      first: ['erp/ln-finance'],
      inside: [
        ['Files or messages', 'Big first loads go through Exchange. Ongoing ones from other systems go through ION with business object documents (BODs).'],
        ['Checks', 'Regular imports can check like a session does. Fast ways that skip checks need your own checks afterwards.'],
        ['Finance', 'Opening balances are posted as a journal, open invoices one by one, so that payments can be matched later.'],
        ['Keys', 'Keep a table with old and new numbers. Interfaces, labels and people will ask for it for a year.'],
      ],
      fails: [['After the start planning proposes nonsense', 'Lead times or order quantities were loaded empty', 'Compare not only money but also the fields that planning uses, with a sample of 50 items.']],
      traps: [['A test with 100 clean records is enough', 'The problems are in the other 99 900. Always test with everything.']],
      senior: [['When do you call the move off?', 'Write it down before: by Sunday 16:00, these five sums agree, or we go back. At night, tired people decide badly without such a line.']],
      security: ['Old data have personal data that you were not allowed to keep any more. The move is a good moment to leave them out.'],
      links: [['Infor LN: introduction to Exchange', `${LN}/lnesolh/esolh_cl/daom000001.html`], ['Infor LN: import exchange schemes', `${LN}/lnesolh/lnttexchug/yxx1504268001006.html`]],
    },
  },
  {
    ...steps('erp-platform'),
    topics: ['infor'],
    id: 'erp/ln-testing',
    title: 'Test Infor LN before every change',
    summary: 'A cloud ERP changes often. Know what to test, with which data, and who says yes.',
    idea: [
      'Infor tests its product before each update. It does not know your order types, extensions and interfaces. These are your part of the test.',
      'You do not test screens but whole ways: quotation to money, purchase to payment, plan to finished product. Each test has data, steps, and the postings that must come out at the end.',
      'Repeat by machine what is always the same, and let people look at what is new. Infor has a platform for this, Infor Testing as a Service. Other vendors offer their own.',
    ],
    start: 'An update is announced for the test environment',
    steps: [
      ['Read', 'What is new, and what could it touch?', 'Mark three notes that concern your purchasing', 'See that a session you extended has changed'],
      ['Choose', 'Tests by risk, not all of them.', 'Take the 25 most important ways', 'Leave out what nobody uses and nothing touches'],
      ['Run', 'Machines repeat, people try the new.', 'Let the robot enter 25 orders at night', 'Try the changed session by hand with a key user'],
      ['Compare', 'Documents, amounts and messages against what was expected.', 'Find that the tax on one invoice differs by 2 cents', 'Check that the message to the bank has arrived'],
      ['Decide', 'Repair, accept or report.', 'Report an error to Infor with all steps', 'Let the head of each department sign'],
    ],
    qs: [
      ['Why is it not enough that Infor has tested?', 'Your settings, extensions and interfaces are only in your system', 'Infor does not test', 'It is forbidden to rely on it', 'Both are needed, and yours can be much smaller.'],
      ['A test needs a customer with an overdue invoice. How do you get one each time?', 'The test creates it itself at the beginning', 'You search one by hand', 'You take a real one', 'Tests that bring their own data can be repeated a hundred times.'],
      ['What do you test first after an update?', 'Whether goods can be shipped and invoices written', 'The colours', 'The reports of last year', 'If that does not work, the company stands still. Everything else can wait an hour.'],
    ],
    terms: [['Regression test', 'Checks that what worked still works.'], ['End-to-end test', 'Follows a whole process through all departments.'], ['Acceptance', 'The department says that it can work with it.'], ['Test environment', 'A copy of the system, without effect on real business.'], ['Test case', 'Data, steps, and the expected result.']],
    deep: {
      plain: 'In the past an ERP was changed every five years, with a big project. In the cloud something changes several times a year. If you test everything by hand each time, you do nothing else. If you test nothing, a customer will find the mistake. The way out is to know your twenty-five most important ways and let a machine walk them.',
      like: ['The check of a car', [['Brakes and lights always', 'The most important ways'], ['The new tyres more closely', 'What has changed'], ['The stamp', 'The acceptance']], 'A car is checked every two years. Your system changes more often than that.'],
      example: ['One update in four days', [
        ['Monday', 'Notes read, three concern us.', [['Tests chosen', '28']]],
        ['Tuesday', 'The robot ran at night.', [['Green', '26'], ['Red', '2']]],
        ['Wednesday', 'One was a changed text, one a real error.', [['Reported', '1']]],
        ['Thursday', 'The fix is there, and all sign.', [['Green', '28']]],
      ]],
      myths: [['Automatic tests save work at once', 'Building them costs weeks. They pay off from the third or fourth update on.'], ['The more tests, the better', 'Three hundred that nobody looks after turn red at each change, and then no one looks.']],
      remember: 'Whole ways, by risk, with their own data, and somebody who signs.',
      first: ['erp/ln-production'],
      inside: [
        ['Layers', 'Extensions have small tests of their own. Interfaces are tested with sample messages. Only a few tests go through the screen.'],
        ['Roles', 'Test with the rights of a normal user. As an administrator, everything works.'],
        ['The end counts', 'Look at the ledger. An order can look right on all screens and be posted wrongly.'],
        ['Proof', 'Keep who tested what, when, with which result. In regulated industries that is a must.'],
      ],
      fails: [['The robot fails each time at another place', 'It clicks before the screen is ready, or its data are used up', 'Wait for a sign on the screen, and create new data for each run.']],
      traps: [['Test on the last day', 'Then there is no time to repair. The first real test belongs to the first day of the test window.']],
      senior: [['How do you begin when there are no tests at all?', 'Ask three departments what must never fail. Write ten cases with them, run them by hand twice, and only then automate them.']],
      links: [['Infor: SaaS delivery guide, with testing of updates', 'https://support.infor.com/espublic/en/AnswerLinkDotNet/SoHo/SupportDocuments/SaaS%20Delivery%20Guide.pdf'], ['Infor LN documentation', 'https://docs.infor.com/en-us/ln']],
    },
  },
]
