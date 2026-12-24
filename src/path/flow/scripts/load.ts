import { useEffect, useState } from 'react'
import type { FlowDef, PathLesson } from '../../tasks/types'
import { plainScript } from '../run'
import type { RunScript } from '../types'

/** The AI topics are written in three files. These say which one holds a topic, so that only that one is downloaded. */
const MODELS =
  'big-picture ai-family generative-vs-predictive generative-vs-agentic tokenizer transformer next-token training reasoning-models context-and-tokens prompting structured-output context-engineering long-context prompt-caching cag embeddings rag hybrid-search agentic-rag graph-rag fine-tuning hallucination'.split(' ')
const AGENTS =
  'chatbot-vs-agent agent-vs-automation what-is-an-agent tool-calling agent-loop planning memory skills computer-use tool-design prompt-chaining routing parallelization orchestrator-workers evaluator-optimizer multi-agent supervisor hierarchy handoffs shared-state debate swarm choosing-topology'.split(' ')

async function find(lesson: PathLesson, flow: FlowDef): Promise<RunScript | undefined> {
  const [area, name] = lesson.id.split('/')
  if (area === 'systems') return (await import('./systems')).scriptOf(lesson, flow)
  const file =
    area === 'start'
      ? import('./projects')
      : area === 'integration'
        ? import('./patterns')
        : area !== 'agentic'
          ? undefined
          : MODELS.includes(name)
            ? import('./agenticModels')
            : AGENTS.includes(name)
              ? import('./agenticAgents')
              : import('./agenticProduction')
  return (await file)?.SCRIPTS[lesson.id]
}

/**
 * The run of a lesson's workflow, or nothing while it loads. A workflow without
 * a script of its own, or whose script cannot be downloaded, gets the plain one.
 */
export function useScript(lesson: PathLesson, flow: FlowDef | undefined = lesson.flow): RunScript | undefined {
  const [got, setGot] = useState<{ flow: FlowDef; script: RunScript }>()

  useEffect(() => {
    if (!flow) return
    let open = true
    find(lesson, flow)
      .catch(() => undefined)
      .then((script) => open && setGot({ flow, script: script ?? plainScript(flow) }))
    return () => {
      open = false
    }
  }, [lesson, flow])

  // A design on another cloud is another flow: the run of the last one is not shown for it.
  return got && got.flow === flow ? got.script : undefined
}
