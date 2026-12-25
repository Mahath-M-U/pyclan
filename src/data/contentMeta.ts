/** Optional review details for one topic, lesson or idiom. The page shows the ones that are set. */
export interface ContentMeta {
  /** The Python version the page teaches and its examples ran on, for example "3.15". */
  python_version?: string
  /**
   * True when every example on the page was run and gave the result the page
   * shows, by scripts/verify_python_snippets.py or by hand if it cannot run them. It does not mean that an expert reviewed the text.
   */
  verified?: boolean
  /** When the page was last checked, as YYYY-MM-DD. */
  last_reviewed?: string
}
