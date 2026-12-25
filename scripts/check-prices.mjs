/**
 * Compares every price in src/explorer/pricing.ts with the provider's own live
 * price list, and says when a newer model or machine is on sale.
 *
 *   npm run check-prices               report only
 *   npm run check-prices -- aws        one cloud only: gcp, aws or azure
 *   npm run check-prices -- --write    also save changed prices and today's date
 *
 * Exit code 1: a price changed, a newer version is on sale, or a price has no
 * check here. Exit code 2: a list could not be read. A price that cannot be
 * read is never changed. Reads public lists only; no key or account is needed.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { PRICE_BOOK } from '../src/explorer/pricing.ts'

const BOOK = new URL('../src/explorer/pricing.ts', import.meta.url)
const WRITE = process.argv.includes('--write')
const ASKED = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const unknown = ASKED.find((a) => !(a in PRICE_BOOK))
if (unknown) {
  console.error(`No cloud called "${unknown}". Use ${Object.keys(PRICE_BOOK).join(', ')}.`)
  process.exit(1)
}
const wanted = (platform) => ASKED.length === 0 || ASKED.includes(platform)
const TODAY = new Date().toISOString().slice(0, 10)

/* ------------------------------------------------------------- Reading */

/** Each address is read once, however many prices come from it. */
const pages = new Map()
function read(url, parse, until) {
  if (!pages.has(url)) pages.set(url, load(url, until).then(parse))
  return pages.get(url)
}

/** Eight downloads at a time: many more and connections start to fail. */
let free = 8
const queue = []
async function inTurn(job) {
  if (free > 0) free--
  else await new Promise((go) => queue.push(go))
  try {
    return await job()
  } finally {
    const next = queue.shift()
    if (next) next()
    else free++
  }
}

/** Google sends a compressed page, a twentieth of the size, only to clients that name gzip here. */
const HEADERS = { 'user-agent': 'Mozilla/5.0 (gzip)' }

/** The page's text. With `until`, reading stops soon after that text appears. */
async function text(res, until) {
  if (!until) return res.text()
  const decoder = new TextDecoder()
  let all = ''
  for await (const part of res.body) {
    all += decoder.decode(part, { stream: true })
    const at = all.indexOf(until)
    if (at >= 0 && all.length > at + 5000) break
  }
  return all
}

async function load(url, until, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      return await inTurn(async () => {
        const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(90_000) })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return text(res, until)
      })
    } catch (e) {
      if (i === tries) throw new Error(`${e.message} from ${new URL(url).host}`, { cause: e })
      await new Promise((done) => setTimeout(done, 1500 * i))
    }
  }
}

const one = (found, what) => {
  const prices = [...new Set(found)]
  if (prices.length !== 1) throw new Error(prices.length ? `${prices.length} different prices for ${what}` : `${what} is not in the list`)
  return prices[0]
}

/** The first price above zero, so units that are free or included are passed over. */
const firstPaid = (tiers) => tiers.filter((t) => t.usd > 0).sort((a, b) => a.from - b.from)[0]?.usd

/** Google has no open price list, so its pricing pages are read as text. The first group is the price, for `per` units. */
const pageText = (html) =>
  html
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/\s+/g, ' ')
const VM = 'products/compute/pricing/general-purpose'
const AI = 'vertex-ai/generative-ai/pricing'
/** The machine page is 35 MB because it repeats its tables for every region. N1 ends the first region, us-central1. */
const LAST = { [VM]: 'n1-standard-2' }
const googlePage = (path) => read(`https://cloud.google.com/${path}?hl=en`, pageText, LAST[path])
const google = (path, pattern, per = 1) => async () => {
  const found = (await googlePage(path)).match(pattern)
  if (!found) throw new Error(`the text around the price has changed on ${path}`)
  return Number(found[1]) / per
}

