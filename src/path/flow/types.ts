/** One run of a workflow as a trace would record it, and what changes when a stage is taken out. The numbers are illustrative. */

export type SpanKind = 'agent' | 'llm' | 'embedding' | 'retrieval' | 'rerank' | 'tool' | 'memory' | 'guard' | 'human' | 'queue' | 'db' | 'http' | 'code'
export type Status = 'ok' | 'degraded' | 'error' | 'skipped' | 'removed'

/** A part of the context window. */
export interface Segment {
  part: 'system' | 'tools' | 'history' | 'retrieved' | 'user' | 'output'
  tokens: number
  text?: string
}

export interface Write {
  store: 'short-term' | 'long-term' | 'state' | 'index' | 'database' | 'queue' | 'log'
  key: string
  value: string
}

/** What a span does when something it needs is missing or degraded. */
export interface Without {
  /** What it was sent instead, when that differs from the whole run. */
  input?: string[]
  output: string[]
  note: string
  status: 'degraded' | 'error' | 'skipped'
  ms?: number
  tokens?: { in: number; out: number }
  writes?: Write[]
}

export interface SpanDef {
  id: string
  /** Position in the stages of the flow. */
  stage: number
  /** Position in the parts of the stage, for the tile that lights up in the diagram. */
  tile?: number
  parent?: string
  /** Starts together with this span. Otherwise it starts after the one before it. */
  with?: string
  /** Happened before the request, such as indexing or training. Drawn in a group of its own. */
  offline?: boolean
  kind: SpanKind
  /** As in OpenTelemetry's conventions for generative AI: "chat small-model", "execute_tool track_parcel". */
  name: string
  ms: number
  tokens?: { in: number; out: number; cached?: number }
  /** Lines, as they were sent and received. */
  input: string[]
  output: string[]
  attrs?: [string, string][]
  /** What the context window holds, for a model call. Its tokens add up to tokens.in. */
  context?: Segment[]
  writes?: Write[]
  /** State keys it reads, and the ones it provides. */
  needs?: string[]
  gives?: string[]
  /** By the key that is missing. */
  without?: Record<string, Without>
}

export interface RunScript {
  request: string
  answer: string
  spans: SpanDef[]
  /** How the run ends without each stage, one per stage. */
  lost: string[]
}

export interface Span extends SpanDef {
  start: number
  status: Status
  note?: string
}

export interface FlowRun {
  spans: Span[]
  total: number
  tokens: { in: number; out: number; cached: number }
  llmCalls: number
  result: string
  ok: boolean
}
