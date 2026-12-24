/** What a professional needs to know about a lesson's subject, beyond getting it to work. Shown in Understand by DepthView. */

export interface Link {
  label: string
  url: string
}

/** One thing that happens inside, in order. */
export interface Beat {
  title: string
  text: string
  /** What can be seen at this point, such as a header, a field or a state. */
  shows?: [key: string, value: string][]
}

/** One step of the worked example. */
export interface ExampleStep {
  title: string
  text: string
  /** The thing itself in pieces, such as the tokens of a sentence. Shown as a row of chips. */
  pieces?: string[]
  /** How something fills up, such as a context window. */
  bar?: { total: number; unit: string; parts: { label: string; value: number }[] }
  shows?: [key: string, value: string][]
}

/** The mental model, for someone who has never met the topic. Shown first. */
export interface Basics {
  /** What it is and why it exists, in two to four plain sentences. No word that is not explained. */
  plain: string
  /** Something from daily life that works the same way. */
  like: { picture: string; maps: [there: string, here: string][]; /** Where the comparison stops being true. */ stops: string }
  /** One small, concrete case followed from start to end. */
  example: { title: string; steps: ExampleStep[] }
  /** What newcomers often believe, and what is true. */
  myths: { myth: string; truth: string }[]
  /** The one sentence to take away. */
  remember: string
  /** Lessons that explain what this one builds on, by their ids. */
  first?: string[]
}

export interface Depth {
  /** Left out for lessons that are one case of a topic explained elsewhere. */
  basics?: Basics
  /** 3 to 7 beats: what happens internally, in order. */
  inside: Beat[]
  /** A documented number has a link to where it is written. */
  numbers: { label: string; value: string; note?: string; basis: 'documented' | 'illustrative'; link?: Link }[]
  failures: { sign: string; cause: string; fix: string }[]
  tradeoffs: { choice: string; gain: string; cost: string }[]
  notFor: string[]
  security: string[]
  cost: string[]
  /** What exams test, and what is true. */
  traps: { trap: string; truth: string }[]
  senior: { ask: string; answer: string }[]
  links: Link[]
}

/** The minimum scripts/check-depth.ts asks for. 'full' is for agentic, cloud, certification, ERP modules, systems and sign-in; 'short' for the rest. */
export type Profile = 'full' | 'short'