const awsList = (code) => read(`https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/${code}/current/us-east-1/index.json`, JSON.parse)
/** The price for one unit. `words` narrows it down when a usage type has several prices. */
const aws = (code, usage, words = /./) => async () => {
  const list = await awsList(code)
  const found = []
  for (const [sku, p] of Object.entries(list.products)) {
    if (p.attributes.usagetype !== usage) continue
    const tiers = Object.values(list.terms.OnDemand[sku] ?? {})
      .flatMap((term) => Object.values(term.priceDimensions))
      .filter((d) => words.test(d.description))
    if (tiers.length) found.push(firstPaid(tiers.map((d) => ({ from: Number(d.beginRange ?? 0), usd: Number(d.pricePerUnit.USD) / (d.unit === '1K tokens' ? 1000 : 1) }))))
  }
  return one(found, `${code} ${usage}`)
}
/** The small lists behind AWS's own pricing pages, for services whose full list is very large: pairs of a name and its details. */
const awsPage = (path) => read(`https://b0.p.awsstatic.com/pricing/2.0/meteredUnitMaps/${path}`, (t) => Object.entries(JSON.parse(t).regions['US East (N. Virginia)']))
const ec2List = () => awsPage('ec2/USD/current/ec2-ondemand-without-sec-sel/US%20East%20(N.%20Virginia)/Linux/index.json')
/** RDS storage prices have no names in the small list, only codes. This one is gp3 storage for a Single-AZ PostgreSQL instance. */
const RDS_GP3 = 'KYVYY29G957PKY3B.'
const rdsStorage = () => awsPage('rds/USD/current/rds-storage.json')
const rdsList = () => awsPage('rds/USD/current/rds-postgresql-ondemand.json')
const fromPage = (list, match) => async () => one((await list()).filter(([name, v]) => match(name, v)).map(([, v]) => Number(v.price)), String(match))

/** AWS lists Route 53 in no regional file, so its pricing page is read as text. */
const awsText = (path, pattern, per = 1) => async () => {
  const found = (await read(`https://aws.amazon.com/${path}`, pageText)).match(pattern)
  if (!found) throw new Error(`the text around the price has changed on ${path}`)
  return Number(found[1]) / per
}

const azureList = async (filter, region = 'eastus') => {
  const items = []
  let url = `https://prices.azure.com/api/retail/prices?$filter=${encodeURIComponent(`armRegionName eq '${region}' and priceType eq 'Consumption' and ${filter}`)}`
  while (url) {
    const page = await read(url, JSON.parse)
    items.push(...page.Items)
    url = page.NextPageLink
  }
  return items
}
const SCALE = { K: 1e3, M: 1e6 }
/** How many units "1M", "10K" or "1 GB/Month" stands for. */
const unitCount = (u) => {
  const m = u.match(/^(\d+)([KM])?/)
  return Number(m[1]) * (SCALE[m[2]] ?? 1)
}
/** The price for one unit of the meter whose "product | sku | meter" name matches. */
const azure = (filter, match, region) => async () => {
  const meters = new Map()
  for (const i of await azureList(filter, region)) {
    const name = `${i.productName} | ${i.skuName} | ${i.meterName}`
    if (match.test(name)) meters.set(name, [...(meters.get(name) ?? []), { from: i.tierMinimumUnits, usd: i.retailPrice / unitCount(i.unitOfMeasure) }])
  }
  return one([...meters.values()].map(firstPaid), `${filter} ${match}`)
}

/* ------------------------------------------- Where each price is listed */

const cloudRun = {
  cpu: google('run/pricing', /CPU \(per vCPU-second\) Active time \$([\d.]+)/),
  mem: google('run/pricing', /Memory \(per GiB-second\) Active time \$([\d.]+)/),
  req: google('run/pricing', /Requests \(per 1,000,000\) N\/A \$([\d.]+)/, 1e6),
}
const gcpVm = google(VM, /\bn4-standard-2 2 8 GiB \$([\d.]+)/)
const awsVm = fromPage(ec2List, (_, v) => v['Instance Type'] === 'm8i.large')
const azureVm = azure("armSkuName eq 'Standard_D2s_v7'", /Linux \| Standard_D2s_v7 \| Standard_D2s_v7$/)
const AZ_FUNCTIONS = "serviceName eq 'Functions'"
const AZ_APPS = "serviceName eq 'Azure Container Apps'"
const AZ_BUS = "serviceName eq 'Service Bus' and skuName eq 'Standard'"
const AZ_PG = "serviceName eq 'Azure Database for PostgreSQL'"
const AZ_BLOB = "serviceName eq 'Storage' and productName eq 'Blob Storage' and skuName eq 'Hot LRS'"
const AZ_FILES = "serviceName eq 'Storage' and productName eq 'Azure Files Provisioned v2'"
const LUNA = "contains(meterName,'luna')"

