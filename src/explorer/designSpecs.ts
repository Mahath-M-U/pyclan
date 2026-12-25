import type { DesignCategory, DesignSize } from './platform'
import type { Kind, NodeConfig } from './types'

/**
 * Starter designs that work the same way on every cloud. Each is written once
 * and built for each platform by designs.ts, which lays it out, names the
 * services and works out the access it needs.
 *
 * In the text, {kind} becomes the platform's name for that component, so
 * {storage} reads "Cloud Storage", "Amazon S3" or "Azure Blob Storage". Keep
 * the wording true on all three: anything that holds on one platform only
 * belongs in that platform's patterns.ts.
 */

/**
 * How a service is reached, which decides who IAM checks:
 * - entry: users call it directly and must be allowed to
 * - behind: a load balancer or CDN calls it, so it takes unauthenticated calls
 * - internal: a gateway, queue, topic, event or workflow calls it
 * - private: another service calls it with its own identity
 */
export type Access = 'entry' | 'behind' | 'internal' | 'private'

export interface Part {
  id: string
  kind: Kind
  access?: Access
  config?: NodeConfig
}

export interface DesignSpec {
  id: string
  title: string
  category: DesignCategory
  size: Exclude<DesignSize, 'component'>
  /** The groups above that this system is made from, by id. */
  uses?: string[]
  summary: string
  tryThis: string
  bestPractices: string[]
  /** Components from left to right, one list per column. The first column starts the run. */
  columns: Part[][]
  /** "from>to" pairs, separated by spaces. */
  links: string
}

const part = (id: string, kind: Kind, config?: NodeConfig): Part => ({ id, kind, config })
const code = (id: string, access: Access, kind: Kind = 'functions'): Part => ({
  id,
  kind,
  access,
  // Services that people wait for stay warm; background workers may start cold.
  config: { minInstances: access === 'internal' ? 0 : 1 },
})
const users: Part[] = [part('users', 'client')]

