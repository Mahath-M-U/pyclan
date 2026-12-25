import type { ComponentKind } from './tiers'

/**
 * Components that could do a similar job, and when each is the better pick.
 * The wording holds on all three platforms, which share these kinds; the
 * page fills in each platform's own names.
 */
export const SIMILAR: Record<ComponentKind, { kind: ComponentKind; when: string }[]> = {
  gemini: [
    { kind: 'agent', when: 'The task needs several steps, and a model should choose which tools to call.' },
    { kind: 'docai', when: 'You need text, tables or form fields from many scans in a fixed format.' },
    { kind: 'embeddings', when: 'You need to find similar text, not write new text.' },
  ],
  embeddings: [
    { kind: 'vectorsearch', when: 'You already have vectors and need to store and search them.' },
    { kind: 'gemini', when: 'You need a written answer, not a vector.' },
  ],
  vectorsearch: [
    { kind: 'sql', when: 'You have a small set of vectors and want them beside your PostgreSQL rows, with pgvector.' },
    { kind: 'embeddings', when: 'You still need to turn text into vectors. The two are used together.' },
  ],
  agent: [
    { kind: 'workflows', when: 'The steps are known in advance and must run the same way every time.' },
    { kind: 'gemini', when: 'One prompt and one answer are enough.' },
    { kind: 'run', when: 'You want to host the agent code in your own container.' },
  ],
  docai: [{ kind: 'gemini', when: 'You want to ask free-form questions about a document, or its layout varies a lot.' }],
  run: [
    { kind: 'functions', when: 'The code is one short handler that reacts to an event.' },
    { kind: 'gke', when: 'You need Kubernetes features, or many teams share one platform.' },
    { kind: 'gce', when: 'The software needs a full server or control of the operating system.' },
  ],
  functions: [
    { kind: 'run', when: 'The app has many routes, or runs steadily for most of the day.' },
    { kind: 'workflows', when: 'Several steps must run in order, with retries between them.' },
  ],
  gke: [
    { kind: 'run', when: 'You have a few services and do not want to operate a cluster.' },
    { kind: 'gce', when: 'The software does not run in containers.' },
  ],
  gce: [
    { kind: 'run', when: 'The app already runs in a container and keeps no state on the machine.' },
    { kind: 'gke', when: 'You run many containers and want them scheduled across machines.' },
  ],
  files: [
    { kind: 'storage', when: 'Apps read and write whole files over HTTPS, and you want the lowest price per GB.' },
    { kind: 'sql', when: 'Many writers change small pieces of the same data, which a shared file handles badly.' },
    { kind: 'memorystore', when: 'Servers only share short-lived values, such as sessions.' },
  ],
  storage: [
    { kind: 'files', when: 'Several machines need one shared folder, or the software expects ordinary file paths.' },
    { kind: 'firestore', when: 'You read and change small records by key.' },
    { kind: 'sql', when: 'The data is rows that you query, join and update.' },
    { kind: 'bigquery', when: 'You want to run SQL over a large amount of data.' },
  ],
  sql: [
    { kind: 'firestore', when: 'You look records up by key and need to scale without managing a server.' },
    { kind: 'bigquery', when: 'Queries scan millions of rows for reports.' },
    { kind: 'memorystore', when: 'The same reads repeat, and a short-lived copy is good enough.' },
  ],
  firestore: [
    { kind: 'sql', when: 'You need joins, or transactions across many tables.' },
    { kind: 'memorystore', when: 'The data can be lost, and reads must be as fast as possible.' },
    { kind: 'storage', when: 'Each item is a large file.' },
  ],
  memorystore: [
    { kind: 'firestore', when: 'The data must survive a failure.' },
    { kind: 'cdn', when: 'You are caching web pages or files for users, not data for your app.' },
  ],
  spark: [
    { kind: 'bigquery', when: 'The work can be said in SQL. A warehouse needs no job to look after.' },
    { kind: 'functions', when: 'Each file is small and can be handled by itself.' },
    { kind: 'run', when: 'One machine is enough for the data.' },
  ],
  bi: [
    { kind: 'bigquery', when: 'You write SQL yourself and need the rows, not a page of charts.' },
    { kind: 'agent', when: 'People ask questions in their own words, and each question is different.' },
    { kind: 'run', when: 'Customers use the charts inside your own app, with your own design.' },
  ],
  bigquery: [
    { kind: 'spark', when: 'The work needs code: complex rules, machine learning, or unusual file formats.' },
    { kind: 'bi', when: 'People should read the numbers without writing SQL. It draws what the warehouse answers.' },
    { kind: 'sql', when: 'An app makes many small reads and writes.' },
    { kind: 'storage', when: 'You only need to keep the files, not query them.' },
  ],
  pubsub: [
    { kind: 'tasks', when: 'Each message is a job for one worker, done at a pace you control.' },
    { kind: 'workflows', when: 'The steps must run in a set order, and you want to see the state of each run.' },
  ],
  scheduler: [
    { kind: 'tasks', when: 'Work should start when somebody asks for it, and wait its turn.' },
    { kind: 'pubsub', when: 'Work should start because something happened, such as a new file.' },
    { kind: 'workflows', when: 'Several steps depend on each other. A schedule can start the workflow.' },
  ],
  tasks: [
    { kind: 'pubsub', when: 'Several consumers each need their own copy of the event.' },
    { kind: 'workflows', when: 'One job has several steps that depend on each other.' },
  ],
  workflows: [
    { kind: 'agent', when: 'The next step depends on judgement that a model has to make.' },
    { kind: 'tasks', when: 'Each job is a single step that needs a queue and retries.' },
    { kind: 'functions', when: 'The whole process fits in one short piece of code.' },
  ],
  lb: [
    { kind: 'cdn', when: 'Users are far away and many of them read the same content.' },
    { kind: 'apigw', when: 'Callers need API keys, quotas or token checks.' },
  ],
  dns: [
    { kind: 'lb', when: 'You want to spread requests over servers, or leave out a failed one at once. DNS answers are remembered for a while.' },
    { kind: 'cdn', when: 'Users are far away. DNS only names the address, and the content still comes from there.' },
  ],
  waf: [
    { kind: 'apigw', when: 'You want to check who the caller is and how often they may call.' },
    { kind: 'iam', when: 'The question is who may use a service, not whether a web request looks like an attack.' },
  ],
  cdn: [{ kind: 'lb', when: 'Responses are personal or change on every request, so caching does not help.' }],
  apigw: [
    { kind: 'lb', when: 'You only need to spread web traffic across healthy servers.' },
    { kind: 'functions', when: 'One function with its own web address is enough.' },
  ],
  iam: [{ kind: 'secret', when: 'You need to store a password or an API key for a system that does not use cloud identities.' }],
  secret: [{ kind: 'iam', when: 'The service accepts cloud identities, so there is no password to store.' }],
}