const LIVE = {
  gcp: {
    dns: {
      zone: google('dns/pricing', /Managed zones 0 month to 25 month \$([\d.]+) \/ 1 hour/),
      queries: google('dns/pricing', /Regular queries 0 count to 1,000,000,000 count \$([\d.]+) \/ 1,000,000 count/, 1e6),
    },
    waf: {
      policy: google('armor/pricing', /Security policies \$([\d.]+) \/ 1 hour/),
      rules: google('armor/pricing', / Rules \$([\d.]+) \/ 1 hour/),
      reqs: google('armor/pricing', /Requests \(globally scoped security policies\) \$([\d.]+) \/ 1,000,000 count/, 1e6),
    },
    scheduler: { jobs: google('scheduler/pricing', /93 count and above \$([\d.]+) \/ 31 count/) },
    spark: { dcu: google('dataproc-serverless/pricing', /Data Compute Unit \(standard\) \$([\d.]+)/) },
    run: cloudRun,
    functions: cloudRun,
    storage: {
      // The page lists storage by the hour; 730 hours make a month.
      stored: async () => (await google('storage/pricing', /Archive storage Rapid Cache storage \$([\d.]+) \/ 1 gibibyte hour/)()) * 730,
      reads: google('storage/pricing', /Free operations Standard storage \$[\d.]+ \$[\d.]+ \$([\d.]+)/, 1000),
    },
    files: {
      'regional-instance': google('filestore/pricing', /Regional On \$([\d.]+) \/ 1 hour/),
      'regional-stored': google('filestore/pricing', /Regional On \$[\d.]+ \/ 1 hour \$([\d.]+) \/ 1 gibibyte hour/),
      'regional-iops': google('filestore/pricing', /Regional On \$[\d.]+ \/ 1 hour \$[\d.]+ \/ 1 gibibyte hour \$([\d.]+) \/ 1 hour/),
      'zonal-instance': google('filestore/pricing', /Zonal On \$([\d.]+) \/ 1 hour/),
      'zonal-stored': google('filestore/pricing', /Zonal On \$[\d.]+ \/ 1 hour \$([\d.]+) \/ 1 gibibyte hour/),
      'zonal-iops': google('filestore/pricing', /Zonal On \$[\d.]+ \/ 1 hour \$[\d.]+ \/ 1 gibibyte hour \$([\d.]+) \/ 1 hour/),
    },
    pubsub: { bytes: google('pubsub/pricing', /Message Delivery Basic SKU for a billing account is free\. After that, the price is \$([\d.]+) per TiB/) },
    tasks: { ops: google('tasks/pricing', /1,000,000 count and above \$([\d.]+) \/ 1,000,000 count/, 1e6) },
    bigquery: { scan: google('bigquery/pricing', /Queries \(on-demand\) .{0,80}?1 tebibyte and above \$([\d.]+) \/ 1 tebibyte/) },
    secret: {
      versions: google('secret-manager/pricing', /active secret versions at \$([\d.]+):/),
      access: google('secret-manager/pricing', /Destroyed secret versions Free Access operations .{0,90}?10,000 count and above \$([\d.]+) \/ 10,000 count/, 1e4),
    },
    firestore: {
      reads: google('firestore/pricing', /Document Reads [\d,]+ \$([\d.]+) .{0,30}?per 100,000/, 1e5),
      writes: google('firestore/pricing', /Document Writes [\d,]+ \$([\d.]+) .{0,30}?per 100,000/, 1e5),
    },
    gce: { vm: gcpVm },
    gke: { cluster: google('kubernetes-engine/pricing', /flat cluster management fee of \$([\d.]+) per cluster per hour/), nodes: gcpVm },
    sql: {
      cpu: google('sql/pricing', / vCPUs \$([\d.]+) \/ 1 hour/),
      mem: google('sql/pricing', / Memory \$([\d.]+) \/ 1 gibibyte hour/),
      disk: google('sql/pricing', /SSD storage capacity \$([\d.]+) \/ 1 gibibyte hour/),
    },
    memorystore: { node: google('memorystore/docs/redis/pricing', /Basic M1 .{0,80}?M2 \(5 to 10 GiB\) 10 Gbps \$([\d.]+) \/ 1 gibibyte hour/) },
    gemini: {
      in: google(AI, /Gemini 3\.5 Flash-Lite Input \([^)]*\) Global \$([\d.]+)/, 1e6),
      out: google(AI, /Gemini 3\.5 Flash-Lite Input .{0,160}?Text output \([^)]*\) Global \$([\d.]+)/, 1e6),
    },
    embeddings: { in: google(AI, /Gemini Embedding \(price\/1,000 token\) Input Global Online requests \$([\d.]+)/, 1000) },
  },
  aws: {
    dns: {
      zone: awsText('route53/pricing/', /\$([\d.]+) per hosted zone per month for the first 25/),
      queries: awsText('route53/pricing/', /Standard Queries \$([\d.]+) per million queries/, 1e6),
    },
    // From 1 February 2027 AWS bills protected resources, not web ACLs and rules. These two then need new drivers in the book.
    waf: { policy: aws('awswaf', 'USE1-WebACLV2'), rules: aws('awswaf', 'USE1-RuleV2'), reqs: aws('awswaf', 'USE1-RequestV2-Tier1') },
    scheduler: { runs: aws('AWSEvents', 'USE1-ScheduledInvocation') },
    spark: { cpu: aws('ElasticMapReduce', 'USE1-EMR-SERVERLESS-vCPUHours'), mem: aws('ElasticMapReduce', 'USE1-EMR-SERVERLESS-MemoryGBHours') },
    functions: { req: aws('AWSLambda', 'Request'), mem: aws('AWSLambda', 'Lambda-GB-Second') },
    run: {
      cpu: async () => (await aws('AmazonECS', 'USE1-Fargate-vCPU-Hours:perCPU')()) / 3600,
      mem: async () => (await aws('AmazonECS', 'USE1-Fargate-GB-Hours')()) / 3600,
    },
    storage: { stored: aws('AmazonS3', 'TimedStorage-ByteHrs'), reads: aws('AmazonS3', 'Requests-Tier2') },
    files: { 'regional-stored': aws('AmazonEFS', 'USE1-TimedStorage-ByteHrs'), 'zonal-stored': aws('AmazonEFS', 'USE1-TimedStorage-Z-ByteHrs'), reads: aws('AmazonEFS', 'USE1-ETDataAccess-Bytes', /read/i) },
    pubsub: { reqs: aws('AmazonSNS', 'Requests-Tier1') },
    tasks: { reqs: aws('AWSQueueService', 'Requests-RBP') },
    gce: { vm: awsVm },
    gke: { cluster: aws('AmazonEKS', 'USE1-AmazonEKS-Hours:perCluster'), nodes: awsVm },
    sql: { node: fromPage(rdsList, (name, v) => v['Instance Type'] === 'db.m7i.large' && / Single-AZ /.test(name)), disk: fromPage(rdsStorage, (_, v) => v.rateCode?.startsWith(RDS_GP3)) },
    memorystore: { node: aws('AmazonElastiCache', 'NodeUsage:cache.m8g.large', /Valkey/) },
    gemini: { in: aws('AmazonBedrock', 'USE1-Nova2.0Lite-input-tokens-cross-region-global'), out: aws('AmazonBedrock', 'USE1-Nova2.0Lite-output-tokens-cross-region-global') },
    embeddings: { in: aws('AmazonBedrock', 'USE1-TitanEmbeddingV2-Text-input-tokens') },
    bigquery: { scan: aws('AmazonAthena', 'USE1-DataScannedInTB') },
    firestore: { reads: aws('AmazonDynamoDB', 'ReadRequestUnits'), writes: aws('AmazonDynamoDB', 'WriteRequestUnits') },
    secret: { secrets: aws('AWSSecretsManager', 'USE1-AWSSecretsManager-Secrets'), calls: aws('AWSSecretsManager', 'USE1-AWSSecretsManagerAPIRequest') },
  },
  azure: {
    dns: { zone: azure("serviceName eq 'Azure DNS' and skuName eq 'Public'", /\| Public Zone$/, 'Zone 1'), queries: azure("serviceName eq 'Azure DNS' and skuName eq 'Public'", /\| Public Queries$/, 'Zone 1') },
    scheduler: { cpu: azure(AZ_APPS, /Standard vCPU Active Usage$/), mem: azure(AZ_APPS, /Standard Memory Active Usage$/) },
    functions: { req: azure(AZ_FUNCTIONS, /On Demand Total Executions$/), mem: azure(AZ_FUNCTIONS, /On Demand Execution Time$/) },
    run: { cpu: azure(AZ_APPS, /Standard vCPU Active Usage$/), mem: azure(AZ_APPS, /Standard Memory Active Usage$/), req: azure(AZ_APPS, /\| Standard Requests$/) },
    storage: { stored: azure(AZ_BLOB, /Hot LRS Data Stored$/), reads: azure(AZ_BLOB, /Hot Read Operations$/) },
    files: { 'regional-stored': azure(AZ_FILES, /SSD ZRS Provisioned Storage$/), 'zonal-stored': azure(AZ_FILES, /SSD LRS Provisioned Storage$/) },
    tasks: {
      // The same meter is listed by the hour and by the month.
      base: async () => one((await azureList(AZ_BUS)).filter((i) => i.meterName === 'Standard Base Unit' && i.unitOfMeasure === '1/Month').map((i) => i.retailPrice), 'the Service Bus base charge'),
      ops: azure(AZ_BUS, /Standard Messaging Operations$/),
    },
    pubsub: { ops: azure("serviceName eq 'Event Grid'", /\| Standard Operations$/) },
    firestore: { rus: azure("serviceName eq 'Azure Cosmos DB' and contains(skuName,'RUs')", /^Azure Cosmos DB serverless \| RUs \| 1M RUs$/) },
    secret: { ops: azure("serviceName eq 'Key Vault' and skuName eq 'Standard'", /\| Operations$/) },
    gce: { vm: azureVm },
    gke: { cluster: azure("serviceName eq 'Azure Kubernetes Service'", /\| Standard Uptime SLA$/), nodes: azureVm },
    sql: { cpu: azure(AZ_PG, /Flexible Server General Purpose Dsv6 Series Compute \| vCore \| vCore$/), disk: azure(AZ_PG, /Flex Server Storage \| Storage \| Storage Data Stored$/) },
    memorystore: { node: azure("serviceName eq 'Redis Cache' and contains(skuName,'B5')", /Balanced \| B5 \| /) },
    gemini: { in: azure(LUNA, /\| 6-luna ShortCo Inp Std Gl 1M Tokens$/), out: azure(LUNA, /\| 6-luna ShortCo Opt Std Gl 1M Tokens$/) },
    embeddings: { in: azure("contains(meterName,'text-embedding')", /\| text-embedding-3-small-glbl Tokens$/) },
  },
}