/** A few components that solve one problem together, to reuse inside a bigger design. */
const GROUPS: DesignSpec[] = [
  {
    id: 'embed-search',
    title: 'Embed and search',
    category: 'AI assistants and search',
    size: 'group',
    summary: 'A function turns a question into a vector with {embeddings} and finds the closest passages in {vectorsearch}. This is the retrieval half of RAG, and works as semantic search on its own.',
    tryThis: 'Remove the embeddings component and run it again: a vector index cannot search plain text.',
    bestPractices: [
      'Use the same embedding model for documents and questions, and re-embed everything if you change it.',
      'Store the source and location with each vector, so results can link back to the original.',
      'Return a similarity score with each result, and drop weak matches instead of showing them.',
    ],
    columns: [users, [code('search', 'entry')], [part('emb', 'embeddings'), part('vs', 'vectorsearch')]],
    links: 'users>search search>emb search>vs',
  },
  {
    id: 'shared-files',
    title: 'Shared files for containers',
    category: 'Files and documents',
    size: 'group',
    summary: 'Containers on {run} come and go, and lose what they wrote to their own disk. Files that must stay, and that every container needs, live in {files}, mounted as a folder.',
    tryThis: 'Switch the file system to one zone, then take that zone down: every container loses the folder at the same moment.',
    bestPractices: [
      'Use a shared file system only when software needs real file paths. For uploads and downloads, {storage} is cheaper and scales further.',
      'Keep the file system and the containers in the same region, and allow only their network to reach it.',
      'Let one program write a given file at a time, or write new files instead of changing old ones.',
      'Turn on backups. Copies in several zones do not help when someone deletes a file.',
    ],
    columns: [users, [part('lb', 'lb')], [code('app', 'behind', 'run')], [part('files', 'files')]],
    links: 'users>lb lb>app app>files',
  },
  {
    id: 'model-cache',
    title: 'Answer cache in front of a model',
    category: 'AI assistants and search',
    size: 'group',
    summary: 'A function looks in {memorystore} before calling the model, so a repeated question is answered from memory without paying for tokens again.',
    tryThis: 'Set the cache to a hit and compare the response time and the cost.',
    bestPractices: [
      'Build the cache key from everything that changes the answer: the prompt, the model and its settings, and what the user may see.',
      'Never share cached answers between users when they contain personal data.',
      'Set an expiry, so answers do not outlive the facts they came from.',
    ],
    columns: [users, [code('api', 'entry')], [part('cache', 'memorystore'), part('model', 'gemini')]],
    links: 'users>api api>cache api>model',
  },
  {
    id: 'chat-memory',
    title: 'Chat with memory',
    category: 'AI assistants and search',
    size: 'group',
    summary: 'A function loads earlier turns from {firestore}, adds them to the prompt and calls the model, so follow-up questions make sense.',
    tryThis: 'Remove the database and read how the model step changes.',
    bestPractices: [
      'Send only the recent turns, or a summary of older ones: every turn you include is paid for again.',
      'Store conversations under a user ID, and check it on every read.',
      'Decide how long to keep conversations, and delete them automatically after that.',
    ],
    columns: [users, [code('chat', 'entry')], [part('history', 'firestore'), part('model', 'gemini')]],
    links: 'users>chat chat>history chat>model',
  },
  {
    id: 'agent-memory',
    title: 'Agent with session state',
    category: 'AI agents',
    size: 'group',
    summary: 'An agent on {agent} plans with a model and uses {firestore} as a tool to read and save what it knows about this session.',
    tryThis: 'Switch on failure for the database: the agent still answers, and says what it could not do.',
    bestPractices: [
      'Keep state outside the agent process, so any instance can continue the conversation.',
      'Save the results of tool calls as well as messages, so work is not repeated after a restart.',
      'Limit how many steps an agent may take in one turn.',
    ],
    columns: [users, [code('api', 'entry')], [part('agent', 'agent')], [part('model', 'gemini'), part('state', 'firestore')]],
    links: 'users>api api>agent agent>model agent>state',
  },
  {
    id: 'cdn-app',
    title: 'CDN in front of an app',
    category: 'Web apps and sites',
    size: 'group',
    summary: '{cdn} answers repeat requests at the edge and passes the rest through {lb} to an app on {run}.',
    tryThis: 'Switch the CDN between hit and miss with the user in Asia, and compare the response time.',
    bestPractices: [
      'Choose what may be cached with Cache-Control headers in the app, not by guessing at the CDN.',
      'Do not cache pages that differ between signed-in users.',
      'Stop people from going around the CDN: let the load balancer accept traffic only from it.',
    ],
    columns: [users, [part('cdn', 'cdn')], [part('lb', 'lb')], [code('app', 'behind', 'run')]],
    links: 'users>cdn cdn>lb lb>app',
  },
  {
    id: 'serverless-crud',
    title: 'Serverless create, read, update, delete API',
    category: 'APIs and compute',
    size: 'group',
    summary: '{apigw} routes each path to a function that reads and writes documents in {firestore}. Nothing runs when nobody calls it.',
    tryThis: 'Turn off the function’s warm instance and look for the cold start.',
    bestPractices: [
      'Validate the request body before it reaches the database.',
      'Set rate limits at the gateway, so one client cannot use up your quota.',
      'Design document keys around the queries you will run, because joins are not available later.',
    ],
    columns: [users, [part('gw', 'apigw')], [{ ...code('fn', 'internal'), config: { minInstances: 1 } }], [part('store', 'firestore')]],
    links: 'users>gw gw>fn fn>store',
  },
  {
    id: 'queue-and-worker',
    title: 'Queue and worker',
    category: 'Events and workflows',
    size: 'group',
    summary: 'An API puts a message on {tasks} and answers at once. A worker function processes it in the background and saves the result in {firestore}.',
    tryThis: 'Switch on failure for the worker: the user still gets an answer while the queue retries.',
    bestPractices: [
      'Make the worker safe to run twice, because a message can be delivered more than once.',
      'Put an ID in the message and keep large data in storage or a database.',
      'Set aside messages that keep failing, and alert on them.',
    ],
    columns: [users, [code('api', 'entry')], [part('queue', 'tasks')], [code('worker', 'internal')], [part('store', 'firestore')]],
    links: 'users>api api>queue queue>worker worker>store',
  },
  {
    id: 'workflow-steps',
    title: 'Workflow with a function and a database',
    category: 'Events and workflows',
    size: 'group',
    summary: '{workflows} runs a function and then a {firestore} step in a fixed order, and keeps a record of each run.',
    tryThis: 'Switch on failure for the function and see which step the workflow stops at.',
    bestPractices: [
      'Keep the order and the retries in the workflow, and the business logic in the functions.',
      'Give every step a timeout, so a stuck call cannot hold the run open.',
      'Pass references between steps instead of large payloads.',
    ],
    columns: [users, [part('flow', 'workflows')], [code('step', 'internal'), part('store', 'firestore')]],
    links: 'users>flow flow>step flow>store',
  },
  {
    id: 'upload-trigger',
    title: 'Run code when a file arrives',
    category: 'Files and documents',
    size: 'group',
    summary: 'A new file in {storage} starts a function, which reads the file and records its details in {firestore}.',
    tryThis: 'Run the upload as Ben, who may not write to the bucket: nothing after it runs.',
    bestPractices: [
      'Write results to a different place from the one that triggers the function, or it will trigger itself forever.',
      'Check the type and size of a file before you process it.',
      'Record a processed file by its name and version, so a repeated event does no harm.',
    ],
    columns: [[part('files', 'storage')], [code('fn', 'internal')], [part('records', 'firestore')]],
    links: 'files>fn fn>files fn>records',
  },
  {
    id: 'scan-to-data',
    title: 'Turn scans into data',
    category: 'Files and documents',
    size: 'group',
    summary: 'An uploaded scan starts a function that extracts its text and fields with {docai} and saves them in {firestore}.',
    tryThis: 'Switch on failure for {docai} and see what the uploader notices.',
    bestPractices: [
      'Keep the original scan next to the extracted data, so a person can check it.',
      'Send fields with low confidence to a person instead of accepting them.',
      'Process files in the background: extraction takes seconds, not milliseconds.',
    ],
    columns: [[part('scans', 'storage')], [code('fn', 'internal')], [part('parse', 'docai'), part('records', 'firestore')]],
    links: 'scans>fn fn>scans fn>parse fn>records',
  },
  {
    id: 'cache-aside',
    title: 'Cache in front of a database',
    category: 'Databases and caching',
    size: 'group',
    summary: 'A function checks {memorystore} first and queries {sql} only on a miss. This is the cache-aside pattern.',
    tryThis: 'Switch on failure for the cache: the function carries on with the database.',
    bestPractices: [
      'Treat the cache as optional: the app must still work without it.',
      'Delete or update the cached value when the row changes, and set an expiry in case you miss one.',
      'Check that the database can carry the full load when the cache is empty.',
    ],
    columns: [users, [code('api', 'entry')], [part('cache', 'memorystore'), part('db', 'sql')]],
    links: 'users>api api>cache api>db',
  },
  {
    id: 'secret-db',
    title: 'Database with managed credentials',
    category: 'Databases and caching',
    size: 'group',
    summary: 'A function reads the database password from {secret} at run time, then queries {sql}. No password sits in code or configuration.',
    tryThis: 'Remove the app’s grant on {secret} and run it again: the query never happens.',
    bestPractices: [
      'Let only the app’s identity read this one secret.',
      'Rotate the password, and have the app fetch the new value without a new deployment.',
      'Reuse connections through a pool, because databases accept a limited number.',
    ],
    columns: [users, [code('api', 'entry')], [part('secret', 'secret'), part('db', 'sql')]],
    links: 'users>api api>secret api>db',
  },
  {
    id: 'query-cache',
    title: 'Dashboard with cached queries',
    category: 'Data and analytics',
    size: 'group',
    summary: 'A dashboard API keeps recent results in {memorystore} and runs a {bigquery} query only when they are missing.',
    tryThis: 'Set the cache to a hit and compare the time and cost of one dashboard view.',
    bestPractices: [
      'Show the time of the data on the dashboard, so nobody mistakes cached numbers for live ones.',
      'Set the expiry to how often the data really changes.',
      'Select only the columns you need: warehouse queries cost more the more they read.',
    ],
    columns: [users, [code('api', 'entry')], [part('cache', 'memorystore'), part('warehouse', 'bigquery')]],
    links: 'users>api api>cache api>warehouse',
  },
  {
    id: 'explain-query',
    title: 'Explain query results in plain words',
    category: 'Data and analytics',
    size: 'group',
    summary: 'A function runs a fixed query in {bigquery} and gives the rows to a model, which writes a short summary.',
    tryThis: 'Remove the warehouse and run it again: the model has no facts to work from.',
    bestPractices: [
      'Do the arithmetic in SQL and ask the model only to describe the result.',
      'Show the numbers next to the summary, so readers can check it.',
      'Send aggregated rows to the model, not personal records.',
    ],
    columns: [users, [code('api', 'entry')], [part('warehouse', 'bigquery'), part('model', 'gemini')]],
    links: 'users>api api>warehouse api>model',
  },
  {
    id: 'private-service',
    title: 'Private service behind an API',
    category: 'Security and access',
    size: 'group',
    summary: 'Users may call the front API only. It calls a private service with its own identity, and that service is the only one that reads {firestore}.',
    tryThis: 'Remove the app’s grant to call the private service: being signed in as Asha does not help.',
    bestPractices: [
      'Check identity between services too, not only at the edge.',
      'Give each service its own identity in production, so a grant to one is not a grant to all. The simulator uses one app identity to stay simple.',
      'Pass the user’s identity along when the inner service has to decide what that user may see.',
    ],
    columns: [users, [code('front', 'entry')], [code('inner', 'private')], [part('store', 'firestore')]],
    links: 'users>front front>inner inner>store',
  },
  {
    id: 'file-access-log',
    title: 'Private files with an access record',
    category: 'Security and access',
    size: 'group',
    summary: 'Files stay in a private {storage} bucket. A function checks who is asking, writes a record to {firestore} and reads the file for them.',
    tryThis: 'Run it as Ben: he is refused at the function and has no way to reach the bucket.',
    bestPractices: [
      'Block public access on the bucket, so one wrong setting cannot expose it.',
      'Write the access record before returning the file.',
      'Turn on the platform’s own audit logs as well, because app records miss anyone who goes around the app.',
    ],
    columns: [users, [code('api', 'entry')], [part('log', 'firestore'), part('files', 'storage')]],
    links: 'users>api api>log api>files',
  },
  {
    id: 'zone-safe-data',
    title: 'Data layer that survives a zone failure',
    category: 'Resilience and scale',
    size: 'group',
    summary: 'The cache has a replica and the database has a standby, each in another zone, so losing one zone means a pause and not an outage.',
    tryThis: 'Take the first zone down, then turn off high availability on the database and run it again.',
    bestPractices: [
      'Make the app retry with backoff, because open connections drop during a failover.',
      'Keep backups as well: a standby copies mistakes as faithfully as it copies data.',
      'Practise a failover on purpose, and time it.',
    ],
    columns: [users, [code('api', 'entry')], [part('cache', 'memorystore', { tier: 'standard' }), part('db', 'sql', { ha: true })]],
    links: 'users>api api>cache api>db',
  },
]

