import { peakRps } from './pricing'
import type { Traffic } from './pricing'
import type { Platform } from './platform'
import type { Graph, Kind } from './types'

export interface ReviewQuestion {
  topic: 'Security' | 'Reliability' | 'Cost' | 'Performance' | 'Operations'
  question: string
  why: string
}

/**
 * The questions an architect would ask about this design in a review. They
 * come from fixed rules about the design and the traffic, not from an AI
 * model, so the same design always gets the same questions.
 */
export function reviewDesign(p: Platform, g: Graph, t: Traffic): ReviewQuestion[] {
  const out: ReviewQuestion[] = []
  const has = (k: Kind) => g.nodes.some((n) => n.kind === k)
  const name = (k: Kind) => p.catalog[k].name
  const rps = peakRps(t)

  for (const n of g.nodes) {
    if ((n.kind === 'run' || n.kind === 'functions') && n.config.auth === 'public')
      out.push({ topic: 'Security', question: `${name(n.kind)} accepts calls from anyone on the internet. Is that intended, and what stops abuse?`, why: 'A public endpoint needs its own authentication, rate limits or a gateway in front.' })
    if ((n.kind === 'run' || n.kind === 'functions') && (n.config.minInstances ?? 0) === 0 && rps < 0.5)
      out.push({ topic: 'Performance', question: `At this traffic most requests to ${name(n.kind)} may start a new instance. Can your users accept that first slow response?`, why: 'Scale to zero saves money; a minimum instance avoids cold starts but is billed while idle.' })
    if (n.kind === 'sql' && !n.config.ha)
      out.push({ topic: 'Reliability', question: `${name('sql')} runs in one zone. What happens to orders if that zone fails?`, why: 'High availability keeps a standby in another zone; without it you restore from backup.' })
    if (n.kind === 'files' && !n.config.ha)
      out.push({ topic: 'Reliability', question: `${name('files')} keeps its files in one zone. What still works if that zone fails?`, why: 'Every machine that mounts the folder loses it at the same moment. A regional choice keeps the files in several zones, and backups cover mistakes.' })
    if (n.kind === 'memorystore' && n.config.tier !== 'standard' && rps > 50)
      out.push({ topic: 'Reliability', question: `If the cache restarts, can the database take about ${Math.round(rps)} requests a second on its own?`, why: 'A cache without a replica loses its data on failure, and every request falls through to the database.' })
    if (n.kind === 'gce' && rps > 20)
      out.push({ topic: 'Reliability', question: `One virtual machine takes about ${Math.round(rps)} requests a second at peak. How does it scale, and what happens when it is patched?`, why: 'A group of identical machines behind a load balancer scales and survives a single machine failing.' })
    if (n.kind === 'storage' && n.config.auth === 'public')
      out.push({ topic: 'Security', question: 'The bucket is readable by anyone. Does it hold only public files?', why: 'Time-limited signed URLs share private files without making the bucket public.' })
  }

  if (has('gemini') && !has('tasks') && rps > 5)
    out.push({ topic: 'Reliability', question: `Model calls run at up to ${Math.round(rps)} a second. What happens when you hit the model’s quota?`, why: 'Models have per-minute quotas. A queue with retries and backoff smooths bursts instead of failing them.' })
  if (has('gemini') && !has('vectorsearch') && !has('bigquery'))
    out.push({ topic: 'Performance', question: 'Where does the model get your company’s facts from?', why: 'Without retrieval (RAG), answers rely on the model alone and can be confidently wrong.' })
  if (has('scheduler'))
    out.push({ topic: 'Reliability', question: `${name('scheduler')} may start a job twice, or a run may fail. Does a second run change anything, and who notices a missing one?`, why: 'Write each run so that it replaces its own result, and set an alarm for the run that did not report success. A job that never started makes no error.' })
  if (has('waf') && g.nodes.some((n) => n.kind === 'waf' && n.config.onMatch === 'count'))
    out.push({ topic: 'Security', question: `${name('waf')} only counts matches. When will it start to block?`, why: 'Counting is right for testing new rules. As long as it stays on, attacks reach your app.' })
  if (has('bi') && g.nodes.some((n) => n.kind === 'bi' && n.config.cache !== 'hit') && rps > 1)
    out.push({ topic: 'Cost', question: `Every reader of ${name('bi')} causes queries. How fresh do the numbers have to be?`, why: 'A copy that is refreshed every hour answers all readers, and the data source is asked once.' })
  if ((has('agent') || has('gemini')) && !has('secret') && g.nodes.some((n) => n.kind === 'agent'))
    out.push({ topic: 'Security', question: 'Where do the agent’s tools keep their API keys?', why: 'Keys in code or environment files leak; a secret store with per-identity access does not.' })
  if (!g.nodes.some((n) => n.kind === 'lb' || n.kind === 'apigw' || n.kind === 'cdn') && g.nodes.some((n) => n.kind === 'run' || n.kind === 'gce' || n.kind === 'gke'))
    out.push({ topic: 'Security', question: 'Requests reach compute directly. Where do you terminate TLS, filter attacks and route by path?', why: 'A load balancer or API gateway in front adds a web application firewall, routing and one stable address.' })
  if (rps > 200 && !has('cdn'))
    out.push({ topic: 'Cost', question: `At about ${Math.round(rps)} requests a second, which responses could a CDN serve instead of your backend?`, why: 'Serving cacheable responses from the edge cuts latency and backend cost.' })
  if (g.nodes.filter((n) => n.kind !== 'client').length > 3 && has('client') && !has('pubsub') && !has('tasks'))
    out.push({ topic: 'Reliability', question: 'Every call in this design waits for the next one. Which steps could run in the background instead?', why: 'A queue or topic lets slow work happen after the user gets a response, and retries failures.' })
  out.push({ topic: 'Operations', question: 'How will you know this design is failing before your users tell you?', why: 'Decide on logs, metrics and alerts for each component as part of the design, not after launch.' })
  return out
}