/* ----------------------------------------------------- Newer versions */

const awsUsage = async (code) => Object.values((await awsList(code)).products).map((p) => p.attributes.usagetype)
const azureMeters = async (filter) => (await azureList(filter)).map((i) => i.meterName)

/** The version the book names, and every version of the same thing now on sale. The first group of each pattern is the version. */
const VERSIONS = [
  { what: 'Google small model', at: ['gcp', 'gemini'], book: /Gemini ([\d.]+) Flash-Lite/, names: async () => (await googlePage(AI)).match(/Gemini [\d.]+ Flash-Lite Input/g), live: /([\d.]+) Flash/ },
  { what: 'AWS small model', at: ['aws', 'gemini'], book: /Nova ([\d.]+) Lite/, names: () => awsUsage('AmazonBedrock'), live: /Nova([\d.]+)Lite-input/ },
  { what: 'Azure small model', at: ['azure', 'gemini'], book: /GPT-([\d.]+) luna/, names: () => azureMeters(LUNA), live: /^([\d.]+)[- ]luna/ },
  { what: 'AWS embedding model', at: ['aws', 'embeddings'], book: /Embeddings V(\d+)/, names: () => awsUsage('AmazonBedrock'), live: /TitanEmbeddingV(\d+)-Text-input-tokens$/ },
  { what: 'Azure embedding model', at: ['azure', 'embeddings'], book: /text-embedding-(\d+)-small/, names: () => azureMeters("contains(meterName,'text-embedding')"), live: /^text-embedding-(\d+)-small/ },
  { what: 'Google machine', at: ['gcp', 'gce'], book: /n(\d+)-standard-2/, names: async () => (await googlePage(VM)).match(/\bn\d+-standard-2 /g), live: /n(\d+)-/ },
  { what: 'AWS machine', at: ['aws', 'gce'], book: /m(\d+)i\.large/, names: async () => (await ec2List()).map(([, v]) => v['Instance Type']), live: /^m(\d+)i\.large$/ },
  { what: 'Azure machine', at: ['azure', 'gce'], book: /D2s v(\d+)/, names: async () => (await azureList("startswith(armSkuName,'Standard_D2s_v')")).map((i) => i.armSkuName), live: /^Standard_D2s_v(\d+)$/ },
  { what: 'AWS database', at: ['aws', 'sql'], book: /db\.m(\d+)i\.large/, names: async () => (await rdsList()).map(([, v]) => v['Instance Type']), live: /^db\.m(\d+)i\.large$/ },
  { what: 'Azure database', at: ['azure', 'sql'], book: /Dsv(\d+)/, names: async () => (await azureList(AZ_PG)).map((i) => i.productName), live: /Flexible Server General Purpose Dsv(\d+) Series/ },
  { what: 'AWS cache', at: ['aws', 'memorystore'], book: /cache\.m(\d+)g\.large/, names: () => awsUsage('AmazonElastiCache'), live: /^NodeUsage:cache\.m(\d+)g\.large$/ },
]

