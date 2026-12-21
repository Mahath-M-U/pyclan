/**
 * Every page the Agentic AI section quotes or paraphrases, with the day it
 * was read. A model page changes often, so the date matters more there.
 */
export interface Source {
  label: string
  url: string
  /** The day the page was read, YYYY-MM-DD. */
  checked: string
}

export const SRC = {
  anthropicAgents: {
    label: 'Anthropic: Building effective AI agents',
    url: 'https://www.anthropic.com/engineering/building-effective-agents',
    checked: '2026-12-21',
  },
  ragPaper: {
    label: 'Lewis et al. (2020): Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks',
    url: 'https://arxiv.org/abs/2005.11401',
    checked: '2026-12-02',
  },
  cagPaper: {
    label: 'Chan et al.: Don’t Do RAG: When Cache-Augmented Generation is All You Need for Knowledge Tasks',
    url: 'https://arxiv.org/abs/2412.15605',
    checked: '2026-10-07',
  },
  reactPaper: {
    label: 'Yao et al.: ReAct: Synergizing Reasoning and Acting in Language Models',
    url: 'https://arxiv.org/abs/2210.03629',
    checked: '2026-11-21',
  },
  mcp: {
    label: 'Model Context Protocol: What is MCP?',
    url: 'https://modelcontextprotocol.io/',
    checked: '2026-10-28',
  },
  mcpPython: {
    label: 'PyPI: mcp, the MCP Python SDK (version 2.4.0)',
    url: 'https://pypi.org/project/mcp/',
    checked: '2026-12-21',
  },
  a2a: {
    label: 'A2A project on GitHub',
    url: 'https://github.com/a2aproject/A2A',
    checked: '2026-10-26',
  },
  owasp: {
    label: 'OWASP Top 10 for LLM Applications (2025)',
    url: 'https://genai.owasp.org/llm-top-10/',
    checked: '2026-12-21',
  },
  claudeCaching: {
    label: 'Claude docs: Prompt caching',
    url: 'https://platform.claude.com/docs/en/build-with-claude/prompt-caching',
    checked: '2026-12-21',
  },
  geminiCaching: {
    label: 'Google Cloud docs: Context caching overview',
    url: 'https://docs.cloud.google.com/gemini/platform/models/capabilities/context-caching',
    checked: '2026-12-20',
  },
  geminiModels: {
    label: 'Gemini API: Models',
    url: 'https://ai.google.dev/gemini-api/docs/models',
    checked: '2026-11-02',
  },
  claudeModels: {
    label: 'Claude docs: Models overview',
    url: 'https://platform.claude.com/docs/en/about-claude/models/overview',
    checked: '2026-12-21',
  },
  openaiModels: {
    label: 'OpenAI API: Models',
    url: 'https://developers.openai.com/api/docs/models',
    checked: '2026-12-21',
  },
  mistralModels: {
    label: 'Mistral docs: Models',
    url: 'https://docs.mistral.ai/models',
    checked: '2026-12-21',
  },
  gemma: {
    label: 'Gemma (Google DeepMind)',
    url: 'https://gemma.ai/',
    checked: '2026-12-21',
  },
  llama: {
    label: 'Meta: Open source AI (Llama)',
    url: 'https://ai.meta.com/open/',
    checked: '2026-12-21',
  },
} satisfies Record<string, Source>

/** "21 Dec 2026" from "2026-12-21". */
export function readDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]
  return `${d} ${month} ${y}`
}
