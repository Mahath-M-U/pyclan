import { SRC } from './sources'
import type { Source } from './sources'

/**
 * Model families, described from each provider's own model page. Version
 * numbers change every few months, so tiers are named by role and the page
 * link gives the current list. No benchmark scores: providers' own numbers
 * are not comparable, and we have not run tests of our own.
 */
export interface ModelTier {
  name: string
  /** What the provider's page says the tier is for, in our words. */
  forWhat: string
}

export interface ModelFamily {
  id: string
  provider: string
  family: string
  access: 'API' | 'Open weights' | 'API and open weights'
  summary: string
  tiers: ModelTier[]
  /** What the family is known for, per its page. */
  strengths: string[]
  /** Things to check before choosing it. */
  check: string[]
  source: Source
}

export const MODEL_FAMILIES: ModelFamily[] = [
  {
    id: 'gemini',
    provider: 'Google',
    family: 'Gemini',
    access: 'API',
    summary: 'Google’s hosted models, available through the Gemini API and Google Cloud, with separate models for text and reasoning, live voice, speech, images, video and embeddings.',
    tiers: [
      { name: 'Flagship reasoning model', forWhat: 'The hardest reasoning tasks; the page lists a 1M-token context window.' },
      { name: 'Flash', forWhat: 'A balance of speed and capability; the current Flash is described as built for long-horizon software engineering.' },
      { name: 'Flash-Lite', forWhat: 'The fastest and most cost-effective option for high-volume work.' },
      { name: 'Live', forWhat: 'Low-latency voice agents through the Live API.' },
      { name: 'Specialised', forWhat: 'Text-to-speech, transcription, image generation and editing, and video generation.' },
      { name: 'Gemini Embedding', forWhat: 'Embeddings; the newest maps text, images, video, audio and PDFs into one space.' },
    ],
    strengths: ['A wide range of input types, including audio and video', 'Multimodal embeddings for RAG over mixed media', 'Context caching on Google Cloud', 'Separate stable and preview models, so you can pin a stable one'],
    check: ['Which models are stable and which are preview on the page', 'Data residency for your region in Google Cloud', 'Pricing per model on Google’s pricing page'],
    source: SRC.geminiModels,
  },
  {
    id: 'claude',
    provider: 'Anthropic',
    family: 'Claude',
    access: 'API',
    summary: 'Anthropic’s hosted models. The page says all current models take text and images, support tool use and list a 1M-token context window.',
    tiers: [
      { name: 'Top tier', forWhat: 'The most demanding reasoning and long-horizon agentic work.' },
      { name: 'Opus', forWhat: 'Long-running agentic coding and knowledge work.' },
      { name: 'Sonnet', forWhat: 'The page calls it the best combination of speed and intelligence.' },
      { name: 'Haiku', forWhat: 'High-volume, latency-sensitive tasks such as classification, extraction and routing.' },
    ],
    strengths: ['Agentic coding and long tool-using tasks', 'Prompt caching with documented prices and lifetimes', 'Every current tier supports tool use and images'],
    check: ['Which tier passes your evaluation at the lowest cost', 'Which platforms your company has approved for it', 'Pricing on Anthropic’s pricing page'],
    source: SRC.claudeModels,
  },
  {
    id: 'gpt',
    provider: 'OpenAI',
    family: 'GPT',
    access: 'API',
    summary: 'OpenAI’s hosted models. The flagship models on the page list a context window of about 1.05M tokens.',
    tiers: [
      { name: 'Flagship', forWhat: 'The hardest reasoning and coding projects.' },
      { name: 'Everyday model', forWhat: 'Coding and powering agents at scale, balancing intelligence and cost.' },
      { name: 'Fast model', forWhat: 'Visual reasoning, precise computer use and clear writing at lower latency.' },
      { name: 'Efficient model', forWhat: 'Focused, high-volume tasks where cost matters most.' },
      { name: 'Specialised', forWhat: 'Real-time voice, transcription, image generation, and models for authorised security research.' },
    ],
    strengths: ['Real-time voice models with tool use', 'Computer-use and visual reasoning in the fast tier'],
    check: ['Which models your company’s approved platforms offer', 'Model deprecation dates on the provider’s deprecations page', 'Pricing per model'],
    source: SRC.openaiModels,
  },
  {
    id: 'mistral',
    provider: 'Mistral AI',
    family: 'Mistral',
    access: 'API and open weights',
    summary: 'A European provider with a mix of open-weight and hosted models, plus specialist models for document OCR, speech, embeddings and moderation. Its platform also serves some third-party open models.',
    tiers: [
      { name: 'Large', forWhat: 'The most capable model, aimed at agentic coding and security work.' },
      { name: 'Small and Nano', forWhat: 'Lower-cost models for reasoning, coding and high-volume agents; some are open-weight.' },
      { name: 'Magistral', forWhat: 'Reasoning (“thinking”) models.' },
      { name: 'OCR', forWhat: 'Document extraction and understanding.' },
      { name: 'Embeddings', forWhat: 'Text, code, and open-weight multimodal embeddings.' },
      { name: 'Voxtral and moderation', forWhat: 'Speech-to-text, text-to-speech and safety classifiers.' },
    ],
    strengths: ['Document OCR model for extraction pipelines', 'Open-weight options you can run yourself', 'Moderation and safety classifiers'],
    check: ['The licence of each open-weight model before commercial use', 'Which models are retired (the page keeps a retired list)'],
    source: SRC.mistralModels,
  },
  {
    id: 'llama',
    provider: 'Meta',
    family: 'Llama',
    access: 'Open weights',
    summary: 'Meta’s open-weight models. The page presents Llama 4 as natively multimodal mixture-of-experts models, with Scout and Maverick as the first released.',
    tiers: [
      { name: 'Llama 4 models', forWhat: 'Multimodal open-weight models you can host yourself or use through the Llama API and cloud catalogs.' },
    ],
    strengths: ['Run inside your own network when data must not leave it', 'Fine-tune on your own data', 'Wide support in open-source tooling'],
    check: ['The licence terms that come with the download (the page does not name them)', 'The hardware needed to host the size you pick', 'Who patches and monitors a self-hosted model'],
    source: SRC.llama,
  },
  {
    id: 'gemma',
    provider: 'Google DeepMind',
    family: 'Gemma',
    access: 'Open weights',
    summary: 'Google DeepMind’s open-weight models, which you can run locally (the page shows Ollama) or get from Hugging Face and Kaggle. Gemma 4 is the featured generation.',
    tiers: [{ name: 'Gemma 4', forWhat: 'Open models in several sizes for local and self-hosted use; also available to try in Google AI Studio.' }],
    strengths: ['Small enough to run on a laptop or edge device', 'Useful for on-device or offline features', 'Same company as Gemini, so similar tooling'],
    check: ['The Gemma terms of use (the page does not name them)', 'Whether a small model passes your evaluation before you rely on it'],
    source: SRC.gemma,
  },
]

/** How to pick a model without trusting a leaderboard. */
export const CHOOSING_STEPS = [
  'Write down the task, the input types (text, images, audio, documents) and the latency and cost limits.',
  'Build an evaluation set of 20 to 50 real cases before you compare anything.',
  'Start with a mid-tier model, then try the smallest model that still passes your evaluation.',
  'Route: send easy, common requests to a small model and hard ones to a larger model.',
  'Check the non-technical limits: data residency, the provider’s data-use terms, licences for open weights, and your company’s approved list.',
  'Re-run the evaluation when the provider releases or retires a model.',
]
