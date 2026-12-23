import { runSimulation } from './engine'
import type { RunResult } from './engine'
import type { Challenge, CheckContext, Platform } from './platform'
import type { Graph } from './types'

export interface CheckResult {
  passed: boolean[]
  error?: string
}

/** Runs a design the way the challenge asks and tests every check. */
export function evaluate(p: Platform, ch: Challenge, graph: Graph): CheckResult {
  const runs: Record<string, RunResult> = {}
  for (const r of ch.runs) {
    const kind = r.start ?? 'client'
    const start = graph.nodes.find((n) => n.kind === kind)
    if (!start) {
      return {
        passed: ch.checks.map(() => false),
        error: kind === 'client' ? 'Add a Users component so the check can send a request.' : `Add a ${p.catalog.storage.name} bucket so the check can upload a file.`,
      }
    }
    runs[r.key] = runSimulation(p, graph, {
      startId: start.id,
      runAs: r.runAs,
      userContinent: r.userContinent,
      zoneOutage: r.zoneOutage,
      question: 'How long do I have to return an item?',
    })
  }
  const ctx: CheckContext = { graph, runs }
  return {
    passed: ch.checks.map((c) => {
      try {
        return c.test(ctx)
      } catch {
        return false
      }
    }),
  }
}