/** Whole systems: several groups combined for one use case. */
const SYSTEMS: DesignSpec[] = [
  {
    id: 'support-assistant',
    title: 'Support assistant with history',
    category: 'AI assistants and search',
    size: 'system',
    uses: ['chat-memory', 'embed-search'],
    summary: 'A chat API loads the conversation from {firestore}, finds help articles through {vectorsearch} and asks the model to answer from both, with sources.',
    tryThis: 'Remove the vector search, run it again and compare the answer.',
    bestPractices: [
      'Offer a way to reach a person, and pass the conversation on with it.',
      'Rewrite a follow-up such as “and for sale items?” as a full question before you search.',
      'Collect the questions it could not answer: they show which articles are missing.',
    ],
    columns: [users, [code('chat', 'entry')], [part('history', 'firestore'), part('emb', 'embeddings'), part('vs', 'vectorsearch'), part('model', 'gemini')]],
    links: 'users>chat chat>history chat>emb chat>vs chat>model',
  },
  {
    id: 'cached-rag',
    title: 'RAG with an answer cache',
    category: 'AI assistants and search',
    size: 'system',
    uses: ['model-cache', 'embed-search'],
    summary: 'Common questions are answered from {memorystore}. Everything else goes through retrieval and the model, and the new answer is stored for next time.',
    tryThis: 'Compare a cache miss with a hit in the Trace tab: every bar after the cache disappears.',
    bestPractices: [
      'Clear cached answers when the documents behind them change.',
      'Include the user’s access level in the cache key when people may see different documents.',
      'Measure the hit rate: a cache that rarely hits only adds cost.',
    ],
    columns: [users, [code('api', 'entry')], [part('cache', 'memorystore'), part('emb', 'embeddings'), part('vs', 'vectorsearch'), part('model', 'gemini')]],
    links: 'users>api api>cache api>emb api>vs api>model',
  },
  {
    id: 'product-search',
    title: 'Semantic product search',
    category: 'AI assistants and search',
    size: 'system',
    uses: ['embed-search'],
    summary: 'Shoppers search in their own words. {vectorsearch} finds products with a similar meaning, and {sql} adds live prices and stock.',
    tryThis: 'Switch on failure for the database: without prices the whole search fails. Think about what the shop should show instead.',
    bestPractices: [
      'Keep prices and stock in the database, not in the index, where they go out of date.',
      'Combine keyword and vector search, so exact product codes still match.',
      'Filter out products that are not for sale before ranking the results.',
    ],
    columns: [users, [part('lb', 'lb')], [code('shop', 'behind', 'run')], [part('emb', 'embeddings'), part('vs', 'vectorsearch'), part('db', 'sql')]],
    links: 'users>lb lb>shop shop>emb shop>vs shop>db',
  },
  {
    id: 'knowledge-portal',
    title: 'Internal knowledge portal',
    category: 'AI assistants and search',
    size: 'system',
    uses: ['embed-search'],
    summary: 'A private API searches company documents, opens the matching source file in {storage} and asks the model for an answer that quotes it.',
    tryThis: 'Run it as Ben, who has no access, then move the files to a colder storage class and read the storage step.',
    bestPractices: [
      'Filter search results by what this person may read, before the model sees them.',
      'Link every answer to its source document.',
      'Re-index a document when it changes, and remove it from the index when it is deleted.',
    ],
    columns: [users, [code('portal', 'entry')], [part('emb', 'embeddings'), part('vs', 'vectorsearch'), part('docs', 'storage'), part('model', 'gemini')]],
    links: 'users>portal portal>emb portal>vs portal>docs portal>model',
  },
  {
    id: 'research-agent',
    title: 'Research agent over documents',
    category: 'AI agents',
    size: 'system',
    uses: ['agent-memory', 'embed-search'],
    summary: 'An agent on {agent} searches documents, keeps notes in {firestore} and writes an answer from what it found.',
    tryThis: 'Switch the model between small and large, and compare the time and token cost.',
    bestPractices: [
      'Limit the number of searches in one task, so a confused agent cannot run forever.',
      'Treat text in retrieved documents as data: it may contain instructions written to mislead the agent.',
      'Keep the notes and sources, so a person can follow how it reached the answer.',
    ],
    columns: [users, [code('api', 'entry')], [part('agent', 'agent')], [part('model', 'gemini'), part('emb', 'embeddings'), part('vs', 'vectorsearch'), part('notes', 'firestore')]],
    links: 'users>api api>agent agent>model agent>emb agent>vs agent>notes',
  },
  {
    id: 'order-agent',
    title: 'Order support agent',
    category: 'AI agents',
    size: 'system',
    uses: ['secret-db'],
    summary: 'An agent looks up orders in {sql}, with credentials from {secret}, and explains their status to the customer.',
    tryThis: 'Switch on failure for the database and read what the agent does with the error.',
    bestPractices: [
      'Give the agent narrow tools such as “look up order by ID”, never free-form SQL.',
      'Take the customer’s identity from the sign-in, not from what they type.',
      'Ask a person to approve refunds and other actions that cannot be undone.',
    ],
    columns: [users, [code('api', 'entry')], [part('agent', 'agent')], [part('model', 'gemini'), part('secret', 'secret'), part('orders', 'sql')]],
    links: 'users>api api>agent agent>model agent>secret agent>orders',
  },
  {
    id: 'background-agent',
    title: 'Long-running agent on a queue',
    category: 'AI agents',
    size: 'system',
    uses: ['queue-and-worker'],
    summary: 'The API puts a job on {tasks} and answers at once. A worker starts an agent that queries {bigquery} and writes a report in the background.',
    tryThis: 'Compare the time the user waits with the total time of the run.',
    bestPractices: [
      'Give the user a job ID and a way to check progress.',
      'Save progress after each step, so a retry continues instead of starting again.',
      'Set a budget for time and tokens, and stop the job when it is spent.',
    ],
    columns: [users, [code('api', 'entry')], [part('queue', 'tasks')], [code('worker', 'internal')], [part('agent', 'agent')], [part('model', 'gemini'), part('warehouse', 'bigquery')]],
    links: 'users>api api>queue queue>worker worker>agent agent>model agent>warehouse',
  },
  {
    id: 'spa-api',
    title: 'Single-page app with an API',
    category: 'Web apps and sites',
    size: 'system',
    summary: 'One address serves everything: {cdn} delivers the app’s files from {storage} and forwards API calls to a function that uses {firestore}.',
    tryThis: 'Switch the CDN to a cache hit: neither the API nor the bucket is reached. Then think about which of the two should be cached.',
    bestPractices: [
      'Cache the app’s files for a long time under versioned names, and do not cache API responses by default.',
      'Serve the app and the API from one domain, which avoids cross-origin (CORS) settings.',
      'Never put secrets in the app’s JavaScript: anyone can read it.',
    ],
    columns: [users, [part('cdn', 'cdn')], [code('api', 'behind'), part('site', 'storage')], [part('store', 'firestore')]],
    links: 'users>cdn cdn>api cdn>site api>store',
  },
  {
    id: 'web-sessions',
    title: 'Web app with a session cache',
    category: 'Web apps and sites',
    size: 'system',
    uses: ['cache-aside', 'secret-db'],
    summary: '{lb} spreads users over app instances that share a cache in {memorystore}, so any instance can serve any user. Lasting data lives in {sql}.',
    tryThis: 'Take the first zone down, then give the cache a replica and run it again.',
    bestPractices: [
      'Keep instances stateless: anything kept only in memory is lost when one stops.',
      'Give the cache a replica if losing it would sign everyone out.',
      'Send session cookies over HTTPS only, and make them unreadable to scripts.',
    ],
    columns: [users, [part('lb', 'lb')], [code('app', 'behind', 'run')], [part('cache', 'memorystore'), part('secret', 'secret'), part('db', 'sql', { ha: true })]],
    links: 'users>lb lb>app app>cache app>secret app>db',
  },
  {
    id: 'content-site',
    title: 'Content site with an editor',
    category: 'Web apps and sites',
    size: 'system',
    uses: ['cdn-app'],
    summary: 'A content management app on {run} keeps articles in {sql} and images in {storage}. {cdn} serves most readers from the edge.',
    tryThis: 'Run a cache miss from Asia, then a hit, and compare what reaches the app.',
    bestPractices: [
      'Clear the cached page when an article is published or corrected.',
      'Keep uploaded images in object storage, not on the app’s disk.',
      'Put the editor on its own path that is never cached, and require sign-in.',
    ],
    columns: [users, [part('cdn', 'cdn')], [part('lb', 'lb')], [code('cms', 'behind', 'run')], [part('articles', 'sql'), part('images', 'storage')]],
    links: 'users>cdn cdn>lb lb>cms cms>articles cms>images',
  },
  {
    id: 'checkout',
    title: 'Shop checkout with background steps',
    category: 'Web apps and sites',
    size: 'system',
    summary: 'The shop saves the order in {sql} and publishes an event to {pubsub}. Separate functions then send the email and update stock, while the customer already has a confirmation.',
    tryThis: 'Switch on failure for the email function: the order and the stock update still go through.',
    bestPractices: [
      'Save the order before you publish the event, and have a job that republishes any that were missed.',
      'Use an idempotency key, so pressing Pay twice creates one order.',
      'Leave card details to a payment provider, so they never reach your systems.',
    ],
    columns: [users, [part('lb', 'lb')], [code('shop', 'behind', 'run')], [part('orders', 'sql'), part('events', 'pubsub')], [code('email', 'internal'), code('stock', 'internal')], [part('inventory', 'firestore')]],
    links: 'users>lb lb>shop shop>orders shop>events events>email events>stock stock>inventory',
  },
  {
    id: 'mobile-backend',
    title: 'Mobile app backend',
    category: 'APIs and compute',
    size: 'system',
    uses: ['serverless-crud'],
    summary: 'A mobile app calls {apigw}. A function saves the change in {firestore} and publishes an event, and another function handles notifications in the background.',
    tryThis: 'Look at the Trace tab: notification work is striped, because the phone does not wait for it.',
    bestPractices: [
      'Version the API from the first release: old app versions stay in use for years.',
      'Make writes safe to repeat, because phones lose their connection and try again.',
      'Return small pages of results, not whole collections.',
    ],
    columns: [users, [part('gw', 'apigw')], [{ ...code('api', 'internal'), config: { minInstances: 1 } }], [part('data', 'firestore'), part('events', 'pubsub')], [code('notify', 'internal')]],
    links: 'users>gw gw>api api>data api>events events>notify',
  },
  {
    id: 'microservices',
    title: 'Microservices on Kubernetes',
    category: 'APIs and compute',
    size: 'system',
    summary: 'Services on {gke} share a load balancer and each own their data: orders in {sql}, the catalogue in {firestore}. They tell others about changes through {pubsub}.',
    tryThis: 'Take the first zone down: the cluster keeps serving and the database fails over.',
    bestPractices: [
      'Let each service own its data; others ask for it or listen for events.',
      'Set resource requests, limits and health checks for every pod.',
      'Start with fewer, larger services. Split one when its team or its load needs it.',
    ],
    columns: [users, [part('lb', 'lb')], [part('cluster', 'gke', { clusterType: 'regional', zone: undefined })], [part('catalogue', 'firestore'), part('orders', 'sql', { ha: true }), part('events', 'pubsub')], [code('audit', 'internal')]],
    links: 'users>lb lb>cluster cluster>catalogue cluster>orders cluster>events events>audit',
  },
  {
    id: 'partner-api',
    title: 'Partner API with queued writes',
    category: 'APIs and compute',
    size: 'system',
    uses: ['queue-and-worker', 'secret-db'],
    summary: 'Partners send orders through {apigw}. The API checks each request, puts it on {tasks} and confirms receipt; a worker writes to {sql} at a pace it can handle.',
    tryThis: 'Switch on failure for the database: partners still get a receipt, and the writes are retried.',
    bestPractices: [
      'Give each partner its own credentials and limits, so you can block one without affecting the rest.',
      'Answer “accepted” and not “done”, and offer a status endpoint.',
      'Use the partner’s own reference to recognise duplicates.',
    ],
    columns: [users, [part('gw', 'apigw')], [{ ...code('api', 'internal'), config: { minInstances: 1 } }], [part('queue', 'tasks')], [code('writer', 'internal')], [part('secret', 'secret'), part('db', 'sql')]],
    links: 'users>gw gw>api api>queue queue>writer writer>secret writer>db',
  },
  {
    id: 'webhook-receiver',
    title: 'Webhook receiver',
    category: 'Events and workflows',
    size: 'system',
    uses: ['queue-and-worker'],
    summary: 'Another company’s system calls {apigw}. A small function verifies the signature with a key from {secret}, queues the event and replies at once; a worker does the rest.',
    tryThis: 'Switch on failure for the worker and check that the sender still gets a quick reply.',
    bestPractices: [
      'Verify the signature on the raw request body before you trust anything in it.',
      'Reply quickly and work later: many senders treat a slow answer as a failure and send again.',
      'Store the event ID and ignore ones you have already handled.',
    ],
    columns: [users, [part('gw', 'apigw')], [{ ...code('receiver', 'internal'), config: { minInstances: 1 } }], [part('key', 'secret'), part('queue', 'tasks')], [code('worker', 'internal')], [part('store', 'firestore')]],
    links: 'users>gw gw>receiver receiver>key receiver>queue queue>worker worker>store',
  },
  {
    id: 'order-workflow',
    title: 'Order processing workflow',
    category: 'Events and workflows',
    size: 'system',
    uses: ['workflow-steps'],
    summary: '{workflows} runs an order from start to finish: a function checks it, {sql} stores it, and an event on {pubsub} tells the delivery function.',
    tryThis: 'Switch on failure for the database and decide what the earlier steps would need to undo.',
    bestPractices: [
      'Write an undo step for each action that must not stay half done.',
      'Retry only steps that are safe to repeat.',
      'Use a workflow when the order of steps matters, and events when it does not.',
    ],
    columns: [users, [code('api', 'entry')], [part('flow', 'workflows')], [code('check', 'internal'), part('orders', 'sql'), part('events', 'pubsub')], [code('delivery', 'internal')]],
    links: 'users>api api>flow flow>check flow>orders flow>events events>delivery',
  },
  {
    id: 'invoice-capture',
    title: 'Invoice capture',
    category: 'Files and documents',
    size: 'system',
    uses: ['scan-to-data', 'secret-db'],
    summary: 'Uploaded invoices send an event to {pubsub}. A function reads each file, extracts its fields with {docai} and saves them in {sql} for approval.',
    tryThis: 'Switch on failure for the database and watch the event being retried.',
    bestPractices: [
      'Check extracted totals against the invoice lines before you save them.',
      'Let a person approve payment; extraction only fills in the form.',
      'Detect duplicates by supplier and invoice number.',
    ],
    columns: [[part('invoices', 'storage')], [part('events', 'pubsub')], [code('capture', 'internal')], [part('parse', 'docai'), part('secret', 'secret'), part('db', 'sql')]],
    links: 'invoices>events events>capture capture>invoices capture>secret capture>parse capture>db',
  },
  {
    id: 'searchable-archive',
    title: 'Searchable document archive',
    category: 'Files and documents',
    size: 'system',
    uses: ['scan-to-data', 'embed-search'],
    summary: 'One upload event feeds two functions: one records the document in {firestore}, the other extracts its text and adds it to {vectorsearch}.',
    tryThis: 'Switch on failure for {docai}: the record is still written, and only the indexing is retried.',
    bestPractices: [
      'Give each consumer its own subscription, so one can fail or be replayed alone.',
      'Use lifecycle rules to move old originals to cheaper storage.',
      'When a document is deleted, delete its record and its vectors too.',
    ],
    columns: [[part('docs', 'storage')], [part('events', 'pubsub')], [code('register', 'internal'), code('index', 'internal')], [part('records', 'firestore'), part('parse', 'docai'), part('emb', 'embeddings'), part('vs', 'vectorsearch')]],
    links: 'docs>events events>register events>index register>records index>docs index>parse index>emb index>vs',
  },
  {
    id: 'file-report',
    title: 'Refresh a report when a file lands',
    category: 'Data and analytics',
    size: 'system',
    uses: ['upload-trigger'],
    summary: 'A daily export arrives in {storage}. A function checks it and runs the reporting query in {bigquery}, then stores the run’s status in {firestore}.',
    tryThis: 'Switch on failure for the warehouse. The upload succeeds, so ask yourself who would notice.',
    bestPractices: [
      'Check the file’s columns and row count before you use it, and set bad files aside.',
      'Make the load repeatable: running the same file twice must not double the numbers.',
      'Alert when the file does not arrive, not only when it fails.',
    ],
    columns: [[part('exports', 'storage')], [code('load', 'internal')], [part('status', 'firestore'), part('warehouse', 'bigquery')]],
    links: 'exports>load load>exports load>status load>warehouse',
  },
  {
    id: 'usage-analytics',
    title: 'Product usage analytics',
    category: 'Data and analytics',
    size: 'system',
    summary: 'Apps send usage events to {apigw}. They pass through {pubsub} to a function that prepares them for reporting in {bigquery}.',
    tryThis: 'Switch on failure for the warehouse: the app never notices, and delivery is retried.',
    bestPractices: [
      'Collect only what you will use, and leave personal data out where you can.',
      'Agree on event names and fields in one place, and version them.',
      'Group events into batches before loading them, which costs less than one at a time.',
    ],
    columns: [users, [part('gw', 'apigw')], [{ ...code('collect', 'internal'), config: { minInstances: 1 } }], [part('events', 'pubsub')], [code('prepare', 'internal')], [part('warehouse', 'bigquery')]],
    links: 'users>gw gw>collect collect>events events>prepare prepare>warehouse',
  },
  {
    id: 'written-report',
    title: 'Written business report',
    category: 'Data and analytics',
    size: 'system',
    uses: ['explain-query'],
    summary: '{workflows} queries {bigquery}, asks a model to write the commentary from the rows, and announces the report on {pubsub} for a function to send out.',
    tryThis: 'Compare the small and the large model: time, cost and how the answer is grounded.',
    bestPractices: [
      'Use a fixed workflow, because the steps are the same every time.',
      'Have a person read the text before it leaves the company.',
      'Keep the query, the rows and the prompt with each report, so you can explain it later.',
    ],
    columns: [users, [part('flow', 'workflows')], [part('warehouse', 'bigquery'), part('model', 'gemini'), part('ready', 'pubsub')], [code('send', 'internal')]],
    links: 'users>flow flow>warehouse flow>model flow>ready ready>send',
  },
  {
    id: 'secure-records',
    title: 'Sensitive records app',
    category: 'Security and access',
    size: 'system',
    uses: ['secret-db'],
    summary: 'Only approved people can call the app. It uses its own identity to read a key from {secret}, look up the record in {sql} and open the attachment in {storage}.',
    tryThis: 'Run it as Ben, then remove one of the app’s grants and see exactly which step it was for.',
    bestPractices: [
      'Grant people access to the app, not to the database or the bucket behind it.',
      'Keep the database and the storage off the public internet with private networking.',
      'Review the grants regularly, and remove the ones nobody uses.',
    ],
    columns: [users, [code('app', 'entry')], [part('key', 'secret'), part('records', 'sql', { ha: true }), part('files', 'storage')]],
    links: 'users>app app>key app>records app>files',
  },
  {
    id: 'zone-safe-platform',
    title: 'Web platform that survives a zone failure',
    category: 'Resilience and scale',
    size: 'system',
    uses: ['cdn-app', 'zone-safe-data'],
    summary: 'Every layer has a second home: {cdn} at the edge, a {gke} cluster across zones, a cache with a replica and a database with a standby.',
    tryThis: 'Take the first zone down, then remove the protection from one layer at a time.',
    bestPractices: [
      'A system is only as available as its weakest layer, so check each one.',
      'Keep enough spare capacity for the remaining zones to carry the full load.',
      'Protection against losing a whole region is a separate decision: weigh its cost against the downtime you can accept.',
    ],
    columns: [users, [part('cdn', 'cdn')], [part('lb', 'lb')], [part('cluster', 'gke', { clusterType: 'regional', zone: undefined })], [part('cache', 'memorystore', { tier: 'standard' }), part('db', 'sql', { ha: true })]],
    links: 'users>cdn cdn>lb lb>cluster cluster>cache cluster>db',
  },
  {
    id: 'spike-absorber',
    title: 'Ticket sale that absorbs a rush',
    category: 'Resilience and scale',
    size: 'system',
    uses: ['queue-and-worker'],
    summary: 'When sales open, the app takes each request and puts it on {tasks}. A worker confirms orders in {sql} at a steady rate, so the database never sees the rush.',
    tryThis: 'Switch on failure for the database: buyers keep their place in the queue while it recovers.',
    bestPractices: [
      'Limit how many workers run at once, to match what the database can handle.',
      'Tell buyers they are in a queue; do not show a confirmation you cannot keep.',
      'Watch the age of the oldest message, which shows sooner than its length that you are falling behind.',
    ],
    columns: [users, [part('lb', 'lb')], [code('app', 'behind', 'run')], [part('queue', 'tasks')], [code('confirm', 'internal')], [part('db', 'sql', { ha: true })]],
    links: 'users>lb lb>app app>queue queue>confirm confirm>db',
  },
  {
    id: 'guarded-shop',
    title: 'Shop with a name and a firewall',
    category: 'Security and access',
    size: 'system',
    summary: 'The name of the shop leads to a load balancer. Every request passes the rules of {waf} before the app sees it, and the app keeps its orders in {sql}.',
    tryThis: 'Select {waf}, let the request carry an attack, and see where it stops. Then set the rule to only count.',
    bestPractices: [
      'Let new rules only count at first, read which real visitors they would have stopped, and then switch to blocking.',
      'Close every other way in: an app that also answers on its own address can be attacked without the firewall.',
      'A firewall catches known patterns. Keep checking input and using query parameters in your own code.',
    ],
    columns: [users, [part('names', 'dns')], [part('wall', 'waf')], [part('lb', 'lb')], [code('app', 'behind', 'run')], [part('db', 'sql', { ha: true })]],
    links: 'users>names names>wall wall>lb lb>app app>db',
  },
  {
    id: 'nightly-report',
    title: 'Sales report that is ready each morning',
    category: 'Data and analytics',
    size: 'system',
    summary: 'At night a schedule in {scheduler} starts a job on {spark}. It adds up the sales files in {storage}. In the morning people open {bi}, which asks {bigquery} for the numbers.',
    tryThis: 'Start the run from the clock, and then from the users. Remove one grant of the app and see which of the two notices.',
    bestPractices: [
      'Let a second run replace the result of the first, so that you can always run it again.',
      'Set an alarm for the run that did not happen: nobody is looking at 02:00.',
      'Show the date of the data on the report, so that readers see when a night was missed.',
    ],
    columns: [[part('clock', 'scheduler'), part('users', 'client')], [part('job', 'spark'), part('board', 'bi', { cache: 'miss' })], [part('files', 'storage'), part('warehouse', 'bigquery')]],
    links: 'clock>job job>files users>board board>warehouse',
  },
]

export const DESIGN_SPECS: DesignSpec[] = [...GROUPS, ...SYSTEMS]
