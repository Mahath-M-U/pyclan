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
  claudeVision: {
    label: 'Claude docs: Vision',
    url: 'https://platform.claude.com/docs/en/build-with-claude/vision',
    checked: '2026-12-25',
  },
  geminiVision: {
    label: 'Gemini API docs: Image understanding',
    url: 'https://ai.google.dev/gemini-api/docs/image-understanding',
    checked: '2026-12-25',
  },
  spider2: {
    label: 'Lei et al. (2024): Spider 2.0, text-to-SQL on real company databases',
    url: 'https://arxiv.org/abs/2411.07763',
    checked: '2026-12-25',
  },
  googleTextToSql: {
    label: 'Google Cloud: Techniques for improving text-to-SQL',
    url: 'https://cloud.google.com/blog/products/databases/techniques-for-improving-text-to-sql',
    checked: '2026-12-25',
  },
  postgresRights: {
    label: 'PostgreSQL docs: Privileges',
    url: 'https://www.postgresql.org/docs/current/ddl-priv.html',
    checked: '2026-12-25',
  },
  openaiVoice: {
    label: 'OpenAI docs: Voice agents',
    url: 'https://developers.openai.com/api/docs/guides/voice-agents',
    checked: '2026-12-25',
  },
  geminiLive: {
    label: 'Gemini API docs: Live API',
    url: 'https://ai.google.dev/gemini-api/docs/live',
    checked: '2026-12-25',
  },
  euAct50: {
    label: 'EU AI Act, article 50: transparency obligations',
    url: 'https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-50',
    checked: '2026-12-25',
  },
  ragasPaper: {
    label: 'Es et al. (2023): Ragas, automated evaluation of retrieval augmented generation',
    url: 'https://arxiv.org/abs/2309.15217',
    checked: '2026-12-25',
  },
  msRetrieval: {
    label: 'Microsoft: The information retrieval phase of RAG',
    url: 'https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-information-retrieval',
    checked: '2026-12-25',
  },
  beirPaper: {
    label: 'Thakur et al. (2021): BEIR, a benchmark for information retrieval',
    url: 'https://arxiv.org/abs/2104.08663',
    checked: '2026-12-25',
  },
  msRedTeam: {
    label: 'Microsoft: AI red team',
    url: 'https://learn.microsoft.com/en-us/security/ai-red-team/',
    checked: '2026-12-25',
  },
  pyrit: {
    label: 'Microsoft: PyRIT, an open-source red teaming toolkit',
    url: 'https://github.com/microsoft/PyRIT',
    checked: '2026-12-25',
  },
  garak: {
    label: 'NVIDIA: garak, a scanner for weak points in language models',
    url: 'https://github.com/NVIDIA/garak',
    checked: '2026-12-25',
  },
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
  bpePaper: {
    label: 'Sennrich et al.: Neural Machine Translation of Rare Words with Subword Units',
    url: 'https://arxiv.org/abs/1508.07909',
    checked: '2026-12-22',
  },
  sentencePiece: {
    label: 'Kudo and Richardson: SentencePiece',
    url: 'https://arxiv.org/abs/1808.06226',
    checked: '2026-12-22',
  },
  tiktoken: {
    label: 'OpenAI: tiktoken on GitHub',
    url: 'https://github.com/openai/tiktoken',
    checked: '2026-12-22',
  },
  attentionPaper: {
    label: 'Vaswani et al.: Attention Is All You Need',
    url: 'https://arxiv.org/abs/1706.03762',
    checked: '2026-12-22',
  },
  switchPaper: {
    label: 'Fedus et al.: Switch Transformers',
    url: 'https://arxiv.org/abs/2101.03961',
    checked: '2026-12-22',
  },
  nucleusPaper: {
    label: 'Holtzman et al.: The Curious Case of Neural Text Degeneration',
    url: 'https://arxiv.org/abs/1904.09751',
    checked: '2026-12-22',
  },
  instructPaper: {
    label: 'Ouyang et al.: Training language models to follow instructions with human feedback',
    url: 'https://arxiv.org/abs/2203.02155',
    checked: '2026-12-22',
  },
  cotPaper: {
    label: 'Wei et al.: Chain-of-Thought Prompting Elicits Reasoning in Large Language Models',
    url: 'https://arxiv.org/abs/2201.11903',
    checked: '2026-12-22',
  },
  lostMiddle: {
    label: 'Liu et al.: Lost in the Middle: How Language Models Use Long Contexts',
    url: 'https://arxiv.org/abs/2307.03172',
    checked: '2026-12-22',
  },
  hnswPaper: {
    label: 'Malkov and Yashunin: Approximate nearest neighbor search using HNSW graphs',
    url: 'https://arxiv.org/abs/1603.09320',
    checked: '2026-12-22',
  },
  graphRag: {
    label: 'Edge et al.: From Local to Global: A Graph RAG Approach to Query-Focused Summarization',
    url: 'https://arxiv.org/abs/2404.16130',
    checked: '2026-12-22',
  },
  agenticRagSurvey: {
    label: 'Singh et al.: Agentic Retrieval-Augmented Generation: A Survey',
    url: 'https://arxiv.org/abs/2501.09136',
    checked: '2026-12-22',
  },
  planSolve: {
    label: 'Wang et al.: Plan-and-Solve Prompting',
    url: 'https://arxiv.org/abs/2305.04091',
    checked: '2026-12-22',
  },
  reflexion: {
    label: 'Shinn et al.: Reflexion: Language Agents with Verbal Reinforcement Learning',
    url: 'https://arxiv.org/abs/2303.11366',
    checked: '2026-12-22',
  },
  debatePaper: {
    label: 'Du et al.: Improving Factuality and Reasoning through Multiagent Debate',
    url: 'https://arxiv.org/abs/2305.14325',
    checked: '2026-12-22',
  },
  hallucinatePaper: {
    label: 'Kalai, Nachum, Vempala and Zhang: Why Language Models Hallucinate',
    url: 'https://arxiv.org/abs/2509.04664',
    checked: '2026-12-23',
  },
  mastPaper: {
    label: 'Cemri et al.: Why Do Multi-Agent LLM Systems Fail?',
    url: 'https://arxiv.org/abs/2503.13657',
    checked: '2026-12-22',
  },
  judgePaper: {
    label: 'Zheng et al.: Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena',
    url: 'https://arxiv.org/abs/2306.05685',
    checked: '2026-12-22',
  },
  frugalPaper: {
    label: 'Chen et al.: FrugalGPT',
    url: 'https://arxiv.org/abs/2305.05176',
    checked: '2026-12-22',
  },
  vllmPaper: {
    label: 'Kwon et al.: Efficient Memory Management for LLM Serving with PagedAttention',
    url: 'https://arxiv.org/abs/2309.06180',
    checked: '2026-12-22',
  },
  gptqPaper: {
    label: 'Frantar et al.: GPTQ: Accurate Post-Training Quantization',
    url: 'https://arxiv.org/abs/2210.17323',
    checked: '2026-12-22',
  },
  speculative: {
    label: 'Leviathan et al.: Fast Inference from Transformers via Speculative Decoding',
    url: 'https://arxiv.org/abs/2211.17192',
    checked: '2026-12-22',
  },
  distillation: {
    label: 'Hinton et al.: Distilling the Knowledge in a Neural Network',
    url: 'https://arxiv.org/abs/1503.02531',
    checked: '2026-12-22',
  },
  loraPaper: {
    label: 'Hu et al.: LoRA: Low-Rank Adaptation of Large Language Models',
    url: 'https://arxiv.org/abs/2106.09685',
    checked: '2026-12-22',
  },
  contextEngineering: {
    label: 'Anthropic: Effective context engineering for AI agents',
    url: 'https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents',
    checked: '2026-12-22',
  },
  contextualRetrieval: {
    label: 'Anthropic: Contextual retrieval in AI systems',
    url: 'https://www.anthropic.com/engineering/contextual-retrieval',
    checked: '2026-12-22',
  },
  multiAgentResearch: {
    label: 'Anthropic: How we built our multi-agent research system',
    url: 'https://www.anthropic.com/engineering/multi-agent-research-system',
    checked: '2026-12-22',
  },
  toolWriting: {
    label: 'Anthropic: Writing effective tools for agents',
    url: 'https://www.anthropic.com/engineering/writing-tools-for-agents',
    checked: '2026-12-22',
  },
  claudeThinking: {
    label: 'Claude docs: Adaptive thinking',
    url: 'https://platform.claude.com/docs/en/build-with-claude/thinking/adaptive',
    checked: '2026-12-22',
  },
  claudeEffort: {
    label: 'Claude docs: Effort',
    url: 'https://platform.claude.com/docs/en/build-with-claude/effort',
    checked: '2026-12-22',
  },
  claudeStructured: {
    label: 'Claude docs: Structured outputs',
    url: 'https://platform.claude.com/docs/en/build-with-claude/structured-outputs',
    checked: '2026-12-22',
  },
  claudeSkills: {
    label: 'Claude docs: Agent Skills',
    url: 'https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview',
    checked: '2026-12-22',
  },
  claudeComputer: {
    label: 'Claude docs: Computer use tool',
    url: 'https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool',
    checked: '2026-12-22',
  },
  claudeBatch: {
    label: 'Claude docs: Batch processing',
    url: 'https://platform.claude.com/docs/en/build-with-claude/batch-processing',
    checked: '2026-12-22',
  },
  claudePricing: {
    label: 'Claude docs: Pricing',
    url: 'https://platform.claude.com/docs/en/about-claude/pricing',
    checked: '2026-12-22',
  },
  claudeLatency: {
    label: 'Claude docs: Reducing latency',
    url: 'https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-latency',
    checked: '2026-12-22',
  },
  openaiOrchestration: {
    label: 'OpenAI Agents SDK: Agent orchestration',
    url: 'https://openai.github.io/openai-agents-python/multi_agent/',
    checked: '2026-12-22',
  },
  openaiSwarm: {
    label: 'OpenAI: Swarm on GitHub (replaced by the Agents SDK)',
    url: 'https://github.com/openai/swarm',
    checked: '2026-12-22',
  },
  langMulti: {
    label: 'LangChain docs: Multi-agent',
    url: 'https://docs.langchain.com/oss/python/langchain/multi-agent',
    checked: '2026-12-22',
  },
  mcpAuth: {
    label: 'Model Context Protocol: Authorization',
    url: 'https://modelcontextprotocol.io/specification/latest/basic/authorization',
    checked: '2026-12-22',
  },
  otelGenAi: {
    label: 'OpenTelemetry: GenAI semantic conventions',
    url: 'https://github.com/open-telemetry/semantic-conventions-genai',
    checked: '2026-12-22',
  },
  owaspAgentic: {
    label: 'OWASP Top 10 for Agentic Applications for 2026',
    url: 'https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/',
    checked: '2026-12-22',
  },
  nistRmf: {
    label: 'NIST: AI Risk Management Framework',
    url: 'https://www.nist.gov/itl/ai-risk-management-framework',
    checked: '2026-12-22',
  },
  euAiAct: {
    label: 'European Commission: AI Act',
    url: 'https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai',
    checked: '2026-12-22',
  },
  agentTaxonomy: {
    label: 'Sapkota et al.: AI Agents vs. Agentic AI (abstract)',
    url: 'https://arxiv.org/abs/2505.10468',
    checked: '2026-12-23',
  },
  ibmAgenticGenerative: {
    label: 'IBM: Agentic AI vs. generative AI',
    url: 'https://www.ibm.com/think/topics/agentic-ai-vs-generative-ai',
    checked: '2026-12-23',
  },
  ibmGenerativePredictive: {
    label: 'IBM: Generative AI vs. predictive AI',
    url: 'https://www.ibm.com/think/topics/generative-ai-vs-predictive-ai-whats-the-difference',
    checked: '2026-12-23',
  },
  ibmAiFamily: {
    label: 'IBM: AI vs. machine learning vs. deep learning vs. neural networks',
    url: 'https://www.ibm.com/think/topics/ai-vs-machine-learning-vs-deep-learning-vs-neural-networks',
    checked: '2026-12-23',
  },
  ibmRpa: {
    label: 'IBM: What is robotic process automation (RPA)?',
    url: 'https://www.ibm.com/think/topics/rpa',
    checked: '2026-12-23',
  },
  googleAgentic: {
    label: 'Google Cloud: What is agentic AI?',
    url: 'https://cloud.google.com/discover/what-is-agentic-ai',
    checked: '2026-12-23',
  },
  googleAgents: {
    label: 'Google Cloud: What are AI agents?',
    url: 'https://cloud.google.com/discover/what-are-ai-agents',
    checked: '2026-12-23',
  },
} satisfies Record<string, Source>

/** "21 Dec 2026" from "2026-12-21". */
export function readDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]
  return `${d} ${month} ${y}`
}
