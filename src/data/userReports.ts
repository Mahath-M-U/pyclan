/**
 * Experiences that users have published about cloud services, shown on the
 * Compare page apart from documented facts. Add a report only with a named
 * source, a link and the date it was published. `about` is "<platform>:<kind>",
 * for example "gcp:run".
 */
export interface UserReport {
  about: string
  summary: string
  source: string
  url: string
  /** When the report was published, as YYYY-MM-DD. */
  date: string
}

export const USER_REPORTS: UserReport[] = []