/* ------------------------------------------------------------- Checks */

const same = (a, b) => Math.abs(a - b) <= Math.abs(b) * 0.001

async function checkPrice(platform, kind, driver) {
  const { price } = driver
  const at = `${platform} ${kind} ${driver.id}`
  const live = LIVE[platform][kind]?.[driver.id]
  if (!live) return { at, price, state: 'unlisted', why: 'has no check in scripts/check-prices.mjs' }
  try {
    const usd = (await live()) * price.per
    if (!(usd > 0)) throw new Error('the list gives no price above zero')
    return { at, price, usd: Number(usd.toPrecision(6)), state: same(usd, price.usd) ? 'same' : 'changed' }
  } catch (e) {
    return { at, price, state: 'unread', why: e.message }
  }
}

async function checkVersion({ what, at: [platform, kind], book, names, live }) {
  try {
    const now = Number(PRICE_BOOK[platform][kind][0].price.region.match(book)[1])
    const found = [...new Set(((await names()) ?? []).map((n) => Number(n?.match(live)?.[1])).filter(Boolean))]
    if (!found.includes(now)) return { what, state: 'changed', why: `version ${now} is not listed any more. On sale: ${found.join(', ') || 'none found'}` }
    const newest = Math.max(...found)
    return newest > now ? { what, state: 'changed', why: `version ${newest} is on sale; the book uses ${now}` } : { what, state: 'same' }
  } catch (e) {
    return { what, state: 'unread', why: e.message }
  }
}

