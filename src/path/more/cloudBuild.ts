import type { Topic } from '../modules'
import { py } from './kit'
import type { Def } from './kit'

const ANY: Topic[] = ['gcp', 'aws', 'azure']
const GC = 'https://docs.cloud.google.com'
const AW = 'https://docs.aws.amazon.com'
const MS = 'https://learn.microsoft.com/en-us/azure'
const code = (module: string) => ({ kind: 'code', module, topics: ANY }) as const
const steps = (module: string) => ({ kind: 'steps', module, topics: ANY }) as const

/** Code that calls the cloud, and the way of that code into the cloud. */
export const CLOUD_BUILD: Def[] = [
  {
    ...code('cloud-python'),
    id: 'cloud/files-from-code',
    title: 'Save and read files in a bucket',
    summary: 'Write your first program that uses the cloud: put a file into object storage, read it, and list what is there.',
    idea: [
      'Object storage keeps files under a name, called a key. There are no real folders: "receipts/2041.txt" is one name, and a program lists everything that starts with "receipts/". You write a whole object and read a whole object.',
      'The library finds out by itself who you are. On your computer it uses your own sign-in, in the cloud the identity of the service. The code is the same in both places, and no key stands in it.',
      'A new object under the same key replaces the old one. With versioning switched on, the bucket keeps the older ones too.',
    ],
    run: { ask: 'Run it, and watch the bucket fill. This small class stands in for a real bucket', code: py`
class Bucket:
    def __init__(self):
        self.objects = {}
    def put(self, key, text):
        self.objects[key] = text
    def get(self, key):
        return self.objects[key]
    def list(self, prefix=""):
        return sorted(k for k in self.objects if k.startswith(prefix))

shop = Bucket()
shop.put("receipts/2041.txt", "Kettle 32.50")
shop.put("receipts/2042.txt", "Pen 1.20")
shop.put("logo.svg", "<svg/>")
print(shop.list("receipts/"))
print(shop.get("receipts/2041.txt"))
`, why: 'Put, get and list with a prefix: nearly every program that uses object storage is made of these three.' },
    write: [{ ask: 'Copy every receipt to the prefix "archive/", then print what is under it', starter: py`
bucket = {"receipts/1.txt": "Pen", "receipts/2.txt": "Cup", "logo.svg": "x"}
`.concat(''), answer: ['for key in list(bucket):', '    if key.startswith("receipts/"):', '        bucket[key.replace("receipts/", "archive/")] = bucket[key]', 'print(sorted(k for k in bucket if k.startswith("archive/")))'], expect: ["['archive/1.txt', 'archive/2.txt']"], hint: 'Loop over list(bucket), because the dictionary grows while you copy. The new key is the old one with "receipts/" replaced.', why: 'Moving a “folder” in object storage means copying each object to a new key.' }],
    turn: { ask: 'Two programs save under the same key. What is in the bucket?', code: py`
bucket = {}
bucket["report.txt"] = "from Asha"
bucket["report.txt"] = "from Ben"
print(len(bucket), bucket["report.txt"])
`, right: '1 from Ben', wrong: ['2 from Asha', '1 from Asha'], why: 'The last one wins, without a warning. Put a date or an id into the key, or ask the service to refuse if the key exists.' },
    real: { note: 'The real libraries. Each finds its credentials by itself.', lines: py`
# Google Cloud: uv add google-cloud-storage
from google.cloud import storage
bucket = storage.Client().bucket("shop-files")
bucket.blob("receipts/2041.txt").upload_from_string("Kettle 32.50")
print(bucket.blob("receipts/2041.txt").download_as_text())

# AWS: uv add boto3
import boto3
s3 = boto3.client("s3")
s3.put_object(Bucket="shop-files", Key="receipts/2041.txt", Body=b"Kettle 32.50")
print(s3.get_object(Bucket="shop-files", Key="receipts/2041.txt")["Body"].read().decode())

# Azure: uv add azure-storage-blob azure-identity
from azure.identity import DefaultAzureCredential
from azure.storage.blob import BlobServiceClient
service = BlobServiceClient("https://shopfiles.blob.core.windows.net", credential=DefaultAzureCredential())
blob = service.get_blob_client("files", "receipts/2041.txt")
blob.upload_blob(b"Kettle 32.50", overwrite=True)
print(blob.download_blob().readall().decode())
` },
    qs: [
      ['It works on your computer and is refused in the cloud. What do you check first?', 'The role of the identity the service runs as', 'The Python version', 'The size of the file', 'Your own account may do more than the service. Give the service the one role it needs.'],
      ['A web page lets customers upload photos of 50 MB. How do they reach the bucket?', 'Straight, with a signed link from your code', 'Through your service, one by one', 'By mail', 'The link allows one upload for a few minutes. Your service does not have to carry the bytes.'],
      ['Where does the client object belong?', 'It is made once and used for every request', 'In every function call', 'In a global text file', 'It keeps connections open and credentials fresh. Making a new one each time is slow.'],
    ],
    terms: [['Bucket', 'A container for objects. Azure calls it a container.'], ['Object', 'A file with its key and its metadata.'], ['Key', 'The full name of an object, slashes included.'], ['Prefix', 'The beginning of a key, used to list a group.'], ['Signed link', 'An address that allows one action for a short time.']],
    deep: {
      plain: 'A program in the cloud cannot count on its own disk, because it may be replaced at any minute. So files go to a storage service that all copies of the program can reach. You talk to it with a small library: save this under that name, give it back, show me what is there.',
      like: ['A cloakroom', [['The coat', 'The object'], ['The number on the ticket', 'The key'], ['The attendant who checks the ticket', 'Access control']], 'A cloakroom gives your coat away once. An object can be read a million times.'],
      example: ['A receipt is saved', [
        ['Your code', 'It asks for a client. The library finds the identity of the service.', [['Signed in as', 'shop-service']]],
        ['Upload', 'The text goes to the bucket over HTTPS.', [['Key', 'receipts/2041.txt']]],
        ['Stored', 'The service keeps copies in several places before it says “done”.'],
        ['Read', 'Another copy of your program can read it at once.', [['Content', 'Kettle 32.50']]],
      ]],
      myths: [['Buckets have folders', 'The console draws them from the slashes. The service knows only keys.'], ['You need an access key in the code', 'You need an identity. On your computer you sign in, in the cloud the service has one.']],
      remember: 'Put, get, list. One client, no keys, and names you have thought about.',
      inside: [
        ['The credential chain', 'The library looks in a fixed order: environment, sign-in of the command line, identity of the machine. The first that works is used.'],
        ['The request', 'Each call is an HTTPS request with a signature or a token. The library adds it and renews it.'],
        ['Large files', 'They are sent in parts, several at once. If one part fails, only that part is sent again.'],
        ['Consistency', 'All three big clouds show a new object to every reader as soon as the upload has succeeded.'],
      ],
      fails: [['403 in the cloud, fine on your computer', 'The identity of the service has no role on the bucket', 'Grant read or write on this one bucket to that identity.']],
      traps: [['Reading a file of 5 GB with one get', 'It all lands in memory. Read it in pieces, or download it to disk.']],
      senior: [['How do you stop two writers from overwriting each other?', 'With a condition: write only if the object does not exist, or if it still has the version you read. All three services support it.']],
      security: ['Keep buckets closed to the public, and hand out signed links for single files.'],
      cost: ['You pay for space, for requests and for data that leaves the cloud. Millions of tiny files cost more in requests than in space.'],
      links: [['Cloud Storage: client libraries', `${GC}/storage/docs/reference/libraries`], ['Boto3: Amazon S3 examples', 'https://docs.aws.amazon.com/boto3/latest/guide/s3-examples.html'], ['Azure Blob Storage with Python', `${MS}/storage/blobs/storage-quickstart-blobs-python`]],
    },
  },
  {
    ...code('cloud-python'),
    id: 'cloud/pages-retries',
    title: 'Long lists and failed calls',
    summary: 'A cloud service answers in pages, and sometimes not at all. Read every page, and try again in a sensible way.',
    idea: [
      'A list call gives only the first part, often up to 1 000 entries, and a token for the next one. If you forget the token, your program works in the test and misses data in production.',
      'Some errors pass by themselves: too many requests (429), service not available (503), a broken connection. For these you wait and try again, each time longer, with some chance in it. Others, such as 403 or 404, stay as they are.',
      'The libraries do both for you if you use what they offer: a pager or paginator, and built-in retries. Look before you write your own.',
    ],
    run: { ask: 'Run it, and watch how the token leads to the next page', code: py`
KEYS = [f"receipt-{n}" for n in range(1, 8)]

def list_page(token=0, size=3):
    page = KEYS[token:token + size]
    after = token + size
    return page, after if after < len(KEYS) else None

token = 0
found = []
while token is not None:
    page, token = list_page(token)
    found += page
    print(len(page), "next:", token)
print("all:", len(found))
`, why: 'Three pages, seven names. The last page says that there is no next one.' },
    write: [{ ask: 'Write call(f): try up to 4 times on a ConnectionError, and print the wait of 1, 2, 4 seconds before each new try', starter: [], answer: ['def call(f):', '    for n in range(4):', '        try:', '            return f()', '        except ConnectionError:', '            if n == 3:', '                raise', '            print("wait", 2 ** n)', ''], tail: py`
answers = [ConnectionError(), ConnectionError(), "ok"]
def service():
    a = answers.pop(0)
    if isinstance(a, Exception):
        raise a
    return a
print(call(service))
`, expect: ['wait 1', 'wait 2', 'ok'], hint: 'for n in range(4): try to return f(). In except ConnectionError print 2 ** n, but raise again on the last try.', why: 'Each wait is twice as long, so a service in trouble gets time to recover.' }],
    turn: { ask: 'Somebody forgot the token. What does the report say?', code: py`
keys = list(range(2500))
def list_objects(start=0):
    return keys[start:start + 1000]
print("files:", len(list_objects()))
`, right: 'files: 1000', wrong: ['files: 2500', 'files: 500'], why: 'No error, no warning, only a wrong number. A round number such as 1000 is a sign that a page is missing.' },
    real: { note: 'Let the library turn the pages. In AWS, set the retry mode as well.', lines: py`
# AWS
import boto3
from botocore.config import Config
s3 = boto3.client("s3", config=Config(retries={"mode": "standard", "max_attempts": 5}))
for page in s3.get_paginator("list_objects_v2").paginate(Bucket="shop-files"):
    for item in page.get("Contents", []):
        print(item["Key"])

# Google Cloud: the iterator fetches the next page by itself
from google.cloud import storage
for blob in storage.Client().list_blobs("shop-files", prefix="receipts/"):
    print(blob.name)
` },
    qs: [
      ['The service answers 403. Do you try again?', 'No, it will not change by waiting', 'Yes, four times', 'Yes, without a pause', 'Permission is missing. Trying again only hides the reason.'],
      ['Why some chance in the waiting time?', 'So that a thousand clients do not all come back in the same second', 'It looks better in the log', 'To save memory', 'Without it, the next wave hits the service just as hard. This is called jitter.'],
      ['A payment call timed out. You do not know if it arrived. What makes a second try safe?', 'The same request id on both', 'A shorter timeout', 'Another server', 'The service knows the id already and does not charge twice.'],
    ],
    terms: [['Pagination', 'A long answer comes in pages, each with a token for the next.'], ['Exponential backoff', 'Waiting twice as long after each failure.'], ['Jitter', 'Some chance in the waiting time.'], ['Idempotent', 'Doing it twice has the same effect as doing it once.']],
    deep: {
      plain: 'Calling a function in your program always works or fails for a clear reason. Calling a service on the network is different: the answer may be incomplete, late, or missing. Programs that run for months are the ones that expect this.',
      like: ['Phoning a busy office', [['“Please call again later”', '429 or 503'], ['Waiting longer each time', 'Backoff'], ['“We have no such department”', '404']], 'A person remembers that you called before. A server does not, unless you give the request a number.'],
      example: ['A nightly export of 2 500 files', [
        ['Page 1', '1 000 names and a token.', [['Found', '1 000']]],
        ['Page 2', 'The service is busy: 503. Your code waits a second and asks again.', [['Tries', '2']]],
        ['Page 3', '500 names and no token.', [['Found', '2 500']]],
        ['Done', 'The report has all files, although one call failed.'],
      ]],
      myths: [['Good clouds do not fail', 'Every one of them documents that calls can fail and asks you to try again.'], ['More tries are safer', 'Endless tries keep a broken service broken. Set a limit, and report it.']],
      remember: 'Follow the token to the end, and retry only what can pass.',
      first: ['cloud/files-from-code', 'python/web-apis'],
      inside: [
        ['The token', 'It is a bookmark that only the service understands. Pass it back exactly as you got it.'],
        ['What the library retries', 'Timeouts, 429 and most 5xx errors, up to a limit. It respects a Retry-After header if there is one.'],
        ['A deadline', 'Besides the number of tries, limit the whole time. A user has left after 30 seconds, however patient your code is.'],
      ],
      fails: [['After a short outage the load is five times as high', 'Every layer retries: browser, gateway, service', 'Retry in one place, and let the others pass the error on.']],
      traps: [['time.sleep(5) in a loop is enough', 'All clients then come back together, and a long outage costs you a million calls.']],
      senior: [['When do you stop calling a service altogether?', 'When most calls fail. A circuit breaker answers at once with a fallback, and lets one trial call through from time to time.']],
      cost: ['Failed calls can cost money too, and a loop without a limit has produced many surprising bills.'],
      links: [['Google Cloud: retry strategy', `${GC}/storage/docs/retry-strategy`], ['Boto3: paginators', 'https://docs.aws.amazon.com/boto3/latest/guide/paginators.html'], ['Boto3: retries', 'https://docs.aws.amazon.com/boto3/latest/guide/retries.html'], ['Azure: retry pattern', 'https://learn.microsoft.com/en-us/azure/architecture/patterns/retry']],
    },
  },
  {
    ...code('cloud-python'),
    id: 'cloud/queue-worker',
    title: 'Write a worker for a queue',
    summary: 'Take work from a queue, do it, and confirm it only when it is done, so that nothing gets lost.',
    idea: [
      'One program puts messages into a queue, another takes them out. When a worker takes a message, the queue hides it for a while. Only when the worker confirms it, the message is deleted. If the worker crashes, the message comes back.',
      'So a message can arrive twice. A worker must notice that it has done this one before. That is not a rare case: most queues promise “at least once”.',
      'A message that fails every time is put aside after some tries, into a dead-letter queue. There a person can look at it, and the others are not held up.',
    ],
    run: { ask: 'Run it, and watch a crash in the middle', code: py`
queue = ["order 1", "order 2"]
crashed = False

while queue:
    message = queue[0]
    print("took", message)
    if message == "order 2" and not crashed:
        crashed = True
        print("worker crashed, nothing confirmed")
        continue
    print("done", message)
    queue.pop(0)
print("queue is empty")
`, why: 'Order 2 was still in the queue after the crash, because it had not been confirmed. The next try finished it.' },
    write: [{ ask: 'Message 7 arrives twice. Print "ship" for each new id, and "skip" for one you know', starter: ['messages = [7, 8, 7]', 'seen = set()', ''], answer: ['for m in messages:', '    if m in seen:', '        print("skip", m)', '    else:', '        seen.add(m)', '        print("ship", m)'], expect: ['ship 7', 'ship 8', 'skip 7'], hint: 'Ask first if m is in seen. If not, add it and print "ship".', why: 'The customer gets one parcel. In a real worker, seen is a table in a database that all workers share.' }],
    turn: { ask: 'This worker confirms first and works afterwards. The work fails. What is left?', code: py`
queue = ["order 1"]
try:
    message = queue.pop(0)
    raise RuntimeError("printer is off")
except RuntimeError as e:
    print(e)
print("left in the queue:", len(queue))
`, right: 'printer is off / left in the queue: 0', wrong: ['printer is off / left in the queue: 1', 'It stops with a RuntimeError'], why: 'The order is lost. Confirm only when the work is done.' },
    real: { note: 'The same with Amazon SQS and with Google Cloud Pub/Sub.', lines: py`
# AWS
import boto3
sqs = boto3.client("sqs")
while True:
    answer = sqs.receive_message(QueueUrl=URL, MaxNumberOfMessages=10, WaitTimeSeconds=20)
    for m in answer.get("Messages", []):
        handle(m["Body"])
        sqs.delete_message(QueueUrl=URL, ReceiptHandle=m["ReceiptHandle"])

# Google Cloud
from google.cloud import pubsub_v1
def callback(message):
    handle(message.data)
    message.ack()
subscriber = pubsub_v1.SubscriberClient()
subscriber.subscribe("projects/shop/subscriptions/orders", callback=callback).result()
` },
    qs: [
      ['The work takes 5 minutes, and the queue hides a message for 30 seconds. What happens?', 'Another worker takes the same message', 'The message is deleted', 'The queue waits', 'Set the time longer than the work, or extend it while you work.'],
      ['10 000 orders come in within a minute. What do you change?', 'Start more workers for a while', 'Make the messages smaller', 'Delete old messages', 'The queue holds the rest. Scale on how old the oldest message is.'],
      ['Why keep the message small and put the photo into a bucket?', 'Queues have a size limit, and copies cost time', 'Photos cannot be sent', 'It is safer without a photo', 'The message carries only the key of the object. The worker fetches the rest.'],
    ],
    terms: [['Acknowledge', 'Tell the queue that the work is done.'], ['Visibility timeout', 'How long a taken message stays hidden from others.'], ['At least once', 'A message arrives, but perhaps more than once.'], ['Dead-letter queue', 'Where messages go that keep failing.']],
    deep: {
      plain: 'A customer clicks “buy” and should not have to wait for the e-mail, the invoice and the parcel label. So the shop writes down what has to be done, answers at once, and another program works through the list. The list is the queue, and the other program is the worker.',
      like: ['Orders on a rail in a restaurant kitchen', [['The slip on the rail', 'A message'], ['Taking it down when the plate leaves', 'Acknowledge'], ['A slip nobody can read, handed to the chef', 'The dead-letter queue']], 'In a kitchen nobody cooks a slip twice. With a queue it happens, so check.'],
      example: ['One order, one crash', [
        ['10:00:00', 'The worker takes order 2. The queue hides it.', [['Visible', '0'], ['Hidden', '1']]],
        ['10:00:03', 'The worker is replaced by a new version, in the middle of the work.'],
        ['10:00:30', 'Nobody confirmed. The message is visible again.', [['Visible', '1']]],
        ['10:00:31', 'Another worker takes it, sees that the label exists, and only sends the mail.'],
      ]],
      myths: [['“Exactly once” solves it', 'It covers the way through the queue. The mail your worker sends is outside of it.'], ['A queue keeps the order', 'Many do not, or only within a group. Ask before you rely on it.']],
      remember: 'Do the work, then confirm. And expect to see it twice.',
      first: ['cloud/pages-retries'],
      inside: [
        ['Take', 'The worker asks for messages and waits up to 20 seconds if there are none. That saves empty calls.'],
        ['Lease', 'Each taken message has a receipt and a deadline. Only with that receipt can it be deleted.'],
        ['Count', 'The queue counts how often a message was delivered. Above a limit it goes to the dead-letter queue.'],
        ['Stop', 'When the cloud shuts a worker down, it sends a signal first. Finish the current message, and take no new one.'],
      ],
      fails: [['The dead-letter queue has 3 000 messages and nobody knew', 'Nobody watches it', 'Set an alarm on the first message in it, and write down how to send them back.']],
      traps: [['Work through the queue faster by not checking for doubles', 'The first restart sends some customers two invoices.']],
      senior: [['The order is saved in the database, and the message is not sent because of a crash. How do you avoid that?', 'Write order and message in one database transaction, into an outbox table. A second program reads it and sends. Then both happen or none.']],
      links: [['Amazon SQS: visibility timeout', `${AW}/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html`], ['Pub/Sub: subscriptions', `${GC}/pubsub/docs/subscription-overview`], ['Azure Service Bus with Python', `${MS}/service-bus-messaging/service-bus-python-how-to-use-queues`]],
    },
  },
  {
    ...code('cloud-python'),
    id: 'cloud/secrets-config',
    title: 'Settings and secrets in a program',
    summary: 'The same code runs on your computer, in the test and for customers. Keep what differs outside of it.',
    idea: [
      'What differs between places, such as the address of the database, comes from environment variables. The program reads them once when it starts, checks that all are there, and stops with a clear message if not.',
      'A secret is a setting that nobody may see. It lies in a secret store, and the identity of the service may read it. The platform can hand it to your program, so the code does not even know where it came from.',
    ],
    run: { ask: 'Run it, and watch the settings being read and checked', code: py`
import os
os.environ["DB_HOST"] = "db.test"
os.environ["PAGE_SIZE"] = "50"

def load():
    missing = [k for k in ("DB_HOST", "PAGE_SIZE") if k not in os.environ]
    if missing:
        raise SystemExit("Missing settings: " + ", ".join(missing))
    return {"host": os.environ["DB_HOST"], "page_size": int(os.environ["PAGE_SIZE"])}

settings = load()
print(settings["host"], settings["page_size"] + 1)
`, why: 'Environment variables are always text, so PAGE_SIZE was turned into a number here, once, at the start.' },
    write: [{ ask: 'Write masked(secret): stars, with only the last 4 characters shown', starter: [], answer: ['def masked(secret):', '    return "*" * (len(secret) - 4) + secret[-4:]', ''], tail: ['print(masked("sk-live-4711"))'], expect: ['********4711'], hint: 'secret[-4:] are the last four characters. Put len(secret) - 4 stars in front.', why: 'A log can now say which key is in use without giving it away.' }],
    turn: { ask: 'DEBUG is set to "False". What does the program do?', code: py`
import os
os.environ["DEBUG"] = "False"
if os.environ["DEBUG"]:
    print("debug is on")
else:
    print("debug is off")
`, right: 'debug is on', wrong: ['debug is off', 'It stops with a KeyError'], why: 'Any text that is not empty counts as true, also "False". Compare it: os.environ["DEBUG"] == "true".' },
    real: { note: 'Read a secret by code, when the platform does not hand it over.', lines: py`
# Google Cloud Secret Manager
from google.cloud import secretmanager
client = secretmanager.SecretManagerServiceClient()
name = "projects/shop/secrets/pay-key/versions/latest"
key = client.access_secret_version(name=name).payload.data.decode()

# AWS Secrets Manager
import boto3
key = boto3.client("secretsmanager").get_secret_value(SecretId="pay-key")["SecretString"]

# Azure Key Vault
from azure.identity import DefaultAzureCredential
from azure.keyvault.secrets import SecretClient
key = SecretClient("https://shop-kv.vault.azure.net", DefaultAzureCredential()).get_secret("pay-key").value
` },
    qs: [
      ['Where may the database password stand?', 'In the secret store', 'In the image', 'In the repository, but only a private one', 'Images and repositories are copied to many places. The store keeps one copy, and logs who reads it.'],
      ['The password was changed. When does the program notice?', 'When it reads it again, often only after a restart', 'At once', 'Never', 'Read it again after a refused sign-in, or restart the service as part of the change.'],
      ['Why should the program stop at the start when a setting is missing?', 'Then the release fails, and not the first customer', 'It saves memory', 'It is required by Python', 'The platform sees that the new version does not start, and keeps the old one running.'],
    ],
    terms: [['Environment variable', 'A named text the system hands to a program.'], ['Secret store', 'A service that keeps secrets, checks access and writes a log.'], ['Rotation', 'Replacing a secret regularly.'], ['Workload identity', 'The identity a service runs as.']],
    deep: {
      plain: 'You build a program once and run it in three places: on your desk, in the test, and for customers. Addresses and passwords differ. If they stood in the code, you would have three programs. So the code asks, and each place answers.',
      like: ['A hotel key card', [['The same card for every guest', 'The same image everywhere'], ['What the front desk writes on it', 'Settings'], ['The safe in the back office', 'The secret store']], 'A lost card is blocked at the desk. A leaked secret has to be changed at the service it opens.'],
      example: ['One image, two places', [
        ['Build', 'The image has no address and no password in it.', [['Image', 'shop:1.4.2']]],
        ['Test', 'It starts with the address of the test database.', [['DB_HOST', 'db.test']]],
        ['Production', 'The same image, another address, and a secret from the store.', [['DB_HOST', 'db.prod'], ['PAY_KEY', '********4711']]],
        ['A mistake', 'PAY_KEY is missing. The program stops at once and says so.'],
      ]],
      myths: [['Environment variables are safe because nobody sees them', 'They show up in consoles, crash reports and child programs. Give secrets a store.'], ['Secrets need a secret to be read', 'The identity of the service opens the store. That is the end of the chain.']],
      remember: 'Build once, configure outside, and keep secrets in a store.',
      first: ['cloud/files-from-code'],
      inside: [
        ['At the start', 'The platform reads the settings of the service and puts them into the environment of the process.'],
        ['A reference', 'For a secret, the settings hold only its name and version. The platform fetches the value with the identity of the service.'],
        ['Versions', 'A new value is a new version. Two versions can be valid for a while, so nothing breaks during a change.'],
      ],
      fails: [['A key shows up in the log', 'The program printed all its settings', 'Print names and not values, and mask what looks like a key. Then change that key.']],
      traps: [['Set the secret with --set-env-vars on the command line', 'It stays in your shell history and in the settings of the service. Refer to the secret store.']],
      senior: [['How do you change a database password without downtime?', 'With two users. The store switches to the second, services pick it up, and then the first gets a new password. Better still, let the service sign in with its identity and have no password.']],
      security: ['Grant read access to single secrets, never to all of them, and look at the access log from time to time.'],
      links: [['Secret Manager: best practices', `${GC}/secret-manager/docs/best-practices`], ['AWS Secrets Manager: rotation', `${AW}/secretsmanager/latest/userguide/rotating-secrets.html`], ['Azure Key Vault with Python', 'https://learn.microsoft.com/en-us/azure/key-vault/secrets/quick-create-python']],
    },
  },
  {
    ...code('cloud-python'),
    id: 'cloud/local-emulators',
    title: 'Try cloud code on your computer',
    summary: 'Test code that uses the cloud without an account, a bill or a network: with a fake, or with an emulator.',
    idea: [
      'There are three ways to test cloud code. A fake is a small class of your own with the same methods. An emulator is a program that answers like the service. And a real test project is the service itself, small and separate.',
      'An emulator is close, not equal. Access rights, limits and speed are often missing in it. So test the logic locally, and the connection once in the real cloud before a release.',
    ],
    run: { ask: 'Run it, and watch the same function work with a fake store', code: py`
class FakeStore:
    def __init__(self):
        self.saved = {}
    def put(self, key, text):
        self.saved[key] = text

def save_receipt(store, number, text):
    store.put(f"receipts/{number}.txt", text)

fake = FakeStore()
save_receipt(fake, 2041, "Kettle")
assert fake.saved == {"receipts/2041.txt": "Kettle"}
print("test passed")
`, why: 'save_receipt was handed the store. So the test can hand it a fake, and production hands it the real one.' },
    write: [{ ask: 'Write a FailingStore whose put raises a ConnectionError, so you can test the bad day', starter: py`
def save(store, key):
    try:
        store.put(key, "x")
        return "saved"
    except ConnectionError:
        return "kept for later"
`.concat(''), answer: ['class FailingStore:', '    def put(self, key, text):', '        raise ConnectionError', ''], tail: ['print(save(FailingStore(), "a"))'], expect: ['kept for later'], hint: 'A class with one method put(self, key, text), and in it raise ConnectionError.', why: 'With the real service you would have to wait for an outage to test this.' }],
    turn: { ask: 'The fake does not check something the real service does: names of buckets must be small letters. What does the test say?', code: py`
class FakeCloud:
    def create_bucket(self, name):
        return name
print("created", FakeCloud().create_bucket("Shop_Files"))
`, right: 'created Shop_Files', wrong: ['It stops with a ValueError', 'created shop-files'], why: 'The test is green, and the real cloud will refuse it. A fake knows only the rules you gave it.' },
    real: { note: 'Official emulators, and moto for AWS in tests.', shell: true, lines: py`
# Google Cloud: Pub/Sub, Firestore, Bigtable, Spanner
$ gcloud beta emulators pubsub start --project=demo
$ export PUBSUB_EMULATOR_HOST=localhost:8085

# Azure Storage: Azurite
$ docker run -p 10000:10000 -p 10001:10001 -p 10002:10002 mcr.microsoft.com/azure-storage/azurite

# AWS DynamoDB from AWS itself, and moto inside Python tests
$ docker run -p 8000:8000 amazon/dynamodb-local
$ uv add --dev "moto[s3,sqs]"
` },
    qs: [
      ['Your test passes with an emulator, and production answers 403. Why?', 'Most emulators do not check access rights', 'The emulator was too old', 'Production has other files', 'Rights have to be tested in the real cloud, with the identity of the service.'],
      ['LocalStack emulates many AWS services. What has changed in 2026?', 'Its current image needs an account and a token', 'It is part of AWS now', 'It works only on Linux', 'Since March 2026 there is one image that asks for a token. A free plan exists. Check the licence before you build your tests on it.'],
      ['Where do most of your tests belong?', 'At the level of functions, with fakes', 'In the real cloud', 'By hand in the console', 'They run in seconds on every change. A few tests in the real cloud prove the connection.'],
    ],
    terms: [['Fake', 'A simple stand-in you write for tests.'], ['Emulator', 'A program that answers like the real service.'], ['Integration test', 'A test that uses the real other system.'], ['Dependency injection', 'Handing a function what it needs, so a test can hand it something else.']],
    deep: {
      plain: 'Testing against the real cloud is slow, costs a little, and needs a network. For most tests you do not need it. You need something that behaves the same for this one purpose, and starts in a second.',
      like: ['A flight simulator', [['The cockpit on the ground', 'The emulator'], ['Practising an engine fire', 'The FailingStore'], ['The first real flight with a teacher', 'The test in the real cloud']], 'A simulator is built to be exact. Many emulators cover only the most used functions.'],
      example: ['The tests of the shop', [
        ['Fakes', '180 tests of single functions.', [['Time', '4 seconds']]],
        ['Emulator', '12 tests that publish and read messages.', [['Time', '30 seconds']]],
        ['Real project', '3 tests with the identity of the service, before each release.', [['Time', '2 minutes']]],
        ['Found there', 'A missing role. No emulator could have shown it.'],
      ]],
      myths: [['With an emulator I do not need a test project', 'You do, for rights, limits and networks.'], ['Mocks everywhere make good tests', 'A test that only checks its own mocks proves nothing. Fake at the border, and nowhere else.']],
      remember: 'Logic with fakes, connection in the real cloud.',
      first: ['cloud/files-from-code', 'python/mocking'],
      inside: [
        ['The address', 'An emulator listens on localhost. A variable such as PUBSUB_EMULATOR_HOST tells the library to go there.'],
        ['The credentials', 'They are not checked. Any value will do, and some libraries insist on one.'],
        ['The data', 'It is usually in memory and gone when the emulator stops. That is good for tests: each run starts empty.'],
      ],
      fails: [['A test deleted real data', 'The variable for the emulator was not set, so the library went to the real cloud', 'Use a separate project for tests, and let them stop if the variable is missing.']],
      traps: [['The emulator accepts it, so it is allowed', 'Names, sizes and limits are often not checked. Read the list of differences in its documentation.']],
      senior: [['How do you give each pull request its own cloud?', 'With infrastructure as code: create a small environment for the branch, run the tests, and delete it when the request closes. Put an end date on it, in case the deletion fails.']],
      links: [['Pub/Sub emulator', `${GC}/pubsub/docs/emulator`], ['Azurite', `${MS}/storage/common/storage-use-azurite`], ['DynamoDB local', `${AW}/amazondynamodb/latest/developerguide/DynamoDBLocal.html`], ['LocalStack: a single image', 'https://blog.localstack.cloud/localstack-single-image-next-steps/']],
    },
  },
  {
    ...code('cloud-deliver'),
    id: 'cloud/containers',
    title: 'Write a Dockerfile',
    summary: 'Pack your program with everything it needs, so that it runs the same everywhere, and build it fast.',
    idea: [
      'A Dockerfile is a recipe. Each line makes a layer on top of the one before. The result is an image: your program, Python and all packages, frozen. A container is an image that runs.',
      'Docker keeps layers it has built. If a line or its files change, this layer and all after it are built again. So what changes seldom comes first: packages before code.',
      'Keep the image small and the program without special rights: a slim base, a build in two stages, and a user that is not root.',
    ],
    run: { ask: 'Run it, and see which layers have to be built again after a change in the code', code: py`
recipe = [
    ("FROM python:3.15-slim", "base"),
    ("COPY uv.lock", "lock"),
    ("RUN uv sync", "lock"),
    ("COPY src", "code"),
]
changed = "code"
rebuild = False
for line, depends_on in recipe:
    if depends_on == changed:
        rebuild = True
    print("build" if rebuild else "cached", "|", line)
`, why: 'Only the last layer is new. The packages came from the cache, and that saves the longest step.' },
    write: [{ ask: 'Someone copies the code first. Print how many of these layers are built again when the code changes', starter: ['layers = ["base", "code", "packages", "command"]', 'changed = "code"', ''], answer: ['print(len(layers) - layers.index(changed))'], expect: ['3'], hint: 'layers.index(changed) says how many layers stay cached. All others are built.', why: 'Now every change of a comment installs all packages again.' }],
    turn: { ask: 'The packages changed. Change changed to "lock"', code: py`
layers = ["base", "lock", "packages", "code"]
changed = "code"
built = layers[layers.index(changed):]
print(built)
`, sets: 'changed', to: '"lock"', watch: 'len(built)', why: 'From the lock file on, everything is built again. That is right: other packages mean another program.' },
    real: { note: 'A Dockerfile in two stages. The second one takes only the finished environment.', lines: py`
FROM python:3.15-slim AS build
COPY --from=ghcr.io/astral-sh/uv:0.14 /uv /bin/uv
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev --no-install-project
COPY src ./src

FROM python:3.15-slim
WORKDIR /app
COPY --from=build /app /app
RUN useradd --create-home app
USER app
ENV PATH="/app/.venv/bin:§PATH"
CMD ["uvicorn", "src.main:app", "--host", "0.0.0.0", "--port", "8080"]
` },
    qs: [
      ['The container starts, but nobody can reach it. The program listens on 127.0.0.1. What is wrong?', 'It has to listen on 0.0.0.0', 'The port must be 80', 'The image is too big', '127.0.0.1 is only the inside of the container. 0.0.0.0 means every network card.'],
      ['A password was in a file that a later line deletes. Is it out of the image?', 'No, it is still in the earlier layer', 'Yes', 'Only after a restart', 'Layers are never changed, only covered. Use a build secret, and never copy secrets into an image.'],
      ['What belongs in .dockerignore?', '.git, .venv and .env', 'uv.lock', 'src', 'What is not sent to the build cannot end up in the image, and the build starts faster.'],
    ],
    terms: [['Image', 'A program with all it needs, frozen.'], ['Container', 'An image that is running.'], ['Layer', 'What one line of the recipe adds.'], ['Multi-stage build', 'Build in one image, and copy only the result into a clean one.'], ['Digest', 'The fingerprint of an image. It never changes.']],
    deep: {
      plain: 'A program needs more than its code: the right Python, the right packages, some system files. A container image packs all of this into one thing that you can send anywhere. Whoever starts it gets exactly what you tested.',
      like: ['A ready meal', [['The recipe', 'The Dockerfile'], ['The sealed box', 'The image'], ['The meal on the table', 'The container']], 'A meal is eaten once. One image can be started a thousand times at once.'],
      example: ['From 1.1 GB to 160 MB', [
        ['First try', 'The full Python image, code and tests, all in one stage.', [['Size', '1.1 GB']]],
        ['Slim base', 'Compilers and manuals are gone.', [['Size', '320 MB']]],
        ['Two stages', 'uv and the build files stay behind.', [['Size', '160 MB']]],
        ['Effect', 'New copies start in seconds, and there is less that can have a hole.'],
      ]],
      myths: [['A container is a small virtual machine', 'It is a normal process with walls around it. It shares the kernel of its host.'], ['latest is the newest version', 'It is a label like any other, and can point at anything. Use a version or a digest.']],
      remember: 'Seldom changed first, small base, two stages, not root, and no secrets.',
      first: ['python/environments'],
      inside: [
        ['The build', 'Docker sends your folder to the builder, runs each line, and saves the difference in the file system as a layer.'],
        ['The cache', 'For COPY the content of the files is compared, for RUN only the text of the line.'],
        ['The start', 'All layers are stacked, read only, with a thin one on top to write in. That one is lost when the container is deleted.'],
        ['Stopping', 'The platform sends SIGTERM and waits a while. Write CMD as a list, so that your program gets the signal and not a shell.'],
      ],
      fails: [['“exec format error” in the cloud', 'The image was built on a Mac with an ARM chip, and the servers have x86', 'Build with --platform linux/amd64, or let the pipeline build it.']],
      traps: [['Files written in the container are saved', 'They are gone with it. Use a bucket, a database or a mounted disk.']],
      senior: [['How do you keep base images up to date?', 'Pin them by digest, and let a bot propose the new digest every week. The pipeline tests it. Then updates are small and regular, and never a surprise.']],
      security: ['Run as a user without rights, with a read-only file system where possible, and scan the image before it goes live.'],
      cost: ['Smaller images cost less space and traffic, and services that scale to zero wake up faster.'],
      links: [['Docker: build best practices', 'https://docs.docker.com/build/building/best-practices/'], ['Docker: multi-stage builds', 'https://docs.docker.com/build/building/multi-stage/'], ['uv in Docker', 'https://docs.astral.sh/uv/guides/integration/docker/']],
    },
  },
  {
    ...steps('cloud-deliver'),
    id: 'cloud/registry-scanning',
    title: 'Keep images in a registry, and scan them',
    summary: 'An image needs a place where the cloud can fetch it, and somebody has to look for known holes in it.',
    idea: [
      'A registry stores images: Artifact Registry on Google Cloud, Amazon ECR, Azure Container Registry. You push an image under a name and a tag, and the service that runs it pulls it.',
      'A scanner compares the packages in the image with lists of known holes (CVEs). New holes are found every day, so an image that was clean last month may not be today. Scan when you build, and again while it is running.',
      'A list of contents (SBOM) and a signature say what is in the image and who built it. The platform can refuse an image without them.',
    ],
    start: 'A new image has been built',
    steps: [
      ['Scan', 'Looks for known holes in the packages of the image.', 'An old OpenSSL with a critical hole is found', 'The build stops because of a CVE that has a fix'],
      ['Sign', 'Adds proof of what is inside and which pipeline built it.', 'A list of all packages is attached to the image', 'The identity of the pipeline signs the digest'],
      ['Store', 'Keeps the image under its name, and controls who may push and pull.', 'Only the pipeline may push', 'Images older than 90 days without a tag are deleted'],
      ['Admit', 'Decides at the start whether an image may run.', 'An image from an unknown registry is refused', 'An image without a signature does not start'],
      ['Scan again', 'Looks at what is running when new holes become known.', 'A hole published this morning is in an image from last month', 'The owner of a running service is told that it needs a rebuild'],
    ],
    real: { note: 'Build, scan and push from a terminal. In a real project the pipeline does this.', shell: true, lines: py`
$ docker build --platform linux/amd64 -t europe-west1-docker.pkg.dev/shop/apps/api:1.4.2 .
$ trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 europe-west1-docker.pkg.dev/shop/apps/api:1.4.2
$ gcloud auth configure-docker europe-west1-docker.pkg.dev
$ docker push europe-west1-docker.pkg.dev/shop/apps/api:1.4.2

# The same for AWS and Azure: sign in, then push
$ aws ecr get-login-password | docker login --username AWS --password-stdin 111122223333.dkr.ecr.eu-west-1.amazonaws.com
$ az acr login --name shopregistry
` },
    qs: [
      ['Two people push different images under the tag 1.4.2. How do you prevent the mix-up?', 'Make tags immutable in the registry', 'Use longer names', 'Push only at night', 'The second push is then refused. For a deployment, name the digest and not the tag.'],
      ['The scanner reports 200 holes. Where do you begin?', 'With those that are critical, have a fix, and are in code you run', 'With the oldest', 'With all of them at once', 'Many disappear with a newer or smaller base image. For the rest you need an order.'],
      ['Why does the running service need its own rights on the registry?', 'It pulls with its own identity', 'It scans the images', 'It builds the image again', 'Reading is enough. Only the pipeline may write.'],
    ],
    terms: [['Registry', 'A store for container images.'], ['Tag', 'A readable label for an image. It can be moved, unless you forbid it.'], ['CVE', 'A public number for a known security hole.'], ['SBOM', 'A list of everything that is in a piece of software.'], ['Admission control', 'A check before an image may start.']],
    deep: {
      plain: 'Most of an image is not yours: Python, a small Linux, dozens of packages. Any of them can have a hole that becomes known tomorrow. A registry keeps the images in order, a scanner reads the lists for you, and a rule stops what should not run.',
      like: ['A food warehouse', [['The label with all ingredients', 'The SBOM'], ['The seal', 'The signature'], ['A recall months later', 'Scanning again']], 'Food goes bad by itself. An image never changes, only what we know about it does.'],
      example: ['One hole, one Thursday', [
        ['Monday', 'Image 1.4.2 passes the scan and goes live.', [['Critical', '0']]],
        ['Thursday', 'A hole in a widely used library becomes public.'],
        ['The same day', 'The registry scans again and reports it.', [['Critical', '1']]],
        ['Friday', 'The pipeline builds 1.4.3 with the repaired library. No line of your code has changed.', [['Critical', '0']]],
      ]],
      myths: [['No findings means it is safe', 'A scanner knows published holes in packages. It does not know mistakes in your own code.'], ['Official base images are always clean', 'They are well kept, and still have findings. Take the slim variant, and update it.']],
      remember: 'Scan at build and again in use. Deploy by digest.',
      first: ['cloud/containers'],
      inside: [
        ['A push', 'The layers go up one by one, and those the registry has already are skipped. Then a small manifest lists them.'],
        ['The digest', 'It is the SHA-256 of that manifest. One changed byte gives another digest.'],
        ['The scan', 'The scanner reads the package lists in the layers and compares name and version with databases of known holes.'],
        ['The signature', 'It is stored beside the image in the registry and covers the digest. An admission rule checks it before the start.'],
      ],
      fails: [['“ImagePullBackOff” or “unauthorized” at the start', 'The identity of the service may not read the registry, or the name is wrong', 'Grant it read access to this repository, and compare the name character by character.']],
      traps: [['Stop the build at any finding', 'Findings without a fix block everyone, and soon the check is switched off. Stop for what is severe and can be repaired.']],
      senior: [['What do you do about a critical hole without a fix?', 'Find out if your program reaches that code at all. If it does, shield it: close the port, add a rule in the firewall, or take the function out. Write the decision down with an end date.']],
      security: ['Use separate registries, or at least separate rights, for images under test and images for production.'],
      cost: ['Old images add up. A clean-up rule that keeps the last ten versions pays for itself.'],
      links: [['Artifact Registry', `${GC}/artifact-registry/docs/overview`], ['Amazon ECR: image scanning', `${AW}/AmazonECR/latest/userguide/image-scanning.html`], ['Azure Container Registry', `${MS}/container-registry/container-registry-intro`], ['SLSA: levels of supply chain security', 'https://slsa.dev/']],
    },
  },
  {
    ...steps('cloud-deliver'),
    id: 'cloud/pipeline',
    title: 'Build a pipeline from commit to cloud',
    summary: 'Every merge is built, tested and released by a machine, without a password and with a way back.',
    idea: [
      'A pipeline has two halves. Continuous integration builds and tests every change. Continuous delivery takes the result and brings it to the cloud, step by step, first to a test environment and then to customers.',
      'Build once. The image that passed the tests is the one that goes live. If you build again for production, you ship something nobody has tested.',
      'The pipeline signs in with OpenID Connect: GitHub proves which repository and branch is running, and the cloud gives a token for some minutes. There is no key to steal.',
    ],
    start: 'A pull request was merged into main',
    steps: [
      ['Build', 'Makes the image once and stores it under the id of the commit.', 'The image api@sha256:4f… is pushed to the registry', 'The package cache is restored to save time'],
      ['Test', 'Runs all tests on exactly this image.', 'The unit tests run in 40 seconds', 'A scan looks for known holes'],
      ['Staging', 'Installs the image in a copy of production.', 'The database change is tried on test data', 'A few calls prove that the main pages answer'],
      ['Approve', 'Lets a rule or a person decide about production.', 'The release manager presses the button', 'Changes to the payment service need a second person'],
      ['Production', 'Sends a small share of the traffic to the new version, then more.', '5 per cent of customers get the new version', 'Error rate too high: traffic goes back to the old version'],
    ],
    real: { note: 'A deployment to Cloud Run from GitHub Actions, without a key. In a real file, pin each action to a full commit id.', lines: py`
name: deploy
on:
  push: { branches: [main] }
permissions:
  contents: read
  id-token: write
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: actions/checkout@v7
      - uses: google-github-actions/auth@v3
        with:
          workload_identity_provider: §{{ vars.WIF_PROVIDER }}
          service_account: deployer@shop.iam.gserviceaccount.com
      - run: gcloud auth configure-docker europe-west1-docker.pkg.dev --quiet
      - run: docker build -t "$IMAGE" . && docker push "$IMAGE"
        env: { IMAGE: "europe-west1-docker.pkg.dev/shop/apps/api:§{{ github.sha }}" }
      - run: gcloud run deploy api --region europe-west1 --image "$IMAGE"
        env: { IMAGE: "europe-west1-docker.pkg.dev/shop/apps/api:§{{ github.sha }}" }
# On AWS: aws-actions/configure-aws-credentials@v6 with role-to-assume
# On Azure: azure/login@v3 with client-id, tenant-id and subscription-id
` },
    qs: [
      ['Which condition must the trust between GitHub and the cloud have?', 'Only this repository, and only this branch or environment', 'Any repository on GitHub', 'Only the name of the user', 'Without it, every workflow on GitHub could ask for your token.'],
      ['The new version is live and errors go up. What is the fastest way back?', 'Send the traffic to the version before', 'Repair it and run the pipeline', 'Restore the database', 'The old version is still there. Find the reason afterwards, in peace.'],
      ['What is the difference between continuous delivery and continuous deployment?', 'In deployment no person has to agree any more', 'Delivery is only for mobile apps', 'There is none', 'Both keep main ready for release. The last step is by hand in the first and by itself in the second.'],
    ],
    terms: [['Pipeline', 'The fixed steps from a commit to a running version.'], ['Artifact', 'What a build makes, such as an image.'], ['Staging', 'A copy of production for the last test.'], ['Canary', 'A small share of traffic tries the new version first.'], ['OIDC', 'A standard with which the pipeline proves who it is, without a stored key.']],
    deep: {
      plain: 'Releasing by hand means a list of twenty steps, and on Friday one is forgotten. A pipeline does the same twenty steps each time, in the same order, and writes down what it did. That makes releases boring, and boring releases can happen every day.',
      like: ['A car factory', [['The line with its stations', 'The pipeline'], ['Checks at every station', 'Tests and scans'], ['A test drive before delivery', 'Staging and canary']], 'A car that has left the factory is gone. A version can be taken back within a minute.'],
      example: ['Tuesday, five releases', [
        ['10:02', 'A change is merged.', [['Commit', '9f3c2ab']]],
        ['10:06', 'Image built once, 310 tests green.', [['Image', 'api@sha256:4f…']]],
        ['10:09', 'It runs in staging, and ten calls answer well.'],
        ['10:15', '5 per cent of customers have it.', [['Errors', '0.1 %']]],
        ['10:30', 'All customers have it.', [['Errors', '0.1 %']]],
      ]],
      myths: [['Releasing less often is safer', 'Fewer releases are bigger ones, and in a big one the mistake is hard to find.'], ['The pipeline needs an administrator key', 'It needs a role that may deploy this one service, for the ten minutes it runs.']],
      remember: 'Build once, test that, release it in small steps, and practise the way back.',
      first: ['git/ci-checks', 'cloud/containers'],
      inside: [
        ['The token exchange', 'GitHub signs a token that names repository, branch and environment. The cloud checks signature and conditions, and answers with short-lived credentials.'],
        ['The release', 'A new revision starts beside the old one. Only when it says that it is healthy does it get traffic.'],
        ['The tools', 'The clouds have their own: Cloud Build and Cloud Deploy, CodeBuild and CodePipeline, Azure Pipelines. The steps are the same as in GitHub Actions.'],
        ['The record', 'Each run links commit, tests, image and time. When something breaks at 10:15, you know what changed at 10:14.'],
      ],
      fails: [['The pipeline is green and customers see errors', 'The health check only asks whether the program is running', 'Let it check a real page, and compare the error rate of new and old before more traffic follows.']],
      traps: [['One environment variable with production credentials for all jobs', 'Then the test job has them too. Bind them to the environment “production” and its rules.']],
      senior: [['How do you measure whether your delivery is good?', 'With the DORA measures: how often you release, how long a commit takes to get there, how many releases cause trouble, and how fast you recover. Look at all of them together, not at one.']],
      security: ['Whoever can change the pipeline can change production. Protect its file with an owner and a review.'],
      links: [['GitHub: OpenID Connect in cloud providers', 'https://docs.github.com/en/actions/concepts/security/openid-connect'], ['Cloud Build', `${GC}/build/docs/overview`], ['AWS CodePipeline', `${AW}/codepipeline/latest/userguide/welcome.html`], ['Azure Pipelines', 'https://learn.microsoft.com/en-us/azure/devops/pipelines/get-started/what-is-azure-pipelines'], ['DORA metrics', 'https://dora.dev/guides/dora-metrics/']],
    },
  },
  {
    ...code('cloud-deliver'),
    id: 'cloud/helm-gitops',
    title: 'Helm and GitOps: the repository decides',
    summary: 'Describe what should run on Kubernetes in Git, and let a program in the cluster make it true.',
    idea: [
      'Kubernetes is told what should run in YAML files. Helm turns them into a chart: templates with blanks, and a file of values that fills them. One chart can then serve test and production.',
      'With GitOps the pipeline does not touch the cluster. It writes the new version into a Git repository. A program in the cluster, such as Argo CD or Flux, compares the repository with what is running, and corrects the difference.',
    ],
    run: { ask: 'Run it, and watch how the difference is found and repaired', code: py`
wanted = {"api": "1.4.3", "worker": "2.0.0"}
running = {"api": "1.4.2", "old-job": "0.9"}

for name, version in wanted.items():
    if running.get(name) != version:
        print("set", name, "to", version)
        running[name] = version
for name in list(running):
    if name not in wanted:
        print("remove", name)
        del running[name]
print(running == wanted)
`, why: 'This loop is the heart of GitOps. It runs again and again, so it also repairs what somebody changed by hand.' },
    write: [{ ask: 'Fill the template with the values, as Helm does, and print the result', starter: ['template = "image: shop/api:{tag}\\nreplicas: {replicas}"', 'values = {"tag": "1.4.3", "replicas": 3}', ''], answer: ['print(template.format(**values))'], expect: ['image: shop/api:1.4.3', 'replicas: 3'], hint: 'template.format(**values) puts each value at the name in braces.', why: 'The template is the same for every environment. Only the values differ.' }],
    turn: { ask: 'Someone scales the api to 10 by hand in the cluster. Git says 3. What is running after the next comparison?', code: py`
git = {"api": 3}
cluster = {"api": 3}
cluster["api"] = 10
for name, count in git.items():
    cluster[name] = count
print(cluster["api"])
`, right: '3', wrong: ['10', '13'], why: 'Git wins. A change by hand lives until the next comparison, so make it in the repository.' },
    real: { note: 'The Helm commands you need most, and an application for Argo CD.', shell: true, lines: py`
$ helm template shop ./chart -f values-prod.yaml
$ helm upgrade --install shop ./chart -f values-prod.yaml --namespace shop
$ helm history shop --namespace shop
$ helm rollback shop 4 --namespace shop

# application.yaml for Argo CD
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata: { name: shop, namespace: argocd }
spec:
  project: default
  source: { repoURL: https://github.com/acme/deploy.git, targetRevision: main, path: shop/prod }
  destination: { server: https://kubernetes.default.svc, namespace: shop }
  syncPolicy: { automated: { prune: true, selfHeal: true } }
` },
    qs: [
      ['How do you go back to the last version with GitOps?', 'git revert in the repository', 'By hand in the cluster', 'Delete the cluster', 'The program in the cluster sees the old version in Git and restores it. The history shows who did it and why.'],
      ['Why is it safer that the cluster fetches, and the pipeline does not push?', 'The pipeline needs no access to the cluster', 'It is faster', 'YAML is encrypted', 'A stolen pipeline can then only propose a commit, and that is reviewed.'],
      ['Where do passwords go when everything is in Git?', 'Into a secret store, and Git holds only the reference', 'Into the values file', 'Into the chart', 'An operator in the cluster fetches the value. base64 in a Kubernetes Secret is not encryption.'],
    ],
    terms: [['Chart', 'A package of templates for Kubernetes.'], ['Values', 'What fills the blanks of a chart.'], ['GitOps', 'Git says what should run, and a program makes it so.'], ['Drift', 'What runs is no longer what is written down.'], ['Reconcile', 'Compare wanted and real, and repair the difference.']],
    deep: {
      plain: 'Who knows what is running in the cluster right now, and why? With commands typed by hand, nobody. With GitOps the answer is a folder in Git. What is in it runs, and what is not in it does not. Changes are pull requests.',
      like: ['A heating thermostat', [['The temperature you set', 'The files in Git'], ['The thermometer', 'What is running'], ['Heating until both agree', 'Reconciling']], 'A thermostat forgets yesterday. Git remembers every setting and who chose it.'],
      example: ['Version 1.4.3 goes live', [
        ['The pipeline', 'It builds the image and changes one line in the deploy repository.', [['tag', '1.4.2 → 1.4.3']]],
        ['Review', 'A colleague approves the pull request.'],
        ['Argo CD', 'It sees the new commit within a few minutes.', [['Status', 'OutOfSync']]],
        ['Kubernetes', 'New containers start, old ones stop, one after the other.', [['Status', 'Synced, Healthy']]],
      ]],
      myths: [['Helm is GitOps', 'Helm fills templates. GitOps is the way in which changes reach the cluster. They work well together.'], ['Everyone on Kubernetes needs both', 'Two services on Cloud Run or Container Apps need neither.']],
      remember: 'Git says what should be, the cluster makes it so.',
      first: ['cloud/pipeline', 'gcp/gke'],
      inside: [
        ['Render', 'Helm reads templates and values and makes plain YAML. helm template shows it without touching anything.'],
        ['Release', 'Helm stores each installation with a number in the cluster. That is how rollback knows what was before.'],
        ['Compare', 'Argo CD renders the chart itself, and compares every field with what the cluster has.'],
        ['Helm 4', 'It came out in November 2025. Charts for Helm 3 keep working, and changes are applied on the server side by default for new releases.'],
      ],
      fails: [['The number of copies jumps up and down', 'The autoscaler sets it, and Git sets it back', 'Leave replicas out of Git when an autoscaler is in charge.']],
      traps: [['prune deletes only what is no longer needed', 'It deletes what is no longer in Git. A renamed folder can take a database with it, so protect such objects.']],
      senior: [['One repository for code and deployment, or two?', 'Two, as soon as several services share a cluster. The history of what ran when stays readable, and the rights differ: many may change code, few may change production.']],
      links: [['Helm: charts', 'https://helm.sh/docs/topics/charts/'], ['Argo CD: automated sync', 'https://argo-cd.readthedocs.io/en/stable/user-guide/auto_sync/'], ['Kubernetes: controllers', 'https://kubernetes.io/docs/concepts/architecture/controller/']],
    },
  },
  {
    ...code('cloud-deliver'),
    id: 'cloud/database-changes',
    title: 'Change a database while it is in use',
    summary: 'Old and new versions of your program run at the same time. Change the tables so that both can live with it.',
    idea: [
      'During a release, old and new code run side by side for some minutes. If you rename a column in that moment, the old code breaks. So you go in small steps: expand, move, contract.',
      'Expand: add the new column, empty and allowed to be empty. Move: the new code writes both, and a job fills the old rows. Contract: when nobody reads the old column any more, remove it, in a later release.',
      'Each step is a numbered file, a migration. A table in the database remembers which ones have run, so every environment gets the same steps in the same order.',
    ],
    run: { ask: 'Run it, and watch a column being added and filled without breaking the old question', code: py`
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE customer (id INTEGER, name TEXT)")
db.execute("INSERT INTO customer VALUES (1, 'Asha Rao')")

db.execute("ALTER TABLE customer ADD COLUMN last_name TEXT")
print("old code reads:", db.execute("SELECT name FROM customer").fetchone())

db.execute("UPDATE customer SET last_name = 'Rao' WHERE last_name IS NULL")
print("new code reads:", db.execute("SELECT last_name FROM customer").fetchone())
`, why: 'Both versions of the program found what they needed at every moment.' },
    write: [{ ask: 'Run only the migrations that are not done yet, and print each name', starter: ['done = {"001_create", "002_add_email"}', 'migrations = ["003_add_last_name", "001_create", "002_add_email", "004_fill"]', ''], answer: ['for m in sorted(migrations):', '    if m not in done:', '        print(m)'], expect: ['003_add_last_name', '004_fill'], hint: 'Sort the names first. Then print those that are not in done.', why: 'That is all a migration tool does, together with writing the name into a table afterwards.' }],
    turn: { ask: 'Somebody renames the column at once. What happens to the old code?', code: py`
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE customer (name TEXT)")
db.execute("ALTER TABLE customer RENAME COLUMN name TO full_name")
db.execute("SELECT name FROM customer")
`, right: 'It stops with an OperationalError', wrong: ['It reads full_name', 'It reads nothing, without an error'], why: 'no such column: name. In production every copy of the old version would fail until the release is over.' },
    real: { note: 'The first step with Alembic, the migration tool for SQLAlchemy.', lines: py`
$ alembic revision -m "add last name"

def upgrade():
    op.add_column("customer", sa.Column("last_name", sa.Text(), nullable=True))

def downgrade():
    op.drop_column("customer", "last_name")

$ alembic upgrade head

-- PostgreSQL: an index that does not lock the table, and a limit for waiting
SET lock_timeout = '2s';
CREATE INDEX CONCURRENTLY customer_last_name ON customer (last_name);
` },
    qs: [
      ['You have 50 million rows to fill. How?', 'In small batches with pauses', 'In one UPDATE', 'By hand', 'One big UPDATE locks rows for a long time and blocks others. Batches of some thousand go unnoticed.'],
      ['When may you drop the old column?', 'When no running version reads or writes it, one release later', 'In the same release', 'Never', 'Then you can still go back one version without losing anything.'],
      ['A release has to be taken back. What about its migration?', 'It can stay, because the old code can live with it', 'It has to be reversed at once', 'The database is restored', 'That is the gain of small steps: code goes back, data does not have to.'],
    ],
    terms: [['Migration', 'A numbered step that changes the database.'], ['Expand and contract', 'Add the new, move over, then remove the old.'], ['Backfill', 'Filling a new column for the rows that exist.'], ['Lock', 'Others have to wait until a change is finished.']],
    deep: {
      plain: 'Code is easy to replace: stop the old one, start the new one. Data is not. It has to stay, and customers use it while you change it. So one big change becomes several small ones, and after each of them everything still works.',
      like: ['Rebuilding a bridge with traffic on it', [['A new lane beside the old one', 'Expand'], ['Moving the traffic over', 'Backfill and the new code'], ['Taking the old lane away', 'Contract']], 'Drivers follow signs at once. Old versions of a program follow nothing, they simply stop.'],
      example: ['From name to first and last name', [
        ['Release 1', 'Two empty columns are added.', [['Old code', 'works'], ['New code', 'not there yet']]],
        ['Release 2', 'New code writes all three columns. A job fills the old rows overnight.'],
        ['Release 3', 'New code reads only the new columns.', [['name', 'no longer read']]],
        ['Release 4', 'The column name is dropped, two weeks later.'],
      ]],
      myths: [['We release at night, so we can do it in one step', 'Something always runs: a job, a report, an app on a phone. And tired people make mistakes.'], ['Every migration needs a way back', 'A dropped column cannot come back with a script. Going forward with another small step is usually safer.']],
      remember: 'Never break the version that is still running.',
      first: ['python/sql-sqlite', 'cloud/pipeline'],
      inside: [
        ['The lock', 'ALTER TABLE needs a short exclusive lock. If a long query is running, it waits, and everyone behind it waits too. A lock timeout protects you.'],
        ['What is quick', 'Adding a column that may be empty only changes the description of the table in PostgreSQL, whatever its size.'],
        ['What is slow', 'Changing a type, or an index without CONCURRENTLY, can rewrite or block the whole table.'],
        ['The order', 'Expanding runs before the new code starts. Contracting runs after the last old code has stopped.'],
      ],
      fails: [['The whole site stands still for a minute during a release', 'The migration waited for a lock, and all queries waited behind it', 'Set lock_timeout, and try again later when it strikes.']],
      traps: [['Let each copy of the program run the migrations when it starts', 'With ten copies, ten try at once. Run them as one step of the pipeline.']],
      senior: [['How do you rehearse a dangerous migration?', 'On a copy of the production data, with the real size, while a load test is running. Measure the time and the locks. Then you know, and do not hope.']],
      security: ['The user of the program may read and write rows. Only the user of the migration may change tables.'],
      links: [['PostgreSQL: ALTER TABLE', 'https://www.postgresql.org/docs/current/sql-altertable.html'], ['PostgreSQL: building indexes concurrently', 'https://www.postgresql.org/docs/current/sql-createindex.html#SQL-CREATEINDEX-CONCURRENTLY'], ['Alembic: tutorial', 'https://alembic.sqlalchemy.org/en/latest/tutorial.html']],
    },
  },
  {
    ...code('cloud-deliver'),
    id: 'cloud/feature-flags',
    title: 'Feature flags: release without a release',
    summary: 'Ship code that is switched off, switch it on for a few, and off again in seconds if it fails.',
    idea: [
      'A feature flag is a question in the code: is this on for this customer? The answer comes from outside, so it can change without a new version. Installing code and showing it to people become two separate steps.',
      'For “10 per cent of customers” the program calculates a number from the customer’s id. The same customer always gets the same number, so nobody sees the feature come and go.',
      'Every flag is a fork in the code. Give it an owner and an end date, and delete it when the decision is made.',
    ],
    run: { ask: 'Run it, and see who gets the new checkout at 30 per cent', code: py`
import hashlib

def bucket(flag, user):
    digest = hashlib.sha256(f"{flag}:{user}".encode()).hexdigest()
    return int(digest, 16) % 100

rollout = 30
for user in ["asha", "ben", "chen", "dora", "emil"]:
    n = bucket("new-checkout", user)
    print(user, n, "new" if n < rollout else "old")
`, why: 'Each name got a fixed number from 0 to 99. Whoever is below 30 sees the new version, today and tomorrow.' },
    write: [{ ask: 'Write is_on(flags, name): the value of the flag, and False when it is not known', starter: [], answer: ['def is_on(flags, name):', '    return flags.get(name, False)', ''], tail: ['flags = {"new-checkout": True}', 'print(is_on(flags, "new-checkout"), is_on(flags, "typo"))'], expect: ['True False'], hint: 'flags.get(name, False) gives the second value when the name is missing.', why: 'If the flag service is down, the customer sees the old, proven version.' }],
    turn: { ask: 'More customers should get it. Change rollout to 100', code: py`
numbers = [12, 47, 81, 33]
rollout = 30
on = [n for n in numbers if n < rollout]
print(len(on), "of", len(numbers))
`, sets: 'rollout', to: '100', watch: 'len(on)', why: 'Those who had it keep it, and the others join. Nothing was installed.' },
    real: { note: 'OpenFeature is an open standard. The service behind it can be changed.', lines: py`
# uv add openfeature-sdk
from openfeature import api
from openfeature.evaluation_context import EvaluationContext

client = api.get_client()
who = EvaluationContext(targeting_key="customer-2041", attributes={"country": "IN"})
if client.get_boolean_value("new-checkout", False, who):
    new_checkout()
else:
    old_checkout()
` },
    qs: [
      ['The new checkout fails for the first 5 per cent. What do you do?', 'Switch the flag off', 'Take the whole release back', 'Wait until it is 100 per cent', 'It takes seconds, and everything else in the release stays.'],
      ['May a flag decide whether somebody may see salary data?', 'No, that is a matter of access rights', 'Yes', 'Only in the browser', 'Flags are for releases. They may fail open or closed, and rights must never.'],
      ['The flag has been on for everybody for three months. What now?', 'Delete the flag and the old code', 'Leave it, it does no harm', 'Set it to 99 per cent', 'Old flags double the ways through your code, and one day someone switches it off by mistake.'],
    ],
    terms: [['Feature flag', 'A switch outside the code that turns a function on or off.'], ['Rollout', 'Giving a change to more and more people.'], ['Kill switch', 'A flag that turns something off in an emergency.'], ['Targeting', 'Rules that say for whom a flag is on.']],
    deep: {
      plain: 'Usually new code is seen by all customers in the moment it is installed. A flag separates the two. The code is there, sleeping. You wake it for yourself, then for the team, then for one in twenty customers, and each time you look before you go on.',
      like: ['A dimmer and not a light switch', [['Turning it up slowly', 'A rollout in per cent'], ['Turning it down at once', 'The kill switch'], ['The wiring that was done before', 'The code that is installed']], 'A dimmer treats all lamps alike. A flag can choose who gets light.'],
      example: ['A new checkout in one week', [
        ['Monday', 'The code is installed, and the flag is off.', [['Customers', '0 %']]],
        ['Tuesday', 'On for the team only.'],
        ['Wednesday', 'On for 5 per cent. Two more in a hundred give up at the address.', [['Customers', '5 %']]],
        ['Wednesday, 10 minutes later', 'Off. The team repairs the address field.', [['Customers', '0 %']]],
        ['Friday', 'On again, up to everybody.', [['Customers', '100 %']]],
      ]],
      myths: [['Flags replace tests', 'They limit the damage. They do not find the mistake.'], ['A random number for each visit is good enough', 'Then the page changes with every click. The choice must depend on the customer.']],
      remember: 'Install dark, light up slowly, clean up afterwards.',
      first: ['cloud/pipeline'],
      inside: [
        ['The rules', 'The program loads all flags at the start and gets changes pushed. The question itself is answered in memory, without a network call.'],
        ['The number', 'A hash of flag name and customer id gives the same number everywhere. The flag name is part of it, so that not always the same people are first.'],
        ['The proof', 'Each decision can be written down. Then you can compare those with and without the feature.'],
        ['The services', 'AWS AppConfig, Azure App Configuration and Firebase Remote Config do this, and so do several specialised providers.'],
      ],
      fails: [['Mobile and web show different versions to the same customer', 'They use different ids', 'Use the customer number once someone is signed in.']],
      traps: [['Nest one flag in another', 'Three flags give eight combinations, and you tested two. Keep them independent.']],
      senior: [['When is a flag the wrong tool?', 'For a change in the database, which both sides see. And for small, safe changes: a flag costs more there than it protects.']],
      links: [['OpenFeature: introduction', 'https://openfeature.dev/docs/reference/intro/'], ['AWS AppConfig', `${AW}/appconfig/latest/userguide/what-is-appconfig.html`], ['Azure App Configuration: feature flags', `${MS}/azure-app-configuration/concept-feature-management`]],
    },
  },
  {
    ...code('cloud-deliver'),
    topics: ['aws'],
    id: 'cloud/aws-cli',
    title: 'The AWS CLI: sign in, look, change',
    summary: 'Use AWS from the terminal: with your company sign-in, one profile for each account, and answers cut to size.',
    idea: [
      'aws configure sso sets up a profile once: your company’s sign-in page, an account and a role. After that, aws sso login opens the browser and gives you credentials that end after some hours. Nothing secret stays on the disk for good.',
      'Every command has the same shape: aws, the service, the action, then options. The answer is JSON. With --query you choose what you want to see, before it is printed.',
      'Many EC2 commands know --dry-run: it checks your rights and changes nothing.',
    ],
    run: { ask: 'Run it, and see what --query does to an answer', code: py`
answer = {"Reservations": [
    {"Instances": [{"InstanceId": "i-01", "State": {"Name": "running"}}]},
    {"Instances": [{"InstanceId": "i-02", "State": {"Name": "stopped"}}]},
]}
# --query "Reservations[].Instances[].[InstanceId, State.Name]"
for r in answer["Reservations"]:
    for i in r["Instances"]:
        print(i["InstanceId"], i["State"]["Name"])
`, why: 'The brackets [] mean “for each”. The query language is called JMESPath, and it does what the two loops do here.' },
    write: [{ ask: 'Print only the ids of machines that are running, as --query "[?State==\'running\'].Id" would', starter: ['machines = [{"Id": "i-01", "State": "running"}, {"Id": "i-02", "State": "stopped"}, {"Id": "i-03", "State": "running"}]', ''], answer: ['print([m["Id"] for m in machines if m["State"] == "running"])'], expect: ["['i-01', 'i-03']"], hint: 'A list comprehension with an if: [m["Id"] for m in machines if …].', why: '[?…] is a filter, and .Id takes one field of each result.' }],
    turn: { ask: 'Your profile is for the test account. The command names the production profile. Change profile to "prod"', code: py`
accounts = {"test": "111122223333", "prod": "444455556666"}
profile = "test"
account = accounts[profile]
print("deleting in", account)
`, sets: 'profile', to: '"prod"', watch: 'account', why: 'The same command, another account. Run aws sts get-caller-identity before you delete anything.' },
    real: { note: 'A first session. The last lines show the three habits: who am I, look, then change.', shell: true, lines: py`
$ aws configure sso --profile test
$ aws sso login --profile test
$ export AWS_PROFILE=test
$ aws sts get-caller-identity

$ aws ec2 describe-instances --query "Reservations[].Instances[].[InstanceId,State.Name]" --output table
$ aws s3 ls s3://shop-files/receipts/
$ aws s3 sync ./site s3://shop-site --dryrun
$ aws ec2 stop-instances --instance-ids i-01 --dry-run
$ aws logs tail /aws/lambda/orders --follow
` },
    qs: [
      ['A guide tells you to create an access key for yourself. What is better?', 'aws configure sso', 'A key without an end date', 'The key of the root user', 'Keys last until somebody deletes them. A sign-in ends by itself.'],
      ['The list is empty, although the machines are there. What is the usual reason?', 'Another Region is set', 'The CLI is broken', 'The machines are too small', 'Most services answer for one Region. Check with aws configure get region, or add --region.'],
      ['--filters or --query: what is the difference?', 'Filters choose at AWS, a query cuts the answer on your computer', 'There is none', 'Filters cost extra', 'With thousands of results, filter first. That is faster.'],
    ],
    terms: [['Profile', 'A named set of account, role and Region.'], ['IAM Identity Center', 'The sign-in for people in many AWS accounts.'], ['JMESPath', 'The language of --query.'], ['--dry-run', 'Checks your rights and changes nothing.']],
    deep: {
      plain: 'The AWS console is good for finding your way. For anything you do twice, the command line is better: you can save it, repeat it, put it in a script and show it to a colleague. The AWS CLI is one program for all AWS services.',
      like: ['Talking to a counter instead of walking through the shop', [['“I need…”', 'aws s3 cp …'], ['Showing your card first', 'aws sso login'], ['“Only the red ones, please”', '--query']], 'A clerk asks back when something sounds wrong. The CLI does what you typed.'],
      example: ['Which machines cost money at night?', [
        ['Sign in', 'The browser opens, you confirm, done.', [['Session', '8 hours']]],
        ['Check', 'aws sts get-caller-identity shows account and role.', [['Account', '111122223333']]],
        ['Look', 'A query lists what is running.', [['i-01', 'running'], ['i-03', 'running']]],
        ['Change', 'First with --dry-run, then for real.'],
      ]],
      myths: [['The CLI can do less than the console', 'It is nearly always the other way round. New functions often reach the API first.'], ['A script of CLI commands is infrastructure as code', 'It does not know what exists already. Use CloudFormation, the CDK or Terraform for what should stay.']],
      remember: 'Who am I, which Region, look, dry run, change.',
      first: ['aws/iam', 'aws/storage'],
      inside: [
        ['The credential chain', 'The CLI looks at options, environment variables, the profile and at last the identity of the machine. The first that fits is used.'],
        ['The request', 'It turns your command into a signed HTTPS request to the service in one Region.'],
        ['The pages', 'It fetches all pages by itself. --max-items stops earlier.'],
        ['The pager', 'Version 2 shows long answers in less. In scripts, switch that off with --no-cli-pager.'],
      ],
      fails: [['“The security token included in the request is expired”', 'Your session has ended', 'Run aws sso login again.']],
      traps: [['aws s3 sync --delete is only a copy', 'It also deletes at the target what is missing at the source. Try it with --dryrun first.']],
      senior: [['How do you let ten accounts be used safely from one laptop?', 'One profile for each account and role, read-only as the default, and the name of the profile in the prompt of the shell. For production, a role with a short session.']],
      security: ['Look for old access keys with aws iam list-access-keys, and delete those that nobody uses.'],
      links: [['AWS CLI: sign in with IAM Identity Center', `${AW}/cli/latest/userguide/cli-configure-sso.html`], ['AWS CLI: filter the output', `${AW}/cli/latest/userguide/cli-usage-filter.html`], ['AWS CLI: command reference', `${AW}/cli/latest/`]],
    },
  },
]