/** Saves the price and today's date on the price's own line, found by its unit, region and old price. */
function save(text, { price, usd, state }) {
  const plain = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const line = new RegExp(`(usd: )([\\d._]+)(, per: [\\d_]+, unit: '${plain(price.unit)}', region: '${plain(price.region)}', source: \\w+, checked: ')[\\d-]+`, 'g')
  return text.replace(line, (all, start, old, rest) => (Number(old.replaceAll('_', '')) === price.usd ? `${start}${state === 'changed' ? usd : old}${rest}${TODAY}` : all))
}

const prices = await Promise.all(
  Object.entries(PRICE_BOOK).filter(([platform]) => wanted(platform)).flatMap(([platform, kinds]) => Object.entries(kinds).flatMap(([kind, drivers]) => drivers.filter((d) => d.price).map((d) => checkPrice(platform, kind, d)))),
)
const versions = await Promise.all(VERSIONS.filter((v) => wanted(v.at[0])).map(checkVersion))

for (const r of prices) {
  if (r.state === 'changed') console.log(`CHANGED   ${r.at}: $${r.price.usd} is now $${r.usd} per ${r.price.per} ${r.price.unit} (${r.price.region})`)
  if (r.state === 'unlisted') console.log(`NO CHECK  ${r.at}: ${r.why}`)
  if (r.state === 'unread') console.log(`NOT READ  ${r.at}: ${r.why}`)
}
for (const v of versions) if (v.state !== 'same') console.log(`${v.state === 'unread' ? 'NOT READ' : 'NEWER   '}  ${v.what}: ${v.why}`)

const matching = (list) => `${list.filter((r) => r.state === 'same').length} of ${list.length}`
console.log(`${matching(prices)} prices and ${matching(versions)} versions match the providers' lists.`)

if (WRITE) {
  const before = await readFile(BOOK, 'utf8')
  const after = prices.filter((r) => r.usd).reduce(save, before)
  if (after !== before) await writeFile(BOOK, after)
  console.log(after === before ? 'Nothing to save.' : "Saved the prices that were read, with today's date. Review the change, and any note that names a price, before committing.")
}

const any = (...states) => [...prices, ...versions].some((r) => states.includes(r.state))
process.exitCode = any('changed', 'unlisted') ? 1 : any('unread') ? 2 : 0
